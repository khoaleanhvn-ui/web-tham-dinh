// Kiểm thử cong-cu/KiemTraTenGoi.js: mỗi quy tắc có mẫu vi phạm phải bị bắt và mẫu hợp lệ không bị báo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { KiemTraTenGoi } from '../../../cong-cu/KiemTraTenGoi.js';
import { BoTachTuJs } from '../../../cong-cu/BoTachTuJs.js';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TEN_GD1 = new Set(['sua_doi', 'de_xuat', 'muc_do', 'ly_do']);

function Kiem(duongDan, ma) {
  return KiemTraTenGoi.KiemTraTep(duongDan, ma, { tenGiaiDoan1: TEN_GD1 });
}
function CacQuyTac(duongDan, ma) {
  return Kiem(duongDan, ma).map((v) => v.quyTac);
}

const MA_HOP_LE = `
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { TaiLieuDocx } from '../van-ban/TaiLieuDocx.js';

const GIOI_HAN_TEP_MB = 10;

/** Ví dụ hợp lệ. */
export class PhienRaSoat {
  static PHIEN_BAN = '1.0';
  #trangThai = 'Moi';
  phienId = '';

  constructor(phienId, { noiDungGoc, soDoan = 0 } = {}) {
    this.phienId = phienId;
    const [dauTien, ...conLai] = [1, 2];
    const DemDoan = (ds) => ds.length;
    let tong = DemDoan([dauTien, ...conLai]) + soDoan;
    this.ketQua = { sua_doi: [], de_xuat: [], tongSo: tong, LamSach: true, E_DAU_VAO: 1 };
  }

  get TrangThai() { return this.#trangThai; }

  toJSON() { return { phienId: this.phienId }; }

  async DoiTen(tenMoi) {
    try {
      return tenMoi.trim();
    } catch (loi) {
      throw new LoiUngDung('E_DAU_VAO', loi.message);
    }
  }

  HienThi(phanTu, duLieu) {
    phanTu.textContent = duLieu.ten;
    phanTu.innerHTML = '';
    const re = /[\\p{L}\\p{N}_]+/u;
    return \`\${re.source}/\${GIOI_HAN_TEP_MB}\`;
  }
}
`;

test('[AC-09] mã hợp lệ: không có vi phạm', () => {
  assert.deepEqual(Kiem('nghiep-vu/phien/PhienRaSoat.js', MA_HOP_LE), []);
});

test('[AC-09] kho hiện tại: 0 vi phạm', () => {
  assert.deepEqual(KiemTraTenGoi.KiemTraKho(GOC), []);
});

test('bắt tên class không trùng tên tệp và hai class một tệp', () => {
  const vp = CacQuyTac('nghiep-vu/phien/PhienRaSoat.js', 'export class PhienKhac {}\nclass PhienRaSoat {}\n');
  assert.equal(vp.filter((q) => q === 'mot-class-mot-tep').length, 2);
});

test('bắt tên tệp không PascalCase', () => {
  assert.ok(CacQuyTac('loi/bo-sinh-ma.js', 'export class BoSinhMa {}').includes('ten-tep'));
});

test('bắt class, phương thức, hàm sai quy ước', () => {
  const ma = `
export class phienRaSoat {
  doiTen() {}
  static lay_du_lieu() {}
}
function tinhTong(a) { return a; }
`;
  const vp = Kiem('nghiep-vu/phien/phienRaSoat.js', ma).filter((v) => v.quyTac === 'ten-goi');
  const ten = vp.map((v) => v.thongDiep.match(/"([^"]+)"/)[1]);
  assert.deepEqual(ten.sort(), ['doiTen', 'lay_du_lieu', 'phienRaSoat', 'tinhTong']);
});

