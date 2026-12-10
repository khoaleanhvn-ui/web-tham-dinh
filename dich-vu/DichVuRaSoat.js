import { DichVuCoSo } from './DichVuCoSo.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { CauHinhUngDung } from '../loi/CauHinhUngDung.js';
import { TrinhDocTep } from '../cong/TrinhDocTep.js';
import { TrinhBam } from '../cong/TrinhBam.js';
import { TaiLieuDocx } from '../van-ban/TaiLieuDocx.js';
import { PhienRaSoat } from '../nghiep-vu/phien/PhienRaSoat.js';
import { BuocTiepNhan } from '../nghiep-vu/phien/BuocTiepNhan.js';
import { BuocLamSach } from '../nghiep-vu/phien/BuocLamSach.js';
import { BuocSoLieu } from '../nghiep-vu/phien/BuocSoLieu.js';
import { BuocTheThuc } from '../nghiep-vu/phien/BuocTheThuc.js';
import { BuocNoiDung } from '../nghiep-vu/phien/BuocNoiDung.js';
import { BuocPhapLy } from '../nghiep-vu/phien/BuocPhapLy.js';
import { BuocXuatTep } from '../nghiep-vu/phien/BuocXuatTep.js';
import { KhoPhienRaSoat } from '../nghiep-vu/kho/KhoPhienRaSoat.js';
import { KhoBanGoc } from '../nghiep-vu/kho/KhoBanGoc.js';
import { KhoCauHinh } from '../nghiep-vu/kho/KhoCauHinh.js';
import { KhoThuVienVanBan } from '../nghiep-vu/kho/KhoThuVienVanBan.js';
import { ChuyenDoiLuocDo } from '../nghiep-vu/kho/ChuyenDoiLuocDo.js';

/** Dịch vụ rà soát dự thảo (U1): phiên, bước, mục, xuất tệp. */
export class DichVuRaSoat extends DichVuCoSo {
  constructor(boChua) {
    super(boChua);
    const kho = boChua.Lay('khoDuLieu');
    this.khoPhien = new KhoPhienRaSoat(kho);
    this.khoBanGoc = new KhoBanGoc(kho);
    this.khoCauHinh = new KhoCauHinh(kho);
    this.khoThuVien = new KhoThuVienVanBan(kho, boChua.Lay('khoTinh'));
    /** Bản gốc trong bộ nhớ trong lúc trang mở (bản claude.ai không lưu bản gốc). */
    this.nhiPhanTam = new Map();
    this.cacBuoc = new Map([new BuocTiepNhan(), new BuocLamSach(), new BuocSoLieu(), new BuocTheThuc(), new BuocNoiDung(), new BuocPhapLy()].map((b) => [b.Ten, b]));
  }

  /** Đọc tệp (File/Blob hoặc Uint8Array), kiểm cỡ. */
  static async DocTep(tep) {
    if (!tep) throw new LoiUngDung('E_DAU_VAO', 'Chưa chọn tệp.');
    const nhiPhan = tep instanceof Uint8Array ? tep : await TrinhDocTep.DocNhiPhan(tep);
    TrinhDocTep.KiemTraKichThuoc(nhiPhan.length);
    return nhiPhan;
  }

  async LayBanGoc(phienId) {
    if (this.nhiPhanTam.has(phienId)) return this.nhiPhanTam.get(phienId);
    const nhi = await this.khoBanGoc.Doc(phienId);
    if (nhi) this.nhiPhanTam.set(phienId, nhi);
    return nhi;
  }

  async Luu(phien) {
    await this.khoPhien.Luu(phien, this.dongHo.LayChuoiIso());
    this.Phat('phien-thay-doi', { phienId: phien.phienId });
  }

  /** Đếm mục của một bước. */
  static DemMuc(phien, buoc) {
    const ds = phien.duLieu.muc.filter((m) => m.buoc === buoc);
    return { soSuaDoi: ds.filter((m) => m.loai === 'sua_doi').length, soDeXuat: ds.filter((m) => m.loai === 'de_xuat').length };
  }

  async TaoNguCanh(phien, canTaiLieu) {
    const nguCanh = { cauHinh: await this.khoCauHinh.Doc(), thuVien: await this.khoThuVien.TatCa() };
    if (canTaiLieu) {
      const nhi = await this.LayBanGoc(phien.phienId);
      if (!nhi) throw new LoiUngDung('E_DAU_VAO', 'Cần chọn lại tệp dự thảo gốc để chạy bước này.', { canTepGoc: true });
      nguCanh.taiLieu = await TaiLieuDocx.Mo(nhi);
    }
    return nguCanh;
  }

