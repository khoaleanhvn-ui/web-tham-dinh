import { DichVuCoSo } from './DichVuCoSo.js';
import { DichVuRaSoat } from './DichVuRaSoat.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { TaiLieuDocx } from '../van-ban/TaiLieuDocx.js';
import { TrinhBam } from '../cong/TrinhBam.js';
import { BoSoanThao } from '../nghiep-vu/noi-dung/BoSoanThao.js';
import { QuyTacChoTrong } from '../nghiep-vu/kiem-tra/QuyTacChoTrong.js';
import { MaHoaNhiPhan } from '../nghiep-vu/kho/MaHoaNhiPhan.js';
import { KhoMauVanBan } from '../nghiep-vu/kho/KhoMauVanBan.js';
import { KhoCauHinh } from '../nghiep-vu/kho/KhoCauHinh.js';

/**
 * Thư viện mẫu văn bản (U6): mẫu báo cáo định kỳ, kế hoạch, đề án kèm văn bản ví dụ.
 * Mẫu không dùng để huấn luyện mô hình: khung mẫu và ví dụ được đưa vào gói AI khi soạn.
 * Bản claude.ai: thư viện mẫu dùng chung, chỉ chủ sở hữu ghi.
 */
export class DichVuMau extends DichVuCoSo {
  /** Tệp mẫu lưu trong kho dạng base64 – giới hạn để vừa một tài liệu `db` của claude.ai. */
  static GIOI_HAN_TEP_MAU_BYTE = 1024 * 1024;

  constructor(boChua) {
    super(boChua);
    const kho = boChua.Lay('khoDuLieu');
    this.khoMau = new KhoMauVanBan(kho, boChua.Lay('khoTinh'));
    this.khoCauHinh = new KhoCauHinh(kho);
  }

  async KiemQuyen() {
    if (!(await this.boChua.Lay('nguoiDung').LaQuanTri())) {
      throw new LoiUngDung('E_KHONG_CO_QUYEN', 'Chỉ người quản trị mới thêm, sửa thư viện mẫu dùng chung.');
    }
  }

  static TenTep(tep, macDinh) {
    return (tep && (tep.tenTep || tep.name)) || macDinh;
  }

  /** Đọc .docx → danh sách đoạn {doan, text}. */
  static async DocDoan(nhiPhan) {
    const taiLieu = await TaiLieuDocx.Mo(nhiPhan);
    return { taiLieu, cacDoan: taiLieu.LayDanhSachDoan().map((d) => ({ doan: d.chiSo, text: d.LayChu() })) };
  }

  static KiemDocx(tenTep) {
    if (!/\.docx$/iu.test(tenTep)) throw new LoiUngDung('E_DINH_DANG_TEP', `“${tenTep}” không phải tệp Word .docx.`);
  }

  /** Tệp mẫu → phần lưu kho (base64, khung, số chỗ trống). */
  async DocTepMau(tep) {
    const tenTep = DichVuMau.TenTep(tep, 'mau.docx');
    DichVuMau.KiemDocx(tenTep);
    const nhi = await DichVuRaSoat.DocTep(tep && tep.duLieu ? tep.duLieu : tep);
    if (nhi.length > DichVuMau.GIOI_HAN_TEP_MAU_BYTE) throw new LoiUngDung('E_TEP_QUA_LON', 'Tệp mẫu lớn hơn 1 MB. Hãy bỏ bớt hình ảnh trong mẫu rồi chọn lại.');
    const { taiLieu, cacDoan } = await DichVuMau.DocDoan(nhi);
    const choTrong = new QuyTacChoTrong({ cauHinh: await this.khoCauHinh.Doc(), duLieu: {} })
      .KiemToanVan(taiLieu, cacDoan.map((d) => [d.doan, d.text]));
    return {
      tepMau: { tenTep, kichThuoc: nhi.length, maBam: await TrinhBam.BamNhiPhan(nhi), duLieu: MaHoaNhiPhan.SangBase64(nhi) },
      khung: BoSoanThao.TaoKhung(cacDoan),
      soChoTrong: choTrong.length,
    };
  }

