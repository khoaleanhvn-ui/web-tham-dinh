import { DichVuCoSo } from './DichVuCoSo.js';
import { DichVuMau } from './DichVuMau.js';
import { DichVuRaSoat } from './DichVuRaSoat.js';
import { TrinhBam } from '../cong/TrinhBam.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { TrinhTaoDuThao } from '../van-ban/TrinhTaoDuThao.js';
import { TrinhDienMau } from '../van-ban/TrinhDienMau.js';
import { BoSoanThao } from '../nghiep-vu/noi-dung/BoSoanThao.js';
import { PhienSoanThao } from '../nghiep-vu/phien/PhienSoanThao.js';
import { KhoMauVanBan } from '../nghiep-vu/kho/KhoMauVanBan.js';
import { KhoPhienRaSoat } from '../nghiep-vu/kho/KhoPhienRaSoat.js';
import { KhoCauHinh } from '../nghiep-vu/kho/KhoCauHinh.js';

/**
 * Soạn từ mẫu (U7, U8). Mọi dự thảo sinh ra đều mở sang rà soát (U1) – không có đường tắt bỏ qua rà soát.
 *  - U7 báo cáo định kỳ: mẫu + báo cáo nguồn → phiên tổng hợp (xem lại nhãn, có thể nhờ AI) → điền số vào mẫu → rà soát.
 *  - U8 dàn ý, kế hoạch, đề án: mẫu + chủ đề → AI soạn qua cầu nối (hoặc khung không dùng AI) → tệp .docx → rà soát.
 */
export class DichVuSoanThao extends DichVuCoSo {
  constructor(boChua) {
    super(boChua);
    const kho = boChua.Lay('khoDuLieu');
    this.khoMau = new KhoMauVanBan(kho, boChua.Lay('khoTinh'));
    this.khoPhien = new KhoPhienRaSoat(kho);
    this.khoCauHinh = new KhoCauHinh(kho);
  }

  get dichVuTongHop() { return this.boChua.Lay('dichVuTongHop'); }

  get dichVuRaSoat() { return this.boChua.Lay('dichVuRaSoat'); }

  /** PhanHoi lỗi của dịch vụ khác → ném lại để giữ nguyên mã lỗi. */
  static MoPhanHoi(ph) {
    if (ph.ok) return ph.duLieu;
    throw new LoiUngDung(ph.loi.ma, ph.loi.thongDiep, ph.loi.chiTiet || {});
  }

