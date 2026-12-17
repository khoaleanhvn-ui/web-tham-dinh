import { DungPhanTu } from './thanh-phan/DungPhanTu.js';
import { ManHinhCoSo } from './man-hinh/ManHinhCoSo.js';
import { ThanhPhanThongBao } from './thanh-phan/ThanhPhanThongBao.js';
import { ThanhPhanHopThoai } from './thanh-phan/ThanhPhanHopThoai.js';
import { ThanhPhanChanTrang } from './thanh-phan/ThanhPhanChanTrang.js';
import { ManHinhTrangChu } from './man-hinh/ManHinhTrangChu.js';
import { ManHinhTiepNhan } from './man-hinh/ManHinhTiepNhan.js';
import { ManHinhChanVanBan } from './man-hinh/ManHinhChanVanBan.js';
import { ManHinhDangXuLy } from './man-hinh/ManHinhDangXuLy.js';
import { ManHinhChonTroLy } from './man-hinh/ManHinhChonTroLy.js';
import { ManHinhCauNoi } from './man-hinh/ManHinhCauNoi.js';
import { ManHinhKetQua } from './man-hinh/ManHinhKetQua.js';
import { ManHinhTaiVe } from './man-hinh/ManHinhTaiVe.js';
import { ManHinhTongHop } from './man-hinh/ManHinhTongHop.js';
import { ManHinhXemLaiNhan } from './man-hinh/ManHinhXemLaiNhan.js';
import { ManHinhThuVien } from './man-hinh/ManHinhThuVien.js';
import { ManHinhNapVanBan } from './man-hinh/ManHinhNapVanBan.js';
import { ManHinhCauHinh } from './man-hinh/ManHinhCauHinh.js';
import { ManHinhLichSu } from './man-hinh/ManHinhLichSu.js';
import { ManHinhGioiThieu } from './man-hinh/ManHinhGioiThieu.js';
import { ManHinhMau } from './man-hinh/ManHinhMau.js';
import { ManHinhSoanThao } from './man-hinh/ManHinhSoanThao.js';

/**
 * Khung trang: đầu trang, vùng màn hình, chân trang, thông báo; điều hướng giữa các màn (trong bộ nhớ, không đổi địa chỉ).
 */
export class GiaoDienChinh {
  static CAC_MAN = new Map([
    ['TrangChu', ManHinhTrangChu], ['TiepNhan', ManHinhTiepNhan], ['ChanVanBan', ManHinhChanVanBan], ['DangXuLy', ManHinhDangXuLy],
    ['ChonTroLy', ManHinhChonTroLy], ['CauNoi', ManHinhCauNoi], ['KetQua', ManHinhKetQua], ['TaiVe', ManHinhTaiVe],
    ['TongHop', ManHinhTongHop], ['XemLaiNhan', ManHinhXemLaiNhan], ['ThuVien', ManHinhThuVien], ['NapVanBan', ManHinhNapVanBan],
    ['CauHinh', ManHinhCauHinh], ['LichSu', ManHinhLichSu], ['GioiThieu', ManHinhGioiThieu], ['Mau', ManHinhMau], ['SoanThao', ManHinhSoanThao],
  ]);

  static DIEU_HUONG = [['ThuVien', 'Thư viện văn bản'], ['Mau', 'Thư viện mẫu'], ['LichSu', 'Lịch sử'], ['CauHinh', 'Cấu hình'], ['GioiThieu', 'Giới thiệu']];

  /** Biểu tượng của liên kết đầu trang (QĐ-42). */
  static HINH_DIEU_HUONG = new Map([['ThuVien', 'ThuVien'], ['Mau', 'Mau'], ['LichSu', 'LichSu'], ['CauHinh', 'CauHinh'], ['GioiThieu', 'ThongTin']]);

  /**
   * @param {import('../loi/BoChuaDichVu.js').BoChuaDichVu} boChua
   * @param {HTMLElement} goc
   */
  constructor(boChua, goc) {
    this.boChua = boChua;
    this.goc = goc;
    this.thongBao = new ThanhPhanThongBao();
    this.manHienTai = null;
    this.tenManHienTai = '';
    this.nguoiDung = null;
    this.cauHinh = null;
    /** Trạng thái dùng chung giữa các màn trong lúc trang mở. */
    this.trangThai = { cheDo: 'RaNhanh', viec: 'RaSoat' };
  }

  DichVu(ten) { return this.boChua.Lay(ten); }

  get MoiTruong() { return this.boChua.Lay('moiTruong'); }

