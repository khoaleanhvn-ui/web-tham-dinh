import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BoTrichSoLieu } from '../../nghiep-vu/so-lieu/BoTrichSoLieu.js';
import { BoTongHopSoLieu } from '../../nghiep-vu/so-lieu/BoTongHopSoLieu.js';

const THU_MUC = new URL('../doi-chung/ca-02-tong-hop/', import.meta.url);
const Doc = (ten) => JSON.parse(fs.readFileSync(new URL(ten, THU_MUC), 'utf8'));
const CAU_HINH = JSON.parse(fs.readFileSync(new URL('../../tham-chieu/skill-giai-doan-1/cau-hinh.json', import.meta.url), 'utf8'));

test('đối chứng ca-02: trích số liệu từ 5 báo cáo nguồn trùng bản Python', async () => {
  const bo = new BoTrichSoLieu();
  for (const ten of ['BC-thang-10.docx', 'BC-tuan-1.docx', 'BC-tuan-2.docx', 'BC-tuan-3.docx', 'BC-tuan-4.docx']) {
    await bo.TrichTuTep(ten, fs.readFileSync(new URL(`nguon/${ten}`, THU_MUC)));
  }
  assert.deepEqual(bo.LayKetQua(), Doc('mong-doi_trich-so-lieu.json'));
});

test('đối chứng ca-02: tổng hợp trong kỳ / lũy kế, mức tin cậy, mục điền trùng bản Python', () => {
  const th = new BoTongHopSoLieu({ soLe: Number(CAU_HINH.lam_tron_so_le ?? 2) }).TongHop(Doc('so-lieu.json'));
  const gop = BoTongHopSoLieu.GopVao(null, th);
  const mongDoi = Doc('mong-doi_tong-hop.json');
  assert.deepEqual(gop.sua_doi, mongDoi.sua_doi);
  assert.deepEqual(gop.de_xuat, mongDoi.de_xuat);
  assert.deepEqual(gop.tong_hop_so_lieu, mongDoi.tong_hop_so_lieu);
  assert.deepEqual(gop.van_ban, mongDoi.van_ban);
  const inRa = fs.readFileSync(new URL('mong-doi_tong-hop_in-ra.txt', THU_MUC), 'utf8').replace(/\r\n/gu, '\n').trim().split('\n');
  assert.deepEqual(th.banIn.split('\n'), inRa.slice(0, -1));
});
