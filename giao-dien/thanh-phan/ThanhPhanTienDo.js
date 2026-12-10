import { DungPhanTu } from './DungPhanTu.js';

/** Thanh tiến độ (bậc 10%) kèm chữ cho trình đọc màn hình. */
export class ThanhPhanTienDo {
  /**
   * @param {number} da
   * @param {number} tong
   * @param {string} nhan
   */
  static Ve(da, tong, nhan) {
    const phanTram = tong ? Math.min(100, Math.round((da / tong) * 10) * 10) : 0;
    return DungPhanTu.Tao('div', { lop: 'truong' },
      DungPhanTu.Tao('span', { lop: 'chu-phu' }, `${nhan}: ${da}/${tong}`),
      DungPhanTu.Tao('div', { lop: ['tien-do', `tien-do-${phanTram}`], role: 'progressbar', ariaValuenow: String(da), ariaValuemin: '0', ariaValuemax: String(tong), ariaLabel: nhan },
        DungPhanTu.Tao('span')));
  }
}
