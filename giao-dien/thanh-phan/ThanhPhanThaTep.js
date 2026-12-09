import { DungPhanTu } from './DungPhanTu.js';

/** Khay kéo thả tệp, luôn kèm nút "Chọn tệp" (bàn phím dùng được). */
export class ThanhPhanThaTep {
  /**
   * @param {{tieuDe:string, moTa?:string, chapNhan:string, nhieuTep?:boolean, nho?:boolean, chuNut?:string,
   *   khiChon:(cacTep:File[])=>void, hinh?:Node|null}} vao
   */
  constructor({ tieuDe, moTa = '', chapNhan, nhieuTep = false, nho = false, chuNut = 'Chọn tệp từ máy', khiChon, hinh = null }) {
    this.khiChon = khiChon;
    this.nhieuTep = nhieuTep;
    this.oTep = DungPhanTu.Tao('input', { type: 'file', accept: chapNhan, multiple: nhieuTep, lop: 'an-di', tabindex: '-1', ariaHidden: 'true',
      khiDoi: (e) => { this.Nhan([...e.target.files]); e.target.value = ''; } });
    this.chuLoi = DungPhanTu.Tao('span', { lop: 'chu-phu', role: 'alert' });
    this.khay = DungPhanTu.Tao('section', {
      lop: ['khay', nho && 'khay-nho'], ariaLabel: tieuDe,
      khiKeoVao: (e) => { e.preventDefault(); this.khay.classList.add('dang-keo'); },
      khiKeoQua: (e) => { e.preventDefault(); },
      khiKeoRa: (e) => { if (!this.khay.contains(e.relatedTarget)) this.khay.classList.remove('dang-keo'); },
      khiTha: (e) => { e.preventDefault(); this.khay.classList.remove('dang-keo'); this.Nhan([...(e.dataTransfer ? e.dataTransfer.files : [])]); },
    },
    hinh,
    DungPhanTu.Tao(nho ? 'strong' : 'strong', { lop: nho ? null : 'khay-tieu-de' }, tieuDe),
    moTa ? DungPhanTu.Tao('span', { lop: 'chu-phu' }, moTa) : null,
    DungPhanTu.Nut(chuNut, () => this.oTep.click(), { lop: nho ? 'nut nut-nho' : 'nut nut-chinh' }),
    this.chuLoi,
    this.oTep);
  }

  get PhanTu() { return this.khay; }

  Nhan(cacTep) {
    this.BoLoi();
    if (!cacTep.length) return;
    if (!this.nhieuTep && cacTep.length > 1) {
      this.BaoLoi('Khay này nhận một tệp. Hãy thả từng tệp một.');
      return;
    }
    this.khiChon(cacTep);
  }

  BaoLoi(chu) {
    this.khay.classList.remove('loi');
    void this.khay.offsetWidth;
    this.khay.classList.add('loi');
    this.chuLoi.textContent = chu;
  }

  BoLoi() {
    this.khay.classList.remove('loi');
    this.chuLoi.textContent = '';
  }
}
