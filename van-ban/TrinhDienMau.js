import { TaiLieuDocx } from './TaiLieuDocx.js';
import { TrinhTaoBanSua } from './TrinhTaoBanSua.js';
import { NutXml } from './NutXml.js';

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
    const { nhiPhan, baoCao } = await TrinhTaoBanSua.Tao(nhiPhanMau, { sua_doi: suaDoi, de_xuat: [] }, { ...tuyChon, khongPhuLuc: true });
    const taiLieu = await TaiLieuDocx.Mo(nhiPhan);
    for (const ins of NutXml.HauDue(taiLieu.LayThan(), 'ins')) {
      for (const hl of NutXml.HauDue(ins, 'highlight')) if (hl.parentNode) hl.parentNode.removeChild(hl);
    }
    TrinhTaoBanSua.ChapNhanThayDoi(taiLieu);
    return { nhiPhan: await taiLieu.XuatNhiPhan(), soDien: baoCao.soSua, loi: baoCao.loi };
  }
}
