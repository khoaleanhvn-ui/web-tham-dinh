import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';

/** Chọn AI dùng cho các bước cần AI; nhắc về dữ liệu. */
export class ManHinhChonTroLy extends ManHinhCoSo {
  get TieuDe() { return 'Chọn trợ lý AI'; }

  get ChiMayTinh() { return true; }

  async Ve() {
    const ds = await this.Goi(this.DichVu('dichVuTroLy').DanhSachTroLy({}));
    if (!ds) return DungPhanTu.Tao('p', null, 'Chưa lấy được danh sách trợ lý.');
    const DiTiep = () => this.giaoDien.DiToi('CauNoi', this.thamSo);
    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Dùng AI nào cho các bước còn lại?'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Công cụ không có key, không gửi gì đi. Bạn dùng gói AI của chính mình: trang soạn sẵn gói lệnh, bạn dán vào AI rồi dán câu trả lời lại.')),
      DungPhanTu.Tao('div', { lop: 'luoi-ba', role: 'list' }, ds.map((t) => DungPhanTu.Tao('div', { role: 'listitem' },
        DungPhanTu.Tao('button', {
          type: 'button', lop: 'the-viec', ariaPressed: String(Boolean(t.dangChon)), tatDi: !t.sanSang,
          khiBam: async () => {
            const kq = await this.Goi(this.DichVu('dichVuTroLy').ChonTroLy({ ma: t.ma }));
            if (kq) DiTiep();
          },
        },
        DungPhanTu.Tao('strong', null, t.ten),
        DungPhanTu.Tao('span', null, t.sanSang
          ? (t.cheDo === 'TrucTiep' ? 'Trang gọi Claude ngay trên claude.ai, không cần sao chép.' : 'Sao chép – dán qua trang của AI.')
          : t.lyDoKhongSanSang))))),
      DungPhanTu.Tao('div', { lop: 'hop hop-nhat' },
        DungPhanTu.Tao('strong', null, 'Trước khi dùng AI'),
        DungPhanTu.Tao('ul', { lop: 'ds-gach' },
          DungPhanTu.Tao('li', null, 'Không dùng cho văn bản mật, tài liệu có thông tin cá nhân nhạy cảm.'),
          DungPhanTu.Tao('li', null, 'Nên mở cuộc trò chuyện tạm thời (không lưu lịch sử) của AI.'),
          DungPhanTu.Tao('li', null, 'Kết quả của AI chỉ là đề xuất: bạn duyệt từng mục; kết luận pháp lý không có nguồn chính thống được ghi “Cần xác minh”.'))),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Tiếp tục với trợ lý đang chọn', DiTiep, { lop: 'nut nut-chinh' }),
        this.thamSo.phienId ? DungPhanTu.Nut('Bỏ qua AI, xem kết quả của máy', () => this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId })) : null),
    ];
  }
}
