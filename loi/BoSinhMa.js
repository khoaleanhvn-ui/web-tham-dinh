/** Sinh mã phiên, mã gói (tiêm được – thiết kế mục 5.6). Mã gói: "G-" + 8 ký tự base32. */
export class BoSinhMa {
  static BANG_BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

  /**
   * @param {number} soKyTu
   * @returns {string}
   */
  SinhBase32(soKyTu) {
    const byte = new Uint8Array(soKyTu);
    globalThis.crypto.getRandomValues(byte);
    let ketQua = '';
    for (const b of byte) ketQua += BoSinhMa.BANG_BASE32[b % 32];
    return ketQua;
  }

  /** @returns {string} */
  SinhMaPhien() {
    return `P-${this.SinhBase32(12)}`;
  }

  /** @returns {string} */
  SinhMaGoi() {
    return `G-${this.SinhBase32(8)}`;
  }

  /** @param {string} tienTo @returns {string} */
  SinhMa(tienTo) {
    return `${tienTo}-${this.SinhBase32(10)}`;
  }
}
