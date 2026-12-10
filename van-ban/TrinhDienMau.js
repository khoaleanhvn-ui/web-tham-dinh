import { TrinhTaoBanSua } from './TrinhTaoBanSua.js';

/**
 * Điền số liệu tổng hợp vào mẫu báo cáo thành bản sạch (U7): áp các sửa đổi "Tổng hợp số liệu" như bản sửa
 * có theo dõi, rồi chấp nhận mọi thay đổi và bỏ tô vàng phần vừa chèn – được dự thảo mới để đưa sang rà soát.
 */
export class TrinhDienMau {
  /**
   * @param {Uint8Array} nhiPhanMau
   * @param {object[]} suaDoi sửa đổi của kết quả tổng hợp
   * @param {{tacGia:string, ngay:string}} tuyChon
   * @returns {Promise<{nhiPhan:Uint8Array, soDien:number, loi:string[]}>}
   */
  static async Dien(nhiPhanMau, suaDoi, tuyChon) {
    const { nhiPhan, baoCao } = await TrinhTaoBanSua.TaoBanSach(nhiPhanMau, suaDoi, tuyChon);
    return { nhiPhan, soDien: baoCao.soSua, loi: baoCao.loi };
  }
}
