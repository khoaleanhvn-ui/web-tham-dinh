/**
 * Bao JSZip: trình duyệt nạp bằng thẻ script (biến toàn cục), Node nạp qua `createRequire`.
 */
let lopZip = globalThis.JSZip;
if (!lopZip) {
  const { createRequire } = await import('node:module');
  const yeuCau = createRequire(import.meta.url);
  lopZip = yeuCau('../thu-vien-ngoai/jszip/jszip.min.js');
}

export class TrinhZip {
  /**
   * @param {ArrayBuffer|Uint8Array} nhiPhan
   * @returns {Promise<object>} đối tượng JSZip
   */
  static async Mo(nhiPhan) {
    return lopZip.loadAsync(nhiPhan);
  }

  /** @returns {object} JSZip rỗng */
  static TaoMoi() {
    return new lopZip();
  }

  /**
   * @param {object} zip
   * @returns {Promise<Uint8Array>}
   */
  static async XuatNhiPhan(zip) {
    return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 }, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
}
