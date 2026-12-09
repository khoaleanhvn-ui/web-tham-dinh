// AC-10: mỗi mã trong 28 mã lỗi (thiết kế 6.3) có ít nhất một ca `[<mã>] …` gây ra nó;
// thông điệp tới người dùng là câu tiếng Việt, không có chữ kỹ thuật thô. Chỉ dùng dữ liệu giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { UngDung } from '../../loi/UngDung.js';
import { LoiUngDung } from '../../loi/LoiUngDung.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { DongHoGia } from '../gia/DongHoGia.js';
import { BoSinhMaGia } from '../gia/BoSinhMaGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';
import { TrinhDocTep } from '../../cong/TrinhDocTep.js';
import { TaiXuong } from '../../cong/TaiXuong.js';
import { BoNhoTam } from '../../cong/BoNhoTam.js';
import { KhoDuLieuClaudeAi } from '../../cong/KhoDuLieuClaudeAi.js';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';
import { TrinhSuaDoiTheoDoi } from '../../van-ban/TrinhSuaDoiTheoDoi.js';
import { TrinhTaoDuThao } from '../../van-ban/TrinhTaoDuThao.js';
import { BoTongHopSoLieu } from '../../nghiep-vu/so-lieu/BoTongHopSoLieu.js';
import { TrinhPhanTichKetQuaAI } from '../../tro-ly/TrinhPhanTichKetQuaAI.js';

const TEP_CA_01 = new URL('../doi-chung/ca-01-to-trinh/dau-vao.docx', import.meta.url);
const SO_LIEU_CA_02 = new URL('../doi-chung/ca-02-tong-hop/so-lieu.json', import.meta.url);
const CAU_HINH = new URL('../../tham-chieu/skill-giai-doan-1/cau-hinh.json', import.meta.url);

