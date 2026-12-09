/** Tải về giả: giữ tệp trong bộ nhớ để kiểm thử đọc lại. */
export class TaiXuongGia {
  constructor() { this.cacTep = []; }

  async LuuTep(tenTep, duLieu, kieuMime) {
    const nhiPhan = typeof duLieu === 'string' ? new TextEncoder().encode(duLieu) : duLieu;
    this.cacTep.push({ tenTep, kieuMime, nhiPhan });
    return { tenTep, kieuMime, kichThuoc: nhiPhan.length };
  }

  LayTep(tenTep) {
    return this.cacTep.find((t) => t.tenTep === tenTep) || null;
  }
}