  /** Chạy phần máy của một bước theo máy trạng thái (mục 5.4). */
  async ChayMotBuoc(phien, ten) {
    phien.KiemTraCoTheChay(ten);
    const buoc = this.cacBuoc.get(ten);
    if (phien.cheDo === 'RaNhanh' && ten === 'NoiDung') {
      phien.DatTrangThai(ten, 'BoQua', { lyDo: 'chế độ Rà nhanh' });
      return { buoc: ten, trangThai: 'BoQua', soSuaDoi: 0, soDeXuat: 0, canhBao: [] };
    }
    phien.DatTrangThai(ten, 'DangChay');
    try {
      const nguCanh = await this.TaoNguCanh(phien, ten === 'TiepNhan' || ten === 'SoLieu');
      const kq = await buoc.ChayPhanMay(phien, nguCanh);
      phien.DatTrangThai(ten, buoc.LayPhanViecAI(phien) ? 'ChoAI' : 'DaXong', { loi: null });
      return { buoc: ten, trangThai: phien.LayTrangThai(ten), ...DichVuRaSoat.DemMuc(phien, ten), canhBao: kq.canhBao || [] };
    } catch (loi) {
      const loiUd = LoiUngDung.TuLoiBatKy(loi);
      phien.DatTrangThai(ten, 'Loi', { loi: loiUd.ma });
      throw loiUd;
    }
  }

