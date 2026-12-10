/**
 * Nhật ký kỹ thuật trong bộ nhớ phiên. KHÔNG ghi nội dung văn bản, gói lệnh, câu trả lời AI
 * (CLAUDE.md mục 9) – chỉ ghi mã sự kiện, mã lỗi, số đếm.
 */
export class NhatKy {
  static SO_DONG_TOI_DA = 500;

  /** @param {{LayChuoiIso: () => string}} [dongHo] */
  constructor(dongHo) {
    this.dongHo = dongHo;
    this.cacDong = [];
  }

  Ghi(muc, thongDiep, chiTiet) {
    const luc = this.dongHo ? this.dongHo.LayChuoiIso() : new Date().toISOString();
    let phu = '';
    if (chiTiet !== undefined) {
      try { phu = ` ${JSON.stringify(chiTiet).slice(0, 300)}`; } catch { phu = ''; }
    }
    this.cacDong.push(`${luc} [${muc}] ${String(thongDiep).slice(0, 200)}${phu}`);
    if (this.cacDong.length > NhatKy.SO_DONG_TOI_DA) this.cacDong.shift();
  }

  /** @param {string} thongDiep @param {object} [chiTiet] */
  GhiThongTin(thongDiep, chiTiet) { this.Ghi('THONG-TIN', thongDiep, chiTiet); }

  /** @param {string} thongDiep @param {object} [chiTiet] */
  GhiCanhBao(thongDiep, chiTiet) { this.Ghi('CANH-BAO', thongDiep, chiTiet); }

  /** @param {string} thongDiep @param {object} [chiTiet] */
  GhiLoi(thongDiep, chiTiet) { this.Ghi('LOI', thongDiep, chiTiet); }

  /** @returns {string} */
  XuatNhatKy() {
    return this.cacDong.join('\n');
  }
}
