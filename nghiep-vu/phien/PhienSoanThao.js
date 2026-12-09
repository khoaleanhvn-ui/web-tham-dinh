import { CauHinhUngDung } from '../../loi/CauHinhUngDung.js';

/**
 * Một lần soạn dàn ý / dự thảo từ mẫu (U8): mẫu dùng, chủ đề, yêu cầu bổ sung, gói AI và dự thảo AI trả về.
 * Dự thảo chỉ thành văn bản thật khi tạo tệp .docx và mở sang rà soát (U1).
 */
export class PhienSoanThao {
  /** @param {object} duLieu */
  constructor(duLieu) {
    this.duLieu = duLieu;
  }

  /**
   * @param {{phienSoanThaoId:string, ngayTao:string, mauId:string, tenMau:string, loaiMau:string, chuDe:string, yeuCauBoSung:string}} thongTin
   */
  static KhoiTao(thongTin) {
    return new PhienSoanThao({
      phienBanLuocDo: CauHinhUngDung.LayGiaTri('PHIEN_BAN_LUOC_DO'),
      loaiPhien: 'SoanThao',
      ...thongTin,
      xacNhanPhamVi: false,
      duThao: null,
      phienId: null,
      goi: [],
    });
  }

  get phienSoanThaoId() { return this.duLieu.phienSoanThaoId; }

  SangJson() {
    return this.duLieu;
  }
}