  /** YeuCau {tep, tenTep?, cheDo, nguoiKy?, coTongHop?} → PhienTomTat */
  TaoPhien(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.TaoPhien', yeuCau, async () => {
      const tenTep = yeuCau.tenTep || (yeuCau.tep && yeuCau.tep.name) || 'du-thao.docx';
      if (!/\.docx$/iu.test(tenTep)) {
        if (/\.doc$/iu.test(tenTep)) throw new LoiUngDung('E_DINH_DANG_TEP', 'Đây là tệp .doc cũ. Mở trong Word, chọn Lưu thành → Tài liệu Word (.docx) rồi chọn lại.');
        if (/\.pdf$/iu.test(tenTep)) throw new LoiUngDung('E_DINH_DANG_TEP', 'Tệp PDF không theo dõi thay đổi được – hãy dùng bản .docx.');
        throw new LoiUngDung('E_DINH_DANG_TEP', 'Chỉ nhận tệp Word .docx.');
      }
      const nhiPhan = await DichVuRaSoat.DocTep(yeuCau.tep);
      const taiLieu = await TaiLieuDocx.Mo(nhiPhan);
      await BuocTiepNhan.KiemTraChan(taiLieu);
      const phien = PhienRaSoat.KhoiTao({
        phienId: this.boSinhMa.SinhMaPhien(),
        tenTep,
        maBam: await TrinhBam.BamNhiPhan(nhiPhan),
        kichThuoc: nhiPhan.length,
        cheDo: yeuCau.cheDo,
        nguoiKy: yeuCau.nguoiKy,
        coTongHop: yeuCau.coTongHop,
        ngayTao: this.dongHo.LayChuoiIso(),
        cacDoan: taiLieu.TrichVanBan(),
      });
      if (yeuCau.nguoiKy) phien.duLieu.phieuTrinh.loai_nguoi_ky = yeuCau.nguoiKy;
      this.nhiPhanTam.set(phien.phienId, nhiPhan);
      await this.khoBanGoc.Luu(phien.phienId, nhiPhan);
      await this.ChayMotBuoc(phien, 'TiepNhan');
      await this.Luu(phien);
      this.nhatKy.GhiThongTin(`Tạo phiên ${phien.phienId}: ${phien.duLieu.cacDoan.length} đoạn, chế độ ${phien.cheDo}`);
      return phien.LayTomTat();
    });
  }

  /** Mở dự thảo giả để thử (Tờ trình mẫu, dữ liệu minh hoạ). YeuCau {cheDo} → PhienTomTat */
  async TaoPhienThu(yeuCau) {
    const kiem = await this.BocPhanHoi('DichVuRaSoat.TaoPhienThu', yeuCau, async () => TrinhDocTep.DocTuDiaChi(new URL('../du-lieu/van-ban-thu/to-trinh-thu.docx', import.meta.url)));
    if (!kiem.ok) return kiem;
    return this.TaoPhien({ tep: kiem.duLieu, tenTep: 'To-trinh-thu.docx', cheDo: yeuCau.cheDo });
  }

  /** YeuCau {phienId, buoc} → KetQuaBuoc */
  ChayBuoc(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.ChayBuoc', yeuCau, async () => {
      const phien = await this.khoPhien.Doc(yeuCau.phienId);
      try {
        return await this.ChayMotBuoc(phien, yeuCau.buoc);
      } finally {
        await this.Luu(phien);
      }
    });
  }

  /** Chạy liên tiếp phần máy của mọi bước còn Chưa chạy / Lỗi. YeuCau {phienId} → KetQuaBuoc[] */
  ChayTatCa(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.ChayTatCa', yeuCau, async () => {
      const phien = await this.khoPhien.Doc(yeuCau.phienId);
      const ra = [];
      try {
        for (const ten of PhienRaSoat.CAC_BUOC.slice(0, 6)) {
          if (['ChuaChay', 'Loi'].includes(phien.LayTrangThai(ten))) ra.push(await this.ChayMotBuoc(phien, ten));
        }
      } finally {
        await this.Luu(phien);
      }
      return ra;
    });
  }

  /** YeuCau {phienId} → {ketQua, muc, trangThaiBuoc, tomTat, cacDoan, goi, phepTinh, coBanGoc} */
  LayKetQua(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.LayKetQua', yeuCau, async () => {
      const phien = await this.khoPhien.Doc(yeuCau.phienId);
      const tomTat = phien.LayTomTat();
      return {
        ketQua: phien.TaoKetQuaRaSoat(),
        muc: phien.duLieu.muc,
        trangThaiBuoc: tomTat.trangThaiBuoc,
        tomTat,
        cacDoan: phien.duLieu.cacDoan,
        vanBan: phien.duLieu.vanBan,
        phieuTrinh: phien.duLieu.phieuTrinh,
        goi: phien.duLieu.goi.map(({ bangThay, ...g }) => ({ ...g, coDuLieuCaNhan: Boolean(bangThay && bangThay.length) })),
        phepTinh: phien.duLieu.phepTinh,
        xacNhanPhamVi: phien.duLieu.xacNhanPhamVi,
        baoCaoApDung: phien.duLieu.baoCaoApDung || null,
        coBanGoc: Boolean(await this.LayBanGoc(phien.phienId)),
      };
    });
  }

  /** YeuCau {phienId, maMuc, hanhDong, noiDungMoi?} → MucRaSoat (ApDung: chỗ sửa mới tạo từ đề xuất, QĐ-38) */
  CapNhatMuc(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.CapNhatMuc', yeuCau, async () => {
      const phien = await this.khoPhien.Doc(yeuCau.phienId);
      const muc = phien.CapNhatMuc(yeuCau.maMuc, yeuCau.hanhDong, yeuCau.noiDungMoi);
      await this.Luu(phien);
      return muc;
    });
  }

  /** YeuCau {phienId, boLoc, hanhDong} → {soMucDaCapNhat} */
  CapNhatHangLoat(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.CapNhatHangLoat', yeuCau, async () => {
      const phien = await this.khoPhien.Doc(yeuCau.phienId);
      const so = phien.CapNhatHangLoat(yeuCau.boLoc, yeuCau.hanhDong);
      await this.Luu(phien);
      return { soMucDaCapNhat: so };
    });
  }

  /** Thông tin dự thảo và người ký cho phiếu trình. YeuCau {phienId, vanBan?, phieuTrinh?} */
  CapNhatThongTin(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.CapNhatThongTin', yeuCau, async () => {
      const phien = await this.khoPhien.Doc(yeuCau.phienId);
      const Chuoi = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => typeof v === 'string' || typeof v === 'boolean').map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 1000) : v]));
      Object.assign(phien.duLieu.vanBan, Chuoi(yeuCau.vanBan));
      Object.assign(phien.duLieu.phieuTrinh, Chuoi(yeuCau.phieuTrinh));
      await this.Luu(phien);
      return { vanBan: phien.duLieu.vanBan, phieuTrinh: phien.duLieu.phieuTrinh };
    });
  }

  /** Nhận lại tệp gốc, kiểm đúng tệp bằng SHA-256. */
  async GanTepGoc(phien, tep) {
    const nhi = await DichVuRaSoat.DocTep(tep);
    if (await TrinhBam.BamNhiPhan(nhi) !== phien.duLieu.maBam) {
      throw new LoiUngDung('E_DAU_VAO', 'Tệp vừa chọn không phải tệp dự thảo của phiên này (nội dung khác).');
    }
    this.nhiPhanTam.set(phien.phienId, nhi);
    return nhi;
  }

  /** YeuCau {phienId, loai, tep?} → TepXuat (đã gọi tải) */
  XuatTep(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.XuatTep', yeuCau, async () => {
      const phien = await this.khoPhien.Doc(yeuCau.phienId);
      const nhiPhanGoc = yeuCau.tep ? await this.GanTepGoc(phien, yeuCau.tep) : await this.LayBanGoc(phien.phienId);
      const tep = await new BuocXuatTep().Xuat(phien, yeuCau.loai, {
        nhiPhanGoc, cauHinh: await this.khoCauHinh.Doc(), ngayIso: this.dongHo.LayChuoiIso(), homNay: this.dongHo.LayHienTai(),
      });
      const daLuu = await this.boChua.Lay('taiXuong').LuuTep(tep.tenTep, tep.duLieu, tep.kieuMime);
      phien.DatTrangThai('XuatTep', 'DaXong');
      await this.Luu(phien);
      const bc = tep.baoCao;
      return { ...daLuu, baoCao: bc ? { soSua: bc.soSua, soChuThich: bc.soChuThich, loi: bc.loi, cacMaLoi: bc.cacMaLoi, ...(bc.banSach ? { banSach: true, soDeXuat: bc.soDeXuat } : {}) } : null };
    });
  }

  /** YeuCau {phienId, tep?} → PhienTomTat */
  MoLaiPhien(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.MoLaiPhien', yeuCau, async () => {
      const phien = await this.khoPhien.Doc(yeuCau.phienId);
      if (yeuCau.tep) await this.GanTepGoc(phien, yeuCau.tep);
      return { ...phien.LayTomTat(), coBanGoc: Boolean(await this.LayBanGoc(phien.phienId)) };
    });
  }

  /** YeuCau {trang, kichThuoc} → Trang<PhienTomTat> */
  DanhSachPhien(yeuCau = {}) {
    return this.BocPhanHoi('DichVuRaSoat.DanhSachPhien', yeuCau, async () => {
      const trang = yeuCau.trang || 1;
      const kichThuoc = yeuCau.kichThuoc || 20;
      const ds = await this.khoPhien.DanhSach();
      return { muc: ds.slice((trang - 1) * kichThuoc, trang * kichThuoc), tongSo: ds.length, trang, kichThuoc };
    });
  }

  XoaPhien(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.XoaPhien', yeuCau, async () => {
      await this.khoPhien.Doc(yeuCau.phienId);
      await this.khoPhien.Xoa(yeuCau.phienId);
      await this.khoBanGoc.Xoa(yeuCau.phienId);
      this.nhiPhanTam.delete(yeuCau.phienId);
      this.Phat('phien-thay-doi', { phienId: yeuCau.phienId });
      return { daXoa: true };
    });
  }

  /** Xuất phiên thành tệp .phien-ra-soat.json (không kèm bảng che dữ liệu cá nhân). */
  XuatPhien(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.XuatPhien', yeuCau, async () => {
      const phien = await this.khoPhien.Doc(yeuCau.phienId);
      const duLieu = { ...phien.SangJson(), goi: phien.duLieu.goi.map(({ bangThay, ...g }) => ({ ...g, trangThai: g.trangThai === 'Cho' ? 'Huy' : g.trangThai })) };
      const chu = JSON.stringify({ loaiTep: 'phien-ra-soat', phienBanApi: CauHinhUngDung.LayGiaTri('PHIEN_BAN_API'), phien: duLieu });
      return this.boChua.Lay('taiXuong').LuuTep(`${BuocXuatTep.TenGoc(phien.duLieu.tenTep)}.phien-ra-soat.json`, chu, 'application/json');
    });
  }

  NhapPhien(yeuCau) {
    return this.BocPhanHoi('DichVuRaSoat.NhapPhien', yeuCau, async () => {
      const nhi = await DichVuRaSoat.DocTep(yeuCau.tep);
      let goi;
      try { goi = JSON.parse(new TextDecoder('utf-8').decode(nhi)); } catch { goi = null; }
      if (!goi || goi.loaiTep !== 'phien-ra-soat' || !goi.phien || !/^P-[A-Z2-7]{12}$/u.test(goi.phien.phienId) || !Array.isArray(goi.phien.cacDoan) || !Array.isArray(goi.phien.muc)) {
        throw new LoiUngDung('E_DAU_VAO', 'Tệp không phải phiên rà soát xuất từ công cụ này.');
      }
      const phien = new PhienRaSoat(ChuyenDoiLuocDo.NangCap(goi.phien));
      for (const b of PhienRaSoat.CAC_BUOC) if (!phien.duLieu.buoc[b]) phien.duLieu.buoc[b] = { trangThai: 'ChuaChay' };
      await this.Luu(phien);
      return phien.LayTomTat();
    });
  }

  /** Dọn phiên quá hạn (gọi khi khởi động). */
  async DonDep() {
    try {
      const daXoa = await this.khoPhien.DonDep(this.dongHo.LayHienTai(), CauHinhUngDung.LayGiaTri('SO_NGAY_GIU_PHIEN'));
      if (daXoa.length) this.nhatKy.GhiThongTin(`Đã dọn ${daXoa.length} phiên quá hạn`);
    } catch {
      this.nhatKy.GhiCanhBao('Chưa dọn được phiên quá hạn');
    }
  }
}
