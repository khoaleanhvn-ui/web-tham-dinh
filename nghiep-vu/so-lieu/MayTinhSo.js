import { SoThapPhan } from './SoThapPhan.js';

/**
 * Đọc, viết số kiểu Việt Nam; tính biểu thức an toàn; đọc số bằng chữ
 * (sao y `doc_so_vn`, `viet_so_vn`, `tinh`, `chu_sang_so` của giai đoạn 1). Không dùng eval.
 */
export class MayTinhSo {
  /**
   * '1.234.567,89' → 1234567.89; '12,5' → 12.5; '1.234' → 1234; không đọc được → null.
   * @param {string} chuoi
   * @returns {SoThapPhan|null}
   */
  static DocSoVn(chuoi) {
    let s = String(chuoi).trim().replace(/[  ]/gu, '');
    s = s.replace(/%+$/u, '');
    if (!s) return null;
    if (/^\p{Nd}{1,3}(\.\p{Nd}{3})+(,\p{Nd}+)?$/u.test(s)) return MayTinhSo.TuChuSo(s.replace(/\./gu, '').replace(',', '.'));
    if (/^\p{Nd}+(,\p{Nd}+)?$/u.test(s)) return MayTinhSo.TuChuSo(s.replace(',', '.'));
    if (/^\p{Nd}+\.\p{Nd}+$/u.test(s)) return MayTinhSo.TuChuSo(s);
    return null;
  }

  /** Đổi chữ số Unicode (Nd) sang ASCII rồi đọc. */
  static TuChuSo(s) {
    const ascii = s.replace(/\p{Nd}/gu, (c) => {
      const ma = c.codePointAt(0);
      if (ma >= 48 && ma <= 57) return c;
      // khối chữ số Unicode liên tiếp 10 ký tự: lấy hàng đơn vị theo mã
      for (let goc = ma; goc > ma - 10; goc -= 1) {
        if (!/\p{Nd}/u.test(String.fromCodePoint(goc - 1))) return String((ma - goc) % 10);
      }
      return '0';
    });
    try { return SoThapPhan.Tu(ascii); } catch { return null; }
  }

  /**
   * @param {SoThapPhan} x @param {number} [soLe]
   * @returns {SoThapPhan}
   */
  static LamTron(x, soLe = 2) {
    return SoThapPhan.Tu(x).LamTron(soLe);
  }

  /**
   * SoThapPhan → "1.234.567,89"; bỏ ",00" trừ khi giữ số lẻ.
   * @param {SoThapPhan} x @param {number} [soLe] @param {boolean} [giuSoLe]
   */
  static VietSoVn(x, soLe = 2, giuSoLe = false) {
    const tron = MayTinhSo.LamTron(x, soLe);
    const am = tron.LaAm() && !tron.LaKhong();
    const chuoi = tron.TuyetDoi().toString();
    let [nguyen, le = ''] = chuoi.split('.');
    const nhom = [];
    while (nguyen.length > 3) { nhom.unshift(nguyen.slice(-3)); nguyen = nguyen.slice(0, -3); }
    nhom.unshift(nguyen);
    let ketQua = nhom.join('.');
    if (!giuSoLe) le = le.replace(/0+$/u, '');
    if (le) ketQua += `,${le}`;
    return (am ? '-' : '') + ketQua;
  }

  // ------------------------------------------------------------ biểu thức

