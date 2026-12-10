import { CauHinhUngDung } from '../../loi/CauHinhUngDung.js';

/** Nâng dữ liệu lưu theo lược đồ cũ lên lược đồ hiện hành khi đọc. */
export class ChuyenDoiLuocDo {
  /**
   * @param {object} duLieu
   * @returns {object}
   */
  static NangCap(duLieu) {
    if (!duLieu || typeof duLieu !== 'object') return duLieu;
    const hienHanh = CauHinhUngDung.LayGiaTri('PHIEN_BAN_LUOC_DO');
    const ra = { ...duLieu };
    if (!ra.phienBanLuocDo) ra.phienBanLuocDo = 1;
    // Lược đồ 1 là bản đầu tiên; các bản sau thêm bước nâng tại đây.
    ra.phienBanLuocDo = Math.max(ra.phienBanLuocDo, hienHanh);
    return ra;
  }
}