/** Thông điệp người dùng đọc: không stack, không "undefined", không tên lớp lỗi. */
function KiemThongDiep(loi) {
  assert.ok(loi && typeof loi.thongDiep === 'string' && loi.thongDiep.length > 5, `thiếu thông điệp cho ${loi && loi.ma}`);
  assert.doesNotMatch(loi.thongDiep, /undefined|NaN|\[object|\bError\b|TypeError|\.js:\d|\bat [A-Za-z]+ \(/u, `${loi.ma}: ${loi.thongDiep}`);
  assert.match(loi.thongDiep, /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/u, `${loi.ma}: thông điệp phải là câu tiếng Việt`);
  // Thiết kế mục 1.4: câu hiện cho cán bộ không dùng thuật ngữ kỹ thuật (L-005)
  assert.doesNotMatch(loi.thongDiep, /JSON|lược đồ|mã băm|"maGoi"|"ketQua"/iu, `${loi.ma}: thuật ngữ kỹ thuật trong “${loi.thongDiep}”`);
}

function TaoUngDung({ moiTruong = 'DocLap', khoDuLieu = new KhoDuLieuGia({ luuBanGoc: true }), quanTri = true, idNguoiDung = 'nguoi-a' } = {}) {
  const nguoiDung = { LayId: async () => idNguoiDung, LaQuanTri: async () => quanTri };
  return UngDung.TaoBoChua({ moiTruong, khoDuLieu, dongHo: new DongHoGia(), boSinhMa: new BoSinhMaGia(), taiXuong: new TaiXuongGia(), nguoiDung });
}

async function TepDuThao(cacDoan) {
  const ch = JSON.parse(await readFile(CAU_HINH, 'utf8'));
  return TrinhTaoDuThao.Tao({ tenLoaiInHoa: 'KẾ HOẠCH', kyHieuLoai: 'KH', trichYeu: 'Thử nghiệm', cacDoan }, ch, { homNay: new Date('2026-12-09T08:00:00Z') });
}

test('[E_TEP_QUA_LON] tệp lớn hơn 10 MB bị chặn trước khi giải nén', async () => {
  assert.throws(() => TrinhDocTep.KiemTraKichThuoc(11 * 1024 * 1024, 10), (e) => { KiemThongDiep(e); return e.ma === 'E_TEP_QUA_LON'; });
  const ph = await TaoUngDung().Lay('dichVuRaSoat').TaoPhien({ tep: new Uint8Array(11 * 1024 * 1024), tenTep: 'lon.docx', cheDo: 'RaNhanh' });
  assert.equal(ph.loi.ma, 'E_TEP_QUA_LON');
  KiemThongDiep(ph.loi);
});

test('[E_VAN_BAN_MAT] [E_VAN_BAN_DANG] văn bản mật, văn bản Đảng bị chặn ở bước tiếp nhận', async () => {
  const raSoat = TaoUngDung().Lay('dichVuRaSoat');
  const mat = await raSoat.TaoPhien({ tep: await TepDuThao([{ kieu: 'Doan', noiDung: 'TỐI MẬT' }]), tenTep: 'mat.docx', cheDo: 'RaNhanh' });
  assert.equal(mat.loi.ma, 'E_VAN_BAN_MAT');
  KiemThongDiep(mat.loi);
  const dang = await raSoat.TaoPhien({ tep: await TepDuThao([{ kieu: 'Doan', noiDung: 'ĐẢNG CỘNG SẢN VIỆT NAM' }, { kieu: 'Doan', noiDung: 'ĐẢNG UỶ PHƯỜNG THỬ NGHIỆM' }]), tenTep: 'dang.docx', cheDo: 'RaNhanh' });
  assert.equal(dang.loi.ma, 'E_VAN_BAN_DANG');
  KiemThongDiep(dang.loi);
});

test('[E_CHUA_DANG_NHAP] bản claude.ai không nhận ra người dùng', async () => {
  const ph = await TaoUngDung({ moiTruong: 'ClaudeAi', idNguoiDung: null }).Lay('dichVuNguoiDung').LayNguoiDungHienTai({});
  assert.equal(ph.loi.ma, 'E_CHUA_DANG_NHAP');
  KiemThongDiep(ph.loi);
});

test('[E_KHONG_CO_QUYEN] người dùng thường sửa thư viện; kho claude.ai từ chối ghi', async () => {
  const ph = await TaoUngDung({ quanTri: false }).Lay('dichVuThuVien').ThemVanBan({ thongTin: { soHieu: '01/2026/TT-BVHTTDL' } });
  assert.equal(ph.loi.ma, 'E_KHONG_CO_QUYEN');
  KiemThongDiep(ph.loi);
  const db = { collection: () => ({ doc: () => ({ set: async () => { throw Object.assign(new Error('x'), { code: 'invalid_argument' }); } }) }) };
  await assert.rejects(new KhoDuLieuClaudeAi(db, 'u1').Ghi('thuVien', 'a', {}), { ma: 'E_KHONG_CO_QUYEN' });
});

test('[E_CHUA_XAC_NHAN_PHAM_VI] tạo gói AI khi chưa xác nhận không phải văn bản mật', async () => {
  const boChua = TaoUngDung();
  const tao = await boChua.Lay('dichVuRaSoat').TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'DayDu' });
  await boChua.Lay('dichVuRaSoat').ChayTatCa({ phienId: tao.duLieu.phienId });
  const ph = await boChua.Lay('dichVuTroLy').TaoGoiLenh({ phienId: tao.duLieu.phienId });
  assert.equal(ph.loi.ma, 'E_CHUA_XAC_NHAN_PHAM_VI');
  KiemThongDiep(ph.loi);
});

test('[E_KHONG_TIM_THAY_MUC] cập nhật mục không còn trong phiên', async () => {
  const raSoat = TaoUngDung().Lay('dichVuRaSoat');
  const tao = await raSoat.TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'RaNhanh' });
  const ph = await raSoat.CapNhatMuc({ phienId: tao.duLieu.phienId, maMuc: 'M-KHONG-CO', hanhDong: 'ChapNhan' });
  assert.equal(ph.loi.ma, 'E_KHONG_TIM_THAY_MUC');
  KiemThongDiep(ph.loi);
});

