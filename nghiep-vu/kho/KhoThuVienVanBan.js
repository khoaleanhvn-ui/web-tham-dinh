import { LoiUngDung } from '../../loi/LoiUngDung.js';

/** Thư viện văn bản pháp luật của đơn vị (bản claude.ai: dùng chung, chỉ quản trị ghi). */
export class KhoThuVienVanBan {
  /** @param {import('../../cong/KhoDuLieu.js').KhoDuLieu} kho */
  constructor(kho) {
    this.kho = kho;
  }

  async TatCa() {
    return (await this.kho.TruyVan('thuVien')).map((x) => x.giaTri);
  }

  async Doc(id) {
    const v = await this.kho.Doc('thuVien', id);
    if (!v) throw new LoiUngDung('E_KHONG_TIM_THAY', 'Không có văn bản này trong thư viện.', { vanBanId: id });
    return v;
  }

  /** @throws {LoiUngDung} E_TRUNG_SO_HIEU */
  async Them(vanBan) {
    const so = vanBan.soHieu.replace(/\s+/gu, '').toUpperCase();
    if ((await this.TatCa()).some((v) => v.soHieu.replace(/\s+/gu, '').toUpperCase() === so)) {
      throw new LoiUngDung('E_TRUNG_SO_HIEU', `Thư viện đã có văn bản số ${vanBan.soHieu}.`);
    }
    await this.kho.Ghi('thuVien', vanBan.id, vanBan);
    return vanBan;
  }

  async CapNhat(vanBan) {
    await this.kho.Ghi('thuVien', vanBan.id, vanBan);
    return vanBan;
  }

  async Xoa(id) {
    await this.Doc(id);
    await this.kho.Xoa('thuVien', id);
  }
}
