import { LoiUngDung } from '../loi/LoiUngDung.js';
import { CauHinhUngDung } from '../loi/CauHinhUngDung.js';
import { TrinhKiemTraHopDong } from './TrinhKiemTraHopDong.js';

/**
 * Lớp cha của mọi dịch vụ: bọc kết quả thành `PhanHoi<T>`, không ném lỗi ra giao diện, ghi nhật ký kỹ thuật.
 */
export class DichVuCoSo {
  /** @param {import('../loi/BoChuaDichVu.js').BoChuaDichVu} boChua */
  constructor(boChua) {
    this.boChua = boChua;
  }

  get nhatKy() { return this.boChua.Lay('nhatKy'); }

  get dongHo() { return this.boChua.Lay('dongHo'); }

  get boSinhMa() { return this.boChua.Lay('boSinhMa'); }

  get bus() { return this.boChua.Lay('bus'); }

  /**
   * @template T
   * @param {string} tenPhuongThuc "DichVu.PhuongThuc" (cũng là tên lược đồ)
   * @param {object} yeuCau
   * @param {() => Promise<T>} ham
   * @returns {Promise<{ok:true, phienBanApi:string, duLieu:T}|{ok:false, phienBanApi:string, loi:object}>}
   */
  async BocPhanHoi(tenPhuongThuc, yeuCau, ham) {
    try {
      TrinhKiemTraHopDong.KiemTra(tenPhuongThuc, yeuCau);
      const duLieu = await ham();
      return { ok: true, phienBanApi: CauHinhUngDung.LayGiaTri('PHIEN_BAN_API'), duLieu };
    } catch (loi) {
      const loiUd = LoiUngDung.TuLoiBatKy(loi);
      if (this.boChua.Co('nhatKy')) {
        const chiTietKyThuat = loi instanceof LoiUngDung ? '' : ` (${loi && loi.name ? loi.name : 'Loi'}: ${String(loi && loi.message ? loi.message : loi).slice(0, 200)})`;
        this.nhatKy.GhiLoi(`${tenPhuongThuc}: ${loiUd.ma}${chiTietKyThuat}`);
      }
      return loiUd.ChuyenSangPhanHoi();
    }
  }

  /** Phát sự kiện nếu có bus. */
  Phat(ten, duLieu) {
    if (this.boChua.Co('bus')) this.bus.PhatSuKien(ten, duLieu);
  }
}
