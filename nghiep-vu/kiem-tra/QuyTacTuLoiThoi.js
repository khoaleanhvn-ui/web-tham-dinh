import { QuyTacKiemTra } from './QuyTacKiemTra.js';
import { ChuyenMauPython } from './ChuyenMauPython.js';

/**
 * Cụm từ nghi lỗi thời sau sắp xếp bộ máy 2025 (do_loi_thoi) – chỉ đề xuất.
 * Ghi vào danh sách riêng `tu_loi_thoi`, không vào `phat_hien`.
 */
export class QuyTacTuLoiThoi extends QuyTacKiemTra {
  get Ten() { return 'Từ lỗi thời'; }

  /**
   * @param {number} i @param {string} text
   * @param {object[]} lt danh sách `tu_loi_thoi`
   */
  Kiem(i, text, lt) {
    for (const it of this.duLieu.tu_loi_thoi || []) {
      for (const m of ChuyenMauPython.TimTatCa(it.mau, text)) {
        const ketThuc = m.index + m[0].length;
        lt.push({
          doan: i, vi_tri: m.index, cum_tu: m[0], goi_y: it.goi_y,
          ngu_canh: text.slice(Math.max(0, m.index - 50), ketThuc + 50),
        });
      }
    }
  }
}
