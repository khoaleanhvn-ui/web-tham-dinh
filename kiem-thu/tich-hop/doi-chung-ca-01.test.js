// Đối chứng ca-01 (AC-02, AC-03): bản JavaScript phải trùng kết quả skill Python giai đoạn 1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';
import { BoKiemTraTuDong } from '../../nghiep-vu/kiem-tra/BoKiemTraTuDong.js';
import { BoKiemTraSoLieu } from '../../nghiep-vu/so-lieu/BoKiemTraSoLieu.js';

const THU_MUC = new URL('../doi-chung/ca-01-to-trinh/', import.meta.url);
const Doc = (ten) => JSON.parse(readFileSync(new URL(ten, THU_MUC), 'utf8'));
const cauHinh = JSON.parse(readFileSync(new URL('../../tham-chieu/skill-giai-doan-1/cau-hinh.json', import.meta.url), 'utf8'));
const MoDuThao = () => TaiLieuDocx.Mo(readFileSync(new URL('dau-vao.docx', THU_MUC)));

test('ca-01: trích văn bản đánh số đoạn trùng trich_van_ban.py', async () => {
  const taiLieu = await MoDuThao();
  assert.deepEqual(taiLieu.TrichVanBan(), Doc('mong-doi_trich-van-ban.json'));
});

test('ca-01: kiểm tra tự động trùng kiem_tra_tu_dong.py (mọi khối)', async () => {
  const kq = await new BoKiemTraTuDong(cauHinh).ChayTatCa(await MoDuThao());
  const mongDoi = Doc('mong-doi_kiem-tra-tu-dong.json');
  for (const khoa of Object.keys(mongDoi)) assert.deepEqual(kq[khoa], mongDoi[khoa], `khối ${khoa}`);
});

test('ca-01: số liệu – bảng, phép tính, bằng chữ trùng kiem_tra_so_lieu.py', async () => {
  const taiLieu = await MoDuThao();
  const bo = new BoKiemTraSoLieu();
  assert.deepEqual(bo.KiemBang(taiLieu, 2), Doc('mong-doi_so-lieu-bang.json'));
  assert.deepEqual(bo.KiemPhepTinh(Doc('phep-tinh.json'), 2), Doc('mong-doi_so-lieu-kiem.json'));
  const doanText = taiLieu.LayDanhSachDoan().map((d) => [d.chiSo, d.LayChu()]);
  assert.deepEqual(bo.KiemBangChu(doanText), Doc('mong-doi_so-lieu-chu.json'));
});

test('ca-02: chỗ trống trong mẫu báo cáo trùng do_cho_trong', async () => {
  const taiLieu = await TaiLieuDocx.Mo(readFileSync(new URL('../doi-chung/ca-02-tong-hop/mau.docx', import.meta.url)));
  const kq = await new BoKiemTraTuDong(cauHinh).ChayTatCa(taiLieu);
  assert.deepEqual(kq.cho_trong, JSON.parse(readFileSync(new URL('../doi-chung/ca-02-tong-hop/mong-doi_cho-trong.json', import.meta.url), 'utf8')));
});
