/** Đồng hồ tiêm được (kiểm thử dùng bản cố định – thiết kế mục 5.6). */
export class DongHo {
  /** @returns {Date} */
  LayHienTai() {
    return new Date();
  }

  /** @returns {string} ISO 8601 không có phần nghìn giây, dạng 2026-12-09T10:00:00Z */
  LayChuoiIso() {
    return this.LayHienTai().toISOString().replace(/\.\d{3}Z$/u, 'Z');
  }

  /** @returns {string} dd/mm/yyyy */
  LayNgayVn() {
    const d = this.LayHienTai();
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }
}
