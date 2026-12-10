import { LoiUngDung } from '../../loi/LoiUngDung.js';

/**
 * Thư viện mẫu văn bản (chặng 6). Gộp kho dữ liệu (ghi được) với kho tĩnh `kho-tinh/mau/` (chỉ đọc, QĐ-12);
 * bản trong kho dữ liệu cùng mã được ưu tiên (ví dụ mẫu đã nhớ chỉ tiêu kỳ trước).
 */
export class KhoMauVanBan {
  /**
   * @param {import('../../cong/KhoDuLieu.js').KhoDuLieu} kho
   * @param {import('../../cong/KhoTinh.js').KhoTinh|null} [khoTinh]
   */
  constructor(kho, khoTinh = null) {
    this.kho = kho;
    this.khoTinh = khoTinh;
    this.huaTinh = null;
  }

  TatCaTinh() {
    if (!this.khoTinh) return Promise.resolve([]);
    if (!this.huaTinh) {
      this.huaTinh = (async () => {
        const chiMuc = await this.khoTinh.DocJson('mau/chi-muc.json');
        const ds = chiMuc && Array.isArray(chiMuc.mau) ? chiMuc.mau : [];
        const cacMau = await Promise.all(ds.map((m) => this.khoTinh.DocJson(`mau/${m.tep}`)));
        return cacMau.filter((m) => m && typeof m.id === 'string' && m.tepMau && typeof m.tepMau.duLieu === 'string').map((m) => ({ ...m, laKhoTinh: true }));
      })();
    }
    return this.huaTinh;
  }

  async TatCa() {
    const may = (await this.kho.TruyVan('mau')).map((x) => x.giaTri);
    const maMay = new Set(may.map((m) => m.id));
    return [...may, ...(await this.TatCaTinh()).filter((m) => !maMay.has(m.id))];
  }

  async Doc(id) {
    const v = (await this.kho.Doc('mau', id)) || (await this.TatCaTinh()).find((m) => m.id === id);
    if (!v) throw new LoiUngDung('E_KHONG_TIM_THAY', 'Không có mẫu văn bản này.', { mauId: id });
    return v;
  }

  async Luu(mau) {
    const { laKhoTinh, ...duLieu } = mau;
    await this.kho.Ghi('mau', duLieu.id, duLieu);
    return mau;
  }

  /** @throws {LoiUngDung} E_KHONG_CO_QUYEN khi mẫu chỉ có trong kho tĩnh */
  async Xoa(id) {
    if (!(await this.kho.Doc('mau', id))) {
      await this.Doc(id);
      throw new LoiUngDung('E_KHONG_CO_QUYEN', 'Mẫu này thuộc thư viện chung đi kèm bản phát hành; chỉ gỡ được khi phát hành bản mới.');
    }
    await this.kho.Xoa('mau', id);
  }
}