  async KhoiDong() {
    const nd = await this.DichVu('dichVuNguoiDung').LayNguoiDungHienTai({});
    if (!nd.ok) {
      DungPhanTu.Thay(this.goc, this.VeChuaDangNhap());
      return;
    }
    this.nguoiDung = nd.duLieu;
    await this.NapCauHinh();
    this.vungMan = DungPhanTu.Tao('main', { lop: 'than-trang', id: 'noi-dung', tabindex: '-1' });
    this.dieuHuong = DungPhanTu.Tao('nav', { lop: 'dieu-huong', ariaLabel: 'Liên kết phụ' });
    this.tenDonVi = DungPhanTu.Tao('span', null, '');
    this.daiNgoaiTuyen = DungPhanTu.Tao('div', { lop: 'dai-ngoai-tuyen', role: 'status', hidden: true }, 'Đang làm việc ngoại tuyến – kết quả chưa được lưu. Đừng đóng trang.');
    DungPhanTu.Thay(this.goc,
      DungPhanTu.Tao('div', { lop: 'khung' },
        DungPhanTu.Tao('a', { lop: 'an-di', href: '#noi-dung' }, 'Bỏ qua tới nội dung'),
        DungPhanTu.Tao('header', { lop: 'dau-trang' },
          DungPhanTu.Tao('button', { type: 'button', lop: 'thuong-hieu', khiBam: () => this.DiToi('TrangChu'), ariaLabel: 'Về trang đầu' },
            GiaoDienChinh.VeDau(),
            DungPhanTu.Tao('span', { lop: 'thuong-hieu-ten' }, DungPhanTu.Tao('strong', null, 'Trợ lý thẩm định dự thảo'), this.tenDonVi)),
          this.dieuHuong),
        this.daiNgoaiTuyen,
        this.vungMan,
        ThanhPhanChanTrang.Ve({
          moiTruong: this.MoiTruong, loaiKho: this.nguoiDung.khoDuLieu,
          khiSaoChepNhatKy: () => this.SaoChepNhatKy(), khiXoaDuLieu: () => this.XoaDuLieu(), khiGioiThieu: () => this.DiToi('GioiThieu'),
        })),
      this.thongBao.PhanTu);
    this.CapNhatDau();
    await this.DiToi('TrangChu');
  }

  async NapCauHinh() {
    const ch = await this.DichVu('dichVuCauHinh').LayCauHinh({});
    this.cauHinh = ch.ok ? ch.duLieu : null;
  }

  CapNhatDau() {
    this.tenDonVi.textContent = this.cauHinh && this.cauHinh.ten_co_quan ? this.cauHinh.ten_co_quan : 'Chưa điền thông tin đơn vị';
    DungPhanTu.Thay(this.dieuHuong, GiaoDienChinh.DIEU_HUONG.map(([ma, ten]) => DungPhanTu.Nut(ten, () => this.DiToi(ma), {
      lop: 'lien-ket', ariaCurrent: this.tenManHienTai === ma ? 'page' : null, bieuTuong: GiaoDienChinh.HINH_DIEU_HUONG.get(ma),
    })));
  }

  /** Dấu tròn đóng dấu (biểu trưng). */
  static VeDau() {
    return DungPhanTu.Tao('span', { lop: 'dau-dong', ariaHidden: 'true' }, '✓');
  }

  /**
   * Chuyển màn hình.
   * @param {string} ten
   * @param {object} [thamSo]
   */
  async DiToi(ten, thamSo = {}) {
    const lopMan = GiaoDienChinh.CAC_MAN.get(ten);
    if (!lopMan) return;
    if (this.manHienTai) this.manHienTai.Dong();
    const man = new lopMan(this, thamSo);
    this.manHienTai = man;
    this.tenManHienTai = ten;
    this.CapNhatDau();
    if (man.ChiMayTinh) man.goc.classList.add('chi-may-tinh');
    DungPhanTu.Thay(this.vungMan, man.ChiMayTinh ? ManHinhCoSo.LoiNhanDienThoai() : null, man.goc);
    globalThis.document.title = man.TieuDe;
    await man.VeLai();
    if (this.manHienTai === man) {
      const tieuDe = this.vungMan.querySelector('h1');
      if (tieuDe) { tieuDe.setAttribute('tabindex', '-1'); tieuDe.focus({ preventScroll: true }); }
      globalThis.scrollTo(0, 0);
    }
  }

