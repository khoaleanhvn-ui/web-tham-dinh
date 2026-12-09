import { BuocXuLy } from './BuocXuLy.js';
import { BoThamDinhPhapLy } from '../phap-ly/BoThamDinhPhapLy.js';

/**
 * Bước 6: từ, cụm từ lỗi thời (máy), đối chiếu viện dẫn với thư viện; AI `PhapLy` tra cứu nguồn chính thống.
 * Chế độ Rà nhanh: chỉ chạy phần máy (QĐ-31).
 */
export class BuocPhapLy extends BuocXuLy {
  get Ten() { return 'PhapLy'; }

  get PhanViecAI() { return 'PhapLy'; }

  async ChayPhanMay(phien, nguCanh) {
    const mk = phien.duLieu.mayKiem;
    phien.XoaMucCuaBuoc(this.Ten, 'May');
    for (const lt of mk.tu_loi_thoi) {
      phien.ThemMuc({
        loai: 'de_xuat', nguonGoc: 'May', buoc: this.Ten,
        duLieu: { doan: lt.doan, neo: lt.cum_tu, vi_tri: lt.vi_tri, nhom: 'Pháp lý', muc_do: 'Cần xác minh', van_de: lt.goi_y, de_xuat: 'Xác minh hiệu lực, thay bằng tên gọi, văn bản hiện hành.' },
      });
    }
    const { doiChieu, deXuat } = new BoThamDinhPhapLy().DoiChieu(mk.van_ban_vien_dan, nguCanh.thuVien || []);
    for (const d of deXuat) phien.ThemMuc({ loai: 'de_xuat', nguonGoc: 'May', buoc: this.Ten, duLieu: d });
    phien.duLieu.doiChieuThuVien = doiChieu;
    return { canhBao: [] };
  }
}
