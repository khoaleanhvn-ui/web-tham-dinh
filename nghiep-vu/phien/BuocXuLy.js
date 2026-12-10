/**
 * Một bước rà soát (trừu tượng): phần máy, phần việc AI (nếu có), tiếp nhận kết quả AI.
 * Ngữ cảnh `nguCanh`: { taiLieu, cauHinh, thuVien, danhMucLoai } do tầng Dịch vụ cấp.
 */
export class BuocXuLy {
  /** @returns {string} tên bước trong PhienRaSoat.CAC_BUOC */
  get Ten() { throw new Error('Bước con phải khai báo Ten'); }

  /** @returns {string|null} mã phần việc AI của bước (null: không có phần AI) */
  get PhanViecAI() { return null; }

  /**
   * Chạy phần máy, thêm mục vào phiên.
   * @param {import('./PhienRaSoat.js').PhienRaSoat} phien
   * @param {object} nguCanh
   * @returns {Promise<{canhBao:string[]}>}
   */
  async ChayPhanMay(phien, nguCanh) {
    if (!phien || !nguCanh) return { canhBao: [] };
    return { canhBao: [] };
  }

  /** Phần việc AI của bước, hoặc null nếu bước không có / chế độ Rà nhanh. */
  LayPhanViecAI(phien) {
    return phien.cheDo === 'RaNhanh' ? null : this.PhanViecAI;
  }

  /** Viết hoa chữ đầu, còn lại chữ thường ("TỜ TRÌNH" → "Tờ trình"). */
  static VietHoaDau(s) {
    const t = String(s || '').toLowerCase();
    return t ? t[0].toUpperCase() + t.slice(1) : t;
  }
}
