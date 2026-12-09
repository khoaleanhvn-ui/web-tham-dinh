/** Sinh mã tuần tự cho kiểm thử. */
export class BoSinhMaGia {
  constructor() { this.dem = 0; }

  TiepTheo(soKyTu) {
    this.dem += 1;
    return String(this.dem).padStart(soKyTu, 'A').replace(/[01]/gu, 'Q');
  }

  SinhMaPhien() { return `P-${this.TiepTheo(12)}`; }

  SinhMaGoi() { return `G-${this.TiepTheo(8)}`; }

  SinhMa(tienTo) { return `${tienTo}-${this.TiepTheo(8)}`; }
}
