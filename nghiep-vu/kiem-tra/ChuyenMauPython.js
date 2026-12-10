/**
 * Dịch mẫu biểu thức chính quy viết theo Python (`re`, chuỗi Unicode) sang JavaScript cờ `u`
 * để kết quả trùng giai đoạn 1: `\w` → `[\p{L}\p{N}_]`, `\d` → `\p{Nd}`, `\b` → ranh giới Unicode
 * (CLAUDE.md mục 2: không dùng `\w`, `\b` ASCII của JavaScript cho chữ tiếng Việt).
 */
export class ChuyenMauPython {
  static CHU_TU = '\\p{L}\\p{N}_';

  static RANH_GIOI = '(?:(?<=[\\p{L}\\p{N}_])(?![\\p{L}\\p{N}_])|(?<![\\p{L}\\p{N}_])(?=[\\p{L}\\p{N}_]))';

  static KHONG_RANH_GIOI = '(?:(?<=[\\p{L}\\p{N}_])(?=[\\p{L}\\p{N}_])|(?<![\\p{L}\\p{N}_])(?![\\p{L}\\p{N}_]))';

  static boNho = new Map();

  /**
   * @param {string} mau mẫu kiểu Python
   * @returns {string} mẫu JavaScript (dùng với cờ `u`)
   */
  static Dich(mau) {
    const GACH = '\\';
    let ketQua = '';
    let trongLop = false;
    for (let i = 0; i < mau.length; i += 1) {
      const c = mau[i];
      if (c === GACH && i + 1 < mau.length) {
        const sau = mau[i + 1];
        i += 1;
        if (sau === 'w') ketQua += trongLop ? ChuyenMauPython.CHU_TU : `[${ChuyenMauPython.CHU_TU}]`;
        else if (sau === 'W') ketQua += trongLop ? `${GACH}W` : `[^${ChuyenMauPython.CHU_TU}]`;
        else if (sau === 'd') ketQua += `${GACH}p{Nd}`;
        else if (sau === 'D') ketQua += trongLop ? `${GACH}D` : `${GACH}P{Nd}`;
        else if (sau === 'b') ketQua += trongLop ? `${GACH}x08` : ChuyenMauPython.RANH_GIOI;
        else if (sau === 'B') ketQua += ChuyenMauPython.KHONG_RANH_GIOI;
        else if (sau === 'A') ketQua += '^';
        else if (sau === 'Z') ketQua += '$';
        else if (/[\p{L}\p{N}]/u.test(sau) && !'sSnrtfvux0123456789pPkc'.includes(sau)) ketQua += sau;
        else if (sau === '-' && !trongLop) ketQua += '-';
        else ketQua += GACH + sau;
        continue;
      }
      if (c === '[' && !trongLop) {
        trongLop = true;
        ketQua += c;
        if (mau[i + 1] === '^') { ketQua += '^'; i += 1; }
        if (mau[i + 1] === ']') { ketQua += `${GACH}]`; i += 1; }
        continue;
      }
      if (c === ']' && trongLop) { trongLop = false; ketQua += c; continue; }
      if (trongLop && '[{}()|/'.includes(c)) { ketQua += GACH + c; continue; }
      if (c === '(' && mau.startsWith('(?P<', i)) { ketQua += '(?<'; i += 3; continue; }
      ketQua += c;
    }
    return ketQua;
  }

  /**
   * @param {string} mau mẫu Python
   * @param {string} [co] cờ thêm (luôn có `u`)
   * @returns {RegExp}
   */
  static Tao(mau, co = 'g') {
    const khoa = `${co}\u0000${mau}`;
    if (!ChuyenMauPython.boNho.has(khoa)) {
      ChuyenMauPython.boNho.set(khoa, new RegExp(ChuyenMauPython.Dich(mau), co.includes('u') ? co : `${co}u`));
    }
    const mauDaTao = ChuyenMauPython.boNho.get(khoa);
    mauDaTao.lastIndex = 0;
    return mauDaTao;
  }

  /** Thoát ký tự đặc biệt như re.escape. */
  static Thoat(chuoi) {
    return chuoi.replace(/[.*+?^${}()|[\]\\/-]/gu, '\\$&');
  }

  /**
   * Mọi kết quả khớp (như re.finditer).
   * @param {string} mau @param {string} chuoi @param {string} [co]
   * @returns {RegExpExecArray[]}
   */
  static TimTatCa(mau, chuoi, co = 'g') {
    return [...chuoi.matchAll(ChuyenMauPython.Tao(mau, co.includes('g') ? co : `g${co}`))];
  }

  /** re.search: kết quả đầu hoặc null. */
  static Tim(mau, chuoi, co = '') {
    return ChuyenMauPython.Tao(mau, co.replace('g', '')).exec(chuoi);
  }

  /** re.match: khớp từ đầu chuỗi. */
  static KhopDau(mau, chuoi, co = '') {
    return ChuyenMauPython.Tao(mau, `${co.replace('g', '')}y`).exec(chuoi);
  }

  /** re.fullmatch. */
  static KhopToanBo(mau, chuoi, co = '') {
    return ChuyenMauPython.Tao(`^(?:${mau})$`, co.replace('g', '')).exec(chuoi);
  }
}
