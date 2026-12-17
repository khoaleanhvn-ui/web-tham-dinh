// QĐ-46: tuỳ chỉnh giao diện của người quản trị – làm sạch, gộp lớp, tương phản, quyền, kho chung, xuất tệp.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { UngDung } from '../../loi/UngDung.js';
import { KhoTinh } from '../../cong/KhoTinh.js';
import { KhoGiaoDien } from '../../nghiep-vu/kho/KhoGiaoDien.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';
import { TrinhKiemTraHopDong } from '../../dich-vu/TrinhKiemTraHopDong.js';

function TaoDichVu({ laQuanTri = true, chung = null } = {}) {
  const taiXuong = new TaiXuongGia();
  const boChua = UngDung.TaoBoChua({
    moiTruong: 'DocLap', khoDuLieu: new KhoDuLieuGia(), taiXuong,
    nguoiDung: { LaQuanTri: async () => laQuanTri, LayId: async () => 'nguoi-thu' },
    khoTinh: new KhoTinh(async (duongDan) => (duongDan === 'giao-dien/tuy-chinh.json' ? chung : null)),
  });
  return { dv: boChua.Lay('dichVuCauHinh'), taiXuong };
}

test('QĐ-46: mặc định – chữ lấy từ danh mục, màu mặc định đạt tương phản', async () => {
  const { dv } = TaoDichVu();
  const ph = await dv.LayGiaoDien({});
  assert.equal(ph.ok, true);
  const { apDung, danhMuc, tuongPhan } = ph.duLieu;
  assert.deepEqual(apDung.chu, {});
  assert.equal(apDung.coChu, 16);
  const khoa = danhMuc.flatMap((n) => n.cacChu.map((c) => c.khoa));
  assert.equal(new Set(khoa).size, khoa.length, 'khoá chữ không trùng');
  for (const k of ['tenPhanMem', 'trangChuTieuDe', 'nutThuMau', 'nutChonTep', 'viecRaSoatTen']) assert.ok(khoa.includes(k), k);
  assert.equal(KhoGiaoDien.ChuMacDinh().get('nutThuMau'), 'Thử với văn bản mẫu');
  assert.ok(tuongPhan.every((c) => c.dat));
});

test('QĐ-46: làm sạch – bỏ khoá lạ, chữ trùng mặc định, màu sai dạng, phông ngoài danh sách', () => {
  const sach = KhoGiaoDien.LamSach({
    chu: { tenPhanMem: '  Trợ lý văn phòng\n số  ', khoaLa: 'x', nutThuMau: 'Thử với văn bản mẫu', trangChuNhan: '   ' },
    mau: { nhan: '#0B5CAD', nen: 'red', chu: 'url(x)' },
    phongChu: 'Comic Sans', phongTieuDe: 'Tinos', coChu: 30, canLeTieuDe: 'giua', hinhNen: false,
  });
  assert.deepEqual(sach.chu, { tenPhanMem: 'Trợ lý văn phòng  số' });
  assert.deepEqual(sach.mau, { nhan: '#0b5cad' });
  assert.equal(sach.phongChu, undefined);
  assert.equal(sach.phongTieuDe, 'Tinos');
  assert.equal(sach.coChu, undefined);
  assert.equal(sach.canLeTieuDe, 'giua');
  assert.equal(sach.hinhNen, false);
});

test('QĐ-46: lưu, áp, đặt lại; kho chung nằm dưới bản đã lưu', async () => {
  const { dv } = TaoDichVu({ chung: { chu: { tenPhanMem: 'Tên của kho chung' }, mau: { nhan: '#0f6b4f' } } });
  let gd = (await dv.LayGiaoDien({})).duLieu;
  assert.equal(gd.apDung.chu.tenPhanMem, 'Tên của kho chung');
  assert.equal(gd.apDung.mau.nhan, '#0f6b4f');
  const luu = await dv.LuuGiaoDien({ giaoDien: { chu: { nutThuMau: 'Dùng thử ngay' }, mau: { nhan: '#0b5cad' }, coChu: 18 } });
  assert.equal(luu.ok, true);
  gd = (await dv.LayGiaoDien({})).duLieu;
  assert.equal(gd.apDung.chu.tenPhanMem, 'Tên của kho chung');
  assert.equal(gd.apDung.chu.nutThuMau, 'Dùng thử ngay');
  assert.equal(gd.apDung.mau.nhan, '#0b5cad');
  assert.equal(gd.apDung.coChu, 18);
  const datLai = await dv.DatLaiGiaoDien({});
  assert.equal(datLai.ok, true);
  assert.equal(datLai.duLieu.mau.nhan, '#0f6b4f');
  assert.equal(datLai.duLieu.chu.nutThuMau, undefined);
});

