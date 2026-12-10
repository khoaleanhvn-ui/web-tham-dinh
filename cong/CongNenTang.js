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
   * Bản độc lập đang bị nhúng trong khung của trang khác (QĐ-36). Bù cho `frame-ancestors` khi máy chủ
   * (Vibe Host) không gửi được header. Chỉ bản có thẻ meta `ban-phat-hanh` = `doc-lap` (do `DongGoiPhatHanh`
   * gắn) mới bị chặn; bản claude.ai và bản phát triển luôn trả false.
   * @returns {boolean}
   */
  BiNhungKhungTraiPhep() {
    const cuaSo = globalThis.window;
    const taiLieu = globalThis.document;
    if (!cuaSo || !taiLieu || typeof taiLieu.querySelector !== 'function') return false;
    const the = taiLieu.querySelector('meta[name="ban-phat-hanh"]');
    if (!the || the.getAttribute('content') !== 'doc-lap') return false;
    try {
      return cuaSo.top !== cuaSo.self;
    } catch {
      return true;
    }
  }

  /**
   * Đường dẫn bản claude.ai do chủ dự án ghi ở thẻ meta `lien-ket-claude-ai` của `index.html` (QĐ-40).
   * Chỉ nhận địa chỉ `https://claude.ai/…`; không có hoặc sai → null.
   * @returns {string|null}
   */
  LayLienKetBanClaudeAi() {
    const taiLieu = globalThis.document;
    if (!taiLieu || typeof taiLieu.querySelector !== 'function') return null;
    const the = taiLieu.querySelector('meta[name="lien-ket-claude-ai"]');
    const gt = the ? String(the.getAttribute('content') || '').trim() : '';
    return /^https:\/\/claude\.ai\/[\p{L}\p{N}_\-./?=&%#~]*$/u.test(gt) ? gt : null;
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