test('[E_KHONG_TIM_THAY] [E_TRUNG_SO_HIEU] thư viện: văn bản không còn, nạp trùng số hiệu', async () => {
  const thuVien = TaoUngDung().Lay('dichVuThuVien');
  const khongCo = await thuVien.XoaVanBan({ vanBanId: 'VB-AAAAAAAA' });
  assert.equal(khongCo.loi.ma, 'E_KHONG_TIM_THAY');
  KiemThongDiep(khongCo.loi);
  const thongTin = { soHieu: '12/2026/NĐ-CP', trichYeu: 'Quy định thử nghiệm', loai: 'Nghị định' };
  assert.equal((await thuVien.ThemVanBan({ thongTin })).ok, true);
  const trung = await thuVien.ThemVanBan({ thongTin });
  assert.equal(trung.loi.ma, 'E_TRUNG_SO_HIEU');
  KiemThongDiep(trung.loi);
});

test('[E_KHONG_TIM_THAY_NEO] [E_CHONG_LAN] áp sửa đổi theo dõi: neo không khớp, hai sửa chồng nhau', async () => {
  const tl = await TaiLieuDocx.Mo(new Uint8Array(await readFile(TEP_CA_01)));
  const goc = tl.TrichVanBan().map((d) => d.text);
  const i = goc.findIndex((t) => t.length > 40);
  const doan = goc[i];
  const nhatKy = { goc, moTa: new Map(), loi: [] };
  const kq = new TrinhSuaDoiTheoDoi({ tacGia: 'Thử', ngay: '2026-12-09T00:00:00Z' }).ApDung(tl, [
    { id: 'S1', doan: i, cu: doan.slice(0, 12), moi: 'X' },
    { id: 'S2', doan: i, cu: doan.slice(5, 20), moi: 'Y' },
    { id: 'S3', doan: i, cu: 'chuỗi không có trong đoạn', moi: 'Z' },
  ], nhatKy);
  assert.deepEqual(kq.cacMaLoi.map((m) => `${m.id}:${m.ma}`).sort(), ['S2:E_CHONG_LAN', 'S3:E_KHONG_TIM_THAY_NEO']);
  assert.deepEqual(kq.cacMaDaApDung, ['S1'], 'giữ sửa đầu tiên, bỏ sửa chồng lấn');
});

test('[E_XUAT_TEP] tạo tệp .docx lỗi trả mã E_XUAT_TEP, không lộ lỗi gốc', async () => {
  await assert.rejects(TrinhTaoDuThao.Tao({ tenLoaiInHoa: 'KẾ HOẠCH', kyHieuLoai: 'KH', trichYeu: 'x', cacDoan: null }, null, { homNay: new Date() }),
    (e) => { KiemThongDiep(e); return e.ma === 'E_XUAT_TEP'; });
});

test('[E_NGUOI_DUNG_TU_CHOI_TAI] người dùng huỷ lưu tệp', async () => {
  const tx = new TaiXuong({ save: async () => ({ status: 'cancelled' }) });
  await assert.rejects(tx.LuuTep('a.txt', 'abc', 'text/plain'), (e) => { KiemThongDiep(e); return e.ma === 'E_NGUOI_DUNG_TU_CHOI_TAI'; });
});

test('[E_MAT_KET_NOI_DU_LIEU] [E_HET_DUNG_LUONG] kho claude.ai không phản hồi, hết dung lượng; lỗi đi qua tầng Dịch vụ', async () => {
  const Db = (loi) => ({ collection: () => ({ doc: () => ({ get: async () => { throw loi; }, set: async () => { throw loi; } }) }) });
  await assert.rejects(new KhoDuLieuClaudeAi(Db(Object.assign(new Error('x'), { code: 'unavailable' })), 'u1').Doc('phien', 'a'), (e) => { KiemThongDiep(e); return e.ma === 'E_MAT_KET_NOI_DU_LIEU'; });
  await assert.rejects(new KhoDuLieuClaudeAi(Db(Object.assign(new Error('x'), { code: 'quota_exceeded' })), 'u1').Ghi('phien', 'a', {}), (e) => { KiemThongDiep(e); return e.ma === 'E_HET_DUNG_LUONG'; });

  class KhoDay extends KhoDuLieuGia {
    async Ghi() { throw new LoiUngDung('E_HET_DUNG_LUONG', 'Bộ nhớ trình duyệt đã đầy. Hãy xoá bớt phiên cũ.'); }
  }
  const ph = await TaoUngDung({ khoDuLieu: new KhoDay() }).Lay('dichVuRaSoat').TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'RaNhanh' });
  assert.equal(ph.loi.ma, 'E_HET_DUNG_LUONG');
  assert.equal(ph.loi.coTheThuLai, true);
});

