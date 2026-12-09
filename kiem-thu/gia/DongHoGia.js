/** Đồng hồ cố định cho kiểm thử. */
export class DongHoGia {
  constructor(iso = '2026-12-09T08:00:00Z') {
    this.hienTai = new Date(iso);
  }

  LayHienTai() { return new Date(this.hienTai.getTime()); }

  LayChuoiIso() { return this.hienTai.toISOString().replace(/\.\d{3}Z$/u, 'Z'); }

  LayNgayVn() {
    const d = this.hienTai;
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  TienThem(ms) { this.hienTai = new Date(this.hienTai.getTime() + ms); }
}
