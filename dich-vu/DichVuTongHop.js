import { DichVuCoSo } from './DichVuCoSo.js';
import { DichVuRaSoat } from './DichVuRaSoat.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { TaiLieuDocx } from '../van-ban/TaiLieuDocx.js';
import { TrinhTaoBanSua } from '../van-ban/TrinhTaoBanSua.js';
import { TrinhXuatXlsx } from '../van-ban/TrinhXuatXlsx.js';
import { TrinhBam } from '../cong/TrinhBam.js';
import { BoTrichSoLieu } from '../nghiep-vu/so-lieu/BoTrichSoLieu.js';
import { BoTongHopSoLieu } from '../nghiep-vu/so-lieu/BoTongHopSoLieu.js';
import { QuyTacChoTrong } from '../nghiep-vu/kiem-tra/QuyTacChoTrong.js';
import { BoKiemNeo } from '../nghiep-vu/ai/BoKiemNeo.js';
import { PhienTongHop } from '../nghiep-vu/phien/PhienTongHop.js';
import { KhoPhienRaSoat } from '../nghiep-vu/kho/KhoPhienRaSoat.js';
import { KhoCauHinh } from '../nghiep-vu/kho/KhoCauHinh.js';

/** Tổng hợp số liệu trong kỳ / lũy kế từ báo cáo nguồn (U2). */
export class DichVuTongHop extends DichVuCoSo {
  constructor(boChua) {
    super(boChua);
    const kho = boChua.Lay('khoDuLieu');
    this.khoPhien = new KhoPhienRaSoat(kho);
    this.khoCauHinh = new KhoCauHinh(kho);
    /** Tệp mẫu trong bộ nhớ khi trang mở. */
    this.nhiPhanMau = new Map();
  }

  static TenTep(tep, macDinh) {
    return (tep && (tep.tenTep || tep.name)) || macDinh;
  }

  static NoiDungTep(tep) {
    return tep && tep.duLieu ? tep.duLieu : tep;
  }

  /** YeuCau {tepNguon: File[], tepMoc?: File, tepMau?: File} → {phienTongHopId, ungVienSo, choTrong, bangNhanMau, vanBanNguon} */
  TrichSoLieu(yeuCau) {
    return this.BocPhanHoi('DichVuTongHop.TrichSoLieu', yeuCau, async () => {
      const bo = new BoTrichSoLieu();
      const cacTep = [];
      const ds = [...(yeuCau.tepMoc ? [{ tep: yeuCau.tepMoc, laMoc: true }] : []), ...yeuCau.tepNguon.map((tep) => ({ tep, laMoc: false }))];
      for (const { tep, laMoc } of ds) {
        const ten = DichVuTongHop.TenTep(tep, 'nguon.docx');
        const nhi = await DichVuRaSoat.DocTep(DichVuTongHop.NoiDungTep(tep));
        await bo.TrichTuTep(ten, nhi);
        cacTep.push({ tenTep: ten, laMoc });
      }
      let choTrong = [];
      let tenTepMau = '';
      let nhiMau = null;
      if (yeuCau.tepMau) {
        tenTepMau = DichVuTongHop.TenTep(yeuCau.tepMau, 'mau.docx');
        nhiMau = await DichVuRaSoat.DocTep(DichVuTongHop.NoiDungTep(yeuCau.tepMau));
        const taiLieu = await TaiLieuDocx.Mo(nhiMau);
        const doanText = taiLieu.LayDanhSachDoan().map((d) => [d.chiSo, d.LayChu()]);
        choTrong = new QuyTacChoTrong({ cauHinh: await this.khoCauHinh.Doc(), duLieu: {} }).KiemToanVan(taiLieu, doanText);
      }
      const kq = bo.LayKetQua();
      const phien = PhienTongHop.KhoiTao({
        phienTongHopId: this.boSinhMa.SinhMa('TH'),
        ngayTao: this.dongHo.LayChuoiIso(),
        cacTep, ungVienSo: kq.so_lieu, vanBanNguon: kq.van_ban, choTrong, tenTepMau,
      });
      phien.duLieu.soLieu = phien.TaoBangNhanMau();
      if (nhiMau) {
        phien.duLieu.maBamMau = await TrinhBam.BamNhiPhan(nhiMau);
        this.nhiPhanMau.set(phien.phienTongHopId, nhiMau);
      }
      await this.khoPhien.LuuTongHop(phien);
      return { phienTongHopId: phien.phienTongHopId, ungVienSo: kq.so_lieu, vanBanNguon: kq.van_ban, choTrong, bangNhanMau: phien.duLieu.soLieu };
    });
  }

