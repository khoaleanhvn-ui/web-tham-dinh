import { DungPhanTu } from './DungPhanTu.js';

/** Bảng đơn giản có tiêu đề cột; ô là chuỗi hoặc phần tử. */
export class ThanhPhanBang {
  /**
   * @param {{cot:Array<{ten:string, so?:boolean}>, hang:Array<Array<Node|string|number|null>>, nhan:string}} vao
   */
  static Ve({ cot, hang, nhan }) {
    return DungPhanTu.Tao('div', { lop: 'bang-cuon', role: 'region', ariaLabel: nhan, tabindex: '0' },
      DungPhanTu.Tao('table', { lop: 'bang' },
        DungPhanTu.Tao('caption', { lop: 'an-di' }, nhan),
        DungPhanTu.Tao('thead', null, DungPhanTu.Tao('tr', null, cot.map((c) => DungPhanTu.Tao('th', { scope: 'col' }, c.ten)))),
        DungPhanTu.Tao('tbody', null, hang.map((h) => DungPhanTu.Tao('tr', null, h.map((o, k) => DungPhanTu.Tao('td', { lop: cot[k] && cot[k].so ? 'so' : null }, o ?? '')))))));
  }
}