test('[E_SAI_MA_GOI] [E_THIEU_NGUON] dán kết quả của gói khác; kết luận pháp lý không có nguồn hợp lệ', async () => {
  const boChua = TaoUngDung();
  const raSoat = boChua.Lay('dichVuRaSoat');
  const troLy = boChua.Lay('dichVuTroLy');
  const { phienId } = (await raSoat.TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'DayDu' })).duLieu;
  await raSoat.ChayTatCa({ phienId });
  await troLy.XacNhanPhamVi({ phienId, khongPhaiVanBanMat: true });
  const cacGoi = (await troLy.TaoGoiLenh({ phienId })).duLieu;
  const sai = await troLy.NhapKetQua({ phienId, vanBanDan: '```json\n{"maGoi":"G-ZZZZZZZZ","phan":"1/1","ketQua":{"de_xuat":[]}}\n```' });
  assert.equal(sai.loi.ma, 'E_SAI_MA_GOI');
  KiemThongDiep(sai.loi);

  const goi = cacGoi.find((g) => g.cacKhoa.includes('de_xuat'));
  const ketQua = Object.fromEntries(goi.cacKhoa.map((k) => [k, []]));
  ketQua.de_xuat = [{ doan: null, nhom: 'Pháp lý', muc_do: 'Trái quy định', van_de: 'Căn cứ đã hết hiệu lực', de_xuat: 'Thay căn cứ', nguon: 'https://trang-khong-chinh-thong.example/vb' }];
  const nhap = await troLy.NhapKetQua({ phienId, vanBanDan: `\`\`\`json\n${JSON.stringify({ maGoi: goi.maGoi, phan: `${goi.phan.so}/${goi.phan.tong}`, ketQua })}\n\`\`\`` });
  assert.equal(nhap.ok, true, JSON.stringify(nhap.loi));
  assert.ok(nhap.duLieu.canhBao.some((c) => /nguồn/iu.test(c)), 'có cảnh báo thiếu nguồn');
  const kq = await raSoat.LayKetQua({ phienId });
  const muc = kq.duLieu.muc.find((m) => m.nguonGoc === 'AI' && m.duLieu.nhom === 'Pháp lý');
  assert.equal(muc.duLieu.muc_do, 'Cần xác minh');
});

test('[E_KHONG_SAO_CHEP_DUOC] trình duyệt chặn ghi bộ nhớ tạm', async () => {
  const cu = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText: async () => { throw new Error('NotAllowedError'); } } }, configurable: true });
  try {
    await assert.rejects(new BoNhoTam().GhiChu('abc'), (e) => { KiemThongDiep(e); return e.ma === 'E_KHONG_SAO_CHEP_DUOC'; });
  } finally {
    if (cu) Object.defineProperty(globalThis, 'navigator', cu);
  }
});

test('[E_THIEU_MOC_LUY_KE] tổng hợp thiếu báo cáo kỳ trước là cảnh báo, mức tin cậy tối đa "Khá chắc"', async () => {
  const day = JSON.parse(await readFile(SO_LIEU_CA_02, 'utf8'));
  assert.deepEqual(new BoTongHopSoLieu({ soLe: 2 }).TongHop(day).cacMaLoi, []);
  const moc = new Set(day.nguon.filter((n) => n.la_moc).map((n) => n.id));
  const thieu = { ...day, nguon: day.nguon.filter((n) => !moc.has(n.id)), gia_tri: day.gia_tri.filter((g) => !moc.has(g.nguon)) };
  const th = new BoTongHopSoLieu({ soLe: 2 }).TongHop(thieu);
  assert.deepEqual(th.cacMaLoi, [{ ma: 'E_THIEU_MOC_LUY_KE' }]);
  const dongChay = new Set(day.chi_tieu.filter((c) => c.loai === 'dong_chay').map((c) => c.ma));
  assert.ok(th.tong_hop_so_lieu.chi_tieu.filter((c) => dongChay.has(c.ma)).every((c) => c.muc !== 'Chắc chắn'), 'chỉ tiêu dòng chảy không đạt "Chắc chắn" khi thiếu mốc');
});

