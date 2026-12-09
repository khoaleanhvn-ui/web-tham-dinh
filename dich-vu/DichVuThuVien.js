import { DichVuCoSo } from './DichVuCoSo.js';
import { DichVuRaSoat } from './DichVuRaSoat.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { BoNapVanBan } from '../nghiep-vu/phap-ly/BoNapVanBan.js';
import { CongCuTraCuuThuVien } from '../nghiep-vu/phap-ly/CongCuTraCuuThuVien.js';
import { KhoThuVienVanBan } from '../nghiep-vu/kho/KhoThuVienVanBan.js';

/** Thư viện văn bản pháp luật của đơn vị. */
export class DichVuThuVien extends DichVuCoSo {
  constructor(boChua) {
    super(boChua);
    this.khoThuVien = new KhoThuVienVanBan(boChua.Lay('khoDuLieu'), boChua.Lay('khoTinh'));
  }

  async KiemQuyen() {
    if (!(await this.boChua.Lay('nguoiDung').LaQuanTri())) {
      throw new LoiUngDung('E_KHONG_CO_QUYEN', 'Chỉ người quản trị mới thêm, sửa thư viện dùng chung.');
    }
  }

  /** YeuCau {tep, thongTin} → VanBanPhapLuat */
  NapTuTep(yeuCau) {
    return this.BocPhanHoi('DichVuThuVien.NapTuTep', yeuCau, async () => {
      await this.KiemQuyen();
      const vb = await BoNapVanBan.Nap(await DichVuRaSoat.DocTep(yeuCau.tep), yeuCau.thongTin, this.boSinhMa.SinhMa('VB'));
      await this.khoThuVien.Them(vb);
      return vb;
    });
  }

  /** Thêm văn bản chỉ có thông tin (không tệp). YeuCau {thongTin} */
  ThemVanBan(yeuCau) {
    return this.BocPhanHoi('DichVuThuVien.ThemVanBan', yeuCau, async () => {
      await this.KiemQuyen();
      const vb = BoNapVanBan.TuChu([], yeuCau.thongTin || {}, this.boSinhMa.SinhMa('VB'));
      if (!vb.soHieu) throw new LoiUngDung('E_DAU_VAO', 'Cần nhập số hiệu văn bản.');
      await this.khoThuVien.Them(vb);
      return CongCuTraCuuThuVien.TomTat(vb);
    });
  }

  /** YeuCau {tuKhoa?, soHieu?, chiConHieuLuc?, trang, kichThuoc} → Trang<VanBanTomTat> */
  TraCuu(yeuCau = {}) {
    return this.BocPhanHoi('DichVuThuVien.TraCuu', yeuCau, async () => {
      const trang = yeuCau.trang || 1;
      const kichThuoc = yeuCau.kichThuoc || 20;
      const ds = new CongCuTraCuuThuVien(await this.khoThuVien.TatCa()).TraCuu(yeuCau);
      return { muc: ds.slice((trang - 1) * kichThuoc, trang * kichThuoc), tongSo: ds.length, trang, kichThuoc };
    });
  }

  LayDieuKhoan(yeuCau) {
    return this.BocPhanHoi('DichVuThuVien.LayDieuKhoan', yeuCau, async () => {
      const kq = new CongCuTraCuuThuVien(await this.khoThuVien.TatCa()).LayDieuKhoan(yeuCau.vanBanId, yeuCau.dieu, yeuCau.khoan);
      if (!kq) throw new LoiUngDung('E_KHONG_TIM_THAY', 'Không tìm thấy điều, khoản này trong thư viện.');
      return kq;
    });
  }

  CapNhatHieuLuc(yeuCau) {
    return this.BocPhanHoi('DichVuThuVien.CapNhatHieuLuc', yeuCau, async () => {
      await this.KiemQuyen();
      const vb = await this.khoThuVien.Doc(yeuCau.vanBanId);
      vb.hieuLuc = yeuCau.hieuLuc;
      if (yeuCau.vanBanThayThe !== undefined) vb.vanBanThayThe = yeuCau.vanBanThayThe;
      await this.khoThuVien.CapNhat(vb);
      return CongCuTraCuuThuVien.TomTat(vb);
    });
  }

  XoaVanBan(yeuCau) {
    return this.BocPhanHoi('DichVuThuVien.XoaVanBan', yeuCau, async () => {
      await this.KiemQuyen();
      await this.khoThuVien.Xoa(yeuCau.vanBanId);
      return { daXoa: true };
    });
  }

  /** Xuất văn bản (JSON) để chia sẻ hoặc đưa vào kho tĩnh. YeuCau {vanBanId} */
  XuatTepThuVien(yeuCau) {
    return this.BocPhanHoi('DichVuThuVien.XuatTepThuVien', yeuCau, async () => {
      const { laKhoTinh, ...vb } = await this.khoThuVien.Doc(yeuCau.vanBanId);
      const ten = `${vb.soHieu.replace(/[\\/:*?"<>|\s]+/gu, '-')}.json`;
      return this.boChua.Lay('taiXuong').LuuTep(ten, JSON.stringify(vb, null, 1), 'application/json');
    });
  }

  /** Nhập văn bản từ tệp JSON đã xuất. YeuCau {tep} */
  NhapTepThuVien(yeuCau) {
    return this.BocPhanHoi('DichVuThuVien.NhapTepThuVien', yeuCau, async () => {
      await this.KiemQuyen();
      let vb;
      try { vb = JSON.parse(new TextDecoder('utf-8').decode(await DichVuRaSoat.DocTep(yeuCau.tep))); } catch { vb = null; }
      if (!vb || typeof vb.soHieu !== 'string' || !vb.soHieu.trim()) throw new LoiUngDung('E_DAU_VAO', 'Tệp không phải văn bản thư viện xuất từ công cụ này.');
      const moi = BoNapVanBan.TuChu([], vb, this.boSinhMa.SinhMa('VB'));
      moi.cacDieu = Array.isArray(vb.cacDieu) ? vb.cacDieu.filter((d) => d && Number.isInteger(d.dieu)).map((d) => ({ dieu: d.dieu, tieuDe: String(d.tieuDe || ''), noiDung: String(d.noiDung || '') })) : [];
      await this.khoThuVien.Them(moi);
      return CongCuTraCuuThuVien.TomTat(moi);
    });
  }
}