  static async DocViDu(cacTep) {
    if (cacTep.length > BoSoanThao.SO_VI_DU_TOI_DA) throw new LoiUngDung('E_DAU_VAO', `Tối đa ${BoSoanThao.SO_VI_DU_TOI_DA} văn bản ví dụ cho một mẫu.`);
    const ra = [];
    for (const tep of cacTep) {
      const tenTep = DichVuMau.TenTep(tep, 'vi-du.docx');
      DichVuMau.KiemDocx(tenTep);
      const { cacDoan } = await DichVuMau.DocDoan(await DichVuRaSoat.DocTep(tep && tep.duLieu ? tep.duLieu : tep));
      ra.push({ tenTep, trich: BoSoanThao.TrichViDu(cacDoan) });
    }
    return ra;
  }

  static KiemThongTin(ten, loai) {
    if (!String(ten || '').trim()) throw new LoiUngDung('E_DAU_VAO', 'Cần đặt tên cho mẫu.');
    if (!Object.hasOwn(BoSoanThao.LOAI_MAU, loai)) throw new LoiUngDung('E_DAU_VAO', 'Loại mẫu không hợp lệ.');
  }

  /** @returns {object} MauTomTat */
  static TomTat(m) {
    return {
      mauId: m.id, ten: m.ten, loai: m.loai, tenLoai: BoSoanThao.LOAI_MAU[m.loai] || m.loai, moTa: m.moTa || '',
      tenTepMau: m.tepMau.tenTep, soViDu: (m.viDu || []).length, soChoTrong: m.soChoTrong || 0,
      laBaoCaoDinhKy: BoSoanThao.LaBaoCaoDinhKy(m.loai), coChiTieuLanTruoc: Array.isArray(m.chiTieuLanTruoc) && m.chiTieuLanTruoc.length > 0,
      ngayCapNhat: m.ngayCapNhat, laKhoTinh: Boolean(m.laKhoTinh),
    };
  }

  /** Mẫu đầy đủ trả ra giao diện (không kèm nội dung tệp). */
  static ChiTiet(m) {
    const { duLieu, ...tepMau } = m.tepMau;
    return { ...DichVuMau.TomTat(m), quyUoc: m.quyUoc || '', khung: m.khung || [], viDu: m.viDu || [], tepMau, chiTieuLanTruoc: m.chiTieuLanTruoc || null };
  }

  /** Nhị phân tệp mẫu (cho dịch vụ soạn thảo). */
  static NhiPhanMau(m) {
    return MaHoaNhiPhan.TuBase64(m.tepMau.duLieu);
  }

  /** YeuCau {ten, loai, moTa?, quyUoc?, tepMau, viDu?[]} → MauTomTat */
  ThemMau(yeuCau) {
    return this.BocPhanHoi('DichVuMau.ThemMau', yeuCau, async () => {
      await this.KiemQuyen();
      DichVuMau.KiemThongTin(yeuCau.ten, yeuCau.loai);
      const ngay = this.dongHo.LayChuoiIso();
      const mau = {
        id: this.boSinhMa.SinhMa('MAU'),
        ten: yeuCau.ten.trim(),
        loai: yeuCau.loai,
        moTa: (yeuCau.moTa || '').trim(),
        quyUoc: (yeuCau.quyUoc || '').trim(),
        ...(await this.DocTepMau(yeuCau.tepMau)),
        viDu: await DichVuMau.DocViDu(yeuCau.viDu || []),
        chiTieuLanTruoc: null,
        ngayTao: ngay,
        ngayCapNhat: ngay,
      };
      await this.khoMau.Luu(mau);
      this.nhatKy.GhiThongTin(`Thêm mẫu ${mau.id} (${mau.loai})`);
      return DichVuMau.TomTat(mau);
    });
  }

