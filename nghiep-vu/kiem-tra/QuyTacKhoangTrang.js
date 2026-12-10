import { QuyTacKiemTra } from './QuyTacKiemTra.js';
import { TienIchChu } from './TienIchChu.js';

/** Khoảng trắng, dấu câu (do_khoang_trang). */
export class QuyTacKhoangTrang extends QuyTacKiemTra {
  get Ten() { return 'Khoảng trắng'; }

  Kiem(i, text, ph) {
    for (const m of text.matchAll(/(?<=\S) {2,}(?=\S)/gu)) {
      const cacTu = TienIchChu.TachKhoangTrang(text.slice(0, m.index));
      const truoc = cacTu.length ? cacTu[cacTu.length - 1] : '';
      const ketThuc = m.index + m[0].length;
      if (text.slice(ketThuc, ketThuc + 1) === '/' || ['Số:', 'số:', 'ngày', 'tháng', 'năm'].includes(truoc)) continue;
      ph.push({ doan: i, vi_tri: m.index, cu: m[0], moi: ' ', nhom: 'Khoảng trắng', chac_chan: true, ly_do: 'Thừa dấu cách' });
    }
    for (const m of text.matchAll(/(?<=[^\s]) +([,.;:!?)\]])([A-Za-zÀ-ỹĐđ])?/gu)) {
      const ketThucNhom1 = m.index + m[0].length - (m[2] ? m[2].length : 0);
      if (m[1] === '.' && text.slice(ketThucNhom1, ketThucNhom1 + 2) === '..') continue;
      const cu = m[2] ? m[0].slice(0, -1) : m[0];
      const moi = m[1] + (m[2] && ',;:'.includes(m[1]) ? ' ' : '');
      ph.push({ doan: i, vi_tri: m.index, cu, moi, nhom: 'Dấu câu', chac_chan: true, ly_do: 'Sai vị trí dấu cách quanh dấu câu' });
    }
    for (const m of text.matchAll(/([(\[]) +/gu)) {
      ph.push({ doan: i, vi_tri: m.index, cu: m[0], moi: m[1], nhom: 'Dấu câu', chac_chan: true, ly_do: 'Thừa dấu cách sau dấu mở ngoặc' });
    }
    for (const m of text.matchAll(/(?<! )([,;])(?=[A-Za-zÀ-ỹĐđ])/gu)) {
      ph.push({ doan: i, vi_tri: m.index, cu: m[1], moi: `${m[1]} `, nhom: 'Dấu câu', chac_chan: true, ly_do: 'Thiếu dấu cách sau dấu câu' });
    }
    for (const m of text.matchAll(/([,;:])\1+/gu)) {
      ph.push({ doan: i, vi_tri: m.index, cu: m[0], moi: m[1], nhom: 'Dấu câu', chac_chan: true, ly_do: 'Lặp dấu câu' });
    }
  }
}
