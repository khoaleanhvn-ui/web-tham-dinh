/** Thông báo giữa các tầng (thiết kế mục 8.2). */
export class BusSuKien {
  constructor() {
    this.cacNguoiNghe = new Map();
  }

  /**
   * @param {string} ten
   * @param {*} [duLieu]
   */
  PhatSuKien(ten, duLieu) {
    for (const ham of [...(this.cacNguoiNghe.get(ten) || [])]) {
      try { ham(duLieu); } catch { /* người nghe lỗi không làm hỏng người phát */ }
    }
  }

  /**
   * @param {string} ten
   * @param {(duLieu:*) => void} ham
   * @returns {() => void} hàm huỷ nghe
   */
  DangKyNghe(ten, ham) {
    if (!this.cacNguoiNghe.has(ten)) this.cacNguoiNghe.set(ten, new Set());
    this.cacNguoiNghe.get(ten).add(ham);
    return () => this.HuyNghe(ten, ham);
  }

  /** @param {string} ten @param {Function} ham */
  HuyNghe(ten, ham) {
    const tap = this.cacNguoiNghe.get(ten);
    if (tap) tap.delete(ham);
  }
}
