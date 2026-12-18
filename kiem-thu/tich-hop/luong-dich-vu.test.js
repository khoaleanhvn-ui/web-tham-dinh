import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { UngDung } from '../../loi/UngDung.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { DongHoGia } from '../gia/DongHoGia.js';
import { BoSinhMaGia } from '../gia/BoSinhMaGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';
import { NutXml } from '../../van-ban/NutXml.js';
import { TroLyClaudeTrenClaudeAi } from '../../tro-ly/TroLyClaudeTrenClaudeAi.js';
import { TrinhPhanTichKetQuaAI } from '../../tro-ly/TrinhPhanTichKetQuaAI.js';

const TEP_CA_01 = new URL('../doi-chung/ca-01-to-trinh/dau-vao.docx', import.meta.url);

/** Dựng ứng dụng với bản giả. */
function TaoUngDung(moiTruong = 'DocLap', sample = null) {
  const taiXuong = new TaiXuongGia();
  const boChua = UngDung.TaoBoChua({
    moiTruong, khoDuLieu: new KhoDuLieuGia({ luuBanGoc: moiTruong === 'DocLap' }), dongHo: new DongHoGia(), boSinhMa: new BoSinhMaGia(), taiXuong, sample,
  });
  return { boChua, taiXuong, raSoat: boChua.Lay('dichVuRaSoat'), troLy: boChua.Lay('dichVuTroLy') };
}

/** Câu trả lời giả cho một phần gói: AI thêm 1 đề xuất ở phần cuối. */
function TraLoiGia(goi, { themDeXuat = true } = {}) {
  const ketQua = {};
  for (const k of goi.cacKhoa) ketQua[k] = [];
  if (themDeXuat && goi.cacKhoa.includes('de_xuat') && goi.phan.so === goi.phan.tong) {
    ketQua.de_xuat.push({ doan: null, nhom: 'Nội dung', muc_do: 'Góp ý', van_de: 'Thiếu phân công cụ thể', de_xuat: 'Bổ sung đơn vị chủ trì' });
  }
  return `Đây là kết quả:\n\`\`\`json\n${JSON.stringify({ maGoi: goi.maGoi, phan: `${goi.phan.so}/${goi.phan.tong}`, ketQua })}\n\`\`\``;
}

