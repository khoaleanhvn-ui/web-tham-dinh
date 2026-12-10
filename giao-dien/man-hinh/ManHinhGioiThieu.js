import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';

/** Dữ liệu gì được lưu, ở đâu, bao lâu, ai thấy; AI nào được dùng. */
export class ManHinhGioiThieu extends ManHinhCoSo {
  get TieuDe() { return 'Giới thiệu'; }

  async Ve() {
    const laClaudeAi = this.giaoDien.MoiTruong === 'ClaudeAi';
    const Muc = (tieuDe, cacDong) => DungPhanTu.Tao('section', { lop: 'hop' },
      DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, tieuDe),
      DungPhanTu.Tao('ul', { lop: 'ds-gach' }, cacDong.map((d) => DungPhanTu.Tao('li', null, d))));
    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Trợ lý thẩm định dự thảo'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Công cụ giúp cán bộ rà soát dự thảo văn bản hành chính: làm sạch chữ, kiểm số liệu, thể thức theo Nghị định 30/2020/NĐ-CP, nội dung, pháp lý; xuất bản sửa có theo dõi thay đổi và phiếu trình.')),
      DungPhanTu.Tao('div', { lop: 'luoi-ba' },
        Muc('Dữ liệu lưu ở đâu', laClaudeAi
          ? ['Kết quả rà soát lưu trong tài khoản claude.ai của bạn; người khác không thấy.', 'Tệp dự thảo gốc không lưu lại: khi cần tạo lại bản sửa, bạn chọn lại tệp.', 'Thư viện văn bản và cấu hình đơn vị dùng chung do chủ sở hữu quản lý.']
          : ['Mọi dữ liệu (phiên rà soát, tệp gốc, cấu hình, thư viện) lưu trong trình duyệt trên máy này.', 'Không có máy chủ nhận văn bản; trang không có tài khoản, không hỏi key.', 'Xoá bất cứ lúc nào bằng “Xoá dữ liệu trên máy này” ở chân trang.']),
        Muc('Bao lâu', ['Phiên không dùng quá 90 ngày tự xoá khi mở trang.', 'Tệp đã tải về nằm trên máy bạn, công cụ không quản lý.', 'Xuất phiên ra tệp để giữ lâu hơn.']),
        Muc('AI nào được dùng', ['Chỉ khi chọn “Thẩm định đầy đủ” và tới bước cần AI.', 'Bản độc lập: bạn tự sao chép gói lệnh sang ChatGPT, Gemini, Claude… bằng tài khoản của mình; trang không gửi gì đi.',
          laClaudeAi ? 'Bản claude.ai: có thể gọi Claude trực tiếp sau khi bạn cho phép.' : 'Bản trên claude.ai có thêm cách gọi Claude trực tiếp.',
          'Dữ liệu cá nhân (số điện thoại, số định danh, thư điện tử, họ tên) được che trước khi gửi; bảng đối chiếu chỉ ở trên máy.']),
        Muc('Không dùng cho', ['Văn bản mật, văn bản có dấu độ mật – trang tự chặn.', 'Văn bản của Đảng – thể thức riêng, trang tự chặn.', 'Thay cho trách nhiệm thẩm định: mọi kết quả là đề xuất để cán bộ duyệt.'])),
      DungPhanTu.Tao('p', { lop: 'chu-nho' }, 'Mã nguồn dùng JSZip (MIT), phông Be Vietnam Pro và Tinos (SIL OFL 1.1) đóng gói kèm; không tải gì từ máy chủ khác.'),
    ];
  }
}
