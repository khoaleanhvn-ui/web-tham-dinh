/**
 * Bộ tách từ (tokenizer) JavaScript tối giản cho các công cụ kiểm trong `cong-cu/`.
 * Không phụ thuộc gói ngoài. Đủ để nhận biết: tên, chuỗi, mẫu chuỗi (template), biểu thức
 * chính quy, số, dấu câu; bỏ chú thích. Không phải bộ phân tích cú pháp đầy đủ.
 */

const DAU_CAU = [
  '>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=',
  '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=',
  '%=', '&=', '|=', '^=', '**', '<<', '>>',
  '{', '}', '(', ')', '[', ']', ';', ',', '<', '>', '+', '-', '*', '/', '%', '&', '|', '^',
  '!', '~', '?', ':', '=', '.', '@',
];

/** Từ khoá sau đó dấu "/" mở đầu biểu thức chính quy (không phải phép chia). */
const TU_KHOA_TRUOC_REGEX = new Set([
  'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do',
  'else', 'yield', 'await',
]);

const KY_TU_DAU_TEN = /[\p{ID_Start}$_]/u;
const KY_TU_TRONG_TEN = /[\p{ID_Continue}$‌‍]/u;

export class BoTachTuJs {
  /**
   * Tách mã nguồn thành danh sách từ.
   * @param {string} maNguon
   * @returns {{loai: string, giaTri: string, dong: number, coThayThe?: boolean}[]}
   *   loai: 'ten' | 'rieng' (#ten) | 'chuoi' | 'mau' (template) | 'regex' | 'so' | 'dau'.
   *   Với 'mau': coThayThe = true nếu có `${...}`; phần trong `${}` được tách thành các từ thường
   *   nằm giữa từ 'mau' mở (giaTri bắt đầu bằng "`") và từ 'mau' đóng.
   * @throws {Error} khi gặp chuỗi, chú thích, mẫu chuỗi không đóng.
   */
  static Tach(maNguon) {
    const ds = [];
    const ngan = []; // ngăn xếp: 'ma' cho "{" thường, 'mau' cho "${"
    let i = 0;
    let dong = 1;
    const n = maNguon.length;

    const DemDong = (tu, den) => {
      for (let k = tu; k < den; k++) if (maNguon[k] === '\n') dong++;
    };
    const TuTruocCoNghia = () => (ds.length ? ds[ds.length - 1] : null);

    const DocMau = (batDau, tuMo) => {
      // đọc phần chữ của template từ vị trí batDau cho tới "`" hoặc "${"
      let k = batDau;
      const dongDau = dong;
      while (k < n) {
        const c = maNguon[k];
        if (c === '\\') { k += 2; continue; }
        if (c === '`') {
          DemDong(batDau, k + 1);
          ds.push({ loai: 'mau', giaTri: (tuMo ? '`' : '}') + maNguon.slice(batDau, k + 1), dong: dongDau, coThayThe: !tuMo, ketThuc: true });
          return k + 1;
        }
        if (c === '$' && maNguon[k + 1] === '{') {
          DemDong(batDau, k + 2);
          ds.push({ loai: 'mau', giaTri: (tuMo ? '`' : '}') + maNguon.slice(batDau, k + 2), dong: dongDau, coThayThe: true, ketThuc: false });
          ngan.push('mau');
          return k + 2;
        }
        k++;
      }
      throw new Error(`Mẫu chuỗi không đóng (dòng ${dongDau})`);
    };

    while (i < n) {
      const c = maNguon[i];
      if (c === '\n') { dong++; i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === '﻿' || c === ' ') { i++; continue; }
      if (c === '/' && maNguon[i + 1] === '/') {
        while (i < n && maNguon[i] !== '\n') i++;
        continue;
      }
      if (c === '/' && maNguon[i + 1] === '*') {
        const cuoi = maNguon.indexOf('*/', i + 2);
        if (cuoi < 0) throw new Error(`Chú thích không đóng (dòng ${dong})`);
        DemDong(i, cuoi + 2);
        i = cuoi + 2;
        continue;
      }
      if (c === '"' || c === "'") {
        let k = i + 1;
        while (k < n && maNguon[k] !== c) {
          if (maNguon[k] === '\\') k++;
          if (maNguon[k] === '\n') throw new Error(`Chuỗi không đóng (dòng ${dong})`);
          k++;
        }
        if (k >= n) throw new Error(`Chuỗi không đóng (dòng ${dong})`);
        ds.push({ loai: 'chuoi', giaTri: maNguon.slice(i, k + 1), dong });
        i = k + 1;
        continue;
      }
      if (c === '`') {
        i = DocMau(i + 1, true);
        continue;
      }
      if (c === '}' && ngan.length && ngan[ngan.length - 1] === 'mau') {
        ngan.pop();
        i = DocMau(i + 1, false);
        continue;
      }
      if (c === '#' && i + 1 < n && KY_TU_DAU_TEN.test(maNguon[i + 1])) {
        let k = i + 1;
        while (k < n && KY_TU_TRONG_TEN.test(maNguon[k])) k++;
        ds.push({ loai: 'rieng', giaTri: maNguon.slice(i + 1, k), dong });
        i = k;
        continue;
      }
      if (c === '#' && i === 0 && maNguon[1] === '!') { // dòng shebang
        while (i < n && maNguon[i] !== '\n') i++;
        continue;
      }
      if (KY_TU_DAU_TEN.test(c) || c === '\\') {
        let k = i;
        while (k < n && (KY_TU_TRONG_TEN.test(maNguon[k]) || maNguon[k] === '\\')) k++;
        ds.push({ loai: 'ten', giaTri: maNguon.slice(i, k), dong });
        i = k;
        continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(maNguon[i + 1] || ''))) {
        let k = i;
        while (k < n && /[0-9A-Za-z_.]/.test(maNguon[k])) {
          if ((maNguon[k] === 'e' || maNguon[k] === 'E') && (maNguon[k + 1] === '+' || maNguon[k + 1] === '-') && !/^0[xX]/.test(maNguon.slice(i, k))) k++;
          k++;
        }
        ds.push({ loai: 'so', giaTri: maNguon.slice(i, k), dong });
        i = k;
        continue;
      }
      if (c === '/') {
        const truoc = TuTruocCoNghia();
        const laRegex = !truoc
          || (truoc.loai === 'dau' && ![')', ']', '}'].includes(truoc.giaTri) && truoc.giaTri !== '++' && truoc.giaTri !== '--')
          || (truoc.loai === 'ten' && TU_KHOA_TRUOC_REGEX.has(truoc.giaTri));
        if (laRegex) {
          let k = i + 1;
          let trongLop = false;
          while (k < n) {
            const d = maNguon[k];
            if (d === '\\') { k += 2; continue; }
            if (d === '\n') throw new Error(`Biểu thức chính quy không đóng (dòng ${dong})`);
            if (d === '[') trongLop = true;
            else if (d === ']') trongLop = false;
            else if (d === '/' && !trongLop) break;
            k++;
          }
          k++;
          while (k < n && /[a-z]/.test(maNguon[k])) k++;
          ds.push({ loai: 'regex', giaTri: maNguon.slice(i, k), dong });
          i = k;
          continue;
        }
      }
      const dau = DAU_CAU.find((d) => maNguon.startsWith(d, i));
      if (!dau) throw new Error(`Ký tự không nhận ra "${c}" (dòng ${dong})`);
      if (dau === '{' || dau === '}') {
        if (dau === '{') ngan.push('ma');
        else ngan.pop();
      }
      ds.push({ loai: 'dau', giaTri: dau, dong });
      i += dau.length;
    }
    return ds;
  }

  /**
   * Tạo bảng cặp ngoặc: vị trí ngoặc mở → vị trí ngoặc đóng tương ứng và ngược lại.
   * Từ 'mau' mở có `${` được xem như ngoặc mở, từ 'mau' đóng tương ứng là ngoặc đóng.
   * @param {ReturnType<typeof BoTachTuJs.Tach>} ds
   * @returns {Map<number, number>}
   */
  static GhepNgoac(ds) {
    const bang = new Map();
    const ngan = [];
    const MO = { '(': ')', '[': ']', '{': '}' };
    for (let k = 0; k < ds.length; k++) {
      const t = ds[k];
      if (t.loai === 'dau' && MO[t.giaTri]) ngan.push(k);
      else if (t.loai === 'mau' && t.giaTri.startsWith('`') && !t.ketThuc) ngan.push(k);
      else if ((t.loai === 'dau' && [')', ']', '}'].includes(t.giaTri)) || (t.loai === 'mau' && t.giaTri.startsWith('}'))) {
        const mo = ngan.pop();
        if (mo === undefined) continue;
        bang.set(mo, k);
        bang.set(k, mo);
        // mẫu chuỗi có nhiều đoạn "${": đoạn giữa vừa đóng vừa mở
        if (t.loai === 'mau' && !t.ketThuc) ngan.push(k);
      }
    }
    return bang;
  }
}