test('[E_KHONG_XAC_DINH] lỗi chưa lường trước được bọc lại, không lộ chữ kỹ thuật', async () => {
  class KhoHong extends KhoDuLieuGia {
    async Doc() { throw new TypeError("Cannot read properties of undefined (reading 'x')"); }
  }
  const ph = await TaoUngDung({ khoDuLieu: new KhoHong() }).Lay('dichVuRaSoat').LayKetQua({ phienId: 'P-AAAAAAAAAAAA' });
  assert.equal(ph.loi.ma, 'E_KHONG_XAC_DINH');
  KiemThongDiep(ph.loi);
  assert.doesNotMatch(JSON.stringify(ph.loi), /Cannot read properties/u);
});

test('AC-10 bảng đối chiếu: mọi mã trong 28 mã có ca [mã] trong kiem-thu/ và trạng thái giao diện', async () => {
  const cacMa = Object.keys(LoiUngDung.CAC_MA);
  assert.equal(cacMa.length, 28);
  const goc = new URL('../', import.meta.url);
  const cacTep = (await readdir(goc, { recursive: true })).filter((t) => /\.(test|spec)\.js$/u.test(t));
  const coCa = new Set();
  for (const t of cacTep) {
    const noiDung = await readFile(new URL(t.replaceAll('\\', '/'), goc), 'utf8');
    for (const m of noiDung.matchAll(/test\(\s*['`"]((?:\[E_[A-Z_]+\]\s*)+)/gu)) for (const ma of m[1].match(/E_[A-Z_]+/gu)) coCa.add(ma);
  }
  const thieu = cacMa.filter((ma) => !coCa.has(ma));
  assert.deepEqual(thieu, [], `mã chưa có ca kiểm thử: ${thieu.join(', ')}`);

  // Mã có trạng thái giao diện riêng (thiết kế 4.5) phải được giao diện xử lý; các mã còn lại hiện thông báo theo thongDiep
  const giaoDien = [];
  for (const t of (await readdir(new URL('../../giao-dien/', import.meta.url), { recursive: true })).filter((x) => x.endsWith('.js'))) {
    giaoDien.push(await readFile(new URL(`../../giao-dien/${t.replaceAll('\\', '/')}`, import.meta.url), 'utf8'));
  }
  const chu = giaoDien.join('\n');
  for (const ma of ['E_MAT_KET_NOI_DU_LIEU', 'E_HET_DUNG_LUONG', 'E_KHONG_TIM_THAY_PHIEN', 'E_VAN_BAN_MAT', 'E_VAN_BAN_DANG', 'E_KHONG_SAO_CHEP_DUOC', 'E_KHONG_XAC_DINH', 'E_XUAT_TEP']) {
    assert.ok(chu.includes(ma), `giao diện chưa có trạng thái riêng cho ${ma}`);
  }
  assert.match(chu, /VeChuaDangNhap/u, 'màn chào khi chưa đăng nhập (E_CHUA_DANG_NHAP)');
});

test('[L-005] dán câu trả lời sai: thông điệp không dùng thuật ngữ kỹ thuật (JSON, lược đồ, mã băm)', () => {
  for (const chu of ['AI trả lời bằng chữ thường, không có khối kết quả.', '```json\n{"maGoi":"G-AAAAAAAA","phan":"1/1"}\n```']) {
    assert.throws(() => {
      const { duLieu } = TrinhPhanTichKetQuaAI.TachKhoiJson(chu);
      TrinhPhanTichKetQuaAI.KiemTraLuocDo(duLieu, { cacKhoa: ['de_xuat'] });
    }, (e) => { KiemThongDiep(e); return e.ma === 'E_KET_QUA_SAI_DINH_DANG'; });
  }
});
