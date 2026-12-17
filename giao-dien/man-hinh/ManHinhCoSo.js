import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';

/** Lớp cha của mọi màn hình. Màn con cài `Ve()` trả phần tử gốc (hoặc mảng phần tử). */
export class ManHinhCoSo {
  /**
   * @param {import('../GiaoDienChinh.js').GiaoDienChinh} giaoDien
   * @param {object} [thamSo]
   */
  constructor(giaoDien, thamSo = {}) {
    this.giaoDien = giaoDien;
    this.thamSo = thamSo;
    this.goc = DungPhanTu.Tao('div', { lop: 'man-hinh' });
    this.daDong = false;
  }

  /** Tên hiện ở thẻ trình duyệt. */
  get TieuDe() { return this.giaoDien.Chu ? this.giaoDien.Chu('tenPhanMem', 'Trợ lý thẩm định dự thảo') : 'Trợ lý thẩm định dự thảo'; }

  /** Mục điều hướng được đánh dấu. */
  get MucDieuHuong() { return null; }

  /** Dịch vụ theo tên đăng ký. */
  DichVu(ten) { return this.giaoDien.DichVu(ten); }

  /** Gọi dịch vụ; lỗi thì hiện thông báo theo mã (thiết kế 4.5) và trả null. */
  async Goi(hua, tuyChon = {}) {
    return this.giaoDien.XuLyPhanHoi(await hua, tuyChon);
  }

  /** Vẽ lại toàn màn. */
  async VeLai() {
    if (this.daDong) return;
    const noiDung = await this.Ve();
    if (this.daDong) return;
    DungPhanTu.Thay(this.goc, noiDung);
  }

  /** @returns {Promise<Node|Node[]>} */
  async Ve() { return DungPhanTu.Tao('p', null, 'Màn hình trống'); }

  /** Gọi khi rời màn hình. */
  Dong() { this.daDong = true; }
}