test('luồng U1 qua tầng Dịch vụ: tạo phiên → chạy bước → gói AI → dán kết quả → xuất tệp', async () => {
  const { raSoat, troLy, taiXuong } = TaoUngDung();
  const nhi = new Uint8Array(await readFile(TEP_CA_01));
  const tao = await raSoat.TaoPhien({ tep: nhi, tenTep: 'du-thao.docx', cheDo: 'DayDu' });
  assert.equal(tao.ok, true, JSON.stringify(tao.loi));
  const { phienId } = tao.duLieu;

  const chay = await raSoat.ChayTatCa({ phienId });
  assert.equal(chay.ok, true, JSON.stringify(chay.loi));
  const kq1 = await raSoat.LayKetQua({ phienId });
  assert.equal(kq1.duLieu.trangThaiBuoc.TiepNhan, 'DaXong');
  assert.equal(kq1.duLieu.trangThaiBuoc.TheThuc, 'DaXong');
  assert.equal(kq1.duLieu.trangThaiBuoc.NoiDung, 'ChoAI');
  assert.ok(kq1.duLieu.muc.filter((m) => m.nguonGoc === 'May').length > 0);
  // [QĐ-49] bước Thể thức sinh mục tự căn chỉnh (đã chấp nhận, không cần AI)
  const canChinh = kq1.duLieu.muc.filter((m) => m.buoc === 'TheThuc' && m.duLieu.dinhDang);
  assert.deepEqual(canChinh.map((m) => m.duLieu.dinhDang).sort(), ['canDeu', 'thutDauDong']);
  assert.ok(canChinh.every((m) => m.loai === 'sua_doi' && m.trangThai === 'DaChapNhan' && m.duLieu.doan === null));

  const chuaXacNhan = await troLy.TaoGoiLenh({ phienId });
  assert.equal(chuaXacNhan.loi.ma, 'E_CHUA_XAC_NHAN_PHAM_VI');
  assert.equal((await troLy.XacNhanPhamVi({ phienId, khongPhaiVanBanMat: true })).ok, true);

  const uoc = await troLy.UocLuongGoi({ phienId });
  assert.equal(uoc.ok, true, JSON.stringify(uoc.loi));
  const goi = await troLy.TaoGoiLenh({ phienId });
  assert.equal(goi.ok, true, JSON.stringify(goi.loi));
  assert.equal(goi.duLieu.length, uoc.duLieu.soGoi);
  assert.match(goi.duLieu[0].noiDung, /^\[GÓI G-[A-Z2-7]{8} · phần 1\//u);
  const goiLai = await troLy.TaoGoiLenh({ phienId });
  assert.equal(goiLai.duLieu[0].maGoi, goi.duLieu[0].maGoi, 'tạo lại khi chưa đổi gì dùng lại gói đang chờ');

  const saiMa = await troLy.NhapKetQua({ phienId, vanBanDan: '```json\n{"maGoi":"G-ZZZZZZZZ","phan":"1/1","ketQua":{}}\n```' });
  assert.equal(saiMa.loi.ma, 'E_SAI_MA_GOI');
  const lanMan = await troLy.NhapKetQua({ phienId, vanBanDan: 'Tôi không chắc lắm.' });
  assert.equal(lanMan.loi.ma, 'E_KET_QUA_SAI_DINH_DANG');

  for (const g of goi.duLieu) {
    const nhan = await troLy.NhapKetQua({ phienId, vanBanDan: TraLoiGia(g) });
    assert.equal(nhan.ok, true, JSON.stringify(nhan.loi));
  }
  const kq2 = await raSoat.LayKetQua({ phienId });
  for (const b of ['LamSach', 'SoLieu', 'NoiDung', 'PhapLy']) assert.equal(kq2.duLieu.trangThaiBuoc[b], 'DaXong', b);
  const mucAI = kq2.duLieu.muc.filter((m) => m.nguonGoc === 'AI');
  assert.equal(mucAI.length, 1);
  assert.equal(mucAI[0].trangThai, 'ChoDuyet');

  const dup = await troLy.NhapKetQua({ phienId, vanBanDan: TraLoiGia(goi.duLieu[0]) });
  assert.equal(dup.loi.ma, 'E_SAI_MA_GOI', 'phần đã nhận không nhận lần hai');

  const hl = await raSoat.CapNhatHangLoat({ phienId, boLoc: { nguonGoc: 'AI' }, hanhDong: 'ChapNhan' });
  assert.equal(hl.duLieu.soMucDaCapNhat, 1);

  const banSua = await raSoat.XuatTep({ phienId, loai: 'BanSua' });
  assert.equal(banSua.ok, true, JSON.stringify(banSua.loi));
  assert.equal(banSua.duLieu.tenTep, 'du-thao_ban-sua.docx');
  const taiLieu = await TaiLieuDocx.Mo(taiXuong.LayTep('du-thao_ban-sua.docx').nhiPhan);
  assert.ok(taiLieu.TrichVanBan().length > 28);
  assert.ok(NutXml.HauDue(taiLieu.LayThan(), 'pPrChange').length >= 9, '[QĐ-49] căn chỉnh thể thức ghi có theo dõi');

  const phieu = await raSoat.XuatTep({ phienId, loai: 'PhieuTrinh' });
  assert.equal(phieu.ok, true, JSON.stringify(phieu.loi));
  const kq3 = await raSoat.LayKetQua({ phienId });
  assert.equal(kq3.duLieu.trangThaiBuoc.XuatTep, 'DaXong');

  const ds = await raSoat.DanhSachPhien({});
  assert.equal(ds.duLieu.tongSo, 1);
  const xuat = await raSoat.XuatPhien({ phienId });
  assert.equal(xuat.ok, true);
  const tepPhien = taiXuong.cacTep.find((t) => t.tenTep.endsWith('.phien-ra-soat.json'));
  assert.equal(new TextDecoder().decode(tepPhien.nhiPhan).includes('bangThay'), false, 'không xuất bảng che dữ liệu cá nhân');
  assert.equal((await raSoat.XoaPhien({ phienId })).ok, true);
  const nhapLai = await raSoat.NhapPhien({ tep: tepPhien.nhiPhan });
  assert.equal(nhapLai.ok, true, JSON.stringify(nhapLai.loi));
  assert.equal(nhapLai.duLieu.phienId, phienId);
});

test('[E_DAU_VAO] yêu cầu sai hợp đồng bị chặn ở DichVuCoSo', async () => {
  const { raSoat } = TaoUngDung();
  const p = await raSoat.ChayBuoc({ phienId: 'P-SAI', buoc: 'TiepNhan' });
  assert.equal(p.ok, false);
  assert.equal(p.loi.ma, 'E_DAU_VAO');
  const thua = await raSoat.TaoPhien({ tep: new Uint8Array(1), cheDo: 'DayDu', laGi: 1 });
  assert.equal(thua.loi.ma, 'E_DAU_VAO');
});

test('[E_DINH_DANG_TEP] [E_KHONG_TIM_THAY_PHIEN] [E_SAI_THU_TU_BUOC]', async () => {
  const { raSoat } = TaoUngDung();
  assert.equal((await raSoat.TaoPhien({ tep: new Uint8Array(5), tenTep: 'a.doc', cheDo: 'RaNhanh' })).loi.ma, 'E_DINH_DANG_TEP');
  assert.equal((await raSoat.TaoPhien({ tep: new Uint8Array(5), tenTep: 'a.docx', cheDo: 'RaNhanh' })).loi.ma, 'E_DINH_DANG_TEP');
  assert.equal((await raSoat.LayKetQua({ phienId: 'P-AAAAAAAAAAAA' })).loi.ma, 'E_KHONG_TIM_THAY_PHIEN');
  const tao = await raSoat.TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'RaNhanh' });
  const sai = await raSoat.ChayBuoc({ phienId: tao.duLieu.phienId, buoc: 'PhapLy' });
  assert.equal(sai.loi.ma, 'E_SAI_THU_TU_BUOC');
});

