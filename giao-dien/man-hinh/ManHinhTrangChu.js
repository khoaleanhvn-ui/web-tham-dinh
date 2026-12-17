import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanThaTep } from '../thanh-phan/ThanhPhanThaTep.js';
import { BieuTuong } from '../thanh-phan/BieuTuong.js';

/**
 * Một cửa ba việc: khay thả tệp, chọn việc, chọn phạm vi, thử với văn bản mẫu (thiết kế 4.1).
 * Dải 7 bước chỉ hiện ở màn xử lý, kết quả; trang chủ chỉ có dòng quy trình ngắn (QĐ-45). Chữ lấy từ danh mục chữ (QĐ-46).
 */
export class ManHinhTrangChu extends ManHinhCoSo {
  /** Biểu tượng của từng việc (QĐ-42). */
  static HINH_VIEC = new Map([['RaSoat', 'RaSoat'], ['TongHop', 'BangSo'], ['SoanThao', 'Mau']]);

  /** Ba việc; tên, mô tả lấy theo khoá `viec<Ma>Ten`, `viec<Ma>MoTa`. */
  static CAC_VIEC = ['RaSoat', 'TongHop', 'SoanThao'];

  /** Bốn bước của dòng quy trình ngắn (khoá `quyTrinh1`…`quyTrinh4`). */
  static SO_BUOC_NGAN = 4;

  constructor(giaoDien, thamSo) {
    super(giaoDien, thamSo);
    this.goc.classList.add('trang-chu');
  }

  /** Chữ hiển thị theo khoá. */
  C(khoa) { return this.giaoDien.Chu(khoa); }

  async Ve() {
    const tt = this.giaoDien.trangThai;
    const daDo = await this.Goi(this.DichVu('dichVuRaSoat').DanhSachPhien({ trang: 1, kichThuoc: 5 }), { imLang: ['E_KHONG_XAC_DINH'] });
    const dangDo = daDo ? daDo.muc.find((p) => p.trangThaiBuoc && p.trangThaiBuoc.XuatTep !== 'DaXong') : null;

    const khay = new ThanhPhanThaTep({
      tieuDe: this.C('khayTieuDe'),
      moTa: 'hoặc',
      chuNut: this.C('nutChonTep'),
      chapNhan: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      hinh: DungPhanTu.Tao('span', { lop: 'khay-hinh', ariaHidden: 'true' }, DungPhanTu.Tao('span', { lop: 'so-lon tieu-de-lon' }, '¶'), BieuTuong.Tao('TaiLen', { lop: 'khay-mui-ten' })),
      khiChon: (cacTep) => this.NhanTep(cacTep[0], khay),
    });
    const ghiChuKhay = DungPhanTu.Tao('span', { lop: 'chu-phu' }, this.C('khayGhiChu'));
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

    const cacViec = ManHinhTrangChu.CAC_VIEC.map((ma) => [ma, this.C(`viec${ma}Ten`), this.C(`viec${ma}MoTa`)]).map(([ma, ten, mo]) => DungPhanTu.Tao('button', {
      type: 'button', lop: 'the-viec', ariaPressed: String(tt.viec === ma),
      khiBam: () => { tt.viec = ma; this.VeLai(); },
    }, DungPhanTu.Tao('span', { lop: 'the-viec-hinh' }, BieuTuong.Tao(ManHinhTrangChu.HINH_VIEC.get(ma))),
    DungPhanTu.Tao('span', { lop: 'the-viec-chu' }, DungPhanTu.Tao('strong', null, ten), DungPhanTu.Tao('span', null, mo))));

    const phamVi = DungPhanTu.Tao('div', { lop: 'cong-tac', role: 'group', ariaLabel: 'Phạm vi rà soát' },
      [['DayDu', this.C('phamViDayDu')], ['RaNhanh', this.C('phamViRaNhanh')]].map(([ma, ten]) => DungPhanTu.Tao('button', {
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
      DungPhanTu.Tao('div', { lop: 'mo-dau' },
        DungPhanTu.Tao('span', { lop: 'nhan-tren' }, this.C('trangChuNhan')),
        DungPhanTu.Tao('h1', { lop: 'tieu-de-lon' }, this.C('trangChuTieuDe')),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, this.C('trangChuDanNhap')),
        DungPhanTu.Tao('ol', { lop: 'quy-trinh-ngan chi-may-tinh', ariaLabel: 'Quy trình' },
          Array.from({ length: ManHinhTrangChu.SO_BUOC_NGAN }, (_, k) => DungPhanTu.Tao('li', null,
            DungPhanTu.Tao('span', { lop: 'buoc-ngan' }, DungPhanTu.Tao('span', { lop: 'buoc-ngan-so', ariaHidden: 'true' }, String(k + 1)), this.C(`quyTrinh${k + 1}`)))))),
      ManHinhCoSo.LoiNhanDienThoai(),
      DungPhanTu.Tao('div', { lop: 'hang-chinh chi-may-tinh' },
        khay.PhanTu,
        DungPhanTu.Tao('section', { lop: 'cot-viec', ariaLabel: 'Việc cần làm' },
          DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, this.C('viecTieuDe')),
          cacViec,
          tt.viec === 'RaSoat' ? [phamVi, DungPhanTu.Tao('span', { lop: 'chu-nho' }, ghiChuPham)] : null,
          tt.viec === 'RaSoat' ? DungPhanTu.Nut(this.C('nutThuMau'), () => this.MoVanBanThu(), { lop: 'nut', bieuTuong: 'XemTruoc' }) : null)),
      DungPhanTu.Tao('p', { lop: 'chu-cuoi' }, BieuTuong.Tao('DaXong'), DungPhanTu.Tao('span', null, this.C('trangChuCamKet'))),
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
