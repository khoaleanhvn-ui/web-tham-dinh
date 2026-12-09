/**
 * Kiểm quy ước mã (CLAUDE.md mục 2, 3; thiết kế mục 8.1, 9; AC-09):
 *  - tên gọi: class, phương thức, hàm (PascalCase không dấu); biến, tham số, thuộc tính (camelCase
 *    không dấu); hằng (CHU_HOA_GACH_DUOI); ngoại lệ là tên bắt buộc của JavaScript, DOM, nền tảng
 *    và tên trường giai đoạn 1;
 *  - một class một tệp, tên tệp trùng tên class;
 *  - phụ thuộc giữa tầng chỉ đi xuống;
 *  - API nền tảng chỉ trong `cong/`, `tro-ly/`;
 *  - cấm `eval`, `new Function`, `innerHTML` với biến, gán `location`, `window.open` mang dữ liệu.
 *
 * Chạy: `node cong-cu/KiemTraTenGoi.js` (thoát mã 1 nếu có vi phạm).
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep, posix, basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BoTachTuJs } from './BoTachTuJs.js';

/** Thứ tự tầng (thiết kế mục 5.1). */
const TANG = {
  'giao-dien': 5, 'dich-vu': 4, 'nghiep-vu': 3, 'van-ban': 2, loi: 1, cong: 1, 'tro-ly': 1,
};

/**
 * Thư mục mã sản phẩm được phép nhập (QĐ-22). Giao diện chỉ gọi tầng Dịch vụ (thiết kế mục 5.1) và
 * tiện ích Lõi; Nghiệp vụ không nhập `tro-ly/` (Nghiệp vụ không gọi AI).
 */
const DUOC_PHEP_NHAP = {
  'giao-dien': ['giao-dien', 'dich-vu', 'loi'],
  'dich-vu': ['dich-vu', 'nghiep-vu', 'van-ban', 'loi', 'cong', 'tro-ly'],
  'nghiep-vu': ['nghiep-vu', 'van-ban', 'loi', 'cong'],
  'van-ban': ['van-ban', 'loi', 'cong'],
  loi: ['loi'],
  cong: ['cong', 'loi'],
  'tro-ly': ['tro-ly', 'cong', 'loi'],
};

/** Gốc ghép thành phần: được nhập mọi tầng (QĐ-22). */
const TEP_GOC_GHEP = new Set(['loi/UngDung.js']);

/** Thư mục dữ liệu (không phải mã) mọi tầng được nhập. */
const THU_MUC_DU_LIEU = ['du-lieu', 'hop-dong', 'loi-nhac'];

/** Thư mục chỉ kiểm tên gọi (không phải mã sản phẩm). */
const THU_MUC_CHI_KIEM_TEN = ['cong-cu', 'kiem-thu/gia'];

const THU_MUC_NEN_TANG = new Set(['cong', 'tro-ly']);

const LA_PASCAL = /^[A-Z][A-Za-z0-9]*$/;
const LA_CAMEL = /^[a-z][A-Za-z0-9]*$/;
const LA_HANG = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/;

/** Tên phương thức bắt buộc của JavaScript, DOM, nền tảng. */
const PHUONG_THUC_BAT_BUOC = new Set([
  'constructor', 'toJSON', 'toString', 'valueOf', 'then', 'handleEvent', 'connectedCallback',
  'disconnectedCallback', 'attributeChangedCallback', 'adoptedCallback', 'observedAttributes',
]);

/** Tên phương thức của đối tượng xử lý Proxy, chỉ chấp nhận trong đối tượng literal. */
const PHUONG_THUC_DOI_TUONG_BAT_BUOC = new Set([
  'get', 'set', 'has', 'deleteProperty', 'apply', 'construct', 'ownKeys', 'defineProperty',
  'getOwnPropertyDescriptor', 'getPrototypeOf', 'setPrototypeOf', 'isExtensible', 'preventExtensions',
]);

/** Từ khoá: không coi là tên được khai báo. */
const TU_KHOA = new Set([
  'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do',
  'else', 'export', 'extends', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof',
  'new', 'return', 'super', 'switch', 'this', 'throw', 'try', 'typeof', 'var', 'void', 'while',
  'with', 'yield', 'let', 'static', 'await', 'async', 'of', 'null', 'true', 'false',
]);

/** Từ khoá mở đầu câu lệnh: dùng để nhận biết hết biểu thức khi không có dấu chấm phẩy. */
const TU_KHOA_DAU_CAU_LENH = new Set([
  'const', 'let', 'var', 'function', 'class', 'return', 'if', 'for', 'while', 'export', 'import',
  'throw', 'try', 'switch', 'do', 'break', 'continue',
]);

