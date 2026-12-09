import { CauHinhUngDung } from '../../loi/CauHinhUngDung.js';

/** Gốc một lần tổng hợp số liệu (U2): ứng viên số đã trích, chỗ trống của mẫu, bảng nhãn, kết quả. */
export class PhienTongHop {
  /** @param {object} duLieu */
  constructor(duLieu) {
    this.duLieu = duLieu;
  }

  /**
   * @param {{phienTongHopId:string, ngayTao:string, cacTep:object[], ungVienSo:object[], vanBanNguon:object[], choTrong:object[], tenTepMau:string}} thongTin
   */
  static KhoiTao(thongTin) {
    return new PhienTongHop({
      phienBanLuocDo: CauHinhUngDung.LayGiaTri('PHIEN_BAN_LUOC_DO'),
      ...thongTin,
      soLieu: null,
      ketQua: null,
      goi: [],
    });
  }

  get phienTongHopId() { return this.duLieu.phienTongHopId; }

  /**
   * Bảng nhãn khởi đầu (so_lieu.json) từ ứng viên số: mỗi tệp một nguồn, mốc là tệp được đánh dấu.
   * @returns {object}
   */
  TaoBangNhanMau() {
    const nguon = this.duLieu.cacTep.map((t, k) => ({ id: t.laMoc ? 'M' : `N${k + 1}`, file: t.tenTep, ky: t.ky || t.tenTep, la_moc: Boolean(t.laMoc), thu_tu: k + 1 }));
    return { ky_bao_cao: '', luy_ke_tu: '', nguon, chi_tieu: [], gia_tri: [] };
  }

  SangJson() {
    return this.duLieu;
  }
}
