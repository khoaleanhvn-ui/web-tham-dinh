import { BuocXuLy } from './BuocXuLy.js';

/** Bước 4: khổ giấy, lề, phông, cỡ chữ theo Nghị định 30/2020. */
export class BuocTheThuc extends BuocXuLy {
  get Ten() { return 'TheThuc'; }

  async ChayPhanMay(phien) {
    const tt = phien.duLieu.mayKiem.the_thuc;
    phien.XoaMucCuaBuoc(this.Ten, 'May');
    for (const vd of tt.van_de || []) {
      const chu = typeof vd === 'string' ? vd : (vd.van_de || JSON.stringify(vd));
      phien.ThemMuc({
        loai: 'de_xuat', nguonGoc: 'May', buoc: this.Ten,
        duLieu: { doan: null, nhom: 'Thể thức', muc_do: 'Góp ý', van_de: chu, de_xuat: 'Định dạng lại theo Phụ lục I Nghị định 30/2020/NĐ-CP.' },
      });
    }
    return { canhBao: [] };
  }
}