/** Từ đứng trước "{" của đối tượng literal. */
const TRUOC_DOI_TUONG = new Set([
  '(', ',', '=', ':', '[', '?', '||', '&&', '??', '...', '!', '+', '-', '||=', '&&=', '??=', '+=',
]);
const TU_KHOA_TRUOC_DOI_TUONG = new Set(['return', 'yield', 'await', 'typeof', 'case', 'default', 'in', 'of']);

/** Tên toàn cục là API nền tảng (chỉ `cong/`, `tro-ly/` được dùng). */
const API_NEN_TANG_TOAN_CUC = new Set([
  'claude', 'indexedDB', 'IDBKeyRange', 'IDBDatabase', 'IDBTransaction', 'IDBObjectStore', 'JSZip',
  'DOMParser', 'XMLSerializer', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource',
  'localStorage', 'sessionStorage', 'FileReader', 'caches', 'Worker', 'SharedWorker',
  'importScripts', 'RTCPeerConnection', 'BroadcastChannel',
]);

/** Cặp `doiTuong.thuocTinh` là API nền tảng. */
const API_NEN_TANG_THANH_VIEN = new Set([
  'navigator.clipboard', 'navigator.storage', 'navigator.sendBeacon', 'crypto.subtle',
  'window.claude', 'globalThis.claude', 'self.claude', 'URL.createObjectURL', 'URL.revokeObjectURL',
  'window.indexedDB', 'globalThis.indexedDB', 'window.fetch', 'globalThis.fetch',
  'window.localStorage', 'window.sessionStorage',
]);

const THUOC_TINH_LOCATION = new Set([
  'href', 'pathname', 'search', 'hash', 'host', 'hostname', 'protocol', 'port', 'origin',
]);

/** Tệp duy nhất được gọi `window.open` (mở trang chủ AI, không kèm dữ liệu – thiết kế mục 9). */
const TEP_DUOC_MO_CUA_SO = 'giao-dien/man-hinh/ManHinhCauNoi.js';

export class KiemTraTenGoi {
  /**
   * Gom tên trường giai đoạn 1 (được giữ dạng snake_case) từ JSON tham chiếu và bộ đối chứng.
   * @param {string} thuMucGoc thư mục gốc của kho
   * @returns {Set<string>}
   */
  static LayTenTruongGiaiDoan1(thuMucGoc) {
    const tapTen = new Set();
    const GomKhoa = (giaTri) => {
      if (Array.isArray(giaTri)) giaTri.forEach(GomKhoa);
      else if (giaTri && typeof giaTri === 'object') {
        for (const [khoa, con] of Object.entries(giaTri)) {
          tapTen.add(khoa);
          GomKhoa(con);
        }
      }
    };
    for (const thuMuc of ['tham-chieu/skill-giai-doan-1', 'kiem-thu/doi-chung']) {
      for (const tep of KiemTraTenGoi.LietKeTep(join(thuMucGoc, thuMuc), '.json')) {
        try { GomKhoa(JSON.parse(readFileSync(tep, 'utf8'))); } catch { /* bỏ qua JSON hỏng */ }
      }
    }
    return tapTen;
  }

  /**
   * Liệt kê đệ quy tệp có đuôi cho trước (bỏ `node_modules`).
   * @param {string} thuMuc
   * @param {string} duoi
   * @returns {string[]}
   */
  static LietKeTep(thuMuc, duoi) {
    if (!existsSync(thuMuc)) return [];
    const ketQua = [];
    for (const ten of readdirSync(thuMuc)) {
      if (ten === 'node_modules' || ten.startsWith('.')) continue;
      const duongDan = join(thuMuc, ten);
      if (statSync(duongDan).isDirectory()) ketQua.push(...KiemTraTenGoi.LietKeTep(duongDan, duoi));
      else if (ten.endsWith(duoi)) ketQua.push(duongDan);
    }
    return ketQua.sort();
  }

  /**
   * Kiểm cả kho.
   * @param {string} thuMucGoc
   * @returns {{tep: string, dong: number, quyTac: string, thongDiep: string}[]} danh sách vi phạm
   */
  static KiemTraKho(thuMucGoc) {
    const tenGiaiDoan1 = KiemTraTenGoi.LayTenTruongGiaiDoan1(thuMucGoc);
    const viPham = [];
    const cacThuMuc = [...Object.keys(TANG), ...THU_MUC_CHI_KIEM_TEN];
    for (const thuMuc of cacThuMuc) {
      for (const tep of KiemTraTenGoi.LietKeTep(join(thuMucGoc, thuMuc), '.js')) {
        const duongDan = relative(thuMucGoc, tep).split(sep).join('/');
        if (/\.(test|spec)\.js$/.test(duongDan)) continue;
        viPham.push(...KiemTraTenGoi.KiemTraTep(duongDan, readFileSync(tep, 'utf8'), { tenGiaiDoan1 }));
      }
    }
    return viPham;
  }

