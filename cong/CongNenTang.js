import { CauHinhUngDung } from '../loi/CauHinhUngDung.js';

/**
 * Nhận biết môi trường và lấy khả năng nền tảng claude.ai (thiết kế mục 5.2).
 * `LayMoiTruong()` trả ngay, không chờ `claude.use()`.
 */
export class CongNenTang {
  constructor() {
    this.boNhoNangLuc = new Map();
  }

  /** @returns {"ClaudeAi"|"DocLap"} */
  LayMoiTruong() {
    const claude = globalThis.window ? globalThis.window.claude : undefined;
    return claude && typeof claude.use === 'function' ? 'ClaudeAi' : 'DocLap';
  }

  /**
   * Lấy khả năng (`user`, `db`, `sample`, `downloads`); quá 10 giây hoặc không có → null.
   * @param {string} ten
   * @returns {Promise<*|null>}
   */
  LayNangLuc(ten) {
    if (this.LayMoiTruong() !== 'ClaudeAi') return Promise.resolve(null);
    if (!this.boNhoNangLuc.has(ten)) {
      const choToiDa = CauHinhUngDung.LayGiaTri('CHO_NANG_LUC_MS');
      const hua = new Promise((xong) => {
        const hen = setTimeout(() => xong(null), choToiDa);
        Promise.resolve()
          .then(() => globalThis.window.claude.use(ten))
          .then((giaTri) => { clearTimeout(hen); xong(giaTri || null); }, () => { clearTimeout(hen); xong(null); });
      });
      this.boNhoNangLuc.set(ten, hua);
    }
    return this.boNhoNangLuc.get(ten);
  }

  /**
   * @param {string} tenNangLuc
   * @returns {Promise<boolean>}
   */
  async CoSan(tenNangLuc) {
    return (await this.LayNangLuc(tenNangLuc)) !== null;
  }
}
