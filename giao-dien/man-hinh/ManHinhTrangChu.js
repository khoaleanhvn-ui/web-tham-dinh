import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanThaTep } from '../thanh-phan/ThanhPhanThaTep.js';
import { ThanhPhanDaiBuoc } from '../thanh-phan/ThanhPhanDaiBuoc.js';
import { BieuTuong } from '../thanh-phan/BieuTuong.js';

/** Một cửa ba việc: khay thả tệp, chọn việc, chọn phạm vi, thử với văn bản mẫu. */
export class ManHinhTrangChu extends ManHinhCoSo {
  /** Biểu tượng của từng việc (QĐ-42). */
  static HINH_VIEC = new Map([['RaSoat', 'RaSoat'], ['TongHop', 'BangSo'], ['SoanThao', 'Mau']]);

  static CAC_VIEC = [
    ['RaSoat', 'Rà soát dự thảo', 'Chính tả, số liệu, thể thức, nội dung, pháp lý → bản sửa + phiếu trình'],
    ['TongHop', 'Tổng hợp số liệu', 'Thả báo cáo tuần/tháng; tách số trong kỳ và lũy kế, điền vào mẫu'],
    ['SoanThao', 'Soạn từ mẫu', 'Báo cáo định kỳ, kế hoạch, đề án theo mẫu của đơn vị'],
  ];

