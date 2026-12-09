import { BuocXuLy } from './BuocXuLy.js';
import { BoKiemTraSoLieu } from '../so-lieu/BoKiemTraSoLieu.js';

/** Bước 3: dòng tổng của bảng, số bằng chữ; AI TrichPhepTinh (máy tính lại). */
export class BuocSoLieu extends BuocXuLy {
  get Ten() { return 'SoLieu'; }

  get PhanViecAI() { return 'TrichPhepTinh'; }

  /** Tìm đoạn chứa ô tổng của bảng (bảng, hàng, cột đếm từ 1). */
  static TimDoanO(phien, bang, hang, cot, giaTri) {
    const trongBang = phien.duLieu.cacDoan.filter((d) => d.bang && d.bang[0] === bang);
    const dung = trongBang.find((d) => d.bang[1] === hang && d.bang[2] === cot && d.text.includes(giaTri));
    if (dung) return dung.doan;
    const gan = trongBang.find((d) => d.bang[1] === hang && d.text.includes(giaTri)) || trongBang.find((d) => d.text.includes(giaTri));
    return gan ? gan.doan : null;
  }

  async ChayPhanMay(phien, nguCanh) {
    const { taiLieu, cauHinh } = nguCanh;
    const soLe = Number(cauHinh.lam_tron_so_le ?? 2);
    phien.XoaMucCuaBuoc(this.Ten, 'May');
    const canhBao = [];
    for (const b of new BoKiemTraSoLieu().KiemBang(taiLieu, soLe)) {
      if (b.thong_tin) continue;
      const doan = BuocSoLieu.TimDoanO(phien, b.bang, b.hang_tong, b.cot, b.gia_tri_ghi.trim());
      phien.ThemMuc({
        loai: 'de_xuat', nguonGoc: 'May', buoc: this.Ten, trangThai: 'ChoDuyet',
        duLieu: {
          doan, neo: doan === null ? undefined : b.gia_tri_ghi.trim(), nhom: 'Số liệu', muc_do: 'Cần xác minh',
          vi_tri_mo_ta: `Bảng ${b.bang}, hàng ${b.hang_tong}, cột ${b.cot}`,
          van_de: `Dòng “${b.nhan_dong}”, cột “${b.tieu_de_cot}”: ghi ${b.gia_tri_ghi}, cộng ${b.so_dong_cong} dòng ${b.khoi} được ${b.tong_may}.`,
          de_xuat: `Kiểm tra lại; nếu bảng không có dòng nhóm, tiểu mục thì sửa thành ${b.tong_may}.`,
          noi_dung_goc: b.gia_tri_ghi.trim(),
        },
      });
    }
    for (const c of phien.duLieu.mayKiem.bang_chu) {
      if (c.trang_thai === 'dung') continue;
      phien.ThemMuc({
        loai: 'de_xuat', nguonGoc: 'May', buoc: this.Ten,
        duLieu: {
          doan: c.doan, neo: c.chu, nhom: 'Số liệu', muc_do: 'Chưa rõ',
          van_de: c.trang_thai === 'sai'
            ? `Số tiền bằng chữ không khớp: ghi ${c.so}, chữ đọc ra ${c.chu_doc_ra}.`
            : `Chưa đọc được số tiền bằng chữ “${c.chu}” để đối chiếu với ${c.so}.`,
          de_xuat: `Viết lại phần bằng chữ cho đúng số ${c.so}.`,
        },
      });
    }
    return { canhBao };
  }
}