test('bắt biến, tham số, trường, khoá sai quy ước (có dấu, snake_case lạ, PascalCase)', () => {
  const ma = `
export class ViDu {
  Truong = 1;
  #bien_rieng = 2;
  ChayThu(Tham_so, { a: TenSai }) {
    const nộiDung = 1;
    let so_luong = 2;
    const DoiTuong = {};
    const doiTuong = { ten_la: 1, sua_doi: [] };
    const ham = (x_y) => x_y;
    try { } catch (Loi_X) { }
    return [nộiDung, so_luong, DoiTuong, doiTuong, ham, TenSai];
  }
}
`;
  const ten = Kiem('nghiep-vu/ViDu.js', ma).filter((v) => v.quyTac === 'ten-goi').map((v) => v.thongDiep.match(/"([^"]+)"/)[1]);
  // "ham" là hàm mũi tên gán cho hằng → phải PascalCase
  assert.deepEqual(ten.sort(), ['DoiTuong', 'Loi_X', 'Tham_so', 'Truong', 'bien_rieng', 'ham', 'nộiDung', 'so_luong', 'ten_la', 'x_y'].sort());
  assert.ok(Kiem('nghiep-vu/A.js', 'export class A {}\nconst tinhTong = (a) => a;\n').some((v) => v.thongDiep.includes('"tinhTong"')));
  assert.deepEqual(Kiem('nghiep-vu/A.js', 'export class A {}\nconst TinhTong = async (a) => a;\n'), []);
});

test('bắt phụ thuộc đi lên và Nghiệp vụ nhập tro-ly', () => {
  const vp1 = Kiem('nghiep-vu/phien/PhienRaSoat.js', "import { DichVuRaSoat } from '../../dich-vu/DichVuRaSoat.js';\nexport class PhienRaSoat {}");
  assert.ok(vp1.some((v) => v.quyTac === 'phu-thuoc'));
  const vp2 = Kiem('nghiep-vu/ai/BoSoanYeuCauAI.js', "import { TroLyCauNoi } from '../../tro-ly/TroLyCauNoi.js';\nexport class BoSoanYeuCauAI {}");
  assert.ok(vp2.some((v) => v.quyTac === 'phu-thuoc'));
  const vp3 = Kiem('giao-dien/man-hinh/ManHinhKetQua.js', "import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';\nexport class ManHinhKetQua {}");
  assert.ok(vp3.some((v) => v.quyTac === 'phu-thuoc'));
  const vp4 = Kiem('loi/NhatKy.js', "import { CongNenTang } from '../cong/CongNenTang.js';\nexport class NhatKy {}");
  assert.ok(vp4.some((v) => v.quyTac === 'phu-thuoc'));
  const vp5 = Kiem('van-ban/TaiLieuDocx.js', "import JSZip from 'jszip';\nexport class TaiLieuDocx {}");
  assert.ok(vp5.some((v) => v.quyTac === 'phu-thuoc'));
  const vp6 = Kiem('dich-vu/DichVuRaSoat.js', "export { X } from '../giao-dien/X.js';\nexport class DichVuRaSoat {}");
  assert.ok(vp6.some((v) => v.quyTac === 'phu-thuoc'));
  // đi xuống: hợp lệ; gốc ghép UngDung được nhập mọi tầng; cong nhập gói Node được
  assert.deepEqual(Kiem('dich-vu/DichVuRaSoat.js', "import { PhienRaSoat } from '../nghiep-vu/phien/PhienRaSoat.js';\nimport { TroLyCauNoi } from '../tro-ly/TroLyCauNoi.js';\nexport class DichVuRaSoat {}"), []);
  assert.deepEqual(Kiem('loi/UngDung.js', "import { ManHinhTrangChu } from '../giao-dien/man-hinh/ManHinhTrangChu.js';\nexport class UngDung {}"), []);
  assert.deepEqual(Kiem('cong/TrinhXml.js', "import { createRequire } from 'node:module';\nexport class TrinhXml {}"), []);
});

test('bắt API nền tảng ngoài cong/, tro-ly/', () => {
  const ma = `
export class KhoPhien {
  async Luu() {
    const yeuCau = indexedDB.open('x');
    await navigator.clipboard.writeText('a');
    const banBam = await crypto.subtle.digest('SHA-256', new Uint8Array());
    const nangLuc = await window.claude.use('db');
    const tai = await fetch('/du-lieu/a.json');
    const xml = new DOMParser();
    return [yeuCau, banBam, nangLuc, tai, xml];
  }
}`;
  const vp = Kiem('nghiep-vu/kho/KhoPhien.js', ma).filter((v) => v.quyTac === 'api-nen-tang');
  assert.equal(vp.length, 6);
  assert.deepEqual(Kiem('cong/KhoPhien.js', ma).filter((v) => v.quyTac === 'api-nen-tang'), []);
});

