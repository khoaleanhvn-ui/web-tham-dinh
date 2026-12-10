/**
 * Phân tích, tuần tự hoá XML: `DOMParser`/`XMLSerializer` trong trình duyệt,
 * `@xmldom/xmldom` khi chạy kiểm thử trên Node (thiết kế mục 8.2).
 * Từ chối XML có khai báo DOCTYPE (chống mở rộng thực thể – mục 9).
 */
const thuVienNode = globalThis.DOMParser ? null : await import('@xmldom/xmldom');
const lopPhanTich = globalThis.DOMParser || thuVienNode.DOMParser;
const lopTuanTu = globalThis.XMLSerializer || thuVienNode.XMLSerializer;

export class TrinhXml {
  static KHAI_BAO = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n';

  /**
   * @param {string} chuoi
   * @returns {Document}
   * @throws {Error} khi có DOCTYPE hoặc XML hỏng (lỗi mang `maLoi`)
   */
  static PhanTich(chuoi) {
    if (/<!DOCTYPE/iu.test(chuoi)) {
      const loi = new Error('Tệp chứa khai báo DOCTYPE');
      loi.maLoi = 'DOCTYPE';
      throw loi;
    }
    let tai;
    try {
      tai = new lopPhanTich({ onError: (muc) => { if (muc === 'fatalError') throw new Error('XML hỏng'); } })
        .parseFromString(chuoi, 'application/xml');
    } catch {
      const loi = new Error('XML hỏng');
      loi.maLoi = 'HONG';
      throw loi;
    }
    if (!tai || !tai.documentElement || tai.getElementsByTagName('parsererror').length) {
      const loi = new Error('XML hỏng');
      loi.maLoi = 'HONG';
      throw loi;
    }
    return tai;
  }

  /**
   * @param {Document} tai
   * @returns {string} có dòng khai báo XML
   */
  static TuanTuHoa(tai) {
    let chuoi = new lopTuanTu().serializeToString(tai);
    chuoi = chuoi.replace(/^<\?xml[^?]*\?>\s*/u, '');
    return TrinhXml.KHAI_BAO + chuoi;
  }
}
