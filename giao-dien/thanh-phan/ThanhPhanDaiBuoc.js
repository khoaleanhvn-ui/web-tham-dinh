import { DungPhanTu } from './DungPhanTu.js';

/** Dải 7 bước của phiếu xử lý, mỗi ô hiện trạng thái theo máy trạng thái (thiết kế 5.4). */
export class ThanhPhanDaiBuoc {
  static CAC_BUOC = [
    ['TiepNhan', 'Tiếp nhận', 'Định dạng, văn bản mật, văn bản Đảng'],
    ['LamSach', 'Làm sạch', 'Chính tả, lặp từ, dấu câu, viết hoa'],
    ['SoLieu', 'Số liệu', 'Tổng, tỷ lệ, bằng chữ; tổng hợp lũy kế'],
    ['TheThuc', 'Thể thức', 'Nghị định 30/2020/NĐ-CP'],
    ['NoiDung', 'Nội dung', 'Bố cục theo loại văn bản'],
    ['PhapLy', 'Pháp lý', 'Đối chiếu thư viện, nguồn chính thống'],
    ['XuatTep', 'Xuất tệp', 'Bản sửa, phiếu trình, bảng số liệu'],
  ];

  static TEN_TRANG_THAI = Object.freeze({
    ChuaChay: '○ Chưa chạy', DangChay: 'Đang chạy', ChoAI: '◇ Chờ AI', DaXong: '✓ Đã xong', BoQua: '– Bỏ qua', Loi: '✕ Lỗi',
  });

  /** Bước 2, 3 có hai phần: máy và AI. */
  static MoTaTrangThai(ma, trangThai) {
    if (trangThai === 'ChoAI' && (ma === 'LamSach' || ma === 'SoLieu')) return 'Máy: xong · AI: chờ';
    if (trangThai === 'ChoAI' && ma === 'PhapLy') return 'Máy: xong · AI: chờ';
    return ThanhPhanDaiBuoc.TEN_TRANG_THAI[trangThai] || trangThai;
  }

  /**
   * @param {Record<string,string>|null} trangThaiBuoc null: chỉ giới thiệu, không trạng thái
   * @param {{vuaXong?:string|null, gon?:boolean}} [tuyChon] bước vừa xong (hoạt cảnh đánh dấu); `gon`: dải thấp, một hàng (màn Kết quả)
   * @returns {HTMLElement}
   */
  static Ve(trangThaiBuoc = null, { vuaXong = null, gon = false } = {}) {
    return DungPhanTu.Tao('ol', { lop: ['dai-buoc', gon && 'dai-buoc-gon'], ariaLabel: 'Phiếu xử lý 7 bước' },
      ThanhPhanDaiBuoc.CAC_BUOC.map(([ma, ten, mo], k) => {
        const tt = trangThaiBuoc ? trangThaiBuoc[ma] : null;
        return DungPhanTu.Tao('li', { lop: ['o-buoc', tt ? `o-buoc-${tt}` : null, ma === vuaXong ? 'vua-xong' : null], ariaCurrent: tt === 'DangChay' ? 'step' : null },
          DungPhanTu.Tao('span', { lop: 'so-lon' }, String(k + 1)),
          DungPhanTu.Tao('span', { lop: 'o-buoc-ten' }, ten),
          tt ? DungPhanTu.Tao('span', { lop: ['trang-thai', `tt-${tt}`] }, tt === 'DangChay' ? DungPhanTu.Tao('span', { lop: 'vong-quay vong-nho', ariaHidden: 'true' }) : null, ThanhPhanDaiBuoc.MoTaTrangThai(ma, tt)) : DungPhanTu.Tao('span', { lop: 'o-buoc-mo' }, mo));
      }));
  }
}
