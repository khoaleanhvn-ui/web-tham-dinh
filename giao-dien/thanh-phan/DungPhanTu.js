import { BieuTuong } from './BieuTuong.js';

/**
 * Dựng phần tử DOM an toàn: chữ luôn gán bằng `textContent`, không dùng chuỗi HTML.
 * Thuộc tính camelCase đổi sang tên HTML (ariaLabel → aria-label, dataMa → data-ma, htmlFor → for);
 * `lop` → class; `chu` → textContent; `khi<SuKien>` (khiBam, khiDoi, khiNhap, khiPhim…) → addEventListener.
 */
export class DungPhanTu {
  static SU_KIEN = new Map([
    ['khiBam', 'click'], ['khiDoi', 'change'], ['khiNhap', 'input'], ['khiPhim', 'keydown'], ['khiDan', 'paste'],
    ['khiGui', 'submit'], ['khiKeoVao', 'dragenter'], ['khiKeoQua', 'dragover'], ['khiKeoRa', 'dragleave'], ['khiTha', 'drop'],
    ['khiKeoBatDau', 'dragstart'], ['khiKeoXong', 'dragend'],
  ]);

  static TenThuocTinh(khoa) {
    if (khoa === 'htmlFor') return 'for';
    return khoa.replace(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);
  }

  /**
   * @param {string} the
   * @param {object|null} [thuocTinh]
   * @param {...(Node|string|number|null|false|Array)} con
   * @returns {HTMLElement}
   */
  static Tao(the, thuocTinh = null, ...con) {
    const el = globalThis.document.createElement(the);
    for (const [khoa, gt] of Object.entries(thuocTinh || {})) {
      if (gt === undefined || gt === null || gt === false) continue;
      if (khoa === 'lop') el.className = Array.isArray(gt) ? gt.filter(Boolean).join(' ') : gt;
      else if (khoa === 'chu') el.textContent = String(gt);
      else if (DungPhanTu.SU_KIEN.has(khoa)) el.addEventListener(DungPhanTu.SU_KIEN.get(khoa), gt);
      else if (khoa === 'giaTri') el.value = gt;
      else if (khoa === 'daChon') el.checked = Boolean(gt);
      else if (khoa === 'tatDi') el.disabled = Boolean(gt);
      else if (gt === true) el.setAttribute(DungPhanTu.TenThuocTinh(khoa), '');
      else el.setAttribute(DungPhanTu.TenThuocTinh(khoa), String(gt));
    }
    DungPhanTu.ThemCon(el, con);
    return el;
  }

  static ThemCon(el, con) {
    for (const c of con.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      el.append(c instanceof globalThis.Node ? c : globalThis.document.createTextNode(String(c)));
    }
    return el;
  }

  /** Xoá hết con rồi thêm con mới. */
  static Thay(el, ...con) {
    el.replaceChildren();
    return DungPhanTu.ThemCon(el, con);
  }

  /**
   * Nút. Nút kiểu `nut` tự có biểu tượng theo chữ đầu nhãn (`BieuTuong.THEO_NHAN`); `bieuTuong` chỉ định tên
   * khác, `bieuTuong: false` bỏ biểu tượng. Biểu tượng chỉ để nhìn (`aria-hidden`), không đổi tên truy cập.
   */
  static Nut(chu, khiBam, { lop = 'nut', bieuTuong, ...khac } = {}) {
    const laNut = String(Array.isArray(lop) ? lop.join(' ') : lop).split(' ').includes('nut');
    let ten = null;
    if (bieuTuong) ten = bieuTuong;
    else if (bieuTuong !== false && laNut) ten = BieuTuong.TheoNhan(chu);
    const hinh = ten ? BieuTuong.Tao(ten) : null;
    return DungPhanTu.Tao('button', { type: 'button', lop, khiBam, ...khac }, hinh, hinh ? DungPhanTu.Tao('span', null, chu) : chu);
  }

  /**
   * Liên kết mở trang ngoài trong thẻ mới, dáng nút, có biểu tượng “mở ngoài”. Chỉ địa chỉ cố định (thiết kế mục 9).
   * @param {string} chu
   * @param {string} diaChi
   * @param {{lop?:string, bieuTuong?:string}} [tuyChon]
   */
  static LienKetNgoai(chu, diaChi, { lop = 'nut', bieuTuong = null } = {}) {
    return DungPhanTu.Tao('a', { lop, href: diaChi, target: '_blank', rel: 'noopener noreferrer' },
      bieuTuong ? BieuTuong.Tao(bieuTuong) : null,
      DungPhanTu.Tao('span', null, chu),
      BieuTuong.Tao('MoNgoai', { lop: 'bt-mo-ngoai' }),
      DungPhanTu.Tao('span', { lop: 'an-di' }, ' (mở thẻ mới)'));
  }

  /** Số kiểu Việt Nam (1.234). */
  static So(n) {
    return Number(n || 0).toLocaleString('vi-VN');
  }

  /** Hộp chọn có nhãn. */
  static TruongChon(nhan, cacLuaChon, giaTri, khiDoi, id) {
    const chon = DungPhanTu.Tao('select', { lop: 'o-chon', id, khiDoi: (e) => khiDoi(e.target.value) },
      cacLuaChon.map(([gt, chu]) => DungPhanTu.Tao('option', { value: gt, selected: gt === giaTri }, chu)));
    return DungPhanTu.Tao('div', { lop: 'truong' }, DungPhanTu.Tao('label', { htmlFor: id }, nhan), chon);
  }

  /** Ô nhập có nhãn. */
  static TruongNhap(nhan, giaTri, khiNhap, id, { kieu = 'text', goiY = '', dai = false } = {}) {
    const o = dai
      ? DungPhanTu.Tao('textarea', { lop: 'o-chu', id, placeholder: goiY || null, khiNhap: (e) => khiNhap(e.target.value) })
      : DungPhanTu.Tao('input', { lop: 'o-nhap', id, type: kieu, placeholder: goiY || null, khiNhap: (e) => khiNhap(e.target.value) });
    o.value = giaTri ?? '';
    return DungPhanTu.Tao('div', { lop: 'truong' }, DungPhanTu.Tao('label', { htmlFor: id }, nhan), o);
  }

  /** Hộp kiểm có nhãn. */
  static HopKiem(nhan, daChon, khiDoi, id) {
    return DungPhanTu.Tao('label', { lop: 'hop-kiem', htmlFor: id },
      DungPhanTu.Tao('input', { type: 'checkbox', id, daChon, khiDoi: (e) => khiDoi(e.target.checked) }), DungPhanTu.Tao('span', null, nhan));
  }
}
