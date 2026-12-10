/**
 * Quy tắc kiểm tra trừu tượng: mỗi bộ dò của `kiem_tra_tu_dong.py` là một lớp con.
 * Lớp con ghi đè `Kiem(doan, chu, phatHien, boiCanh)`; `phatHien` là mảng dạng giai đoạn 1
 * `{doan, vi_tri, cu, moi, nhom, chac_chan, ly_do}`.
 */
export class QuyTacKiemTra {
  /** Lớp chữ cái tiếng Việt dùng trong mọi mẫu (CHU của giai đoạn 1). */
  static CHU = 'A-Za-zÀ-ỹĐđ';

  /**
   * @param {object} boiCanh `{cauHinh, duLieu}`
   */
  constructor(boiCanh = {}) {
    this.cauHinh = boiCanh.cauHinh || {};
    this.duLieu = boiCanh.duLieu || {};
  }

  /** @returns {string} tên hiển thị của quy tắc */
  get Ten() {
    return 'Quy tắc';
  }

  /**
   * @param {number} doan số thứ tự đoạn
   * @param {string} chu chữ của đoạn
   * @param {object[]} phatHien mảng nhận phát hiện
   * @param {{vung: Array<[number, number]>, laDongDiaDanh: boolean}} boiCanhDoan
   */
  Kiem(doan, chu, phatHien, boiCanhDoan) {
    void doan; void chu; void phatHien; void boiCanhDoan;
    throw new Error('Lớp con phải cài đặt Kiem');
  }

  /** Các khoảng nằm trong ngoặc kép (không tự sửa bên trong) – vung_trich_dan. */
  static VungTrichDan(chu) {
    return [...chu.matchAll(/["“][^"”]{1,400}["”]/gu)].map((m) => [m.index, m.index + m[0].length]);
  }

  /** @returns {boolean} vị trí s nằm trong một vùng trích dẫn */
  static Trong(vung, s) {
    return vung.some(([a, b]) => a <= s && s < b);
  }
}