test('Rà nhanh: không có phần AI, bước Nội dung bỏ qua, xuất được ngay', async () => {
  const { raSoat } = TaoUngDung();
  const tao = await raSoat.TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'RaNhanh' });
  const { phienId } = tao.duLieu;
  await raSoat.ChayTatCa({ phienId });
  const kq = await raSoat.LayKetQua({ phienId });
  assert.equal(kq.duLieu.trangThaiBuoc.NoiDung, 'BoQua');
  for (const b of ['LamSach', 'SoLieu', 'TheThuc', 'PhapLy']) assert.equal(kq.duLieu.trangThaiBuoc[b], 'DaXong', b);
  assert.equal((await raSoat.XuatTep({ phienId, loai: 'BanSua' })).ok, true);
});

test('bản claude.ai không lưu bản gốc: xuất khi trang mở lại cần chọn lại tệp, sai tệp → E_DAU_VAO', async () => {
  const { boChua, raSoat } = TaoUngDung('ClaudeAi');
  const nhi = new Uint8Array(await readFile(TEP_CA_01));
  const { phienId } = (await raSoat.TaoPhien({ tep: nhi, tenTep: 'du-thao.docx', cheDo: 'RaNhanh' })).duLieu;
  await raSoat.ChayTatCa({ phienId });
  raSoat.nhiPhanTam.clear();
  const thieu = await raSoat.XuatTep({ phienId, loai: 'BanSua' });
  assert.equal(thieu.loi.ma, 'E_DAU_VAO');
  assert.equal(thieu.loi.chiTiet.canTepGoc, true);
  const sai = await raSoat.XuatTep({ phienId, loai: 'BanSua', tep: new Uint8Array([1, 2, 3]) });
  assert.equal(sai.loi.ma, 'E_DAU_VAO');
  assert.equal((await raSoat.XuatTep({ phienId, loai: 'BanSua', tep: nhi })).ok, true);
  assert.equal(boChua.Lay('loaiKho'), 'ClaudeAi');
});

