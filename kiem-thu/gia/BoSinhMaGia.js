/** Sinh mã tuần tự cho kiểm thử (chữ base32 A–Z, 2–7). */
export class BoSinhMaGia {
  constructor() { this.dem = 0; }

  TiepTheo(soKyTu) {
    this.dem += 1;
    const BANG = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let so = this.dem;
    let ra = '';
    while (so > 0) { ra = BANG[so % 32] + ra; so = Math.floor(so / 32); }
    return ra.padStart(soKyTu, 'A');
  }

  SinhMaPhien() { return `P-${this.TiepTheo(12)}`; }

  SinhMaGoi() { return `G-${this.TiepTheo(8)}`; }

  SinhMa(tienTo) { return `${tienTo}-${this.TiepTheo(8)}`; }
}