  /**
   * Kiểm một tệp.
   * @param {string} duongDan đường dẫn tương đối từ gốc kho, dùng dấu "/"
   * @param {string} maNguon
   * @param {{tenGiaiDoan1?: Set<string>}} [tuyChon]
   * @returns {{tep: string, dong: number, quyTac: string, thongDiep: string}[]}
   */
  static KiemTraTep(duongDan, maNguon, tuyChon = {}) {
    const tenGiaiDoan1 = tuyChon.tenGiaiDoan1 || new Set();
    const viPham = [];
    const Bao = (dong, quyTac, thongDiep) => viPham.push({ tep: duongDan, dong, quyTac, thongDiep });

    let ds;
    try {
      ds = BoTachTuJs.Tach(maNguon);
    } catch (loi) {
      Bao(0, 'phan-tich', `Không đọc được mã: ${loi.message}`);
      return viPham;
    }
    const bang = BoTachTuJs.GhepNgoac(ds);
    const thuMucDau = duongDan.split('/')[0];
    const laSanPham = Object.hasOwn(TANG, thuMucDau);

    KiemTraTenGoi.KiemTraTenGoiTrongTep({ duongDan, ds, bang, tenGiaiDoan1, Bao });
    if (laSanPham) {
      KiemTraTenGoi.KiemTraPhuThuoc({ duongDan, ds, Bao });
      KiemTraTenGoi.KiemTraCamDung({ duongDan, ds, bang, Bao });
      if (!THU_MUC_NEN_TANG.has(thuMucDau)) KiemTraTenGoi.KiemTraApiNenTang({ ds, Bao });
    }
    return viPham;
  }

  // ---------------------------------------------------------------- tên gọi