test('Claude trực tiếp (giả lập sample): gửi từng phần, nhận kết quả vào phiên', async () => {
  const sample = async (noiDung) => {
    const m = /^\[GÓI (G-[A-Z2-7]{8}) · phần (\d+)\/(\d+)\]/u.exec(noiDung);
    const coDeXuat = noiDung.includes('"de_xuat"');
    const coPhepTinh = noiDung.includes('"phep_tinh"');
    const coSuaDoi = noiDung.includes('"sua_doi"');
    const cacKhoa = [coSuaDoi && 'sua_doi', coDeXuat && 'de_xuat', coPhepTinh && 'phep_tinh'].filter(Boolean);
    return { text: TraLoiGia({ maGoi: m[1], phan: { so: Number(m[2]), tong: Number(m[3]) }, cacKhoa }, { themDeXuat: false }), truncated: false };
  };
  const { raSoat, troLy } = TaoUngDung('ClaudeAi', sample);
  const ds = await troLy.DanhSachTroLy({});
  assert.equal(ds.duLieu[0].ma, 'claude-truc-tiep');
  assert.equal(ds.duLieu[0].sanSang, true);
  const { phienId } = (await raSoat.TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'DayDu' })).duLieu;
  await raSoat.ChayTatCa({ phienId });
  await troLy.XacNhanPhamVi({ phienId, khongPhaiVanBanMat: true });
  const kq = await troLy.HoiTrucTiep({ phienId });
  assert.equal(kq.ok, true, JSON.stringify(kq.loi));
  const tt = (await raSoat.LayKetQua({ phienId })).duLieu.trangThaiBuoc;
  for (const b of ['LamSach', 'SoLieu', 'NoiDung', 'PhapLy']) assert.equal(tt[b], 'DaXong', b);
});

test('[E_GIOI_HAN_CLAUDE] [E_CLAUDE_TU_CHOI] [E_TRO_LY_KHONG_KHA_DUNG] trợ lý Claude trực tiếp', async () => {
  let soLan = 0;
  const gioiHan = new TroLyClaudeTrenClaudeAi(async () => { soLan += 1; throw Object.assign(new Error('x'), { code: 'rate_limited' }); }, { choMs: async () => {} });
  await assert.rejects(gioiHan.HoiTrucTiep({ noiDung: 'a' }), { ma: 'E_GIOI_HAN_CLAUDE' });
  assert.equal(soLan, 3, 'thử lại tối đa 2 lần');
  const tuChoi = new TroLyClaudeTrenClaudeAi(async () => { throw Object.assign(new Error('x'), { code: 'not_granted' }); });
  await assert.rejects(tuChoi.HoiTrucTiep({ noiDung: 'a' }), { ma: 'E_CLAUDE_TU_CHOI' });
  assert.equal((await tuChoi.KiemTraSanSang()).sanSang, false);
  await assert.rejects(new TroLyClaudeTrenClaudeAi(null).HoiTrucTiep({ noiDung: 'a' }), { ma: 'E_TRO_LY_KHONG_KHA_DUNG' });
  const { troLy } = TaoUngDung('DocLap');
  assert.equal((await troLy.ChonTroLy({ ma: 'claude-truc-tiep' })).loi.ma, 'E_TRO_LY_KHONG_KHA_DUNG');
});

test('[E_KET_QUA_SAI_DINH_DANG] đọc câu trả lời: ngoặc cong, JSON trần, thiếu trường', () => {
  const goi = [{ maGoi: 'G-AAAAAAAB', phan: { so: 1, tong: 1 }, trangThai: 'Cho', cacKhoa: ['de_xuat'] }];
  const tach = TrinhPhanTichKetQuaAI.TachKhoiJson('Kết quả: {“maGoi”: “G-AAAAAAAB”, “phan”: “1/1”, “ketQua”: {“de_xuat”: []}}');
  assert.equal(tach.daSuaNgoacCong, true);
  assert.equal(TrinhPhanTichKetQuaAI.KiemTraMaGoi(tach.duLieu, goi), goi[0]);
  const { ketQua, cacLoi } = TrinhPhanTichKetQuaAI.KiemTraLuocDo({ ketQua: { de_xuat: [{ doan: 3, nhom: 'X', muc_do: 'Rất nặng', van_de: 'a', de_xuat: 'b', neo: 'c' }, { nhom: 'X' }] } }, goi[0]);
  assert.equal(ketQua.de_xuat.length, 0);
  assert.equal(cacLoi.length, 2);
  assert.throws(() => TrinhPhanTichKetQuaAI.TachKhoiJson(''), { ma: 'E_KET_QUA_SAI_DINH_DANG' });
});

