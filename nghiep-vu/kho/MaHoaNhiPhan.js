/**
 * Mã hoá nhị phân ⇄ chuỗi base64 (thuần JavaScript) để lưu tệp mẫu .docx trong kho dạng JSON
 * (bản claude.ai `db` chỉ nhận dữ liệu JSON).
 */
export class MaHoaNhiPhan {
  static BANG = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

  /** @param {Uint8Array} nhiPhan @returns {string} */
  static SangBase64(nhiPhan) {
    const B = MaHoaNhiPhan.BANG;
    let ra = '';
    for (let i = 0; i < nhiPhan.length; i += 3) {
      const a = nhiPhan[i];
      const b = i + 1 < nhiPhan.length ? nhiPhan[i + 1] : 0;
      const c = i + 2 < nhiPhan.length ? nhiPhan[i + 2] : 0;
      const n = (a << 16) | (b << 8) | c;
      ra += B[(n >> 18) & 63] + B[(n >> 12) & 63];
      ra += i + 1 < nhiPhan.length ? B[(n >> 6) & 63] : '=';
      ra += i + 2 < nhiPhan.length ? B[n & 63] : '=';
    }
    return ra;
  }

  /** @param {string} chuoi @returns {Uint8Array} */
  static TuBase64(chuoi) {
    const sach = String(chuoi).replace(/[^A-Za-z0-9+/]/gu, '');
    const giaTri = new Map([...MaHoaNhiPhan.BANG].map((k, i) => [k, i]));
    const ra = new Uint8Array(Math.floor((sach.length * 3) / 4));
    let j = 0;
    for (let i = 0; i < sach.length; i += 4) {
      const n = (giaTri.get(sach[i]) << 18) | (giaTri.get(sach[i + 1]) << 12)
        | ((giaTri.get(sach[i + 2]) ?? 0) << 6) | (giaTri.get(sach[i + 3]) ?? 0);
      if (j < ra.length) ra[j++] = (n >> 16) & 255;
      if (i + 2 < sach.length && j < ra.length) ra[j++] = (n >> 8) & 255;
      if (i + 3 < sach.length && j < ra.length) ra[j++] = n & 255;
    }
    return ra.slice(0, j);
  }
}
