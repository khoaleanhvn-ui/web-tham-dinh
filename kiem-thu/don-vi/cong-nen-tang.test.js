import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CongNenTang } from '../../cong/CongNenTang.js';

/** Dựng `window`, `document` giả rồi chạy `ham`; trả lại trạng thái toàn cục cũ sau khi chạy. */
function ChayVoiTrinhDuyetGia({ coDauDocLap, biNhung }, ham) {
  const cuaSoCu = globalThis.window;
  const taiLieuCu = globalThis.document;
  const cuaSo = {};
  cuaSo.self = cuaSo;
  cuaSo.top = biNhung ? {} : cuaSo;
  globalThis.window = cuaSo;
  globalThis.document = {
    querySelector: (chon) => (coDauDocLap && chon === 'meta[name="ban-phat-hanh"]'
      ? { getAttribute: (ten) => (ten === 'content' ? 'doc-lap' : null) }
      : null),
  };
  try {
    return ham();
  } finally {
    globalThis.window = cuaSoCu;
    globalThis.document = taiLieuCu;
  }
}

test('CongNenTang.BiNhungKhungTraiPhep: bản độc lập trong khung bị chặn (QĐ-36)', () => {
  const cong = new CongNenTang();
  assert.equal(ChayVoiTrinhDuyetGia({ coDauDocLap: true, biNhung: true }, () => cong.BiNhungKhungTraiPhep()), true);
  assert.equal(ChayVoiTrinhDuyetGia({ coDauDocLap: true, biNhung: false }, () => cong.BiNhungKhungTraiPhep()), false);
});

test('CongNenTang.BiNhungKhungTraiPhep: bản claude.ai, bản phát triển (không có dấu) chạy được trong khung', () => {
  const cong = new CongNenTang();
  assert.equal(ChayVoiTrinhDuyetGia({ coDauDocLap: false, biNhung: true }, () => cong.BiNhungKhungTraiPhep()), false);
  assert.equal(cong.BiNhungKhungTraiPhep(), false);
});
