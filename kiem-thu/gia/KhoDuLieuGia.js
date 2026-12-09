import { KhoDuLieu } from '../../cong/KhoDuLieu.js';

/** Kho dữ liệu trong bộ nhớ cho kiểm thử. */
export class KhoDuLieuGia extends KhoDuLieu {
  constructor({ luuBanGoc = true } = {}) {
    super();
    this.duLieu = new Map();
    this.luuBanGoc = luuBanGoc;
  }

  Bang(kho) {
    if (!this.duLieu.has(kho)) this.duLieu.set(kho, new Map());
    return this.duLieu.get(kho);
  }

  async Doc(kho, khoa) {
    const v = this.Bang(kho).get(khoa);
    return v === undefined ? null : structuredClone(v);
  }

  async Ghi(kho, khoa, giaTri) { this.Bang(kho).set(khoa, structuredClone(giaTri)); }

  async Xoa(kho, khoa) { this.Bang(kho).delete(khoa); }

  async TruyVan(kho) { return [...this.Bang(kho).entries()].map(([khoa, giaTri]) => ({ khoa, giaTri: structuredClone(giaTri) })); }

  async XoaTatCa() { this.duLieu.clear(); }

  CoLuuBanGoc() { return this.luuBanGoc; }
}
