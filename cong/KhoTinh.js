/**
 * Đọc kho tĩnh `kho-tinh/` đi kèm bản phát hành (thiết kế QĐ-12, mục 7): thư viện văn bản và mẫu của chủ sở hữu,
 * cập nhật bằng phát hành bản mới. Chỉ đọc, cùng nguồn gốc với trang (CSP `connect-src 'self'`).
 * Kiểm thử, công cụ Node truyền hàm đọc riêng.
 */
export class KhoTinh {
  /** @param {((duongDan:string) => Promise<object|null>)|null} [docJson] */
  constructor(docJson = null) {
    this.docJson = docJson || KhoTinh.DocQuaMang;
    /** @type {Map<string, Promise<object|null>>} */
    this.boNho = new Map();
  }

  /** Đọc `kho-tinh/<duongDan>` qua mạng cùng nguồn; không có tệp hoặc không ở trình duyệt → null. */
  static async DocQuaMang(duongDan) {
    if (typeof globalThis.document === 'undefined' || typeof globalThis.fetch !== 'function') return null;
    try {
      const phanHoi = await globalThis.fetch(new URL(`kho-tinh/${duongDan}`, globalThis.document.baseURI), { cache: 'no-cache' });
      if (!phanHoi.ok) return null;
      return await phanHoi.json();
    } catch {
      return null;
    }
  }

  /**
   * Đọc một tệp JSON (đọc một lần, giữ trong bộ nhớ). Lỗi đọc coi như kho tĩnh trống.
   * @param {string} duongDan đường dẫn trong `kho-tinh/`, vd. `van-ban/chi-muc.json`
   * @returns {Promise<object|null>}
   */
  DocJson(duongDan) {
    if (!/^[a-z0-9-]+\/[\p{L}\p{N}_.-]+\.json$/u.test(duongDan)) return Promise.resolve(null);
    if (!this.boNho.has(duongDan)) this.boNho.set(duongDan, Promise.resolve(this.docJson(duongDan)).catch(() => null));
    return this.boNho.get(duongDan);
  }
}
