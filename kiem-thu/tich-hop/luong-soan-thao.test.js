// Chặng 6 – soạn từ mẫu qua tầng Dịch vụ (U6 thư viện mẫu, U7 báo cáo định kỳ, U8 dàn ý qua cầu nối AI).
// Chỉ dùng dữ liệu giả của bộ đối chứng ca-01, ca-02.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { UngDung } from '../../loi/UngDung.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { DongHoGia } from '../gia/DongHoGia.js';
import { BoSinhMaGia } from '../gia/BoSinhMaGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';
import { TrinhXml } from '../../cong/TrinhXml.js';
import { MaHoaNhiPhan } from '../../nghiep-vu/kho/MaHoaNhiPhan.js';
import { BoSoanThao } from '../../nghiep-vu/noi-dung/BoSoanThao.js';

const CA_02 = new URL('../doi-chung/ca-02-tong-hop/', import.meta.url);
const CA_01 = new URL('../doi-chung/ca-01-to-trinh/dau-vao.docx', import.meta.url);

function TaoUngDung({ quanTri = true } = {}) {
  const nguoiDung = { LayId: async () => 'nguoi-a', LaQuanTri: async () => quanTri };
  const boChua = UngDung.TaoBoChua({
    moiTruong: 'DocLap', khoDuLieu: new KhoDuLieuGia({ luuBanGoc: true }), dongHo: new DongHoGia(), boSinhMa: new BoSinhMaGia(), taiXuong: new TaiXuongGia(), nguoiDung,
  });
  return { boChua, mau: boChua.Lay('dichVuMau'), soanThao: boChua.Lay('dichVuSoanThao'), troLy: boChua.Lay('dichVuTroLy'), raSoat: boChua.Lay('dichVuRaSoat'), tongHop: boChua.Lay('dichVuTongHop') };
}

const Tep = async (url, tenTep) => ({ tenTep, duLieu: new Uint8Array(await readFile(url)) });

test('mã hoá base64 thuần trùng Buffer của Node, hai chiều', () => {
  for (const n of [0, 1, 2, 3, 4, 5, 255, 1000]) {
    const nhi = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) % 256);
    const b64 = MaHoaNhiPhan.SangBase64(nhi);
    assert.equal(b64, Buffer.from(nhi).toString('base64'));
    assert.deepEqual(MaHoaNhiPhan.TuBase64(b64), nhi);
  }
});

test('U6 thư viện mẫu: thêm, danh sách, lấy, cập nhật, xoá; người không phải quản trị bị chặn', async () => {
  const { mau } = TaoUngDung();
  const them = await mau.ThemMau({ ten: 'Báo cáo tháng văn hoá', loai: 'BaoCaoThang', tepMau: await Tep(new URL('mau.docx', CA_02), 'mau.docx'), viDu: [await Tep(CA_01, 'vi-du.docx')] });
  assert.equal(them.ok, true, JSON.stringify(them.loi));
  assert.match(them.duLieu.mauId, /^MAU-[A-Z2-7]{8,12}$/u);
  assert.ok(them.duLieu.soChoTrong > 0, 'mẫu báo cáo có chỗ trống để điền số');
  assert.equal(them.duLieu.soViDu, 1);
  const ds = await mau.DanhSachMau({ loai: 'BaoCaoThang' });
  assert.equal(ds.duLieu.tongSo, 1);
  const chiTiet = await mau.LayMau({ mauId: them.duLieu.mauId });
  assert.ok(chiTiet.duLieu.khung.length > 0);
  assert.equal(chiTiet.duLieu.tepMau.duLieu, undefined, 'không trả nội dung tệp ra giao diện');
  const sua = await mau.CapNhatMau({ mauId: them.duLieu.mauId, quyUoc: 'Số liệu làm tròn 2 chữ số thập phân.' });
  assert.equal(sua.ok, true, JSON.stringify(sua.loi));
  assert.equal((await mau.ThemMau({ ten: 'x', loai: 'Sai', tepMau: await Tep(new URL('mau.docx', CA_02), 'mau.docx') })).loi.ma, 'E_DAU_VAO');
  assert.equal((await mau.ThemMau({ ten: 'x', loai: 'KeHoach', tepMau: { tenTep: 'a.pdf', duLieu: new Uint8Array(3) } })).loi.ma, 'E_DINH_DANG_TEP');
  assert.equal((await mau.XoaMau({ mauId: them.duLieu.mauId })).ok, true);
  assert.equal((await mau.LayMau({ mauId: them.duLieu.mauId })).loi.ma, 'E_KHONG_TIM_THAY');

  const { mau: mauKhach } = TaoUngDung({ quanTri: false });
  const chan = await mauKhach.ThemMau({ ten: 'x', loai: 'KeHoach', tepMau: await Tep(new URL('mau.docx', CA_02), 'mau.docx') });
  assert.equal(chan.loi.ma, 'E_KHONG_CO_QUYEN');
});

