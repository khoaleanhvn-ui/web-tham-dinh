import { DichVuCoSo } from './DichVuCoSo.js';
import { DichVuRaSoat } from './DichVuRaSoat.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { KhoCauHinh } from '../nghiep-vu/kho/KhoCauHinh.js';
import { KhoGiaoDien } from '../nghiep-vu/kho/KhoGiaoDien.js';

/** Cấu hình đơn vị (thông tin cơ quan, người ký, quy ước), tuỳ chỉnh giao diện (QĐ-46), dung lượng, xoá dữ liệu trên máy. */
export class DichVuCauHinh extends DichVuCoSo {
  static CAC_TRUONG = ['tinh', 'ten_co_quan', 'ten_co_quan_in_hoa', 'co_quan_chu_quan_viet_tat', 'ky_hieu_co_quan', 'dia_danh',
    'don_vi_truc_thuoc', 'nguoi_ky', 'nguoi_ky_mac_dinh', 'ky_hieu_phieu_trinh', 'quy_uoc_dau_thanh', 'lam_tron_so_le',
    'co_chu_noi_dung', 'thu_muc_noi_bo', 'tac_gia_sua_doi', 'gop_nhom_nho', 'viet_tat_thong_dung', 'nguon_tra_cuu'];

  constructor(boChua) {
    super(boChua);
    this.khoCauHinh = new KhoCauHinh(boChua.Lay('khoDuLieu'));
    this.khoGiaoDien = new KhoGiaoDien(boChua.Lay('khoDuLieu'), boChua.Co('khoTinh') ? boChua.Lay('khoTinh') : null);
  }

  /** Giữ đúng các trường cấu hình đã biết. */
  static Loc(cauHinh) {
    const ra = {};
    for (const k of DichVuCauHinh.CAC_TRUONG) if (cauHinh[k] !== undefined) ra[k] = cauHinh[k];
    return ra;
  }

  LayCauHinh(yeuCau = {}) {
    return this.BocPhanHoi('DichVuCauHinh.LayCauHinh', yeuCau, async () => {
      const ch = await this.khoCauHinh.Doc();
      return { ...ch, daDienThongTin: Boolean(ch.ten_co_quan && ch.dia_danh) };
    });
  }

  /** YeuCau {cauHinh} */
  LuuCauHinh(yeuCau) {
    return this.BocPhanHoi('DichVuCauHinh.LuuCauHinh', yeuCau, async () => {
      await this.KiemQuanTri('sửa được thông tin đơn vị dùng chung');
      return this.khoCauHinh.Luu(DichVuCauHinh.Loc(yeuCau.cauHinh));
    });
  }

  XuatCauHinh(yeuCau = {}) {
    return this.BocPhanHoi('DichVuCauHinh.XuatCauHinh', yeuCau, async () => {
      const ch = await this.khoCauHinh.Doc();
      return this.boChua.Lay('taiXuong').LuuTep('cau-hinh-don-vi.json', JSON.stringify(ch, null, 1), 'application/json');
    });
  }

  /** YeuCau {tep} */
  NhapCauHinh(yeuCau) {
    return this.BocPhanHoi('DichVuCauHinh.NhapCauHinh', yeuCau, async () => {
      let ch;
      try { ch = JSON.parse(new TextDecoder('utf-8').decode(await DichVuRaSoat.DocTep(yeuCau.tep))); } catch { ch = null; }
      if (!ch || typeof ch !== 'object' || Array.isArray(ch)) throw new LoiUngDung('E_DAU_VAO', 'Tệp cấu hình không hợp lệ.');
      await this.KiemQuanTri('nhập được thông tin đơn vị dùng chung');
      return this.khoCauHinh.Luu(DichVuCauHinh.Loc(ch));
    });
  }

  /** → {apDung, daLuu, chung, danhMuc, tuongPhan} – giao diện đang áp, phần đã lưu, phần của kho chung, danh mục chữ. */
  LayGiaoDien(yeuCau = {}) {
    return this.BocPhanHoi('DichVuCauHinh.LayGiaoDien', yeuCau, async () => {
      const { apDung, daLuu, chung } = await this.khoGiaoDien.Doc();
      return { apDung, daLuu, chung, danhMuc: KhoGiaoDien.LayDanhMuc(), tuongPhan: KhoGiaoDien.KiemTuongPhan(apDung.mau) };
    });
  }

  /** Kiểm tương phản bảng màu (đồng bộ, dùng cho xem trước ở màn Giao diện). */
  static KiemTuongPhan(mau) {
    return KhoGiaoDien.KiemTuongPhan(mau);
  }

  /** Chỉ người quản trị. */
  async KiemQuanTri(viec = 'sửa được giao diện') {
    if (!(await this.boChua.Lay('nguoiDung').LaQuanTri())) {
      throw new LoiUngDung('E_KHONG_CO_QUYEN', `Chỉ người quản trị mới ${viec}.`);
    }
  }

  /** YeuCau {giaoDien} → giao diện áp dụng. Màu thiếu tương phản → E_DAU_VAO. */
  LuuGiaoDien(yeuCau) {
    return this.BocPhanHoi('DichVuCauHinh.LuuGiaoDien', yeuCau, async () => {
      await this.KiemQuanTri();
      const apDung = await this.khoGiaoDien.Luu(yeuCau.giaoDien);
      return apDung;
    });
  }

  /** Bỏ phần đã lưu, quay về kho chung hoặc mặc định. */
  DatLaiGiaoDien(yeuCau = {}) {
    return this.BocPhanHoi('DichVuCauHinh.DatLaiGiaoDien', yeuCau, async () => {
      await this.KiemQuanTri();
      const apDung = await this.khoGiaoDien.Xoa();
      return apDung;
    });
  }

  /** Tải tệp `tuy-chinh.json` (đặt vào `kho-tinh/giao-dien/` rồi phát hành để áp cho mọi người – bản độc lập). */
  XuatGiaoDien(yeuCau = {}) {
    return this.BocPhanHoi('DichVuCauHinh.XuatGiaoDien', yeuCau, async () => {
      const { apDung } = await this.khoGiaoDien.Doc();
      const tep = { phienBanLuocDo: KhoGiaoDien.PHIEN_BAN_LUOC_DO, ...KhoGiaoDien.LamSach(apDung) };
      return this.boChua.Lay('taiXuong').LuuTep('tuy-chinh.json', JSON.stringify(tep, null, 1), 'application/json');
    });
  }

  LayDungLuong(yeuCau = {}) {
    return this.BocPhanHoi('DichVuCauHinh.LayDungLuong', yeuCau, async () => this.boChua.Lay('khoDuLieu').LayDungLuong());
  }

  /** YeuCau {xacNhan:true} */
  XoaDuLieuTrenMay(yeuCau) {
    return this.BocPhanHoi('DichVuCauHinh.XoaDuLieuTrenMay', yeuCau, async () => {
      await this.boChua.Lay('khoDuLieu').XoaTatCa();
      this.nhatKy.GhiThongTin('Đã xoá dữ liệu trên máy');
      return { daXoa: true };
    });
  }
}
