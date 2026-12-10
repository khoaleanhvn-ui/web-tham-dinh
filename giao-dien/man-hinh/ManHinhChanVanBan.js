import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';

/** Màn chặn toàn trang: văn bản mật, văn bản Đảng. Không có nút đi tiếp. */
export class ManHinhChanVanBan extends ManHinhCoSo {
  async Ve() {
    const loi = this.thamSo.loi || {};
    const laMat = loi.ma === 'E_VAN_BAN_MAT';
    return DungPhanTu.Tao('section', { lop: 'hop hop-loi chan-toan-trang', role: 'alert' },
      DungPhanTu.Tao('h1', { lop: 'tieu-de' }, laMat ? 'Văn bản có dấu độ mật – không xử lý' : 'Văn bản của Đảng – ngoài phạm vi công cụ'),
      DungPhanTu.Tao('p', null, loi.thongDiep || ''),
      DungPhanTu.Tao('p', null, laMat
        ? 'Văn bản mật không được xử lý bằng công cụ này và không được gửi cho AI. Chưa có nội dung nào rời máy; tệp không được lưu lại.'
        : 'Công cụ chỉ dùng cho văn bản hành chính của chính quyền. Văn bản của Đảng theo thể thức riêng (Hướng dẫn 36-HD/VPTW). Tệp không được lưu lại.'),
      DungPhanTu.Tao('div', { lop: 'hang-nut' }, DungPhanTu.Nut('Đóng', () => this.giaoDien.DiToi('TrangChu'), { lop: 'nut nut-chinh' })));
  }
}