test('U7 báo cáo định kỳ: mẫu + nguồn → tổng hợp → dự thảo sạch đã điền số → phiên rà soát; kỳ sau dùng lại chỉ tiêu', async () => {
  const { mau, soanThao, tongHop, raSoat, boChua } = TaoUngDung();
  const { mauId } = (await mau.ThemMau({ ten: 'Báo cáo tháng', loai: 'BaoCaoThang', tepMau: await Tep(new URL('mau.docx', CA_02), 'mau.docx') })).duLieu;
  const tepNguon = [];
  for (const ten of ['BC-tuan-1.docx', 'BC-tuan-2.docx', 'BC-tuan-3.docx', 'BC-tuan-4.docx']) tepNguon.push(await Tep(new URL(`nguon/${ten}`, CA_02), ten));
  const tepMoc = await Tep(new URL('nguon/BC-thang-10.docx', CA_02), 'BC-thang-10.docx');

  const soan = await soanThao.SoanBaoCaoDinhKy({ mauId, ky: 'Tháng 11/2026', tepNguon, tepMoc });
  assert.equal(soan.ok, true, JSON.stringify(soan.loi));
  assert.equal(soan.duLieu.dungLaiChiTieu, false);
  const { phienTongHopId } = soan.duLieu;
  const p = await tongHop.LayPhienTongHop({ phienTongHopId });
  assert.equal(p.duLieu.mauId, mauId);
  assert.equal(p.duLieu.soLieu.ky_bao_cao, 'Tháng 11/2026');

  assert.equal((await soanThao.TaoDuThaoTuTongHop({ phienTongHopId })).loi.ma, 'E_DAU_VAO', 'chưa tổng hợp thì chưa điền được');
  const soLieu = JSON.parse(await readFile(new URL('so-lieu.json', CA_02), 'utf8'));
  await tongHop.LuuBangNhan({ phienTongHopId, soLieu });
  assert.equal((await tongHop.TongHop({ phienTongHopId })).ok, true);

  const duThao = await soanThao.TaoDuThaoTuTongHop({ phienTongHopId });
  assert.equal(duThao.ok, true, JSON.stringify(duThao.loi));
  assert.ok(duThao.duLieu.soDien > 0);
  assert.match(duThao.duLieu.tenTep, /^mau_.+\.docx$/u);
  const kq = await raSoat.LayKetQua({ phienId: duThao.duLieu.phienId });
  assert.equal(kq.duLieu.trangThaiBuoc.TiepNhan, 'DaXong');
  assert.ok(kq.duLieu.ketQua.tong_hop_so_lieu, 'phiên rà soát mang bảng tổng hợp cho phiếu trình');

  // Bản sạch: không còn theo dõi thay đổi, không tô vàng; có số đã điền
  const nhi = await boChua.Lay('dichVuRaSoat').LayBanGoc(duThao.duLieu.phienId);
  const tl = await TaiLieuDocx.Mo(nhi);
  const xml = TrinhXml.TuanTuHoa(tl.tai);
  assert.doesNotMatch(xml, /<w:ins\b|<w:del\b|w:highlight/u);
  const chiTieuDau = soLieu.chi_tieu.find((c) => (c.dien_vao || []).length);
  assert.ok(chiTieuDau, 'bảng nhãn mẫu có chỉ tiêu điền vào mẫu');

  // Kỳ sau: chỉ tiêu được dùng lại từ mẫu
  const lan2 = await soanThao.SoanBaoCaoDinhKy({ mauId, ky: 'Tháng 12/2026', tepNguon });
  assert.equal(lan2.duLieu.dungLaiChiTieu, true);
  const p2 = await tongHop.LayPhienTongHop({ phienTongHopId: lan2.duLieu.phienTongHopId });
  assert.equal(p2.duLieu.soLieu.chi_tieu.length, soLieu.chi_tieu.length);
});

