import { DungPhanTu } from './DungPhanTu.js';

/** Hộp thoại giữ tiêu điểm bên trong, Esc để đóng, trả tiêu điểm về nút đã mở. */
export class ThanhPhanHopThoai {
  /**
   * @param {{tieuDe:string, noiDung:Node|Node[]|string, cacNut?:Array<{chu:string, lop?:string, giaTri:*}>, rong?:boolean}} vao
   * @returns {Promise<*>} giá trị của nút đã bấm (null khi đóng)
   */
  static Mo({ tieuDe, noiDung, cacNut = [{ chu: 'Đóng', giaTri: null }], rong = false }) {
    const nutTruoc = globalThis.document.activeElement;
    return new Promise((xong) => {
      const id = `hop-thoai-${Date.now()}`;
      let lopPhu = null;
      const Dong = (gt) => {
        lopPhu.remove();
        if (nutTruoc && typeof nutTruoc.focus === 'function') nutTruoc.focus();
        xong(gt);
      };
      const hop = DungPhanTu.Tao('div', { lop: ['hop-thoai', rong && 'hop-thoai-rong'], role: 'dialog', ariaModal: 'true', ariaLabelledby: id },
        DungPhanTu.Tao('h2', { lop: 'tieu-de', id }, tieuDe),
        DungPhanTu.Tao('div', { lop: 'hop-thoai-than' }, noiDung),
        DungPhanTu.Tao('div', { lop: 'hang-nut' }, cacNut.map((n) => DungPhanTu.Nut(n.chu, () => Dong(n.giaTri), { lop: n.lop || 'nut' }))));
      lopPhu = DungPhanTu.Tao('div', {
        lop: 'lop-phu',
        khiPhim: (e) => {
          if (e.key === 'Escape') { e.preventDefault(); Dong(null); return; }
          if (e.key !== 'Tab') return;
          const cac = [...hop.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled);
          if (!cac.length) return;
          const dau = cac[0];
          const cuoi = cac[cac.length - 1];
          if (e.shiftKey && globalThis.document.activeElement === dau) { e.preventDefault(); cuoi.focus(); }
          else if (!e.shiftKey && globalThis.document.activeElement === cuoi) { e.preventDefault(); dau.focus(); }
        },
      }, hop);
      globalThis.document.body.append(lopPhu);
      const dauTien = hop.querySelector('input, select, textarea, button');
      if (dauTien) dauTien.focus();
    });
  }

  /** Hộp xác nhận có / không. */
  static async XacNhan(tieuDe, chu, chuDongY = 'Đồng ý') {
    return ThanhPhanHopThoai.Mo({
      tieuDe, noiDung: DungPhanTu.Tao('p', null, chu),
      cacNut: [{ chu: chuDongY, lop: 'nut nut-nhan', giaTri: true }, { chu: 'Huỷ', giaTri: false }],
    });
  }
}
