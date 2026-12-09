/** Ngữ nghĩa chuỗi của Python dùng khi sao y giai đoạn 1 (isupper, capitalize, split…). */
export class TienIchChu {
  /** Ký tự có phân biệt hoa thường. */
  static CoHoaThuong(c) {
    return c.toLowerCase() !== c.toUpperCase();
  }

  /** str.isupper(): có ít nhất một ký tự hoa thường và mọi ký tự đó đều hoa. */
  static LaHoa(s) {
    let coChu = false;
    for (const c of s) {
      if (TienIchChu.CoHoaThuong(c)) {
        coChu = true;
        if (c !== c.toUpperCase() || c === c.toLowerCase()) return false;
      }
    }
    return coChu;
  }

  /** str.capitalize(). */
  static VietHoaDau(s) {
    if (!s) return s;
    const [dau, ...con] = [...s];
    return dau.toUpperCase() + con.join('').toLowerCase();
  }

  /** str.split() không tham số. */
  static TachKhoangTrang(s) {
    return s.split(/\s+/u).filter(Boolean);
  }

  /** str.isalpha() cho một ký tự. */
  static LaChuCai(c) {
    return /^\p{L}$/u.test(c);
  }

  /** str.isdigit(). */
  static LaChuSo(s) {
    return s.length > 0 && /^\p{Nd}+$/u.test(s);
  }

  /** Số ngày của tháng (calendar.monthrange). */
  static SoNgayTrongThang(nam, thang) {
    return new Date(Date.UTC(nam, thang, 0)).getUTCDate();
  }

  /** So sánh khoá bộ (tuple) để sắp xếp ổn định như sorted(key=...). */
  static SoSanhKhoa(a, b) {
    for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
      if (a[i] === b[i]) continue;
      if (a[i] === undefined) return -1;
      if (b[i] === undefined) return 1;
      return a[i] < b[i] ? -1 : 1;
    }
    return 0;
  }

  /** sorted(ds, key=hamKhoa) – ổn định. */
  static SapXep(ds, hamKhoa) {
    return ds.map((x, i) => [hamKhoa(x), i, x])
      .sort((a, b) => TienIchChu.SoSanhKhoa(a[0], b[0]) || a[1] - b[1])
      .map((x) => x[2]);
  }
}