  /**
   * Xử lý PhanHoi: thành công trả duLieu; lỗi hiện theo thiết kế 4.5 và trả null.
   * @param {{ok:boolean, duLieu?:*, loi?:object}} ph
   * @param {{thuLai?:Function, imLang?:string[]}} [tuyChon]
   */
  XuLyPhanHoi(ph, { thuLai = null, imLang = [] } = {}) {
    if (ph.ok) {
      this.daiNgoaiTuyen.hidden = true;
      return ph.duLieu;
    }
    const loi = ph.loi;
    if (imLang.includes(loi.ma)) return null;
    if (loi.ma === 'E_MAT_KET_NOI_DU_LIEU') { this.daiNgoaiTuyen.hidden = false; return null; }
    if (loi.ma === 'E_KHONG_TIM_THAY_PHIEN') {
      this.thongBao.Hien('Phiên không còn (đã bị xoá hoặc tự dọn sau 90 ngày).', { laLoi: true, cacNut: [{ chu: 'Về Lịch sử', khiBam: () => this.DiToi('LichSu') }] });
      return null;
    }
    if (loi.ma === 'E_HET_DUNG_LUONG') {
      this.thongBao.Hien(loi.thongDiep, { laLoi: true, cacNut: [{ chu: 'Xoá phiên cũ', khiBam: () => this.DiToi('LichSu') }] });
      return null;
    }
    const cacNut = [];
    if (thuLai && loi.coTheThuLai) cacNut.push({ chu: 'Thử lại', khiBam: thuLai });
    if (['E_KHONG_XAC_DINH', 'E_XUAT_TEP'].includes(loi.ma)) cacNut.push({ chu: 'Sao chép nhật ký', khiBam: () => this.SaoChepNhatKy() });
    const chiTiet = loi.chiTiet && Array.isArray(loi.chiTiet.cacLoi) && loi.ma === 'E_DAU_VAO' ? ` (${loi.chiTiet.cacLoi.slice(0, 2).join('; ')})` : '';
    this.thongBao.Hien(`${loi.thongDiep}${chiTiet}`, { laLoi: true, cacNut });
    return null;
  }

  /** Sao chép chữ; trình duyệt chặn thì hiện ô chữ đã bôi đen (E_KHONG_SAO_CHEP_DUOC). */
  async SaoChep(chu, nhan = 'nội dung') {
    try {
      await this.boChua.Lay('boNhoTam').GhiChu(chu);
      this.thongBao.Hien(`Đã sao chép ${nhan}.`);
      return true;
    } catch {
      const o = DungPhanTu.Tao('textarea', { lop: 'o-chu o-chu-goi', readonly: true, ariaLabel: `${nhan} – bấm Ctrl+C để sao chép` });
      o.value = chu;
      const hua = ThanhPhanHopThoai.Mo({
        tieuDe: 'Trình duyệt không cho sao chép tự động',
        noiDung: [DungPhanTu.Tao('p', null, 'Nội dung đã được bôi đen – hãy bấm Ctrl+C (hoặc giữ ngón tay để sao chép trên điện thoại).'), o],
      });
      o.focus();
      o.select();
      await hua;
      return false;
    }
  }

  SaoChepNhatKy() {
    const nk = this.boChua.Lay('nhatKy');
    const dong = [`Trợ lý thẩm định dự thảo · ${this.MoiTruong}`, ...nk.XuatNhatKy()];
    return this.SaoChep(dong.join('\n'), 'nhật ký');
  }

  async XoaDuLieu() {
    const dongY = await ThanhPhanHopThoai.XacNhan('Xoá dữ liệu trên máy này?',
      'Mọi phiên rà soát, bản gốc, cấu hình đơn vị và thư viện lưu trên máy này sẽ bị xoá, không khôi phục được. Tệp bạn đã tải về không bị ảnh hưởng.', 'Xoá hết');
    if (!dongY) return;
    const kq = this.XuLyPhanHoi(await this.DichVu('dichVuCauHinh').XoaDuLieuTrenMay({ xacNhan: true }));
    if (kq) {
      this.thongBao.Hien('Đã xoá dữ liệu trên máy này.');
      await this.NapCauHinh();
      await this.DiToi('TrangChu');
    }
  }

  VeChuaDangNhap() {
    return DungPhanTu.Tao('main', { lop: 'than-trang chan-toan-trang' },
      DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Đăng nhập claude.ai để dùng bản này'),
      DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Bản trên claude.ai lưu kết quả trong tài khoản của bạn nên cần biết bạn là ai. Hãy đăng nhập rồi mở lại trang, hoặc dùng bản độc lập tại trolyvanban.id.vn.'));
  }
}
