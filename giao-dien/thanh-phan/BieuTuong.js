/**
 * Biểu tượng nét mảnh (SVG 24×24, nét theo màu chữ) dựng bằng DOM – không chuỗi HTML, không tải ngoài (QĐ-42).
 * Hình vẽ tự làm cho dự án, cùng một kiểu nét: đầu nét tròn, dày 2.
 */
const SVG_NS = 'http://www.w3.org/2000/svg';

export class BieuTuong {
  /** Tên biểu tượng → danh sách đường vẽ (thuộc tính `d` của `<path>`). */
  static HINH = new Map([
    ['SaoChep', ['M11 9h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z', 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1']],
    ['DaXong', ['M5 12.5l4.5 4.5L19 7']],
    ['MoNgoai', ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5']],
    ['Dan', ['M9 3h6a1 1 0 0 1 1 1v2H8V4a1 1 0 0 1 1-1z', 'M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2', 'M9 12h6', 'M9 16h4']],
    ['TaiLen', ['M12 15V4', 'M7 9l5-5 5 5', 'M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4']],
    ['TaiXuong', ['M12 4v11', 'M7 10l5 5 5-5', 'M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4']],
    ['VanBan', ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z', 'M14 3v5h5', 'M9 13h6', 'M9 17h6']],
    ['RaSoat', ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4', 'M14 3v5h5v3', 'M9 9h2', 'M9 13h3', 'M16.5 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M19 19l2 2']],
    ['BangSo', ['M4 20h16', 'M7 16v-4', 'M12 16V7', 'M17 16v-6']],
    ['Mau', ['M5 4h14a1 1 0 0 1 1 1v4H4V5a1 1 0 0 1 1-1z', 'M4 9v10a1 1 0 0 0 1 1h5V9', 'M14 13h4', 'M14 17h4']],
    ['AI', ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z', 'M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z']],
    ['Gui', ['M4 12h14', 'M13 6l6 6-6 6']],
    ['Nhan', ['M4 13l2.4-7.3A1 1 0 0 1 7.4 5h9.2a1 1 0 0 1 1 .7L20 13', 'M4 13v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5h-5l-1 2h-4l-1-2z']],
    ['DangNhap', ['M10 17l5-5-5-5', 'M15 12H3', 'M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4']],
    ['XemTruoc', ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z']],
    ['ThuVien', ['M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z', 'M5 17a3 3 0 0 1 3-3h11']],
    ['LichSu', ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2']],
    ['CauHinh', ['M4 7h10', 'M18 7h2', 'M16 5v4', 'M4 17h4', 'M12 17h8', 'M10 15v4']],
    ['ThongTin', ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v6', 'M12 7.5v.01']],
    ['Chay', ['M8 5.5v13a.5.5 0 0 0 .8.4l9.7-6.5a.5.5 0 0 0 0-.8L8.8 5.1a.5.5 0 0 0-.8.4z']],
    ['MuiTen', ['M5 12h14', 'M13 6l6 6-6 6']],
    ['Xoa', ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12', 'M9 7V4h6v3']],
    ['Them', ['M12 5v14', 'M5 12h14']],
    ['Dong', ['M6 6l12 12', 'M18 6L6 18']],
    ['Dung', ['M7 7h10v10H7z']],
    ['LamLai', ['M4 4v6h6', 'M20 12a8 8 0 0 0-14.9-4L4 10', 'M20 20v-6h-6', 'M4 12a8 8 0 0 0 14.9 4L20 14']],
    ['Keo', ['M9 6h.01', 'M15 6h.01', 'M9 12h.01', 'M15 12h.01', 'M9 18h.01', 'M15 18h.01']],
    ['Luu', ['M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M8 4v5h7V4', 'M8 20v-6h8v6']],
  ]);

  /**
   * Chữ đầu nhãn nút → biểu tượng; dùng khi nút không chỉ định `bieuTuong`. Thứ tự: mẫu cụ thể trước.
   * Chữ khớp không phân biệt hoa thường, so từ đầu nhãn.
   */
  static THEO_NHAN = [
    [/^sao chép/u, 'SaoChep'],
    [/^tải lên|^chọn tệp|^nạp/u, 'TaiLen'],
    [/^tải /u, 'TaiXuong'],
    [/^thử với văn bản mẫu/u, 'VanBan'],
    [/^bắt đầu/u, 'Chay'],
    [/^xem trước/u, 'XemTruoc'],
    [/^(xem|duyệt) kết quả|^xem lại|^đi tiếp|^tiếp tục/u, 'MuiTen'],
    [/^nhận /u, 'Nhan'],
    [/^gửi /u, 'Gui'],
    [/^tạo lại/u, 'LamLai'],
    [/^tạo gói|^soạn/u, 'AI'],
    [/^tạo /u, 'VanBan'],
    [/^xoá|^xóa/u, 'Xoa'],
    [/^thêm /u, 'Them'],
    [/^lưu/u, 'Luu'],
    [/^dừng/u, 'Dung'],
    [/^chấp nhận/u, 'DaXong'],
    [/^tổng hợp/u, 'BangSo'],
  ];

  /**
   * @param {string} ten tên trong `HINH`
   * @param {{lop?:string}} [tuyChon]
   * @returns {SVGSVGElement|null}
   */
  static Tao(ten, { lop = '' } = {}) {
    const cacDuong = BieuTuong.HINH.get(ten);
    if (!cacDuong) return null;
    const taiLieu = globalThis.document;
    const svg = taiLieu.createElementNS(SVG_NS, 'svg');
    const thuocTinh = {
      viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false',
      class: ['bieu-tuong', `bt-${ten}`, lop].filter(Boolean).join(' '),
    };
    for (const [khoa, gt] of Object.entries(thuocTinh)) svg.setAttribute(khoa, gt);
    for (const d of cacDuong) {
      const duong = taiLieu.createElementNS(SVG_NS, 'path');
      duong.setAttribute('d', d);
      svg.append(duong);
    }
    return svg;
  }

  /**
   * Biểu tượng hợp với nhãn nút (theo `THEO_NHAN`), không có thì null.
   * @param {*} nhan
   * @returns {string|null}
   */
  static TheoNhan(nhan) {
    if (typeof nhan !== 'string') return null;
    const chu = nhan.trim().toLowerCase();
    const cap = BieuTuong.THEO_NHAN.find(([mau]) => mau.test(chu));
    return cap ? cap[1] : null;
  }
}