  /** YeuCau {mauId, ten?, loai?, moTa?, quyUoc?, tepMau?, viDu?[]} → MauTomTat */
  CapNhatMau(yeuCau) {
    return this.BocPhanHoi('DichVuMau.CapNhatMau', yeuCau, async () => {
      await this.KiemQuyen();
      const mau = await this.khoMau.Doc(yeuCau.mauId);
      const moi = { ...mau };
      for (const k of ['ten', 'moTa', 'quyUoc']) if (typeof yeuCau[k] === 'string') moi[k] = yeuCau[k].trim();
      if (yeuCau.loai) moi.loai = yeuCau.loai;
      DichVuMau.KiemThongTin(moi.ten, moi.loai);
      if (yeuCau.tepMau) {
        Object.assign(moi, await this.DocTepMau(yeuCau.tepMau));
        moi.chiTieuLanTruoc = null;
      }
      if (Array.isArray(yeuCau.viDu)) moi.viDu = await DichVuMau.DocViDu(yeuCau.viDu);
      moi.ngayCapNhat = this.dongHo.LayChuoiIso();
      await this.khoMau.Luu(moi);
      return DichVuMau.TomTat(moi);
    });
  }

  /** YeuCau {loai?, tuKhoa?, trang?, kichThuoc?} → Trang<MauTomTat> */
  DanhSachMau(yeuCau = {}) {
    return this.BocPhanHoi('DichVuMau.DanhSachMau', yeuCau, async () => {
      const trang = yeuCau.trang || 1;
      const kichThuoc = yeuCau.kichThuoc || 50;
      const tuKhoa = String(yeuCau.tuKhoa || '').trim().toLowerCase();
      const ds = (await this.khoMau.TatCa())
        .filter((m) => !yeuCau.loai || m.loai === yeuCau.loai)
        .filter((m) => !tuKhoa || `${m.ten} ${m.moTa || ''}`.toLowerCase().includes(tuKhoa))
        .sort((a, b) => String(b.ngayCapNhat).localeCompare(String(a.ngayCapNhat)))
        .map((m) => DichVuMau.TomTat(m));
      return { muc: ds.slice((trang - 1) * kichThuoc, trang * kichThuoc), tongSo: ds.length, trang, kichThuoc };
    });
  }

  /** YeuCau {mauId} → MauVanBan (không kèm nội dung tệp) */
  LayMau(yeuCau) {
    return this.BocPhanHoi('DichVuMau.LayMau', yeuCau, async () => DichVuMau.ChiTiet(await this.khoMau.Doc(yeuCau.mauId)));
  }

  /** YeuCau {mauId} → {daXoa} */
  XoaMau(yeuCau) {
    return this.BocPhanHoi('DichVuMau.XoaMau', yeuCau, async () => {
      await this.KiemQuyen();
      await this.khoMau.Xoa(yeuCau.mauId);
      return { daXoa: true };
    });
  }

  /** Tải lại tệp mẫu gốc về máy. YeuCau {mauId} → TepXuat */
  /**
   * Tải tệp mẫu .docx; `kieu: 'KhoTinh'` tải bản ghi JSON đầy đủ (kèm tệp mẫu base64) để đưa vào `kho-tinh/mau/`.
   * YeuCau {mauId, kieu?: 'TepMau'|'KhoTinh'}
   */
  XuatTepMau(yeuCau) {
    return this.BocPhanHoi('DichVuMau.XuatTepMau', yeuCau, async () => {
      const { laKhoTinh, ...mau } = await this.khoMau.Doc(yeuCau.mauId);
      if (yeuCau.kieu === 'KhoTinh') {
        return this.boChua.Lay('taiXuong').LuuTep(`${mau.id}.json`, JSON.stringify({ ...mau, chiTieuLanTruoc: null }, null, 1), 'application/json');
      }
      return this.boChua.Lay('taiXuong').LuuTep(mau.tepMau.tenTep, DichVuMau.NhiPhanMau(mau), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    });
  }
}
