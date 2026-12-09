import { BuocXuLy } from './BuocXuLy.js';

/** Bước 2: lỗi chữ máy chắc chắn (đã sửa), phát hiện chưa chắc (chờ duyệt), viết tắt, chỗ trống; AI LamSach. */
export class BuocLamSach extends BuocXuLy {
  get Ten() { return 'LamSach'; }

  get PhanViecAI() { return 'LamSach'; }

  async ChayPhanMay(phien) {
    const mk = phien.duLieu.mayKiem;
    phien.XoaMucCuaBuoc(this.Ten, 'May');
    for (const s of mk.sua_doi_de_nghi) {
      phien.ThemMuc({ loai: 'sua_doi', nguonGoc: 'May', buoc: this.Ten, duLieu: { doan: s.doan, vi_tri: s.vi_tri, cu: s.cu, moi: s.moi, nhom: s.nhom, ly_do: s.ly_do } });
    }
    for (const p of mk.phat_hien.filter((x) => !x.chac_chan)) {
      if (p.moi !== null && p.moi !== undefined) {
        phien.ThemMuc({ loai: 'sua_doi', nguonGoc: 'May', buoc: this.Ten, trangThai: 'ChoDuyet', duLieu: { doan: p.doan, vi_tri: p.vi_tri, cu: p.cu, moi: p.moi, nhom: p.nhom, ly_do: p.ly_do } });
      } else {
        phien.ThemMuc({
          loai: 'de_xuat', nguonGoc: 'May', buoc: this.Ten, trangThai: 'ChoDuyet',
          duLieu: { doan: p.doan, neo: p.cu, vi_tri: p.vi_tri, nhom: p.nhom === 'Ngày tháng' ? 'Nội dung' : p.nhom, muc_do: 'Chưa rõ', van_de: p.ly_do, de_xuat: 'Cơ quan soạn thảo kiểm tra, sửa lại.' },
        });
      }
    }
    for (const v of mk.viet_tat.filter((x) => !x.thong_dung)) {
      phien.ThemMuc({
        loai: 'de_xuat', nguonGoc: 'May', buoc: this.Ten, trangThai: 'ChoDuyet',
        duLieu: { doan: v.doan_dau_tien, neo: v.viet_tat, nhom: 'Thể thức', muc_do: 'Góp ý', van_de: `Chữ viết tắt “${v.viet_tat}” (${v.so_lan} lần) không thông dụng.`, de_xuat: 'Viết đầy đủ ở lần đầu, kèm chữ viết tắt trong ngoặc đơn.' },
      });
    }
    for (const c of mk.cho_trong) {
      phien.ThemMuc({
        loai: 'de_xuat', nguonGoc: 'May', buoc: this.Ten,
        duLieu: { doan: c.doan, neo: c.cu, lan: c.lan, nhom: 'Nội dung', muc_do: 'Chưa rõ', van_de: `Còn chỗ trống chưa điền: “${c.ngu_canh}”.`, de_xuat: 'Điền đầy đủ nội dung trước khi trình ký.' },
      });
    }
    return { canhBao: [] };
  }
}