test('U8 dàn ý: chủ đề → gói AI SoanDanY (che dữ liệu cá nhân) → dán dự thảo → tệp .docx → phiên rà soát', async () => {
  const { mau, soanThao, troLy, raSoat } = TaoUngDung();
  const { mauId } = (await mau.ThemMau({ ten: 'Kế hoạch', loai: 'KeHoach', quyUoc: 'Liên hệ chị Nguyễn Thị Thu Thủy 0912345678', tepMau: await Tep(CA_01, 'mau-ke-hoach.docx'), viDu: [await Tep(CA_01, 'vi-du.docx')] })).duLieu;
  assert.equal((await soanThao.SoanDanY({ mauId, chuDe: '' })).loi.ma, 'E_DAU_VAO');
  const { phienSoanThaoId } = (await soanThao.SoanDanY({ mauId, chuDe: 'Tổ chức Ngày hội đọc sách năm 2027', yeuCauBoSung: 'Kinh phí từ ngân sách phường' })).duLieu;
  assert.match(phienSoanThaoId, /^ST-/u);

  assert.equal((await troLy.TaoGoiLenh({ phienSoanThaoId })).loi.ma, 'E_CHUA_XAC_NHAN_PHAM_VI');
  assert.equal((await troLy.XacNhanPhamVi({ phienSoanThaoId, khongPhaiVanBanMat: true })).ok, true);
  const goi = await troLy.TaoGoiLenh({ phienSoanThaoId });
  assert.equal(goi.ok, true, JSON.stringify(goi.loi));
  assert.deepEqual(goi.duLieu[0].cacKhoa, ['duThao']);
  const noiDung = goi.duLieu[0].noiDung;
  assert.match(noiDung, /Ngày hội đọc sách/u);
  assert.match(noiDung, /# KHUNG MẪU/u);
  assert.doesNotMatch(noiDung, /0912345678/u, 'số điện thoại bị che');
  assert.ok(goi.duLieu[0].soKyTu <= 12000, 'một gói vừa giới hạn ký tự');

  const { maGoi } = goi.duLieu[0];
  const traLoi = { maGoi, phan: '1/1', ketQua: { duThao: { tieuDe: 'Tổ chức Ngày hội đọc sách năm 2027', doan: [
    { kieu: 'TieuDe1', noiDung: 'I. MỤC ĐÍCH, YÊU CẦU' },
    { kieu: 'Doan', noiDung: '- Khơi dậy phong trào đọc sách; liên hệ [DL1].' },
    { kieu: 'TieuDe1', noiDung: 'II. NỘI DUNG' },
    { kieu: 'Sai', noiDung: 'bị bỏ' },
  ] } } };
  const nhap = await troLy.NhapKetQua({ phienSoanThaoId, vanBanDan: `\`\`\`json\n${JSON.stringify(traLoi)}\n\`\`\`` });
  assert.equal(nhap.ok, true, JSON.stringify(nhap.loi));
  assert.equal(nhap.duLieu.coDuThao, true);
  assert.equal(nhap.duLieu.soDoanDuThao, 3);
  assert.ok(nhap.duLieu.cauNhacSua, 'đoạn sai kiểu có câu nhắc sửa');

  const tao = await soanThao.TaoDuThao({ phienSoanThaoId });
  assert.equal(tao.ok, true, JSON.stringify(tao.loi));
  const kq = await raSoat.LayKetQua({ phienId: tao.duLieu.phienId });
  const chu = kq.duLieu.cacDoan.map((d) => d.text).join('\n');
  assert.match(chu, /KẾ HOẠCH/u);
  assert.match(chu, /I\. MỤC ĐÍCH, YÊU CẦU/u);
  assert.match(chu, /Nguyễn Thị Thu Thủy/u, 'dữ liệu che được khôi phục khi dựng tệp');
  const st = await soanThao.LayPhienSoanThao({ phienSoanThaoId });
  assert.equal(st.duLieu.phienId, tao.duLieu.phienId);
});

test('U8 không dùng AI: khung từ đề mục của mẫu hoặc khung mặc định theo loại', async () => {
  const { mau, soanThao, raSoat } = TaoUngDung();
  const { mauId } = (await mau.ThemMau({ ten: 'Đề án', loai: 'DeAn', tepMau: await Tep(CA_01, 'mau.docx') })).duLieu;
  const { phienSoanThaoId } = (await soanThao.SoanDanY({ mauId, chuDe: 'Phát triển văn hoá đọc' })).duLieu;
  assert.equal((await soanThao.TaoDuThao({ phienSoanThaoId })).loi.ma, 'E_DAU_VAO', 'chưa có dự thảo AI');
  const tao = await soanThao.TaoDuThao({ phienSoanThaoId, khongDungAI: true });
  assert.equal(tao.ok, true, JSON.stringify(tao.loi));
  const kq = await raSoat.LayKetQua({ phienId: tao.duLieu.phienId });
  assert.match(kq.duLieu.cacDoan.map((d) => d.text).join('\n'), /\[cần bổ sung nội dung\]/u);

  const khung = BoSoanThao.KhungKhongAI({ loai: 'KeHoach', khung: [] }, 'Chủ đề');
  assert.equal(khung.doan.filter((d) => d.kieu === 'TieuDe1').length, 4);
});