  /** Đọc phiên tổng hợp. YeuCau {phienTongHopId} */
  LayPhienTongHop(yeuCau) {
    return this.BocPhanHoi('DichVuTongHop.TongHop', yeuCau, async () => {
      const p = await this.khoPhien.DocTongHop(yeuCau.phienTongHopId);
      const { goi, ...duLieu } = p.duLieu;
      return { ...duLieu, goi: goi.map(({ bangThay, ...g }) => g) };
    });
  }

  /** Kiểm ngữ nghĩa bảng nhãn. */
  static KiemBangNhan(soLieu) {
    const canhBao = [];
    const maCt = new Set();
    for (const ct of soLieu.chi_tieu) {
      if (maCt.has(ct.ma)) canhBao.push(`Chỉ tiêu ${ct.ma} bị trùng mã.`);
      maCt.add(ct.ma);
      if (ct.loai === 'ty_le' && (!maCt.has(ct.tu_so) && !soLieu.chi_tieu.some((x) => x.ma === ct.tu_so))) canhBao.push(`Tỷ lệ ${ct.ma}: không có chỉ tiêu tử số ${ct.tu_so}.`);
      if (ct.loai === 'ty_le' && !soLieu.chi_tieu.some((x) => x.ma === ct.mau_so)) canhBao.push(`Tỷ lệ ${ct.ma}: không có chỉ tiêu mẫu số ${ct.mau_so}.`);
    }
    const maNguon = new Set(soLieu.nguon.map((n) => n.id));
    for (const g of soLieu.gia_tri) {
      if (!maCt.has(g.ma)) canhBao.push(`Giá trị của chỉ tiêu ${g.ma} không có trong danh sách chỉ tiêu.`);
      if (!maNguon.has(g.nguon)) canhBao.push(`Giá trị ${g.ma} ghi nguồn ${g.nguon} không có trong danh sách nguồn.`);
    }
    if (!soLieu.nguon.some((n) => n.la_moc)) canhBao.push('Chưa có báo cáo kỳ trước (mốc lũy kế): chỉ tính được một cách, mức tin cậy thấp hơn.');
    return canhBao;
  }

  /** YeuCau {phienTongHopId, soLieu} → {hopLe, canhBao[]} */
  LuuBangNhan(yeuCau) {
    return this.BocPhanHoi('DichVuTongHop.LuuBangNhan', yeuCau, async () => {
      const p = await this.khoPhien.DocTongHop(yeuCau.phienTongHopId);
      const canhBao = DichVuTongHop.KiemBangNhan(yeuCau.soLieu);
      p.duLieu.soLieu = yeuCau.soLieu;
      p.duLieu.ketQua = null;
      await this.khoPhien.LuuTongHop(p);
      return { hopLe: !canhBao.some((c) => !c.startsWith('Chưa có báo cáo kỳ trước')), canhBao };
    });
  }

  /** YeuCau {phienTongHopId} → KetQuaTongHop */
  TongHop(yeuCau) {
    return this.BocPhanHoi('DichVuTongHop.TongHop', yeuCau, async () => {
      const p = await this.khoPhien.DocTongHop(yeuCau.phienTongHopId);
      const soLieu = p.duLieu.soLieu;
      if (!soLieu || !soLieu.chi_tieu.length) throw new LoiUngDung('E_DAU_VAO', 'Bảng nhãn chưa có chỉ tiêu nào.');
      const cauHinh = await this.khoCauHinh.Doc();
      const th = new BoTongHopSoLieu({ soLe: Number(cauHinh.lam_tron_so_le ?? 2) }).TongHop(soLieu);
      const canhBao = DichVuTongHop.KiemBangNhan(soLieu);
      p.duLieu.ketQua = { sua_doi: th.sua_doi, de_xuat: th.de_xuat, tong_hop_so_lieu: th.tong_hop_so_lieu, banIn: th.banIn, chiTiet: th.chiTiet };
      await this.khoPhien.LuuTongHop(p);
      return {
        chiTieu: th.tong_hop_so_lieu.chi_tieu, suaDoi: th.sua_doi, deXuat: th.de_xuat, tongHopSoLieu: th.tong_hop_so_lieu,
        banIn: th.banIn, chiTiet: th.chiTiet, canhBao, thieuMocLuyKe: th.cacMaLoi.some((m) => m.ma === 'E_THIEU_MOC_LUY_KE'),
      };
    });
  }

