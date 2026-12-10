import { NutXml } from './NutXml.js';

/**
 * Một đoạn `w:p`: chữ hiển thị, run hiển thị, vị trí trong bảng – sao y `common.py`
 * (`cac_run_hien`, `nguyen_to_run`, `chu_cua_doan`, `vi_tri_bang`).
 */
export class DoanVanBan {
  /**
   * @param {Element} p phần tử w:p
   * @param {number} chiSo số thứ tự đoạn (từ 0)
   * @param {Element[]} cacBang mọi w:tbl của thân theo thứ tự (để tính số bảng)
   */
  constructor(p, chiSo, cacBang) {
    this.p = p;
    this.chiSo = chiSo;
    this.cacBang = cacBang;
  }

  /** Run hiển thị: run có w:p gần nhất là đoạn này và không nằm trong w:del, w:moveFrom. */
  LayRunHien() {
    return DoanVanBan.CacRunHien(this.p);
  }

  /** @param {Element} p @returns {Element[]} */
  static CacRunHien(p) {
    const ketQua = [];
    for (const r of NutXml.HauDue(p, 'r')) {
      let toTien = r.parentNode;
      while (toTien && !NutXml.LaThe(toTien, 'p')) toTien = toTien.parentNode;
      if (toTien !== p) continue;
      let trongXoa = false;
      for (let n = r.parentNode; n && n !== p; n = n.parentNode) {
        if (NutXml.LaThe(n, 'del') || NutXml.LaThe(n, 'moveFrom')) { trongXoa = true; break; }
      }
      if (!trongXoa) ketQua.push(r);
    }
    return ketQua;
  }

  /**
   * Nguyên tố của run: {loai:'t'|'tab'|'br'|'khac', chu, nut}.
   * @param {Element} r
   */
  static NguyenToRun(r) {
    const ketQua = [];
    for (const con of NutXml.CacCon(r)) {
      if (NutXml.LaThe(con, 'rPr')) continue;
      if (NutXml.LaThe(con, 't')) {
        for (const kyTu of NutXml.LayChu(con)) ketQua.push({ loai: 't', chu: kyTu, nut: con });
      } else if (NutXml.LaThe(con, 'tab')) {
        ketQua.push({ loai: 'tab', chu: '\t', nut: con });
      } else if (NutXml.LaThe(con, 'br') || NutXml.LaThe(con, 'cr')) {
        ketQua.push({ loai: 'br', chu: '\n', nut: con });
      } else if (NutXml.LaThe(con, 'noBreakHyphen')) {
        ketQua.push({ loai: 't', chu: '-', nut: con });
      } else {
        ketQua.push({ loai: 'khac', chu: '', nut: con });
      }
    }
    return ketQua;
  }

  /** @param {Element} r @returns {string} */
  static ChuCuaRun(r) {
    return DoanVanBan.NguyenToRun(r).filter((a) => a.loai !== 'khac').map((a) => a.chu).join('');
  }

  /** @param {Element} p @returns {string} */
  static ChuCuaDoan(p) {
    return DoanVanBan.CacRunHien(p).map((r) => DoanVanBan.ChuCuaRun(r)).join('');
  }

  /** @returns {string} */
  LayChu() {
    return DoanVanBan.ChuCuaDoan(this.p);
  }

  /** @returns {[number, number, number]|null} (bảng, hàng, cột) từ 1 */
  LayViTriBang() {
    let tc = null;
    let tr = null;
    let tbl = null;
    for (let n = this.p.parentNode; n && n.nodeType === 1; n = n.parentNode) {
      if (NutXml.LaThe(n, 'tc') && !tc) tc = n;
      else if (NutXml.LaThe(n, 'tr') && !tr) tr = n;
      else if (NutXml.LaThe(n, 'tbl')) { tbl = n; break; }
    }
    if (!tbl) return null;
    const b = this.cacBang.indexOf(tbl) + 1;
    const cacHang = NutXml.CacConTen(tbl, 'tr');
    const h = tr && cacHang.includes(tr) ? cacHang.indexOf(tr) + 1 : 0;
    const cacO = tr ? NutXml.CacConTen(tr, 'tc') : [];
    const c = tc && cacO.includes(tc) ? cacO.indexOf(tc) + 1 : 0;
    return [b, h, c];
  }
}