  /** Tên tệp an toàn từ chữ tiếng Việt. */
  static TenTepTuChu(chu, duPhong) {
    const sach = String(chu || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/gu, (c) => (c === 'đ' ? 'd' : 'D'))
      .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/gu, '').slice(0, 60);
    return sach || duPhong;
  }

  /**
   * U7. YeuCau {mauId, ky, tepNguon[], tepMoc?} → {phienTongHopId, soUngVien, soChoTrong, dungLaiChiTieu}
   * Số liệu phải được xem lại nhãn trước khi điền (màn Xem lại nhãn), rồi gọi `TaoDuThaoTuTongHop`.
   */
  SoanBaoCaoDinhKy(yeuCau) {
    return this.BocPhanHoi('DichVuSoanThao.SoanBaoCaoDinhKy', yeuCau, async () => {
      const mau = await this.khoMau.Doc(yeuCau.mauId);
      const trich = DichVuSoanThao.MoPhanHoi(await this.dichVuTongHop.TrichSoLieu({
        tepNguon: yeuCau.tepNguon,
        tepMoc: yeuCau.tepMoc,
        tepMau: { tenTep: mau.tepMau.tenTep, duLieu: DichVuMau.NhiPhanMau(mau) },
      }));
      const p = await this.khoPhien.DocTongHop(trich.phienTongHopId);
      p.duLieu.mauId = mau.id;
      p.duLieu.tenMau = mau.ten;
      p.duLieu.soLieu = BoSoanThao.BangNhanKyMoi(p.duLieu.soLieu, mau.chiTieuLanTruoc, yeuCau.ky);
      await this.khoPhien.LuuTongHop(p);
      return {
        phienTongHopId: trich.phienTongHopId,
        soUngVien: trich.ungVienSo.length,
        soChoTrong: trich.choTrong.length,
        dungLaiChiTieu: Boolean(mau.chiTieuLanTruoc && mau.chiTieuLanTruoc.length),
      };
    });
  }

  /**
   * U7 (tiếp). Điền số đã tổng hợp vào mẫu thành bản sạch, mở phiên rà soát.
   * YeuCau {phienTongHopId, cheDo?, tep?} → {phienId, tenTep, soDien, canhBao[]}
   */
  TaoDuThaoTuTongHop(yeuCau) {
    return this.BocPhanHoi('DichVuSoanThao.TaoDuThaoTuTongHop', yeuCau, async () => {
      const p = await this.khoPhien.DocTongHop(yeuCau.phienTongHopId);
      const kq = p.duLieu.ketQua;
      if (!kq) throw new LoiUngDung('E_DAU_VAO', 'Chưa tổng hợp số liệu.');
      const mau = p.duLieu.mauId ? await this.khoMau.Doc(p.duLieu.mauId) : null;
      let nhiMau = mau ? DichVuMau.NhiPhanMau(mau) : (this.dichVuTongHop.nhiPhanMau.get(p.phienTongHopId) || null);
      if (!nhiMau && yeuCau.tep) {
        nhiMau = await DichVuRaSoat.DocTep(yeuCau.tep);
        if (p.duLieu.maBamMau && await TrinhBam.BamNhiPhan(nhiMau) !== p.duLieu.maBamMau) throw new LoiUngDung('E_DAU_VAO', 'Tệp vừa chọn khác tệp mẫu đã dùng để tổng hợp.');
      }
      if (!nhiMau) throw new LoiUngDung('E_DAU_VAO', 'Cần chọn lại tệp mẫu báo cáo để điền số.', { canTepGoc: true });
      const ch = await this.khoCauHinh.Doc();
      const dien = await TrinhDienMau.Dien(nhiMau, kq.sua_doi, { tacGia: ch.tac_gia_sua_doi || 'Trợ lý rà soát', ngay: this.dongHo.LayChuoiIso() });
      const goc = (p.duLieu.tenTepMau || 'bao-cao.docx').replace(/\.docx$/iu, '');
      const ky = p.duLieu.soLieu && p.duLieu.soLieu.ky_bao_cao;
      const tenTep = `${goc}_${DichVuSoanThao.TenTepTuChu(ky, 'du-thao')}.docx`;
      const tom = DichVuSoanThao.MoPhanHoi(await this.dichVuRaSoat.TaoPhien({ tep: dien.nhiPhan, tenTep, cheDo: yeuCau.cheDo || 'RaNhanh' }));
      const phien = await this.khoPhien.Doc(tom.phienId);
      for (const d of kq.de_xuat || []) phien.ThemMuc({ loai: 'de_xuat', nguonGoc: 'TongHop', buoc: 'SoLieu', duLieu: d });
      phien.duLieu.tongHopSoLieu = kq.tong_hop_so_lieu;
      phien.duLieu.vanBan.doi_chieu_nguon = true;
      phien.duLieu.nguonSoanThao = { loai: 'BaoCaoDinhKy', phienTongHopId: p.phienTongHopId, mauId: p.duLieu.mauId || null };
      await this.khoPhien.Luu(phien, this.dongHo.LayChuoiIso());
      const canhBao = dien.loi.slice(0, 20);
      if (mau) {
        // Ghi nhớ danh sách chỉ tiêu để kỳ sau dùng lại (bản claude.ai: chỉ khi có quyền ghi thư viện mẫu)
        try {
          if (await this.boChua.Lay('nguoiDung').LaQuanTri()) await this.khoMau.Luu({ ...mau, chiTieuLanTruoc: p.duLieu.soLieu.chi_tieu });
        } catch (loi) {
          if (!(loi instanceof LoiUngDung)) throw loi;
          canhBao.push('Không lưu được danh sách chỉ tiêu vào mẫu để dùng lại kỳ sau.');
        }
      }
      this.nhatKy.GhiThongTin(`Tạo dự thảo từ tổng hợp ${p.phienTongHopId}: điền ${dien.soDien} số`);
      return { phienId: tom.phienId, tenTep, soDien: dien.soDien, canhBao };
    });
  }

  /** U8. YeuCau {mauId, chuDe, yeuCauBoSung?} → {phienSoanThaoId} */
  SoanDanY(yeuCau) {
    return this.BocPhanHoi('DichVuSoanThao.SoanDanY', yeuCau, async () => {
      const mau = await this.khoMau.Doc(yeuCau.mauId);
      const chuDe = String(yeuCau.chuDe || '').trim();
      if (!chuDe) throw new LoiUngDung('E_DAU_VAO', 'Cần nhập chủ đề cần soạn.');
      const phien = PhienSoanThao.KhoiTao({
        phienSoanThaoId: this.boSinhMa.SinhMa('ST'),
        ngayTao: this.dongHo.LayChuoiIso(),
        mauId: mau.id,
        tenMau: mau.ten,
        loaiMau: mau.loai,
        chuDe,
        yeuCauBoSung: String(yeuCau.yeuCauBoSung || '').trim(),
      });
      await this.khoPhien.LuuSoanThao(phien);
      return { phienSoanThaoId: phien.phienSoanThaoId };
    });
  }

  /** YeuCau {phienSoanThaoId} → PhienSoanThao (gói không kèm bảng che dữ liệu) */
  LayPhienSoanThao(yeuCau) {
    return this.BocPhanHoi('DichVuSoanThao.LayPhienSoanThao', yeuCau, async () => {
      const { goi, ...duLieu } = (await this.khoPhien.DocSoanThao(yeuCau.phienSoanThaoId)).duLieu;
      return { ...duLieu, goi: goi.map(({ bangThay, ...g }) => g) };
    });
  }

  /**
   * U8 (tiếp). Dựng tệp dự thảo từ kết quả AI (hoặc khung không dùng AI), mở phiên rà soát.
   * YeuCau {phienSoanThaoId, khongDungAI?, cheDo?} → {phienId, tenTep, soDoan}
   */
  TaoDuThao(yeuCau) {
    return this.BocPhanHoi('DichVuSoanThao.TaoDuThao', yeuCau, async () => {
      const phien = await this.khoPhien.DocSoanThao(yeuCau.phienSoanThaoId);
      const dl = phien.duLieu;
      const mau = await this.khoMau.Doc(dl.mauId);
      let duThao = dl.duThao;
      if (!duThao || yeuCau.khongDungAI) duThao = yeuCau.khongDungAI ? BoSoanThao.KhungKhongAI(mau, dl.chuDe) : null;
      if (!duThao || !duThao.doan.length) throw new LoiUngDung('E_DAU_VAO', 'Chưa có dự thảo của AI. Dán câu trả lời của AI, hoặc chọn tạo khung không dùng AI.');
      const ten = BoSoanThao.TenLoai(mau.loai);
      const nhi = await TrinhTaoDuThao.Tao({
        tenLoaiInHoa: ten.inHoa, kyHieuLoai: ten.kyHieu, trichYeu: duThao.tieuDe || dl.chuDe, cacDoan: duThao.doan,
      }, await this.khoCauHinh.Doc(), { homNay: this.dongHo.LayHienTai() });
      const tenTep = `Du-thao_${DichVuSoanThao.TenTepTuChu(dl.chuDe, 'soan-tu-mau')}.docx`;
      const tom = DichVuSoanThao.MoPhanHoi(await this.dichVuRaSoat.TaoPhien({ tep: nhi, tenTep, cheDo: yeuCau.cheDo || 'RaNhanh' }));
      const phienRaSoat = await this.khoPhien.Doc(tom.phienId);
      phienRaSoat.duLieu.nguonSoanThao = { loai: 'DanY', phienSoanThaoId: dl.phienSoanThaoId, mauId: dl.mauId, coAI: !yeuCau.khongDungAI && Boolean(dl.duThao) };
      await this.khoPhien.Luu(phienRaSoat, this.dongHo.LayChuoiIso());
      dl.phienId = tom.phienId;
      await this.khoPhien.LuuSoanThao(phien);
      return { phienId: tom.phienId, tenTep, soDoan: duThao.doan.length };
    });
  }
}
