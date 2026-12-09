import { TrinhSuaDoiTheoDoi } from '../../van-ban/TrinhSuaDoiTheoDoi.js';

/** Kiểm `cu`, `chen_sau`, `neo` có thật ở đoạn; kiểm mã băm đoạn của gói. */
export class BoKiemNeo {
  static ChuanLan(lan) {
    const n = Number.parseInt(lan ?? 1, 10);
    return Number.isInteger(n) && n > 0 ? n : 1;
  }

  /**
   * Khoảng [đầu, cuối) mà một sửa đổi chạm tới trên chữ gốc, hoặc null nếu không thấy neo.
   * @param {object} s sua_doi
   * @param {string} text
   * @returns {[number, number]|null}
   */
  static KhoangSuaDoi(s, text) {
    if (s.chen_sau) {
      const k = TrinhSuaDoiTheoDoi.Tim(text, s.chen_sau, BoKiemNeo.ChuanLan(s.lan));
      return k === null ? null : [k + s.chen_sau.length, k + s.chen_sau.length];
    }
    const cu = s.cu || '';
    if (!cu) return text.trim() ? null : [0, 0];
    const k = TrinhSuaDoiTheoDoi.Tim(text, cu, BoKiemNeo.ChuanLan(s.lan), Number.isInteger(s.vi_tri) ? s.vi_tri : null);
    return k === null ? null : [k, k + cu.length];
  }

  /** @returns {boolean} */
  static KiemDeXuat(d, text) {
    if (d.doan === null || d.doan === undefined || !d.neo) return true;
    return TrinhSuaDoiTheoDoi.Tim(text, d.neo, BoKiemNeo.ChuanLan(d.lan)) !== null;
  }

  /** Hai khoảng chồng nhau (chèn tại cùng chỗ cũng tính là chồng). */
  static ChongLan(a, b) {
    if (a[0] === a[1] || b[0] === b[1]) return a[0] <= b[1] && b[0] <= a[1];
    return a[0] < b[1] && b[0] < a[1];
  }

  /**
   * Các đoạn có mã băm lệch so với gói.
   * @param {Record<string,string>} maBamGoi
   * @param {Record<string,string>} maBamHienTai
   * @returns {number[]}
   */
  static SoMaBam(maBamGoi, maBamHienTai) {
    return Object.keys(maBamGoi || {}).filter((k) => maBamHienTai[k] !== maBamGoi[k]).map(Number);
  }
}
