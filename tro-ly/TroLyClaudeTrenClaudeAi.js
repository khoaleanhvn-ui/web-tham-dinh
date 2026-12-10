import { TroLyAI } from './TroLyAI.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { CauHinhUngDung } from '../loi/CauHinhUngDung.js';

/**
 * Claude gọi trực tiếp trên claude.ai qua khả năng `sample` (cùng văn bản gói như cầu nối).
 * `rate_limited`: lùi thời gian, thử lại tối đa 2 lần → E_GIOI_HAN_CLAUDE; `not_granted` → E_CLAUDE_TU_CHOI.
 */
export class TroLyClaudeTrenClaudeAi extends TroLyAI {
  /**
   * @param {Function|null} sample khả năng `sample` (null: không dùng được)
   * @param {{choMs?:(ms:number)=>Promise<void>}} [tuyChon]
   */
  constructor(sample, { choMs = null } = {}) {
    super();
    this.sample = sample;
    this.choMs = choMs || ((ms) => new Promise((xong) => { setTimeout(xong, ms); }));
    this.boHuy = null;
    this.congCu = [];
  }

  get Ma() { return 'claude-truc-tiep'; }

  get Ten() { return 'Claude (gọi trực tiếp trên claude.ai)'; }

  get CheDo() { return 'TrucTiep'; }

  async KiemTraSanSang() {
    if (typeof this.sample !== 'function') return { sanSang: false, lyDo: 'Chỉ dùng được khi mở trang trên claude.ai.' };
    if (this.biTuChoi) return { sanSang: false, lyDo: 'Claude trên claude.ai chưa được cho phép ở trang này.' };
    return { sanSang: true, lyDo: '' };
  }

  /** Đăng ký công cụ Claude gọi được (vd. tra cứu thư viện văn bản). */
  DangKyCongCu(congCu) {
    this.congCu.push(congCu);
  }

  HuyYeuCau() {
    if (this.boHuy) this.boHuy.abort();
  }

  /**
   * Gửi văn bản một phần gói, trả câu trả lời dạng chữ.
   * @param {{noiDung:string}} goi
   * @returns {Promise<string>}
   * @throws {LoiUngDung} E_TRO_LY_KHONG_KHA_DUNG, E_GIOI_HAN_CLAUDE, E_CLAUDE_TU_CHOI
   */
  async HoiTrucTiep(goi) {
    if (typeof this.sample !== 'function') throw new LoiUngDung('E_TRO_LY_KHONG_KHA_DUNG', 'Claude gọi trực tiếp chỉ có khi mở trang trên claude.ai.');
    const soLanThu = CauHinhUngDung.LayGiaTri('SO_LAN_THU_LAI_CLAUDE');
    for (let lan = 0; ; lan += 1) {
      this.boHuy = new AbortController();
      try {
        const tuyChon = { signal: this.boHuy.signal, cache: false };
        if (this.congCu.length) tuyChon.tools = this.congCu;
        const traLoi = await this.sample(goi.noiDung, tuyChon);
        if (!traLoi || typeof traLoi.text !== 'string' || !traLoi.text.trim()) {
          throw new LoiUngDung('E_CLAUDE_TU_CHOI', 'Claude chưa trả lời. Thử lại sau ít phút.');
        }
        return traLoi.text;
      } catch (loi) {
        if (loi instanceof LoiUngDung) throw loi;
        const ma = loi && loi.code;
        if (ma === 'rate_limited' && lan < soLanThu) {
          await this.choMs(2000 * 2 ** lan);
          continue;
        }
        if (ma === 'rate_limited') throw new LoiUngDung('E_GIOI_HAN_CLAUDE', 'Claude đang tạm hết hạn mức. Đợi ít phút rồi thử lại, hoặc dùng cách sao chép – dán.');
        if (ma === 'not_granted') {
          this.biTuChoi = true;
          throw new LoiUngDung('E_CLAUDE_TU_CHOI', 'Claude trên claude.ai chưa được cho phép. Dùng cách sao chép – dán.', null, false);
        }
        throw new LoiUngDung('E_CLAUDE_TU_CHOI', 'Claude không trả lời được lần này. Thử lại hoặc dùng cách sao chép – dán.');
      } finally {
        this.boHuy = null;
      }
    }
  }
}
