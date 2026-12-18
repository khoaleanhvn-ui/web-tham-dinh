import { BuocXuLy } from './BuocXuLy.js';
import { TrinhCanChinhTheThuc } from '../../van-ban/TrinhCanChinhTheThuc.js';

/**
 * Bước 4: thể thức theo Nghị định 30/2020.
 * Phần máy tự căn chỉnh không cần AI (QĐ-49): khổ A4 và lề, căn đều hai lề, lùi đầu dòng, khoảng cách đoạn –
 * mỗi loại thành một mục "sửa" (đã chấp nhận, người duyệt có thể bỏ); áp dụng khi xuất bản sửa, bản sạch.
 * Những gì chưa tự sửa được (phông chữ…) vẫn là đề xuất.
 */
export class BuocTheThuc extends BuocXuLy {
  get Ten() { return 'TheThuc'; }

  static LY_DO = Object.freeze({
    khoLe: 'Phụ lục I NĐ 30/2020/NĐ-CP: khổ A4; lề trên, dưới 20–25 mm, trái 30–35 mm, phải 15–20 mm',
    canDeu: 'Phụ lục I NĐ 30/2020/NĐ-CP: nội dung văn bản canh đều cả hai lề',
    thutDauDong: 'Phụ lục I NĐ 30/2020/NĐ-CP: chữ đầu dòng lùi vào từ 1 cm đến 1,27 cm',
    cachDoan: 'Phụ lục I NĐ 30/2020/NĐ-CP: khoảng cách giữa các đoạn văn tối thiểu 6 pt',
  });

  static MOI = Object.freeze({
    canDeu: 'Căn đều hai lề',
    thutDauDong: 'Lùi đầu dòng 1 cm',
    cachDoan: 'Cách đoạn tối thiểu 6 pt',
  });

  /** "các đoạn 12, 13, 15 … (24 đoạn)" */
  static MoTaDoan(cacDoan) {
    const dau = cacDoan.slice(0, 8).join(', ');
    return `Đoạn ${dau}${cacDoan.length > 8 ? ' …' : ''} (${cacDoan.length} đoạn nội dung)`;
  }

  async ChayPhanMay(phien) {
    const tt = phien.duLieu.mayKiem.the_thuc;
    const dd = phien.duLieu.dinhDangNd30;
    phien.XoaMucCuaBuoc(this.Ten, 'May');
    if (dd) {
      for (const loai of TrinhCanChinhTheThuc.CAC_LOAI) {
        const laTrang = loai === 'khoLe';
        if (laTrang ? !dd.khoLe.canSua : !dd[loai].cacDoan.length) continue;
        phien.ThemMuc({
          loai: 'sua_doi', nguonGoc: 'May', buoc: this.Ten,
          duLieu: {
            doan: null,
            dinhDang: loai,
            nhom: 'Thể thức',
            cu: laTrang ? dd.khoLe.cu : `${dd[loai].cacDoan.length} đoạn chưa đúng: ${TrinhCanChinhTheThuc.TEN_LOAI[loai].toLowerCase()}`,
            moi: laTrang ? dd.khoLe.moi : BuocTheThuc.MOI[loai],
            ly_do: `${BuocTheThuc.LY_DO[loai]} (máy tự căn chỉnh, không dùng AI)`,
            vi_tri_mo_ta: laTrang ? 'Toàn văn bản – thiết lập trang' : BuocTheThuc.MoTaDoan(dd[loai].cacDoan),
          },
        });
      }
    }
    for (const vd of tt.van_de || []) {
      const chu = typeof vd === 'string' ? vd : (vd.van_de || JSON.stringify(vd));
      // Khổ giấy, lề đã thành mục tự căn chỉnh ở trên
      if (dd && /^(Khổ giấy|Lề )/u.test(chu)) continue;
      phien.ThemMuc({
        loai: 'de_xuat', nguonGoc: 'May', buoc: this.Ten,
        duLieu: { doan: null, nhom: 'Thể thức', muc_do: 'Góp ý', van_de: chu, de_xuat: 'Định dạng lại theo Phụ lục I Nghị định 30/2020/NĐ-CP.' },
      });
    }
    return { canhBao: [] };
  }
}
