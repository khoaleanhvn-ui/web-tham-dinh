import { LoiUngDung } from '../loi/LoiUngDung.js';

/** Ghi bộ nhớ tạm (Clipboard API). */
export class BoNhoTam {
  /**
   * @param {string} chuoi
   * @returns {Promise<void>}
   * @throws {LoiUngDung} E_KHONG_SAO_CHEP_DUOC
   */
  async GhiChu(chuoi) {
    try {
      await navigator.clipboard.writeText(chuoi);
    } catch {
      throw new LoiUngDung('E_KHONG_SAO_CHEP_DUOC', 'Trình duyệt không cho sao chép tự động. Nội dung đã được bôi đen – hãy bấm Ctrl+C.');
    }
  }
}