test('luồng U2 tổng hợp số liệu: trích → lưu bảng nhãn → tổng hợp → gói AI lập bảng', async () => {
  const { boChua, troLy } = TaoUngDung();
  const tongHop = boChua.Lay('dichVuTongHop');
  const THU_MUC = new URL('../doi-chung/ca-02-tong-hop/', import.meta.url);
  const tepNguon = [];
  for (const ten of ['BC-tuan-1.docx', 'BC-tuan-2.docx', 'BC-tuan-3.docx', 'BC-tuan-4.docx']) {
    tepNguon.push({ tenTep: ten, duLieu: new Uint8Array(await readFile(new URL(`nguon/${ten}`, THU_MUC))) });
  }
  const trich = await tongHop.TrichSoLieu({
    tepNguon,
    tepMoc: { tenTep: 'BC-thang-10.docx', duLieu: new Uint8Array(await readFile(new URL('nguon/BC-thang-10.docx', THU_MUC))) },
    tepMau: { tenTep: 'mau.docx', duLieu: new Uint8Array(await readFile(new URL('mau.docx', THU_MUC))) },
  });
  assert.equal(trich.ok, true, JSON.stringify(trich.loi));
  assert.ok(trich.duLieu.ungVienSo.length > 0);
  assert.ok(trich.duLieu.choTrong.length > 0);
  const { phienTongHopId } = trich.duLieu;

  const goi = await troLy.TaoGoiLenh({ phienTongHopId });
  assert.equal(goi.ok, true, JSON.stringify(goi.loi));
  assert.deepEqual(goi.duLieu[0].cacKhoa, ['so_lieu']);

  const soLieu = JSON.parse(await readFile(new URL('so-lieu.json', THU_MUC), 'utf8'));
  const luu = await tongHop.LuuBangNhan({ phienTongHopId, soLieu });
  assert.equal(luu.ok, true, JSON.stringify(luu.loi));
  const th = await tongHop.TongHop({ phienTongHopId });
  assert.equal(th.ok, true, JSON.stringify(th.loi));
  const mongDoi = (await readFile(new URL('mong-doi_tong-hop_in-ra.txt', THU_MUC), 'utf8')).replace(/\r\n/gu, '\n').split('\nĐã gộp vào')[0].trim();
  assert.equal(th.duLieu.banIn.trim(), mongDoi);
});

test('tổng hợp: xuất mẫu đã điền số và bảng .xlsx; văn bản thử mở được', async () => {
  const { boChua, raSoat, taiXuong } = TaoUngDung();
  const tongHop = boChua.Lay('dichVuTongHop');
  const THU_MUC = new URL('../doi-chung/ca-02-tong-hop/', import.meta.url);
  const tepNguon = [{ tenTep: 'BC-tuan-1.docx', duLieu: new Uint8Array(await readFile(new URL('nguon/BC-tuan-1.docx', THU_MUC))) }];
  const trich = await tongHop.TrichSoLieu({ tepNguon, tepMau: { tenTep: 'mau.docx', duLieu: new Uint8Array(await readFile(new URL('mau.docx', THU_MUC))) } });
  const { phienTongHopId } = trich.duLieu;
  await tongHop.LuuBangNhan({ phienTongHopId, soLieu: JSON.parse(await readFile(new URL('so-lieu.json', THU_MUC), 'utf8')) });
  await tongHop.TongHop({ phienTongHopId });
  const mau = await tongHop.XuatTep({ phienTongHopId, loai: 'MauDaDien' });
  assert.equal(mau.ok, true, JSON.stringify(mau.loi));
  assert.equal(mau.duLieu.tenTep, 'mau_da-dien-so.docx');
  assert.ok(mau.duLieu.baoCao.soSua > 0);
  const bang = await tongHop.XuatTep({ phienTongHopId, loai: 'BangTongHop' });
  assert.equal(bang.ok, true, JSON.stringify(bang.loi));
  assert.ok(taiXuong.LayTep('Bang-tong-hop-so-lieu.xlsx'));
  const thu = await raSoat.TaoPhienThu({ cheDo: 'RaNhanh' });
  assert.equal(thu.ok, true, JSON.stringify(thu.loi));
  assert.equal(thu.duLieu.tenTep, 'To-trinh-thu.docx');
});
