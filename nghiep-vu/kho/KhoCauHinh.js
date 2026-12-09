import macDinh from '../../du-lieu/cau-hinh-mac-dinh.json' with { type: 'json' };

/** Cấu hình đơn vị (CauHinhDonVi, dạng cau-hinh.json giai đoạn 1): mặc định + phần đã lưu. */
export class KhoCauHinh {
  static KHOA = 'don-vi';

  /** @param {import('../../cong/KhoDuLieu.js').KhoDuLieu} kho */
  constructor(kho) {
    this.kho = kho;
  }

  static LayMacDinh() {
    const ra = structuredClone(macDinh);
    delete ra._ghi_chu;
    return ra;
  }

  async Doc() {
    const daLuu = await this.kho.Doc('cauHinh', KhoCauHinh.KHOA);
    return { ...KhoCauHinh.LayMacDinh(), ...(daLuu || {}) };
  }

  async Luu(cauHinh) {
    const ra = { ...KhoCauHinh.LayMacDinh(), ...cauHinh };
    delete ra._ghi_chu;
    await this.kho.Ghi('cauHinh', KhoCauHinh.KHOA, ra);
    return ra;
  }

  /** Lựa chọn nhỏ của người dùng (trợ lý đang chọn, tuỳ chọn gói…). */
  async DocTuyChon(khoa) {
    return this.kho.Doc('troLy', khoa);
  }

  async LuuTuyChon(khoa, giaTri) {
    await this.kho.Ghi('troLy', khoa, giaTri);
  }
}
