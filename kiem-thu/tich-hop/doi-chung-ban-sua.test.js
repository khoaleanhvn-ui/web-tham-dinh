import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';
import { TaiLieuXlsx } from '../../van-ban/TaiLieuXlsx.js';
import { NutXml } from '../../van-ban/NutXml.js';
import { TrinhTaoBanSua } from '../../van-ban/TrinhTaoBanSua.js';
import { TrinhTaoPhieuTrinh } from '../../van-ban/TrinhTaoPhieuTrinh.js';
import { TrinhXuatXlsx } from '../../van-ban/TrinhXuatXlsx.js';

const THU_MUC = new URL('../doi-chung/ca-01-to-trinh/', import.meta.url);
const CAU_HINH = JSON.parse(fs.readFileSync(new URL('../../tham-chieu/skill-giai-doan-1/cau-hinh.json', import.meta.url), 'utf8'));
const KET_QUA = JSON.parse(fs.readFileSync(new URL('ket-qua-ra-soat.json', THU_MUC), 'utf8'));

const ChuChuThich = (tai) => NutXml.HauDue(tai.documentElement, 'comment')
  .map((c) => NutXml.HauDue(c, 'p').map((p) => NutXml.HauDue(p, 't').map((x) => x.textContent).join('')).join('\n'));

test('đối chứng ca-01: bản sửa sau khi chấp nhận thay đổi trùng bản Python', async () => {
  const { nhiPhan, baoCao } = await TrinhTaoBanSua.Tao(fs.readFileSync(new URL('dau-vao.docx', THU_MUC)), KET_QUA, {
    tacGia: CAU_HINH.tac_gia_sua_doi, ngay: '2026-12-09T00:00:00Z', gopNhomNho: CAU_HINH.gop_nhom_nho,
  });
  assert.equal(baoCao.soSua, 16);
  assert.equal(baoCao.soChuThich, 4);
  assert.deepEqual(baoCao.loi, []);
  const a = await TaiLieuDocx.Mo(nhiPhan);
  const b = await TaiLieuDocx.Mo(fs.readFileSync(new URL('mong-doi_ban-sua.docx', THU_MUC)));
  const mongDoi = JSON.parse(fs.readFileSync(new URL('mong-doi_van-ban-sau-chap-nhan.json', THU_MUC), 'utf8'));
  assert.deepEqual(ChuChuThich(await a.LayPhanXml('word/comments.xml')), ChuChuThich(await b.LayPhanXml('word/comments.xml')));
  TrinhTaoBanSua.ChapNhanThayDoi(a);
  TrinhTaoBanSua.ChapNhanThayDoi(b);
  const ta = a.TrichVanBan();
  assert.deepEqual(ta.slice(0, mongDoi.length), mongDoi);
  assert.deepEqual(ta, b.TrichVanBan(), 'kể cả trang theo dõi');
});

test('neo không tìm thấy và chồng lấn được ghi vào báo cáo, không làm hỏng tệp', async () => {
  const kq = {
    sua_doi: [
      { id: 'S1', doan: 26, cu: 'không có chữ này', moi: 'x' },
      { id: 'S2', doan: 26, cu: 'Hội thi', moi: 'Cuộc thi' },
      { id: 'S3', doan: 26, cu: 'thi tổ', moi: 'y' },
    ],
    de_xuat: [{ id: 'D1', doan: 26, neo: 'neo vắng mặt', van_de: 'v', de_xuat: 'd' }],
  };
  const { nhiPhan, baoCao } = await TrinhTaoBanSua.Tao(fs.readFileSync(new URL('dau-vao.docx', THU_MUC)), kq, { tacGia: 'T', ngay: '2026-12-09T00:00:00Z' });
  assert.equal(baoCao.soSua, 1);
  assert.deepEqual(baoCao.cacMaLoi.map((x) => `${x.id}:${x.ma}`).sort(), ['D1:E_KHONG_TIM_THAY_NEO', 'S1:E_KHONG_TIM_THAY_NEO', 'S3:E_CHONG_LAN']);
  await TaiLieuDocx.Mo(nhiPhan);
});

test('phiếu trình theo NĐ 30 có đủ phần và phụ lục', async () => {
  const nhi = await TrinhTaoPhieuTrinh.Tao(KET_QUA, CAU_HINH, { homNay: new Date(2026, 11, 9) });
  const chu = (await TaiLieuDocx.Mo(nhi)).TrichVanBan().map((x) => x.text).join('\n');
  for (const can of ['PHIẾU TRÌNH', 'Số:       /PTr-VHXH', 'Thanh Hoà, ngày 09 tháng 12 năm 2026', 'Kính gửi:', '16 lỗi', '5 nội dung',
    '3. Các nội dung đề xuất cần cho ý kiến', '4. Ý kiến đề xuất', 'Nơi nhận:', 'Phụ lục', 'BẢNG THEO DÕI NỘI DUNG ĐÃ SỬA ĐỔI VÀ CHỜ SỬA ĐỔI']) {
    assert.ok(chu.includes(can), can);
  }
});

test('xuất rồi đọc lại .xlsx tổng hợp số liệu', async () => {
  const nhi = await TrinhXuatXlsx.Tao({ ky_bao_cao: 'Tháng 11/2026', chi_tieu: [{ ma: 'HS', ten: 'Hồ sơ <tiếp nhận>', ky_nay: '113', luy_ke: '1.345', muc: 'Nghi ngờ' }] });
  const trang = (await TaiLieuXlsx.Mo(nhi)).LayCacO()[0];
  assert.equal(trang.ten, 'Tổng hợp');
  assert.deepEqual(trang.hang[5].slice(0, 6), ['1', 'HS', 'Hồ sơ <tiếp nhận>', '', '113', '1.345']);
});