  /**
   * Kiểm tên class, hàm, phương thức, biến, tham số, thuộc tính; một class một tệp.
   * @param {object} nguCanh
   */
  static KiemTraTenGoiTrongTep({ duongDan, ds, bang, tenGiaiDoan1, Bao }) {
    const tenTep = basename(duongDan, '.js');
    const LaTruocCham = (k) => k > 0 && ds[k - 1].loai === 'dau' && (ds[k - 1].giaTri === '.' || ds[k - 1].giaTri === '?.');
    const LaTen = (t) => t && (t.loai === 'ten' || t.loai === 'rieng');
    const LaDau = (t, giaTri) => t && t.loai === 'dau' && t.giaTri === giaTri;

    const KiemBien = (t, loaiTen, { choPhepHang = false, choPhepPascal = false } = {}) => {
      if (!t || t.loai !== 'ten' || TU_KHOA.has(t.giaTri)) return;
      const ten = t.giaTri;
      if (ten === '_' || LA_CAMEL.test(ten) || tenGiaiDoan1.has(ten)) return;
      if (choPhepHang && LA_HANG.test(ten)) return;
      if (choPhepPascal && LA_PASCAL.test(ten)) return;
      Bao(t.dong, 'ten-goi', `${loaiTen} "${ten}" phải là camelCase tiếng Việt không dấu${choPhepHang ? ' hoặc CHU_HOA_GACH_DUOI' : ''}`);
    };
    const KiemHam = (t, loaiTen, choPhepBatBuoc) => {
      if (!t || (t.loai !== 'ten' && t.loai !== 'rieng')) return;
      if (LA_PASCAL.test(t.giaTri) || (choPhepBatBuoc && choPhepBatBuoc.has(t.giaTri))) return;
      if (PHUONG_THUC_BAT_BUOC.has(t.giaTri)) return;
      Bao(t.dong, 'ten-goi', `${loaiTen} "${t.giaTri}" phải viết PascalCase tiếng Việt không dấu`);
    };

    // --- tách các tên ràng buộc trong danh sách tham số hoặc mẫu phân rã
    const TachPhanTu = (tu, den) => {
      // chia [tu, den) theo dấu phẩy ở mức ngoài cùng
      const phan = [];
      let dau = tu;
      for (let k = tu; k < den; k++) {
        if (bang.has(k) && bang.get(k) > k) { k = bang.get(k); continue; }
        if (LaDau(ds[k], ',')) { phan.push([dau, k]); dau = k + 1; }
      }
      if (dau < den) phan.push([dau, den]);
      return phan;
    };
    const KiemRangBuoc = (tu, den, loaiTen, tuyChonTen) => {
      let k = tu;
      if (k >= den) return;
      if (LaDau(ds[k], '...')) k++;
      const t = ds[k];
      if (LaDau(t, '{')) {
        const dong = bang.get(k);
        for (const [a, b] of TachPhanTu(k + 1, dong)) {
          if (a >= b) continue;
          if (LaDau(ds[a], '...')) { KiemRangBuoc(a, b, loaiTen, { ...tuyChonTen, choPhepPascal: true }); continue; }
          let viTriHaiCham = -1;
          for (let m = a; m < b; m++) {
            if (bang.has(m) && bang.get(m) > m) { m = bang.get(m); continue; }
            if (LaDau(ds[m], ':')) { viTriHaiCham = m; break; }
            if (LaDau(ds[m], '=')) break;
          }
          if (viTriHaiCham >= 0) KiemRangBuoc(viTriHaiCham + 1, b, loaiTen, { ...tuyChonTen, choPhepPascal: true });
          else KiemBien(ds[a], loaiTen, { ...tuyChonTen, choPhepPascal: true });
        }
      } else if (LaDau(t, '[')) {
        const dong = bang.get(k);
        for (const [a, b] of TachPhanTu(k + 1, dong)) KiemRangBuoc(a, b, loaiTen, { ...tuyChonTen, choPhepPascal: true });
      } else {
        KiemBien(t, loaiTen, tuyChonTen);
      }
    };
    const KiemThamSo = (viTriMo) => {
      const viTriDong = bang.get(viTriMo);
      if (viTriDong === undefined) return;
      for (const [a, b] of TachPhanTu(viTriMo + 1, viTriDong)) KiemRangBuoc(a, b, 'Tham số');
    };

    // --- phân loại "{"
    const loaiNgoac = new Map();
    for (let k = 0; k < ds.length; k++) {
      const t = ds[k];
      if (t.loai === 'ten' && t.giaTri === 'class' && !LaTruocCham(k)) {
        let m = k + 1;
        while (m < ds.length && !LaDau(ds[m], '{')) {
          if (bang.has(m) && bang.get(m) > m && !LaDau(ds[m], '{')) m = bang.get(m);
          m++;
        }
        if (m < ds.length) loaiNgoac.set(m, 'lop');
      }
    }
    for (let k = 0; k < ds.length; k++) {
      if (!LaDau(ds[k], '{') || loaiNgoac.has(k)) continue;
      const truoc = ds[k - 1];
      if (!truoc) { loaiNgoac.set(k, 'khoi'); continue; }
      if (truoc.loai === 'ten' && ['import', 'export'].includes(truoc.giaTri)) loaiNgoac.set(k, 'nhap');
      else if (truoc.loai === 'ten' && ['const', 'let', 'var'].includes(truoc.giaTri)) loaiNgoac.set(k, 'phanRa');
      else if (truoc.loai === 'dau' && TRUOC_DOI_TUONG.has(truoc.giaTri)) loaiNgoac.set(k, 'doiTuong');
      else if (truoc.loai === 'ten' && TU_KHOA_TRUOC_DOI_TUONG.has(truoc.giaTri)) loaiNgoac.set(k, 'doiTuong');
      else if (truoc.loai === 'mau' && !truoc.ketThuc) loaiNgoac.set(k, 'doiTuong');
      else loaiNgoac.set(k, 'khoi');
    }

    // --- class: tên, tệp, thành viên
    let soLop = 0;
    for (let k = 0; k < ds.length; k++) {
      const t = ds[k];
      if (!(t.loai === 'ten' && t.giaTri === 'class' && !LaTruocCham(k))) continue;
      const ten = ds[k + 1] && ds[k + 1].loai === 'ten' && ds[k + 1].giaTri !== 'extends' ? ds[k + 1] : null;
      // chỉ tính class khai báo ở mức câu lệnh (không phải biểu thức class)
      const truoc = ds[k - 1];
      const laKhaiBao = ten && (!truoc || LaDau(truoc, ';') || LaDau(truoc, '}') || LaDau(truoc, '{')
        || (truoc.loai === 'ten' && (truoc.giaTri === 'export' || truoc.giaTri === 'default')));
      if (ten) {
        KiemHam(ten, 'Class');
      }
      if (laKhaiBao) {
        soLop++;
        if (ten.giaTri !== tenTep) Bao(ten.dong, 'mot-class-mot-tep', `Class "${ten.giaTri}" phải nằm trong tệp "${ten.giaTri}.js" (tệp hiện tại "${tenTep}.js")`);
        if (soLop === 2) Bao(ten.dong, 'mot-class-mot-tep', 'Mỗi tệp chỉ một class');
      }
    }
    if (!LA_PASCAL.test(tenTep)) Bao(0, 'ten-tep', `Tên tệp "${tenTep}.js" phải viết PascalCase trùng tên class`);

    for (const [viTriMo, loai] of loaiNgoac) {
      if (loai !== 'lop') continue;
      const viTriDong = bang.get(viTriMo);
      let k = viTriMo + 1;
      while (k < viTriDong) {
        if (LaDau(ds[k], ';')) { k++; continue; }
        let laTinh = false;
        let laTruyCap = false;
        for (;;) {
          const t = ds[k];
          const sau = ds[k + 1];
          const sauLaTen = sau && (LaTen(sau) || sau.loai === 'chuoi' || LaDau(sau, '[') || LaDau(sau, '*') || LaDau(sau, '{'));
          if (t.loai === 'ten' && t.giaTri === 'static' && sauLaTen) { laTinh = true; k++; continue; }
          if (t.loai === 'ten' && t.giaTri === 'async' && sauLaTen) { k++; continue; }
          if (t.loai === 'ten' && (t.giaTri === 'get' || t.giaTri === 'set') && sauLaTen && !LaDau(sau, '{')) { laTruyCap = true; k++; continue; }
          if (LaDau(t, '*')) { k++; continue; }
          break;
        }
        const tenTv = ds[k];
        if (LaDau(tenTv, '{')) { k = bang.get(k) + 1; continue; } // khối static
        if (LaDau(tenTv, '[')) k = bang.get(k); // tên tính toán: bỏ qua
        const sauTen = ds[k + 1];
        if (LaDau(sauTen, '(')) {
          if (LaTen(tenTv)) {
            if (laTruyCap) {
              if (!LA_PASCAL.test(tenTv.giaTri) && !LA_CAMEL.test(tenTv.giaTri) && !PHUONG_THUC_BAT_BUOC.has(tenTv.giaTri)) {
                Bao(tenTv.dong, 'ten-goi', `Thuộc tính truy cập "${tenTv.giaTri}" phải PascalCase hoặc camelCase không dấu`);
              }
            } else {
              KiemHam(tenTv, 'Phương thức');
            }
          }
          KiemThamSo(k + 1);
          const moThan = bang.get(k + 1) + 1;
          k = LaDau(ds[moThan], '{') ? bang.get(moThan) + 1 : moThan;
          continue;
        }
        // trường
        if (LaTen(tenTv)) {
          const ten = tenTv.giaTri;
          const hopLe = LA_CAMEL.test(ten) || tenGiaiDoan1.has(ten) || (laTinh && LA_HANG.test(ten));
          if (!hopLe) Bao(tenTv.dong, 'ten-goi', `Trường "${ten}" phải là camelCase không dấu${laTinh ? ' hoặc CHU_HOA_GACH_DUOI' : ''}`);
        }
        k++;
        while (k < viTriDong && !LaDau(ds[k], ';')) {
          if (bang.has(k) && bang.get(k) > k) k = bang.get(k);
          k++;
          // hết trường khi sang dòng mới mà gặp đầu thành viên kế tiếp (không có dấu chấm phẩy)
          if (k < viTriDong && ds[k].dong > ds[k - 1].dong && LaTen(ds[k]) && (LaDau(ds[k + 1], '(') || LaDau(ds[k + 1], '=') || LaTen(ds[k + 1]))) break;
        }
      }
    }

    // --- đối tượng literal: khoá và phương thức rút gọn
    for (const [viTriMo, loai] of loaiNgoac) {
      if (loai !== 'doiTuong') continue;
      const viTriDong = bang.get(viTriMo);
      if (viTriDong === undefined) continue;
      for (const [a, b] of TachPhanTu(viTriMo + 1, viTriDong)) {
        if (a >= b) continue;
        let k = a;
        if (LaDau(ds[k], '...')) continue;
        while ((ds[k].loai === 'ten' && ['async', 'get', 'set'].includes(ds[k].giaTri) && k + 1 < b && (LaTen(ds[k + 1]) || LaDau(ds[k + 1], '*') || LaDau(ds[k + 1], '['))) || LaDau(ds[k], '*')) k++;
        const t = ds[k];
        const sau = ds[k + 1];
        if (t.loai !== 'ten') {
          if (LaDau(t, '[') && LaDau(ds[bang.get(k) + 1], '(')) KiemThamSo(bang.get(k) + 1);
          continue;
        }
        if (LaDau(sau, ':')) {
          const ten = t.giaTri;
          if (!(LA_CAMEL.test(ten) || LA_PASCAL.test(ten) || LA_HANG.test(ten) || tenGiaiDoan1.has(ten))) {
            Bao(t.dong, 'ten-goi', `Khoá "${ten}" phải là camelCase không dấu (hoặc tên trường giai đoạn 1)`);
          }
        } else if (LaDau(sau, '(')) {
          KiemHam(t, 'Phương thức', PHUONG_THUC_DOI_TUONG_BAT_BUOC);
          KiemThamSo(k + 1);
        }
      }
    }

    // --- hàm khai báo, biểu thức hàm
    for (let k = 0; k < ds.length; k++) {
      const t = ds[k];
      if (!(t.loai === 'ten' && t.giaTri === 'function' && !LaTruocCham(k))) continue;
      let m = k + 1;
      if (LaDau(ds[m], '*')) m++;
      if (ds[m] && ds[m].loai === 'ten') { KiemHam(ds[m], 'Hàm'); m++; }
      if (LaDau(ds[m], '(')) KiemThamSo(m);
    }

    // --- tham số hàm mũi tên
    for (let k = 0; k < ds.length; k++) {
      if (!LaDau(ds[k], '=>')) continue;
      const truoc = ds[k - 1];
      if (LaDau(truoc, ')')) KiemThamSo(bang.get(k - 1));
      else if (truoc && truoc.loai === 'ten') KiemBien(truoc, 'Tham số');
    }

    // --- catch (loi)
    for (let k = 0; k < ds.length; k++) {
      if (ds[k].loai === 'ten' && ds[k].giaTri === 'catch' && LaDau(ds[k + 1], '(')) KiemRangBuoc(k + 2, bang.get(k + 1), 'Tham số');
    }

    // --- khai báo biến
    const LaHamKhoiTao = (m) => {
      if (ds[m] && ds[m].loai === 'ten' && ds[m].giaTri === 'async') m++;
      if (!ds[m]) return false;
      if (ds[m].loai === 'ten' && (ds[m].giaTri === 'function')) return true;
      if (ds[m].loai === 'ten' && LaDau(ds[m + 1], '=>')) return true;
      if (LaDau(ds[m], '(') && LaDau(ds[bang.get(m) + 1], '=>')) return true;
      return false;
    };
    for (let k = 0; k < ds.length; k++) {
      const t = ds[k];
      if (!(t.loai === 'ten' && ['const', 'let', 'var'].includes(t.giaTri) && !LaTruocCham(k))) continue;
      const laHang = t.giaTri === 'const';
      let m = k + 1;
      for (;;) {
        const dauRang = m;
        if (!ds[m]) break;
        let cuoiRang = m + 1;
        if (LaDau(ds[m], '{') || LaDau(ds[m], '[')) cuoiRang = bang.get(m) + 1;
        m = cuoiRang;
        if (LaDau(ds[m], '=')) {
          if (ds[dauRang].loai === 'ten' && LaHamKhoiTao(m + 1)) {
            KiemHam(ds[dauRang], 'Hàm');
          } else {
            KiemRangBuoc(dauRang, cuoiRang, 'Biến', { choPhepHang: laHang });
          }
          m++;
          // bỏ qua biểu thức khởi tạo
          while (m < ds.length) {
            const u = ds[m];
            if (bang.has(m) && bang.get(m) > m) { m = bang.get(m) + 1; continue; }
            if (LaDau(u, ',') || LaDau(u, ';') || (u.loai === 'dau' && [')', ']', '}'].includes(u.giaTri))) break;
            if (u.loai === 'ten' && TU_KHOA_DAU_CAU_LENH.has(u.giaTri) && u.dong > ds[m - 1].dong) break;
            m++;
          }
        } else {
          KiemRangBuoc(dauRang, cuoiRang, 'Biến', { choPhepHang: laHang });
        }
        if (LaDau(ds[m], ',')) { m++; continue; }
        break;
      }
    }
  }

