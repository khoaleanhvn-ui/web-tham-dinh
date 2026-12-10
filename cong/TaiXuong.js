import { LoiUngDung } from '../loi/LoiUngDung.js';

/** Lưu tệp về máy: `downloads` (claude.ai) hoặc Blob + liên kết (bản độc lập). */
export class TaiXuong {
  /** @param {object|null} [downloads] khả năng `downloads` của claude.ai */
  constructor(downloads = null) {
    this.downloads = downloads;
  }

  /**
   * @param {string} tenTep
   * @param {Uint8Array|string} duLieu
   * @param {string} kieuMime
   * @returns {Promise<{tenTep:string, kieuMime:string, kichThuoc:number}>}
   */
  async LuuTep(tenTep, duLieu, kieuMime) {
    const blob = new Blob([duLieu], { type: kieuMime });
    try {
      if (this.downloads && typeof this.downloads.save === 'function') {
        const ketQua = await this.downloads.save({ filename: tenTep, data: blob });
        if (ketQua && ketQua.status && !['saved', 'ok', 'started', 'success'].includes(ketQua.status)) {
          throw new Error(String(ketQua.status));
        }
      } else {
        const diaChi = URL.createObjectURL(blob);
        const lienKet = document.createElement('a');
        lienKet.href = diaChi;
        lienKet.download = tenTep;
        lienKet.rel = 'noopener';
        document.body.appendChild(lienKet);
        lienKet.click();
        lienKet.remove();
        setTimeout(() => URL.revokeObjectURL(diaChi), 30000);
      }
    } catch {
      throw new LoiUngDung('E_NGUOI_DUNG_TU_CHOI_TAI', 'Chưa lưu được tệp. Bấm lại để thử.');
    }
    return { tenTep, kieuMime, kichThuoc: blob.size };
  }
}
