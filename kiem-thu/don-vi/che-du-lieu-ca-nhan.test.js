// Che dữ liệu cá nhân trước khi gửi AI (AC-20). Ca hồi quy L-004. Dữ liệu giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoCheDuLieuCaNhan } from '../../nghiep-vu/ai/BoCheDuLieuCaNhan.js';

test('[L-004] số định danh, số điện thoại đứng cuối câu hoặc trước dấu phẩy vẫn bị che', () => {
  const bo = new BoCheDuLieuCaNhan();
  const cacCau = [
    'Số định danh 012345678901.',
    'Số định danh 012345678901, cấp ngày 01/01/2020.',
    'CMND cũ 123456789; số mới 098765432109.',
    'Gọi 0912 345 678.',
    'Gọi 0912.345.678, hoặc +84912345679.',
  ];
  for (const cau of cacCau) {
    const { chu } = bo.Che(cau);
    assert.doesNotMatch(chu, /\p{Nd}{9}|0912|\+84/u, `còn lọt: ${chu}`);
  }
  assert.deepEqual([...new Set(bo.bangThay.map((d) => d.loai))].sort(), ['Số điện thoại', 'Số định danh']);
  assert.equal(bo.bangThay.length, 6, 'mỗi số khác nhau một mã');
});

test('[L-004] không che nhầm số tiền, ngày tháng, số hiệu văn bản', () => {
  const bo = new BoCheDuLieuCaNhan();
  const cau = 'Kinh phí 120.500.000 đồng; ngày 05/3/2020; Quyết định số 123456789/QĐ-UBND; mã 1.234.567.890, tỷ lệ 82,3%.';
  assert.equal(bo.Che(cau).chu, cau);
});

test('che rồi khôi phục: trả lại đúng chữ gốc', () => {
  const bo = new BoCheDuLieuCaNhan();
  const goc = 'Liên hệ ông Trần Văn Thử, điện thoại 0912 345 678, thư điện tử thu.nghiem@phuong-thu.gov.vn, số định danh 012345678901.';
  const { chu } = bo.Che(goc);
  assert.equal(chu, 'Liên hệ ông [DL1], điện thoại [DL2], thư điện tử [DL3], số định danh [DL4].');
  assert.deepEqual(BoCheDuLieuCaNhan.KhoiPhuc({ cu: chu, ds: ['[DL2] (di động)'] }, bo.bangThay), { cu: goc, ds: ['0912 345 678 (di động)'] });
});
