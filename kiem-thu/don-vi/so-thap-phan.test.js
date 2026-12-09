import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MayTinhSo } from '../../nghiep-vu/so-lieu/MayTinhSo.js';
import { SoThapPhan } from '../../nghiep-vu/so-lieu/SoThapPhan.js';

test('SoThapPhan: làm tròn nửa lên, viết kiểu Việt Nam', () => {
  assert.equal(MayTinhSo.VietSoVn(SoThapPhan.Tu('2.675'), 2), '2,68');
  assert.equal(MayTinhSo.VietSoVn(SoThapPhan.Tu('1234567.891'), 2), '1.234.567,89');
  assert.equal(MayTinhSo.VietSoVn(SoThapPhan.Tu('-0.001'), 2), '0');
  assert.equal(MayTinhSo.VietSoVn(SoThapPhan.Tu('5'), 2, true), '5,00');
});

test('MayTinhSo: biểu thức an toàn, không eval', () => {
  assert.equal(MayTinhSo.Tinh("(vn('12.345,6')-vn('10.900'))/vn('10.900')*100").toString(), '13.26238532110091743119266055');
  assert.equal(MayTinhSo.Tinh('sum([1, 2.5, 3])').toString(), '6.5');
  assert.equal(MayTinhSo.Tinh('round(2.675, 2)').toString(), '2.68');
  assert.throws(() => MayTinhSo.Tinh('2**3'));
  assert.throws(() => MayTinhSo.Tinh('alert(1)'));
  assert.throws(() => MayTinhSo.Tinh('1/0'));
});

test('MayTinhSo: đọc số bằng chữ', () => {
  assert.equal(MayTinhSo.ChuSangSo('Hai tỷ ba trăm linh năm triệu đồng').toString(), '2305000000');
  assert.equal(MayTinhSo.ChuSangSo('hai mươi lăm').toString(), '25');
  assert.equal(MayTinhSo.ChuSangSo('ba phẩy không năm').toString(), '3.05');
  assert.equal(MayTinhSo.ChuSangSo('xin chào'), null);
});
