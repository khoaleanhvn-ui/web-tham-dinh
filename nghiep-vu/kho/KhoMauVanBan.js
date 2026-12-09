import { LoiUngDung } from '../../loi/LoiUngDung.js';

/** Thư viện mẫu văn bản (chặng 6). */
export class KhoMauVanBan {
  /** @param {import('../../cong/KhoDuLieu.js').KhoDuLieu} kho */
  constructor(kho) {
    this.kho = kho;
  }

  async TatCa() {
    return (await this.kho.TruyVan('mau')).map((x) => x.giaTri);
  }

  async Doc(id) {
    const v = await this.kho.Doc('mau', id);
    if (!v) throw new LoiUngDung('E_KHONG_TIM_THAY', 'Không có mẫu văn bản này.', { mauId: id });
    return v;
  }

  async Luu(mau) {
    await this.kho.Ghi('mau', mau.id, mau);
    return mau;
  }

  async Xoa(id) {
    await this.Doc(id);
    await this.kho.Xoa('mau', id);
  }
}
