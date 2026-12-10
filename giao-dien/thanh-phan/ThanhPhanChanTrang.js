import { DungPhanTu } from './DungPhanTu.js';

/** Chân trang cố định: nơi lưu dữ liệu, sao chép nhật ký, xoá dữ liệu trên máy. */
export class ThanhPhanChanTrang {
  /**
   * @param {{moiTruong:string, loaiKho:string, khiSaoChepNhatKy:Function, khiXoaDuLieu:Function, khiGioiThieu:Function}} vao
   */
  static Ve({ moiTruong, loaiKho, khiSaoChepNhatKy, khiXoaDuLieu, khiGioiThieu }) {
    const noiLuu = loaiKho === 'ClaudeAi'
      ? 'Kết quả lưu trong tài khoản claude.ai của bạn; tệp dự thảo không lưu lại'
      : 'Dữ liệu chỉ lưu trên máy này';
    return DungPhanTu.Tao('footer', { lop: 'chan-trang' },
      DungPhanTu.Tao('span', null, `${noiLuu}${moiTruong === 'ClaudeAi' ? ' · bản claude.ai' : ''}`),
      DungPhanTu.Tao('div', { lop: 'chan-trang-nut' },
        DungPhanTu.Nut('Dữ liệu được dùng thế nào', khiGioiThieu, { lop: 'lien-ket' }),
        DungPhanTu.Nut('Sao chép nhật ký', khiSaoChepNhatKy, { lop: 'lien-ket' }),
        DungPhanTu.Nut('Xoá dữ liệu trên máy này', khiXoaDuLieu, { lop: 'lien-ket' })));
  }
}
