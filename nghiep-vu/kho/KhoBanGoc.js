/** Bản gốc .docx của phiên (chỉ bản độc lập lưu; bản claude.ai yêu cầu chọn lại tệp). */
export class KhoBanGoc {
  /** @param {import('../../cong/KhoDuLieu.js').KhoDuLieu} kho */
  constructor(kho) {
    this.kho = kho;
  }

  get CoLuu() { return this.kho.CoLuuBanGoc(); }

  async Luu(phienId, nhiPhan) {
    if (!this.CoLuu) return false;
    await this.kho.Ghi('banGoc', phienId, nhiPhan);
    return true;
  }

  /** @returns {Promise<Uint8Array|null>} */
  async Doc(phienId) {
    if (!this.CoLuu) return null;
    const v = await this.kho.Doc('banGoc', phienId);
    if (!v) return null;
    return v instanceof Uint8Array ? v : new Uint8Array(v);
  }

  async Xoa(phienId) {
    if (this.CoLuu) await this.kho.Xoa('banGoc', phienId);
  }
}