test('QĐ-46: màu thiếu tương phản → E_DAU_VAO, không lưu', async () => {
  const { dv } = TaoDichVu();
  const ph = await dv.LuuGiaoDien({ giaoDien: { mau: { nhan: '#ffd84d' } } });
  assert.equal(ph.ok, false);
  assert.equal(ph.loi.ma, 'E_DAU_VAO');
  assert.ok(ph.loi.chiTiet.cacLoi.some((l) => l.includes('nút màu nhấn')));
  assert.equal((await dv.LayGiaoDien({})).duLieu.daLuu, null);
});

test('QĐ-46: sai hợp đồng (cỡ chữ ngoài 14–20, trường lạ) → E_DAU_VAO', async () => {
  const { dv } = TaoDichVu();
  assert.equal((await dv.LuuGiaoDien({ giaoDien: { coChu: 40 } })).loi.ma, 'E_DAU_VAO');
  assert.equal((await dv.LuuGiaoDien({ giaoDien: { maNhung: '<script>' } })).loi.ma, 'E_DAU_VAO');
});

test('QĐ-46: người không phải quản trị không lưu, không đặt lại được', async () => {
  const { dv } = TaoDichVu({ laQuanTri: false });
  assert.equal((await dv.LuuGiaoDien({ giaoDien: { coChu: 17 } })).loi.ma, 'E_KHONG_CO_QUYEN');
  assert.equal((await dv.DatLaiGiaoDien({})).loi.ma, 'E_KHONG_CO_QUYEN');
  assert.equal((await dv.LayGiaoDien({})).ok, true);
});

test('QĐ-46: xuất cho kho chung – tệp tuy-chinh.json đúng lược đồ GiaoDienTuyChinh', async () => {
  const { dv, taiXuong } = TaoDichVu();
  await dv.LuuGiaoDien({ giaoDien: { chu: { tenPhanMem: 'Trợ lý văn bản' }, canLeTieuDe: 'giua' } });
  assert.equal((await dv.XuatGiaoDien({})).ok, true);
  const tep = JSON.parse(new TextDecoder().decode(taiXuong.LayTep('tuy-chinh.json').nhiPhan));
  assert.equal(tep.chu.tenPhanMem, 'Trợ lý văn bản');
  assert.equal(tep.canLeTieuDe, 'giua');
  assert.deepEqual(TrinhKiemTraHopDong.KiemDuLieu('GiaoDienTuyChinh', tep), []);
});

test('QĐ-46: bảng màu gợi ý ở màn Giao diện đều đạt tương phản', async () => {
  const ma = await readFile(new URL('../../giao-dien/man-hinh/ManHinhGiaoDien.js', import.meta.url), 'utf8');
  const cacBang = [...ma.matchAll(/\{ nhan: '(#[0-9a-f]{6})', dauTrang: '(#[0-9a-f]{6})', nen: '(#[0-9a-f]{6})', chu: '(#[0-9a-f]{6})' \}/gu)];
  assert.ok(cacBang.length >= 4);
  for (const [, nhan, dauTrang, nen, chu] of cacBang) {
    const khongDat = KhoGiaoDien.KiemTuongPhan({ nhan, dauTrang, nen, chu }).filter((c) => !c.dat);
    assert.deepEqual(khongDat, [], `${nhan} ${dauTrang} ${nen} ${chu}`);
  }
});