  // ---------------------------------------------------------------- phụ thuộc tầng

  /**
   * Kiểm `import`/`export … from` chỉ đi xuống theo bảng DUOC_PHEP_NHAP.
   * @param {object} nguCanh
   */
  static KiemTraPhuThuoc({ duongDan, ds, Bao }) {
    const thuMucDau = duongDan.split('/')[0];
    const choPhep = DUOC_PHEP_NHAP[thuMucDau];
    const laGocGhep = TEP_GOC_GHEP.has(duongDan);
    const KiemNguon = (tuChuoi) => {
      const nguon = tuChuoi.giaTri.slice(1, -1);
      if (!nguon.startsWith('.') && !nguon.startsWith('/')) {
        if (!THU_MUC_NEN_TANG.has(thuMucDau)) Bao(tuChuoi.dong, 'phu-thuoc', `Chỉ cong/, tro-ly/ được nhập gói hoặc mô-đun nền tảng ("${nguon}")`);
        return;
      }
      const dich = posix.normalize(posix.join(posix.dirname(duongDan), nguon));
      if (dich.startsWith('..')) { Bao(tuChuoi.dong, 'phu-thuoc', `Nhập ra ngoài kho: "${nguon}"`); return; }
      const thuMucDich = dich.split('/')[0];
      if (THU_MUC_DU_LIEU.includes(thuMucDich)) return;
      if (thuMucDich === 'thu-vien-ngoai') {
        if (thuMucDau !== 'cong') Bao(tuChuoi.dong, 'phu-thuoc', 'Chỉ cong/ được nạp thu-vien-ngoai/');
        return;
      }
      if (!Object.hasOwn(TANG, thuMucDich)) { Bao(tuChuoi.dong, 'phu-thuoc', `Mã sản phẩm không được nhập "${dich}"`); return; }
      if (laGocGhep) return;
      if (!choPhep.includes(thuMucDich)) {
        Bao(tuChuoi.dong, 'phu-thuoc', `${thuMucDau}/ không được phụ thuộc ${thuMucDich}/ (chỉ đi xuống: ${choPhep.join(', ')})`);
      }
    };
    for (let k = 0; k < ds.length; k++) {
      const t = ds[k];
      if (t.loai !== 'ten') continue;
      if (t.giaTri === 'import' && !(ds[k - 1] && ds[k - 1].loai === 'dau' && ds[k - 1].giaTri === '.')) {
        if (ds[k + 1] && ds[k + 1].loai === 'chuoi') { KiemNguon(ds[k + 1]); continue; }
        if (ds[k + 1] && ds[k + 1].loai === 'dau' && ds[k + 1].giaTri === '(') {
          if (ds[k + 2] && ds[k + 2].loai === 'chuoi') KiemNguon(ds[k + 2]);
          else Bao(t.dong, 'phu-thuoc', 'import() động phải dùng chuỗi cố định');
          continue;
        }
      }
      if (t.giaTri === 'from' && ds[k + 1] && ds[k + 1].loai === 'chuoi') KiemNguon(ds[k + 1]);
    }
  }

