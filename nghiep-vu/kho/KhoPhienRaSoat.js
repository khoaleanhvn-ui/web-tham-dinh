import { PhienRaSoat } from '../phien/PhienRaSoat.js';
import { PhienTongHop } from '../phien/PhienTongHop.js';
import { PhienSoanThao } from '../phien/PhienSoanThao.js';
import { ChuyenDoiLuocDo } from './ChuyenDoiLuocDo.js';
import { LoiUngDung } from '../../loi/LoiUngDung.js';

/** Lưu, đọc phiên rà soát và phiên tổng hợp; dọn phiên quá hạn. */
export class KhoPhienRaSoat {
  /** @param {import('../../cong/KhoDuLieu.js').KhoDuLieu} kho */
  constructor(kho) {
    this.kho = kho;
  }

  async Luu(phien, ngayIso) {
    phien.duLieu.ngayCapNhat = ngayIso || phien.duLieu.ngayCapNhat;
    await this.kho.Ghi('phien', phien.phienId, phien.SangJson());
  }

  /** @throws {LoiUngDung} E_KHONG_TIM_THAY_PHIEN */
  async Doc(phienId) {
    const duLieu = await this.kho.Doc('phien', phienId);
    if (!duLieu) throw new LoiUngDung('E_KHONG_TIM_THAY_PHIEN', 'Không tìm thấy phiên rà soát này trên máy.', { phienId });
    return new PhienRaSoat(ChuyenDoiLuocDo.NangCap(duLieu));
  }

  async Xoa(phienId) {
    await this.kho.Xoa('phien', phienId);
  }

  /** @returns {Promise<object[]>} tóm tắt, mới nhất trước */
  async DanhSach() {
    const ds = await this.kho.TruyVan('phien');
    return ds.map(({ giaTri }) => new PhienRaSoat(ChuyenDoiLuocDo.NangCap(giaTri)).LayTomTat())
      .sort((a, b) => String(b.ngayCapNhat).localeCompare(String(a.ngayCapNhat)));
  }

  /**
   * Xoá phiên không cập nhật quá `soNgay` ngày.
   * @returns {Promise<string[]>} mã phiên đã xoá
   */
  async DonDep(hienTai, soNgay) {
    const moc = new Date(hienTai.getTime() - soNgay * 86400000).toISOString();
    const daXoa = [];
    for (const { khoa, giaTri } of await this.kho.TruyVan('phien')) {
      if (String(giaTri.ngayCapNhat || '') < moc) {
        await this.kho.Xoa('phien', khoa);
        await this.kho.Xoa('banGoc', khoa);
        daXoa.push(khoa);
      }
    }
    return daXoa;
  }

  async LuuTongHop(phienTongHop) {
    await this.kho.Ghi('phienTongHop', phienTongHop.phienTongHopId, phienTongHop.SangJson());
  }

  /** @throws {LoiUngDung} E_KHONG_TIM_THAY_PHIEN */
  async DocTongHop(id) {
    const duLieu = await this.kho.Doc('phienTongHop', id);
    if (!duLieu) throw new LoiUngDung('E_KHONG_TIM_THAY_PHIEN', 'Không tìm thấy phiên tổng hợp số liệu này.', { phienTongHopId: id });
    return new PhienTongHop(ChuyenDoiLuocDo.NangCap(duLieu));
  }

  /** Phiên soạn thảo (U8) lưu chung kho với phiên tổng hợp, mã bắt đầu "ST-". */
  async LuuSoanThao(phienSoanThao) {
    await this.kho.Ghi('phienTongHop', phienSoanThao.phienSoanThaoId, phienSoanThao.SangJson());
  }

  /** @throws {LoiUngDung} E_KHONG_TIM_THAY_PHIEN */
  async DocSoanThao(id) {
    const duLieu = await this.kho.Doc('phienTongHop', id);
    if (!duLieu || duLieu.loaiPhien !== 'SoanThao') throw new LoiUngDung('E_KHONG_TIM_THAY_PHIEN', 'Không tìm thấy phiên soạn thảo này.', { phienSoanThaoId: id });
    return new PhienSoanThao(ChuyenDoiLuocDo.NangCap(duLieu));
  }
}
