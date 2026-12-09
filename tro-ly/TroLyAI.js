/**
 * Hợp đồng chung của một trợ lý AI (trừu tượng).
 * `CheDo`: "TrucTiep" (Claude trên claude.ai gọi thẳng) | "CauNoi" (sao chép – dán).
 */
export class TroLyAI {
  /** @returns {string} */
  get Ma() { throw new Error('Trợ lý con phải khai báo Ma'); }

  /** @returns {string} */
  get Ten() { throw new Error('Trợ lý con phải khai báo Ten'); }

  /** @returns {'TrucTiep'|'CauNoi'} */
  get CheDo() { return 'CauNoi'; }

  /** @returns {Promise<{sanSang:boolean, lyDo:string}>} */
  async KiemTraSanSang() {
    return { sanSang: true, lyDo: '' };
  }

  /** Tóm tắt cho giao diện (TroLyTomTat). */
  async LayTomTat() {
    const tt = await this.KiemTraSanSang();
    return { ma: this.Ma, ten: this.Ten, cheDo: this.CheDo, sanSang: tt.sanSang, lyDoKhongSanSang: tt.lyDo, diaChi: this.diaChi || null };
  }
}
