import { DungPhanTu } from './DungPhanTu.js';

/** Thông báo nổi góc trang, đọc qua vùng aria-live. */
export class ThanhPhanThongBao {
  constructor() {
    this.vung = DungPhanTu.Tao('div', { lop: 'vung-thong-bao', ariaLive: 'polite', role: 'status' });
  }

  get PhanTu() { return this.vung; }

  /**
   * @param {string} chu
   * @param {{laLoi?:boolean, cacNut?:Array<{chu:string, khiBam:Function}>, giuLai?:boolean}} [tuyChon]
   */
  Hien(chu, { laLoi = false, cacNut = [], giuLai = false } = {}) {
    const the = DungPhanTu.Tao('div', { lop: ['thong-bao', laLoi && 'loi'], role: laLoi ? 'alert' : null });
    const Dong = () => the.remove();
    DungPhanTu.ThemCon(the, [
      DungPhanTu.Tao('span', { lop: 'thong-bao-chu' }, chu),
      ...cacNut.map((n) => DungPhanTu.Nut(n.chu, () => { Dong(); n.khiBam(); }, { lop: 'nut-thong-bao' })),
      DungPhanTu.Nut('Đóng', Dong, { ariaLabel: 'Đóng thông báo' }),
    ]);
    this.vung.append(the);
    if (!giuLai && !laLoi) setTimeout(Dong, 6000);
    return the;
  }
}