test('bắt eval, new Function, chuỗi mã cho setTimeout', () => {
  const ma = `
export class A {
  B(x) {
    eval(x);
    const f = new Function('return 1');
    setTimeout('alert(1)', 10);
    return f;
  }
}`;
  assert.equal(CacQuyTac('giao-dien/A.js', ma).filter((q) => q === 'cam-eval').length, 3);
});

test('bắt innerHTML với dữ liệu, insertAdjacentHTML, document.write', () => {
  const ma = `
export class A {
  B(phanTu, duLieu) {
    phanTu.innerHTML = duLieu;
    phanTu.innerHTML = '<b>' + duLieu + '</b>';
    phanTu.innerHTML = \`<b>\${duLieu}</b>\`;
    phanTu.innerHTML += 'x';
    phanTu.outerHTML = duLieu;
    phanTu.insertAdjacentHTML('beforeend', duLieu);
    document.write(duLieu);
    phanTu.innerHTML = '';
    phanTu.innerHTML = \`<i></i>\`;
  }
}`;
  assert.equal(CacQuyTac('giao-dien/A.js', ma).filter((q) => q === 'cam-innerhtml').length, 7);
});

test('bắt gán location, location.href, location.assign', () => {
  const ma = `
export class A {
  B(duLieu) {
    location = '/x?d=' + duLieu;
    window.location.href = duLieu;
    document.location = duLieu;
    location.assign(duLieu);
    window.location.replace(duLieu);
    const viTri = { location: 1 };
    return viTri.location === location.href;
  }
}`;
  assert.equal(CacQuyTac('giao-dien/A.js', ma).filter((q) => q === 'cam-location').length, 5);
});

test('window.open: chỉ ManHinhCauNoi, chỉ địa chỉ cố định', () => {
  const coDinh = "export class ManHinhCauNoi {\n  Mo(troLy) { window.open(troLy.TRANG_CHU, '_blank', 'noopener'); }\n}";
  const kemDuLieu = "export class ManHinhCauNoi {\n  Mo(troLy, goi) { window.open(troLy.TRANG_CHU + '?q=' + goi, '_blank'); }\n}";
  assert.deepEqual(Kiem('giao-dien/man-hinh/ManHinhCauNoi.js', coDinh), []);
  assert.ok(CacQuyTac('giao-dien/man-hinh/ManHinhCauNoi.js', kemDuLieu).includes('cam-window-open'));
  assert.ok(CacQuyTac('giao-dien/man-hinh/ManHinhKetQua.js', coDinh.replace(/ManHinhCauNoi/g, 'ManHinhKetQua')).includes('cam-window-open'));
});

test('cong-cu/ chỉ kiểm tên gọi, không kiểm API nền tảng', () => {
  const ma = "import { readFileSync } from 'node:fs';\nexport class CongCu {\n  static Doc() { return fetch('x'); }\n}";
  assert.deepEqual(Kiem('cong-cu/CongCu.js', ma), []);
});

test('mã không đọc được: báo phan-tich', () => {
  assert.ok(CacQuyTac('loi/A.js', 'const a = "chưa đóng;').includes('phan-tich'));
});

test('bộ tách từ: regex, mẫu chuỗi lồng, chú thích', () => {
  const ds = BoTachTuJs.Tach('const a = /[/]x\\//gu; // c\nconst b = `x${ {k: `y${1}`}.k }z`; /* d */ a / 2;');
  assert.equal(ds.filter((t) => t.loai === 'regex').length, 1);
  assert.equal(ds.filter((t) => t.loai === 'mau').length, 4);
  assert.ok(ds.some((t) => t.loai === 'dau' && t.giaTri === '/'));
});