  // ---------------------------------------------------------------- cấm dùng

  /**
   * Cấm eval, new Function, innerHTML với biến, gán location, window.open mang dữ liệu.
   * @param {object} nguCanh
   */
  static KiemTraCamDung({ duongDan, ds, bang, Bao }) {
    const LaDau = (t, giaTri) => t && t.loai === 'dau' && t.giaTri === giaTri;
    const LaTenGT = (t, giaTri) => t && t.loai === 'ten' && t.giaTri === giaTri;
    const TruocLaCham = (k) => LaDau(ds[k - 1], '.') || LaDau(ds[k - 1], '?.');
    const LaChuCoDinh = (t) => t && (t.loai === 'chuoi' || (t.loai === 'mau' && t.ketThuc && !t.coThayThe));
    const LaPhepGan = (t) => t && t.loai === 'dau' && ['=', '+=', '||=', '&&=', '??='].includes(t.giaTri);

    for (let k = 0; k < ds.length; k++) {
      const t = ds[k];
      if (t.loai !== 'ten') continue;
      const ten = t.giaTri;
      const sau = ds[k + 1];

      if (ten === 'eval' && !TruocLaCham(k)) Bao(t.dong, 'cam-eval', 'Cấm dùng eval');
      if (ten === 'Function' && !TruocLaCham(k) && (LaTenGT(ds[k - 1], 'new') || LaDau(sau, '('))) Bao(t.dong, 'cam-eval', 'Cấm dùng new Function / Function()');
      if ((ten === 'setTimeout' || ten === 'setInterval') && LaDau(sau, '(') && ds[k + 2] && (ds[k + 2].loai === 'chuoi' || ds[k + 2].loai === 'mau')) {
        Bao(t.dong, 'cam-eval', `Cấm truyền chuỗi mã cho ${ten}`);
      }
      if ((ten === 'innerHTML' || ten === 'outerHTML') && TruocLaCham(k) && LaPhepGan(sau)) {
        const vePhai = ds[k + 2];
        const sauVePhai = ds[k + 3];
        const ketThucCauLenh = !sauVePhai || LaDau(sauVePhai, ';') || LaDau(sauVePhai, '}') || LaDau(sauVePhai, ')') || LaDau(sauVePhai, ',') || sauVePhai.dong > vePhai.dong;
        if (!(sau.giaTri === '=' && LaChuCoDinh(vePhai) && ketThucCauLenh)) Bao(t.dong, 'cam-innerhtml', `Cấm gán ${ten} với dữ liệu; dùng textContent`);
      }
      if (ten === 'insertAdjacentHTML' && TruocLaCham(k)) Bao(t.dong, 'cam-innerhtml', 'Cấm dùng insertAdjacentHTML');
      if (ten === 'createContextualFragment' && TruocLaCham(k)) Bao(t.dong, 'cam-innerhtml', 'Cấm dùng createContextualFragment');
      if (ten === 'srcdoc' && TruocLaCham(k) && LaPhepGan(sau)) Bao(t.dong, 'cam-innerhtml', 'Cấm gán srcdoc');
      if ((ten === 'write' || ten === 'writeln') && TruocLaCham(k) && LaTenGT(ds[k - 2], 'document')) Bao(t.dong, 'cam-innerhtml', 'Cấm dùng document.write');

      if (ten === 'location') {
        const truocCham = TruocLaCham(k);
        const laToanCuc = !truocCham || ['window', 'document', 'globalThis', 'self', 'top', 'parent'].includes(ds[k - 2] && ds[k - 2].giaTri);
        const laKhaiBao = ds[k - 1] && ds[k - 1].loai === 'ten' && ['let', 'const', 'var'].includes(ds[k - 1].giaTri);
        if (laToanCuc && !laKhaiBao) {
          if (LaPhepGan(sau)) Bao(t.dong, 'cam-location', 'Cấm gán location');
          if (LaDau(sau, '.') && ds[k + 2]) {
            const tt = ds[k + 2].giaTri;
            if (THUOC_TINH_LOCATION.has(tt) && LaPhepGan(ds[k + 3])) Bao(t.dong, 'cam-location', `Cấm gán location.${tt}`);
            if ((tt === 'assign' || tt === 'replace') && LaDau(ds[k + 3], '(')) Bao(t.dong, 'cam-location', `Cấm gọi location.${tt}`);
          }
        }
      }

      if (ten === 'open' && TruocLaCham(k) && ['window', 'globalThis', 'self'].includes(ds[k - 2] && ds[k - 2].giaTri) && LaDau(sau, '(')) {
        if (duongDan !== TEP_DUOC_MO_CUA_SO) {
          Bao(t.dong, 'cam-window-open', `Chỉ ${TEP_DUOC_MO_CUA_SO} được gọi window.open`);
        } else {
          // đối số đầu không được ghép chuỗi, không có thay thế, không gọi hàm
          const viTriDong = bang.get(k + 1);
          for (let m = k + 2; m < viTriDong; m++) {
            const u = ds[m];
            if (LaDau(u, ',')) break;
            if (LaDau(u, '+') || LaDau(u, '(') || (u.loai === 'mau' && u.coThayThe)) {
              Bao(t.dong, 'cam-window-open', 'window.open chỉ được mở địa chỉ cố định, không kèm dữ liệu');
              break;
            }
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------- API nền tảng

  /**
   * Chỉ `cong/`, `tro-ly/` được chạm API nền tảng.
   * @param {object} nguCanh
   */
  static KiemTraApiNenTang({ ds, Bao }) {
    const LaDau = (t, giaTri) => t && t.loai === 'dau' && t.giaTri === giaTri;
    for (let k = 0; k < ds.length; k++) {
      const t = ds[k];
      if (t.loai !== 'ten') continue;
      const truocCham = LaDau(ds[k - 1], '.') || LaDau(ds[k - 1], '?.');
      if (!truocCham && API_NEN_TANG_TOAN_CUC.has(t.giaTri) && !LaDau(ds[k + 1], ':')) {
        Bao(t.dong, 'api-nen-tang', `"${t.giaTri}" là API nền tảng – chỉ dùng trong cong/, tro-ly/`);
      }
      if (!truocCham && (LaDau(ds[k + 1], '.') || LaDau(ds[k + 1], '?.')) && ds[k + 2] && ds[k + 2].loai === 'ten') {
        const cap = `${t.giaTri}.${ds[k + 2].giaTri}`;
        if (API_NEN_TANG_THANH_VIEN.has(cap)) Bao(t.dong, 'api-nen-tang', `"${cap}" là API nền tảng – chỉ dùng trong cong/, tro-ly/`);
      }
    }
  }

  /**
   * Chạy từ dòng lệnh: in vi phạm, trả mã thoát.
   * @param {string} thuMucGoc
   * @returns {number} 0 nếu không có vi phạm
   */
  static Chay(thuMucGoc) {
    const viPham = KiemTraTenGoi.KiemTraKho(thuMucGoc);
    for (const v of viPham) console.error(`${v.tep}:${v.dong} [${v.quyTac}] ${v.thongDiep}`);
    console.log(`KiemTraTenGoi: ${viPham.length} vi phạm.`);
    return viPham.length ? 1 : 0;
  }
}

const tepNay = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === tepNay) {
  process.exitCode = KiemTraTenGoi.Chay(join(dirname(tepNay), '..'));
}
