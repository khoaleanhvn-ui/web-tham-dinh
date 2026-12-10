import { BuocXuLy } from './BuocXuLy.js';
import { TrinhTaoBanSua } from '../../van-ban/TrinhTaoBanSua.js';
import { TrinhTaoPhieuTrinh } from '../../van-ban/TrinhTaoPhieuTrinh.js';
import { TrinhXuatXlsx } from '../../van-ban/TrinhXuatXlsx.js';
import { TrinhZip } from '../../cong/TrinhZip.js';
import { LoiUngDung } from '../../loi/LoiUngDung.js';

/** Bước 7: bản sửa (Track Changes + chú thích + trang theo dõi), bản đã sửa sạch, phiếu trình, bảng tổng hợp. */
export class BuocXuatTep extends BuocXuLy {
  get Ten() { return 'XuatTep'; }

  static DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  static XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

  /** Tên gốc không đuôi, chỉ giữ ký tự an toàn cho tên tệp. */
  static TenGoc(tenTep) {
    return String(tenTep || 'du-thao').replace(/\.docx$/iu, '').replace(/[\/:*?"<>|\u0000-\u001f]+/gu, '_').slice(0, 120) || 'du-thao';
  }

  /**
   * @param {import('./PhienRaSoat.js').PhienRaSoat} phien
   * @param {'BanSua'|'BanSach'|'PhieuTrinh'|'BangTongHop'|'GoiThamDinh'} loai
   * @param {{nhiPhanGoc:Uint8Array, cauHinh:object, ngayIso:string, homNay:Date}} nguCanh
   * @returns {Promise<{tenTep:string, kieuMime:string, duLieu:Uint8Array, baoCao?:object}>}
   */
  async Xuat(phien, loai, nguCanh) {
    phien.KiemTraCoTheChay('XuatTep');
    const kq = phien.TaoKetQuaRaSoat();
    const goc = BuocXuatTep.TenGoc(phien.duLieu.tenTep);
    const ch = nguCanh.cauHinh;
    const TaoBanSua = async () => {
      const { nhiPhan, baoCao } = await TrinhTaoBanSua.Tao(nguCanh.nhiPhanGoc, kq, {
        tacGia: ch.tac_gia_sua_doi || 'Trợ lý rà soát', ngay: nguCanh.ngayIso, gopNhomNho: ch.gop_nhom_nho || [],
      });
      phien.duLieu.moTaViTri = baoCao.moTaViTri;
      phien.duLieu.baoCaoApDung = { soSua: baoCao.soSua, soChuThich: baoCao.soChuThich, loi: baoCao.loi, cacMaLoi: baoCao.cacMaLoi };
      return { tenTep: `${goc}_ban-sua.docx`, kieuMime: BuocXuatTep.DOCX, duLieu: nhiPhan, baoCao };
    };
    // Bản sạch (QĐ-38): mọi chỗ sửa đã chấp nhận đã áp, không đánh dấu, không chú thích – để in, trình ký sau khi đọc lại
    const TaoBanSach = async () => {
      const { nhiPhan, baoCao } = await TrinhTaoBanSua.TaoBanSach(nguCanh.nhiPhanGoc, kq.sua_doi, { tacGia: ch.tac_gia_sua_doi || 'Trợ lý rà soát', ngay: nguCanh.ngayIso });
      return { tenTep: `${goc}_da-sua.docx`, kieuMime: BuocXuatTep.DOCX, duLieu: nhiPhan, baoCao: { ...baoCao, banSach: true, soDeXuat: kq.de_xuat.length } };
    };
    const TaoPhieu = async () => {
      const nhi = await TrinhTaoPhieuTrinh.Tao(kq, ch, { homNay: nguCanh.homNay, moTaViTri: phien.duLieu.moTaViTri, trangThaiBuoc: phien.LayDongTrangThaiBuoc() });
      return { tenTep: `Phieu-trinh-ra-soat_${goc}.docx`, kieuMime: BuocXuatTep.DOCX, duLieu: nhi };
    };
    const TaoBang = async () => {
      if (!kq.tong_hop_so_lieu) throw new LoiUngDung('E_DAU_VAO', 'Phiên này chưa có bảng tổng hợp số liệu.');
      return { tenTep: `Bang-tong-hop-so-lieu_${goc}.xlsx`, kieuMime: BuocXuatTep.XLSX, duLieu: await TrinhXuatXlsx.Tao(kq.tong_hop_so_lieu) };
    };
    if (!nguCanh.nhiPhanGoc && loai !== 'PhieuTrinh' && loai !== 'BangTongHop') {
      throw new LoiUngDung('E_DAU_VAO', 'Cần chọn lại tệp dự thảo gốc để tạo bản sửa.', { canTepGoc: true });
    }
    if (loai === 'BanSua') return TaoBanSua();
    if (loai === 'BanSach') return TaoBanSach();
    if (loai === 'PhieuTrinh') return TaoPhieu();
    if (loai === 'BangTongHop') return TaoBang();
    if (loai === 'GoiThamDinh') {
      const banSua = await TaoBanSua();
      const cacTep = [banSua, await TaoBanSach(), await TaoPhieu()];
      if (kq.tong_hop_so_lieu) cacTep.push(await TaoBang());
      const zip = TrinhZip.TaoMoi();
      for (const t of cacTep) zip.file(t.tenTep, t.duLieu);
      return { tenTep: `Goi-tham-dinh_${goc}.zip`, kieuMime: 'application/zip', duLieu: await TrinhZip.XuatNhiPhan(zip), baoCao: banSua.baoCao };
    }
    throw new LoiUngDung('E_DAU_VAO', `Loại tệp “${loai}” không hợp lệ.`);
  }
}
