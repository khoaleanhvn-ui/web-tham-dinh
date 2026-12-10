import { LoiUngDung } from '../../loi/LoiUngDung.js';

/**
 * Thư viện văn bản pháp luật của đơn vị (bản claude.ai: dùng chung, chỉ quản trị ghi).
 * Gộp hai nguồn: kho dữ liệu (ghi được) và kho tĩnh `kho-tinh/van-ban/` của bản phát hành (chỉ đọc, QĐ-12).
 * Bản trong kho dữ liệu cùng mã thì được ưu tiên (ví dụ quản trị đổi hiệu lực).
 */
export class KhoThuVienVanBan {
  /**
   * @param {import('../../cong/KhoDuLieu.js').KhoDuLieu} kho
   * @param {import('../../cong/KhoTinh.js').KhoTinh|null} [khoTinh]
   */
  constructor(kho, khoTinh = null) {
    this.kho = kho;
    this.khoTinh = khoTinh;
    this.huaTinh = null;
  }

  static ChuanSoHieu(so) {
    return String(so || '').replace(/\s+/gu, '').toUpperCase();
  }

  /** Văn bản của kho tĩnh (nạp theo chỉ mục, một lần). */
  TatCaTinh() {
    if (!this.khoTinh) return Promise.resolve([]);
    if (!this.huaTinh) {
      this.huaTinh = (async () => {
        const chiMuc = await this.khoTinh.DocJson('van-ban/chi-muc.json');
        const ds = chiMuc && Array.isArray(chiMuc.vanBan) ? chiMuc.vanBan : [];
        const cacVb = await Promise.all(ds.map((m) => this.khoTinh.DocJson(`van-ban/${m.tep}`)));
        return cacVb.filter((v) => v && typeof v.id === 'string' && typeof v.soHieu === 'string').map((v) => ({ ...v, laKhoTinh: true }));
      })();
    }
    return this.huaTinh;
  }

  async TatCaMay() {
    return (await this.kho.TruyVan('thuVien')).map((x) => x.giaTri);
  }

  async TatCa() {
    const may = await this.TatCaMay();
    const maMay = new Set(may.map((v) => v.id));
    return [...may, ...(await this.TatCaTinh()).filter((v) => !maMay.has(v.id))];
  }

  async Doc(id) {
    const v = (await this.kho.Doc('thuVien', id)) || (await this.TatCaTinh()).find((x) => x.id === id);
    if (!v) throw new LoiUngDung('E_KHONG_TIM_THAY', 'Không có văn bản này trong thư viện.', { vanBanId: id });
    return v;
  }

  /** @throws {LoiUngDung} E_TRUNG_SO_HIEU */
  async Them(vanBan) {
    const so = KhoThuVienVanBan.ChuanSoHieu(vanBan.soHieu);
    if ((await this.TatCa()).some((v) => KhoThuVienVanBan.ChuanSoHieu(v.soHieu) === so)) {
      throw new LoiUngDung('E_TRUNG_SO_HIEU', `Thư viện đã có văn bản số ${vanBan.soHieu}.`);
    }
    await this.kho.Ghi('thuVien', vanBan.id, vanBan);
    return vanBan;
  }

  /** Ghi vào kho dữ liệu; văn bản của kho tĩnh được ghi thành bản ưu tiên trên máy. */
  async CapNhat(vanBan) {
    const { laKhoTinh, ...duLieu } = vanBan;
    await this.kho.Ghi('thuVien', duLieu.id, duLieu);
    return vanBan;
  }

  /** @throws {LoiUngDung} E_KHONG_CO_QUYEN khi văn bản chỉ có trong kho tĩnh */
  async Xoa(id) {
    if (!(await this.kho.Doc('thuVien', id))) {
      await this.Doc(id);
      throw new LoiUngDung('E_KHONG_CO_QUYEN', 'Văn bản này thuộc thư viện chung đi kèm bản phát hành; chỉ gỡ được khi phát hành bản mới.');
    }
    await this.kho.Xoa('thuVien', id);
  }
}