  async Ve() {
    const tt = this.giaoDien.trangThai;
    const daDo = await this.Goi(this.DichVu('dichVuRaSoat').DanhSachPhien({ trang: 1, kichThuoc: 5 }), { imLang: ['E_KHONG_XAC_DINH'] });
    const dangDo = daDo ? daDo.muc.find((p) => p.trangThaiBuoc && p.trangThaiBuoc.XuatTep !== 'DaXong') : null;

    const khay = new ThanhPhanThaTep({
      tieuDe: 'Kéo thả dự thảo .docx vào khay',
      moTa: 'hoặc',
      chapNhan: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      hinh: DungPhanTu.Tao('span', { lop: 'khay-hinh', ariaHidden: 'true' }, DungPhanTu.Tao('span', { lop: 'so-lon tieu-de-lon' }, '¶'), BieuTuong.Tao('TaiLen', { lop: 'khay-mui-ten' })),
      khiChon: (cacTep) => this.NhanTep(cacTep[0], khay),
    });
    const ghiChuKhay = DungPhanTu.Tao('span', { lop: 'chu-phu' }, '.docx tối đa 10 MB · Không nhận văn bản mật, văn bản của Đảng');
    khay.PhanTu.append(ghiChuKhay);
    if (tt.viec === 'TongHop') {
      DungPhanTu.Thay(khay.PhanTu,
        DungPhanTu.Tao('strong', { lop: 'khay-tieu-de' }, 'Tổng hợp số liệu từ báo cáo tuần, tháng'),
        DungPhanTu.Tao('span', { lop: 'chu-phu' }, 'Thả báo cáo các kỳ, báo cáo kỳ trước (mốc lũy kế) và mẫu cần điền ở màn kế tiếp.'),
        DungPhanTu.Nut('Bắt đầu tổng hợp', () => this.giaoDien.DiToi('TongHop'), { lop: 'nut nut-chinh' }));
    }
    if (tt.viec === 'SoanThao') {
      DungPhanTu.Thay(khay.PhanTu,
        DungPhanTu.Tao('strong', { lop: 'khay-tieu-de' }, 'Soạn văn bản từ mẫu của đơn vị'),
        DungPhanTu.Tao('span', { lop: 'chu-phu' }, 'Báo cáo định kỳ: điền số từ báo cáo nguồn vào mẫu. Kế hoạch, đề án: AI của bạn soạn theo khung mẫu. Dự thảo luôn qua rà soát.'),
        DungPhanTu.Tao('span', { lop: 'hang-nut' },
          DungPhanTu.Nut('Chọn mẫu và soạn', () => this.giaoDien.DiToi('SoanThao'), { lop: 'nut nut-chinh' }),
          DungPhanTu.Nut('Thư viện mẫu', () => this.giaoDien.DiToi('Mau'), { lop: 'nut' })));
    }

    const cacViec = ManHinhTrangChu.CAC_VIEC.map(([ma, ten, mo]) => DungPhanTu.Tao('button', {
      type: 'button', lop: 'the-viec', ariaPressed: String(tt.viec === ma),
      khiBam: () => { tt.viec = ma; this.VeLai(); },
    }, DungPhanTu.Tao('span', { lop: 'the-viec-hinh' }, BieuTuong.Tao(ManHinhTrangChu.HINH_VIEC.get(ma))),
    DungPhanTu.Tao('span', { lop: 'the-viec-chu' }, DungPhanTu.Tao('strong', null, ten), DungPhanTu.Tao('span', null, mo))));

    const phamVi = DungPhanTu.Tao('div', { lop: 'cong-tac', role: 'group', ariaLabel: 'Phạm vi rà soát' },
      [['DayDu', 'Thẩm định đầy đủ'], ['RaNhanh', 'Rà nhanh']].map(([ma, ten]) => DungPhanTu.Tao('button', {
        type: 'button', ariaPressed: String(tt.cheDo === ma), khiBam: () => { tt.cheDo = ma; this.VeLai(); },
      }, ten)));
    const ghiChuPham = tt.cheDo === 'DayDu'
      ? 'Chạy đủ 7 bước; phần nội dung, pháp lý và đọc soát toàn văn dùng AI của bạn (ChatGPT, Gemini, Claude…).'
      : 'Chỉ các kiểm tra của máy, kết quả trong vài giây; không gửi gì cho AI.';

    return [
      dangDo ? DungPhanTu.Tao('div', { lop: 'hop hop-canh-bao', role: 'status' },
        DungPhanTu.Tao('p', null, `Có phiên dở dang: ${dangDo.tenTep}. Tiếp tục phiên này?`),
        DungPhanTu.Tao('div', { lop: 'hang-nut' },
          DungPhanTu.Nut('Tiếp tục', () => this.giaoDien.DiToi('KetQua', { phienId: dangDo.phienId }), { lop: 'nut nut-chinh nut-nho' }),
          DungPhanTu.Nut('Xem lịch sử', () => this.giaoDien.DiToi('LichSu'), { lop: 'nut nut-nho' }))) : null,
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de-lon' }, 'Thả dự thảo vào, nhận lại bản sửa và phiếu trình'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Chọn việc cần làm, kéo tệp vào khay. Mỗi bước xử lý được đóng dấu khi xong; bạn duyệt từng chỗ sửa trước khi tải về.')),
      ManHinhCoSo.LoiNhanDienThoai(),
      DungPhanTu.Tao('div', { lop: 'hang-chinh chi-may-tinh' },
        khay.PhanTu,
        DungPhanTu.Tao('section', { lop: 'cot-viec', ariaLabel: 'Việc cần làm' },
          DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Việc cần làm'),
          cacViec,
          tt.viec === 'RaSoat' ? [phamVi, DungPhanTu.Tao('span', { lop: 'chu-nho' }, ghiChuPham)] : null,
          tt.viec === 'RaSoat' ? DungPhanTu.Nut('Thử với văn bản mẫu', () => this.MoVanBanThu(), { lop: 'nut' }) : null)),
      DungPhanTu.Tao('section', { lop: 'truong chi-may-tinh', ariaLabel: 'Quy trình' },
        DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Phiếu xử lý · 7 bước'),
        ThanhPhanDaiBuoc.Ve(null)),
      DungPhanTu.Tao('p', { lop: 'chu-cuoi' }, 'Dự thảo được xử lý ngay trong trình duyệt, không tải lên máy chủ; công cụ không có tài khoản, không hỏi key API. Các bước cần AI dùng AI của chính bạn: văn bản chỉ rời máy khi bạn tự sao chép gói lệnh.'),
    ];
  }

  async NhanTep(tep, khay) {
    const ten = tep.name || '';
    if (!/\.docx$/iu.test(ten)) {
      khay.BaoLoi(/\.doc$/iu.test(ten) ? 'Đây là tệp .doc cũ. Mở trong Word, chọn Lưu thành → Tài liệu Word (.docx) rồi chọn lại.'
        : /\.pdf$/iu.test(ten) ? 'Tệp PDF không theo dõi thay đổi được – hãy dùng bản .docx.' : 'Chỉ nhận tệp Word .docx.');
      return;
    }
    khay.chuLoi.textContent = 'Đang đọc tệp…';
    const ph = await this.DichVu('dichVuRaSoat').TaoPhien({ tep, tenTep: ten, cheDo: this.giaoDien.trangThai.cheDo });
    this.SauKhiTao(ph, khay);
  }

  async MoVanBanThu() {
    const ph = await this.DichVu('dichVuRaSoat').TaoPhienThu({ cheDo: this.giaoDien.trangThai.cheDo });
    this.SauKhiTao(ph, null);
  }

  SauKhiTao(ph, khay) {
    if (!ph.ok && ['E_VAN_BAN_MAT', 'E_VAN_BAN_DANG'].includes(ph.loi.ma)) {
      this.giaoDien.DiToi('ChanVanBan', { loi: ph.loi });
      return;
    }
    if (!ph.ok && khay && ['E_DINH_DANG_TEP', 'E_TEP_QUA_LON', 'E_DAU_VAO'].includes(ph.loi.ma)) {
      khay.BaoLoi(ph.loi.thongDiep);
      return;
    }
    const kq = this.giaoDien.XuLyPhanHoi(ph);
    if (kq) this.giaoDien.DiToi('TiepNhan', { phienId: kq.phienId });
  }
}