  /** YeuCau {phienId, phienTongHopId} → KetQuaBuoc */
  ApVaoPhien(yeuCau) {
    return this.BocPhanHoi('DichVuTongHop.ApVaoPhien', yeuCau, async () => {
      const p = await this.khoPhien.DocTongHop(yeuCau.phienTongHopId);
      if (!p.duLieu.ketQua) throw new LoiUngDung('E_DAU_VAO', 'Chưa tổng hợp số liệu.');
      const phien = await this.khoPhien.Doc(yeuCau.phienId);
      phien.duLieu.muc = phien.duLieu.muc.filter((m) => m.nguonGoc !== 'TongHop');
      const canhBao = [];
      for (const s of p.duLieu.ketQua.sua_doi) {
        const text = phien.LayChuDoan(s.doan);
        if (text === null || !BoKiemNeo.KhoangSuaDoi(s, text)) { canhBao.push(`${s.id}: không thấy chỗ “${s.cu}” ở đoạn ${s.doan} của dự thảo.`); continue; }
        phien.ThemMuc({ loai: 'sua_doi', nguonGoc: 'TongHop', buoc: 'SoLieu', duLieu: s });
      }
      for (const d of p.duLieu.ketQua.de_xuat) phien.ThemMuc({ loai: 'de_xuat', nguonGoc: 'TongHop', buoc: 'SoLieu', duLieu: d });
      phien.duLieu.tongHopSoLieu = p.duLieu.ketQua.tong_hop_so_lieu;
      phien.duLieu.vanBan.doi_chieu_nguon = true;
      await this.khoPhien.Luu(phien, this.dongHo.LayChuoiIso());
      this.Phat('phien-thay-doi', { phienId: phien.phienId });
      return { buoc: 'SoLieu', trangThai: phien.LayTrangThai('SoLieu'), ...DichVuRaSoat.DemMuc(phien, 'SoLieu'), canhBao };
    });
  }

  /** Xuất mẫu đã điền số (theo dõi thay đổi + chú thích ĐỀ XUẤT) hoặc bảng .xlsx. YeuCau {phienTongHopId, loai, tep?} */
  XuatTep(yeuCau) {
    return this.BocPhanHoi('DichVuTongHop.XuatTep', yeuCau, async () => {
      const p = await this.khoPhien.DocTongHop(yeuCau.phienTongHopId);
      const kq = p.duLieu.ketQua;
      if (!kq) throw new LoiUngDung('E_DAU_VAO', 'Chưa tổng hợp số liệu.');
      const taiXuong = this.boChua.Lay('taiXuong');
      if (yeuCau.loai === 'BangTongHop') {
        return taiXuong.LuuTep('Bang-tong-hop-so-lieu.xlsx', await TrinhXuatXlsx.Tao(kq.tong_hop_so_lieu), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      }
      let nhi = this.nhiPhanMau.get(p.phienTongHopId) || null;
      if (yeuCau.tep) {
        nhi = await DichVuRaSoat.DocTep(yeuCau.tep);
        if (p.duLieu.maBamMau && await TrinhBam.BamNhiPhan(nhi) !== p.duLieu.maBamMau) throw new LoiUngDung('E_DAU_VAO', 'Tệp vừa chọn khác tệp mẫu đã dùng để tổng hợp.');
        this.nhiPhanMau.set(p.phienTongHopId, nhi);
      }
      if (!nhi) throw new LoiUngDung('E_DAU_VAO', 'Cần chọn lại tệp mẫu báo cáo để điền số.', { canTepGoc: true });
      const ch = await this.khoCauHinh.Doc();
      const { nhiPhan, baoCao } = await TrinhTaoBanSua.Tao(nhi, { van_ban: {}, phieu_trinh: {}, sua_doi: kq.sua_doi, de_xuat: kq.de_xuat }, {
        tacGia: ch.tac_gia_sua_doi || 'Trợ lý rà soát', ngay: this.dongHo.LayChuoiIso(), gopNhomNho: ch.gop_nhom_nho || [],
      });
      const goc = (p.duLieu.tenTepMau || 'mau.docx').replace(/\.docx$/iu, '');
      const daLuu = await taiXuong.LuuTep(`${goc}_da-dien-so.docx`, nhiPhan, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      return { ...daLuu, baoCao: { soSua: baoCao.soSua, soChuThich: baoCao.soChuThich, loi: baoCao.loi } };
    });
  }
}
