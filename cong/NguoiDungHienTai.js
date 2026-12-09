/** Người dùng hiện tại: `user` của claude.ai, hoặc "máy này" ở bản độc lập. */
export class NguoiDungHienTai {
  /** @param {object|null} user khả năng `user` (null ở bản độc lập) */
  constructor(user = null) {
    this.user = user;
    this.idDaLay = null;
  }

  /** @returns {Promise<string|null>} */
  async LayId() {
    if (!this.user) return 'may-nay';
    if (this.idDaLay === null) {
      try { this.idDaLay = await this.user.id(); } catch { this.idDaLay = null; }
    }
    return this.idDaLay;
  }

  /** @returns {Promise<boolean>} chủ sở hữu (claude.ai) hoặc luôn đúng ở bản độc lập */
  async LaQuanTri() {
    if (!this.user) return true;
    try { return Boolean(await this.user.isOwner()); } catch { return false; }
  }
}