  /** Tách từ tố biểu thức. */
  static TachTuTo(bieuThuc) {
    const ds = [];
    const s = bieuThuc;
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/u.test(c)) { i += 1; continue; }
      const so = /^(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)/u.exec(s.slice(i));
      if (so) { ds.push({ loai: 'so', giaTri: so[1] }); i += so[1].length; continue; }
      const ten = /^[A-Za-z_][A-Za-z0-9_]*/u.exec(s.slice(i));
      if (ten) { ds.push({ loai: 'ten', giaTri: ten[0] }); i += ten[0].length; continue; }
      if (c === '\'' || c === '"') {
        const ket = s.indexOf(c, i + 1);
        if (ket < 0) throw new Error('Thiếu dấu đóng chuỗi');
        ds.push({ loai: 'chuoi', giaTri: s.slice(i + 1, ket) });
        i = ket + 1;
        continue;
      }
      if (s.startsWith('**', i) || s.startsWith('//', i)) throw new Error('Phép toán không được phép');
      if ('+-*/(),[]'.includes(c)) { ds.push({ loai: 'dau', giaTri: c }); i += 1; continue; }
      throw new Error(`Ký tự không được phép: ${c}`);
    }
    return ds;
  }

  /**
   * Tính biểu thức: + − × ÷ ( ), sum([...]), round(x, n), abs(x), vn('…'); số kiểu máy.
   * @param {string} bieuThuc
   * @returns {SoThapPhan}
   * @throws {Error} biểu thức không hợp lệ
   */
  static Tinh(bieuThuc) {
    const ds = MayTinhSo.TachTuTo(String(bieuThuc).trim());
    let k = 0;
    const Xem = () => ds[k];
    const La = (giaTri) => ds[k] && ds[k].loai === 'dau' && ds[k].giaTri === giaTri;
    const Can = (giaTri) => { if (!La(giaTri)) throw new Error(`Thiếu "${giaTri}"`); k += 1; };
    const LaSo = (v) => v instanceof SoThapPhan;
    const KiemSo = (v) => { if (!LaSo(v)) throw new Error('Cần một số'); return v; };

    const BieuThuc = () => {
      let trai = Hang();
      while (La('+') || La('-')) {
        const dau = ds[k].giaTri; k += 1;
        const phai = Hang();
        trai = dau === '+' ? KiemSo(trai).Cong(KiemSo(phai)) : KiemSo(trai).Tru(KiemSo(phai));
      }
      return trai;
    };
    const Hang = () => {
      let trai = MotNgoi();
      while (La('*') || La('/')) {
        const dau = ds[k].giaTri; k += 1;
        const phai = MotNgoi();
        trai = dau === '*' ? KiemSo(trai).Nhan(KiemSo(phai)) : KiemSo(trai).Chia(KiemSo(phai));
      }
      return trai;
    };
    const MotNgoi = () => {
      if (La('-')) { k += 1; return KiemSo(MotNgoi()).Am(); }
      if (La('+')) { k += 1; return KiemSo(MotNgoi()); }
      return Goc();
    };
    const Goc = () => {
      const t = Xem();
      if (!t) throw new Error('Biểu thức bị cụt');
      if (t.loai === 'so') { k += 1; return SoThapPhan.Tu(t.giaTri); }
      if (La('(')) { k += 1; const v = BieuThuc(); Can(')'); return v; }
      if (La('[')) {
        k += 1;
        const ds2 = [];
        while (!La(']')) { ds2.push(BieuThuc()); if (!La(']')) Can(','); }
        k += 1;
        return ds2;
      }
      if (t.loai === 'ten') {
        k += 1;
        Can('(');
        if (t.giaTri === 'vn') {
          const chuoi = Xem();
          if (!chuoi || chuoi.loai !== 'chuoi') throw new Error('vn() cần một chuỗi số');
          k += 1;
          Can(')');
          const v = MayTinhSo.DocSoVn(chuoi.giaTri);
          if (v === null) throw new Error(`Không đọc được số '${chuoi.giaTri}'`);
          return v;
        }
        const thamSo = [];
        while (!La(')')) { thamSo.push(BieuThuc()); if (!La(')')) Can(','); }
        k += 1;
        if (t.giaTri === 'sum') {
          if (!Array.isArray(thamSo[0])) throw new Error('sum() cần danh sách');
          return thamSo[0].reduce((a, b) => a.Cong(KiemSo(b)), SoThapPhan.KHONG);
        }
        if (t.giaTri === 'abs') return KiemSo(thamSo[0]).TuyetDoi();
        if (t.giaTri === 'round') {
          const soLe = thamSo.length > 1 ? Number(KiemSo(thamSo[1]).PhanNguyen()) : 0;
          return KiemSo(thamSo[0]).LamTron(soLe);
        }
        throw new Error(`Hàm không được phép: ${t.giaTri}`);
      }
      throw new Error('Biểu thức không được phép');
    };
    const ketQua = BieuThuc();
    if (k !== ds.length) throw new Error('Biểu thức không được phép');
    return ketQua;
  }

  // ------------------------------------------------------------ số bằng chữ

  static SO = Object.freeze({
    'không': 0n, 'một': 1n, 'mốt': 1n, hai: 2n, ba: 3n, 'bốn': 4n, 'tư': 4n, 'năm': 5n, 'lăm': 5n,
    'nhăm': 5n, 'sáu': 6n, 'bảy': 7n, 'bẩy': 7n, 'tám': 8n, 'chín': 9n,
  });

  static THANG = Object.freeze({ 'nghìn': 1000n, 'ngàn': 1000n, 'triệu': 1000000n, 'tỷ': 1000000000n, 'tỉ': 1000000000n });

  static BO_TU = new Set(['đồng', 'chẵn', 'và', 'lẻ_', 'bằng', 'chữ', 'vnđ', 'vnd']);

  static ChuanTu(s) {
    return s.toLowerCase().normalize('NFC').match(/[a-zà-ỹđ]+/gu) || [];
  }

  /**
   * 'Hai tỷ ba trăm linh năm triệu đồng' → 2305000000; không đọc được → null.
   * @param {string} cum
   * @returns {SoThapPhan|null}
   */
  static ChuSangSo(cum) {
    const tu = MayTinhSo.ChuanTu(cum).filter((t) => !MayTinhSo.BO_TU.has(t));
    const viTriPhay = tu.indexOf('phẩy') >= 0 ? tu.indexOf('phẩy') : tu.indexOf('phảy');
    if (viTriPhay >= 0) {
      const nguyen = MayTinhSo.ChuSangSo(tu.slice(0, viTriPhay).join(' '));
      let phanLe = tu.slice(viTriPhay + 1);
      if (nguyen === null || !phanLe.length) return null;
      let soKhong = 0;
      while (phanLe.length && phanLe[0] === 'không') { soKhong += 1; phanLe = phanLe.slice(1); }
      const le = phanLe.length ? MayTinhSo.ChuSangSo(phanLe.join(' ')) : SoThapPhan.KHONG;
      if (le === null) return null;
      return nguyen.Cong(SoThapPhan.Tu(`0.${'0'.repeat(soKhong)}${le.PhanNguyen().toString()}`));
    }
    let tong = 0n;
    let khoi = 0n;
    let d = null;
    let coSo = false;
    for (const t of tu) {
      if (Object.hasOwn(MayTinhSo.SO, t)) {
        if (d !== null) khoi += d * 10n;
        d = MayTinhSo.SO[t];
        coSo = true;
      } else if (t === 'mười') {
        khoi += 10n;
        coSo = true;
      } else if (t === 'mươi') {
        khoi += (d !== null ? d : 1n) * 10n;
        d = null;
      } else if (t === 'trăm') {
        khoi += (d !== null ? d : 1n) * 100n;
        d = null;
      } else if (t === 'linh' || t === 'lẻ') {
        continue;
      } else if (Object.hasOwn(MayTinhSo.THANG, t)) {
        const s = MayTinhSo.THANG[t];
        const giaTri = khoi + (d || 0n);
        if (tong < s) tong = (tong + giaTri) * s;
        else tong += giaTri * s;
        khoi = 0n;
        d = null;
      } else {
        return null;
      }
    }
    if (!coSo) return null;
    return new SoThapPhan(tong + khoi + (d || 0n), 0);
  }
}
