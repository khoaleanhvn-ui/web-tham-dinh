// Đối chứng ca-03 (hộp văn bản, mc:AlternateContent) và ca-04 (dấu MẬT ở đầu trang) – AC-02, AC-03, AC-18.
// Kết quả mong đợi sinh bằng skill Python giai đoạn 1 (xem kiem-thu/doi-chung/README.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';
import { BoKiemTraTuDong } from '../../nghiep-vu/kiem-tra/BoKiemTraTuDong.js';
import { BoKiemTraSoLieu } from '../../nghiep-vu/so-lieu/BoKiemTraSoLieu.js';
import { BoNhanDienVanBan } from '../../nghiep-vu/kiem-tra/BoNhanDienVanBan.js';
import { UngDung } from '../../loi/UngDung.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { DongHoGia } from '../gia/DongHoGia.js';
import { BoSinhMaGia } from '../gia/BoSinhMaGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';

const cauHinh = JSON.parse(readFileSync(new URL('../../tham-chieu/skill-giai-doan-1/cau-hinh.json', import.meta.url), 'utf8'));

for (const ca of ['ca-03-hop-van-ban', 'ca-04-dau-mat-header']) {
  const thuMuc = new URL(`../doi-chung/${ca}/`, import.meta.url);
  const Doc = (ten) => JSON.parse(readFileSync(new URL(ten, thuMuc), 'utf8'));
  const MoDuThao = () => TaiLieuDocx.Mo(readFileSync(new URL('dau-vao.docx', thuMuc)));

  test(`${ca}: trích văn bản đánh số đoạn trùng trich_van_ban.py`, async () => {
    assert.deepEqual((await MoDuThao()).TrichVanBan(), Doc('mong-doi_trich-van-ban.json'));
  });

  test(`${ca}: kiểm tra tự động trùng kiem_tra_tu_dong.py (mọi khối)`, async () => {
    const kq = await new BoKiemTraTuDong(cauHinh).ChayTatCa(await MoDuThao());
    const mongDoi = Doc('mong-doi_kiem-tra-tu-dong.json');
    for (const khoa of Object.keys(mongDoi)) assert.deepEqual(kq[khoa], mongDoi[khoa], `khối ${khoa}`);
  });

  test(`${ca}: số liệu – bảng, bằng chữ trùng kiem_tra_so_lieu.py`, async () => {
    const taiLieu = await MoDuThao();
    const bo = new BoKiemTraSoLieu();
    assert.deepEqual(bo.KiemBang(taiLieu, 2), Doc('mong-doi_so-lieu-bang.json'));
    const doanText = taiLieu.LayDanhSachDoan().map((d) => [d.chiSo, d.LayChu()]);
    assert.deepEqual(bo.KiemBangChu(doanText), Doc('mong-doi_so-lieu-chu.json'));
  });
}

test('ca-03: đoạn trong hộp văn bản bị đếm hai lần (Choice và Fallback) như common.py', async () => {
  const doan = (await TaiLieuDocx.Mo(readFileSync(new URL('../doi-chung/ca-03-hop-van-ban/dau-vao.docx', import.meta.url)))).TrichVanBan();
  const ghiChu = doan.filter((d) => d.text === 'Ghi chú: số liệu tính đến ngày 30/11/2026.');
  assert.deepEqual(ghiChu.map((d) => d.doan), [9, 11]);
  assert.equal(doan.filter((d) => d.text.startsWith('Trong đó trực tuyến')).length, 2);
});

test('[AC-18] ca-04: dấu MẬT chỉ ở đầu trang – Python không thấy (canh_bao rỗng), bản web vẫn chặn trước khi tạo gói AI', async () => {
  const tep = readFileSync(new URL('../doi-chung/ca-04-dau-mat-header/dau-vao.docx', import.meta.url));
  assert.deepEqual(JSON.parse(readFileSync(new URL('../doi-chung/ca-04-dau-mat-header/mong-doi_kiem-tra-tu-dong.json', import.meta.url), 'utf8')).canh_bao, []);
  const taiLieu = await TaiLieuDocx.Mo(tep);
  const doanText = taiLieu.LayDanhSachDoan().map((d) => [d.chiSo, d.LayChu()]);
  const nd = new BoNhanDienVanBan().NhanDienDayDu(doanText, await taiLieu.LayDauChanTrang());
  assert.deepEqual([nd.laVanBanMat, nd.viTriMat, nd.canhBao], [true, 'đầu trang', []]);

  const nguoiDung = { LayId: async () => 'nguoi-a', LaQuanTri: async () => false };
  const boChua = UngDung.TaoBoChua({ moiTruong: 'DocLap', khoDuLieu: new KhoDuLieuGia({ luuBanGoc: true }), dongHo: new DongHoGia(), boSinhMa: new BoSinhMaGia(), taiXuong: new TaiXuongGia(), nguoiDung });
  const ph = await boChua.Lay('dichVuRaSoat').TaoPhien({ tep: new Uint8Array(tep), tenTep: 'du-thao.docx', cheDo: 'DayDu' });
  assert.equal(ph.ok, false);
  assert.equal(ph.loi.ma, 'E_VAN_BAN_MAT');
  assert.match(ph.loi.thongDiep, /đầu trang/u);
});
