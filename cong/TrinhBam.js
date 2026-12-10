/** SHA-256 qua `crypto.subtle`. */
export class TrinhBam {
  /**
   * @param {ArrayBuffer|Uint8Array} nhiPhan
   * @returns {Promise<string>} hex
   */
  static async BamNhiPhan(nhiPhan) {
    const bam = await globalThis.crypto.subtle.digest('SHA-256', nhiPhan);
    return [...new Uint8Array(bam)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * @param {string} chuoi
   * @returns {Promise<string>} hex
   */
  static async BamChu(chuoi) {
    return TrinhBam.BamNhiPhan(new TextEncoder().encode(chuoi));
  }
}
