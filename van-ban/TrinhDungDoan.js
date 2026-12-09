import { NutXml } from './NutXml.js';

/**
 * Dựng đoạn, run, bảng WordprocessingML đúng thứ tự lược đồ (dùng cho trang theo dõi và phiếu trình).
 */
export class TrinhDungDoan {
  static PHONG = 'Times New Roman';

  /** 1 cm = 567 twip (như giai đoạn 1). */
  static Twip(cm) {
    return Math.trunc(cm * 567);
  }

  /**
   * @param {Document} tai
   * @param {string} chu chữ (có thể chứa "\n" → ngắt dòng, "\t" → tab)
   * @param {{co?:number, dam?:boolean, nghieng?:boolean, gachChan?:boolean, vang?:boolean, phong?:string}} [tuyChon]
   * @returns {Element} w:r
   */
  static TaoRun(tai, chu, tuyChon = {}) {
    const r = NutXml.Tao(tai, 'r');
    r.appendChild(TrinhDungDoan.TaoRPr(tai, tuyChon));
    const cacDong = String(chu ?? '').split('\n');
    cacDong.forEach((dong, k) => {
      if (k > 0) r.appendChild(NutXml.Tao(tai, 'br'));
      const cacPhan = dong.split('\t');
      cacPhan.forEach((phan, j) => {
        if (j > 0) r.appendChild(NutXml.Tao(tai, 'tab'));
        if (phan) r.appendChild(NutXml.TaoChu(tai, phan));
      });
    });
    return r;
  }

  /** rPr theo thứ tự lược đồ: rFonts, b, bCs, i, iCs, sz, szCs, highlight, u. */
  static TaoRPr(tai, { co = null, dam = false, nghieng = false, gachChan = false, vang = false, phong = TrinhDungDoan.PHONG } = {}) {
    const rPr = NutXml.Tao(tai, 'rPr');
    rPr.appendChild(NutXml.Tao(tai, 'rFonts', { ascii: phong, hAnsi: phong, cs: phong, eastAsia: phong }));
    rPr.appendChild(NutXml.Tao(tai, 'b', dam ? {} : { val: '0' }));
    if (dam) rPr.appendChild(NutXml.Tao(tai, 'bCs'));
    rPr.appendChild(NutXml.Tao(tai, 'i', nghieng ? {} : { val: '0' }));
    if (nghieng) rPr.appendChild(NutXml.Tao(tai, 'iCs'));
    if (co) {
      rPr.appendChild(NutXml.Tao(tai, 'sz', { val: Math.round(co * 2) }));
      rPr.appendChild(NutXml.Tao(tai, 'szCs', { val: Math.round(co * 2) }));
    }
    if (vang) rPr.appendChild(NutXml.Tao(tai, 'highlight', { val: 'yellow' }));
    if (gachChan) rPr.appendChild(NutXml.Tao(tai, 'u', { val: 'single' }));
    return rPr;
  }

  /**
   * @param {Document} tai
   * @param {Element[]} cacRun
   * @param {{canh?:'l'|'c'|'r'|'j', truoc?:number, sau?:number, dong?:number, thutDau?:number, thutTrai?:number, thutPhai?:number, vienDuoi?:boolean, ngatTrangTruoc?:boolean, giuVoiSau?:boolean}} [tuyChon] khoảng cách theo pt, thụt theo cm
   * @returns {Element} w:p
   */
  static TaoDoan(tai, cacRun = [], tuyChon = {}) {
    const p = NutXml.Tao(tai, 'p');
    const pPr = NutXml.Tao(tai, 'pPr');
    if (tuyChon.giuVoiSau) pPr.appendChild(NutXml.Tao(tai, 'keepNext'));
    if (tuyChon.ngatTrangTruoc) pPr.appendChild(NutXml.Tao(tai, 'pageBreakBefore'));
    if (tuyChon.vienDuoi) {
      const vien = NutXml.Tao(tai, 'pBdr');
      vien.appendChild(NutXml.Tao(tai, 'bottom', { val: 'single', sz: 6, space: 1, color: '000000' }));
      pPr.appendChild(vien);
    }
    const khoang = {};
    if (tuyChon.truoc !== undefined) khoang.before = Math.round(tuyChon.truoc * 20);
    if (tuyChon.sau !== undefined) khoang.after = Math.round(tuyChon.sau * 20);
    if (tuyChon.dong !== undefined) { khoang.line = Math.round(tuyChon.dong * 240); khoang.lineRule = 'auto'; }
    if (Object.keys(khoang).length) pPr.appendChild(NutXml.Tao(tai, 'spacing', khoang));
    const thut = {};
    if (tuyChon.thutTrai) thut.left = TrinhDungDoan.Twip(tuyChon.thutTrai);
    if (tuyChon.thutPhai) thut.right = TrinhDungDoan.Twip(tuyChon.thutPhai);
    if (tuyChon.thutDau) thut.firstLine = TrinhDungDoan.Twip(tuyChon.thutDau);
    if (Object.keys(thut).length) pPr.appendChild(NutXml.Tao(tai, 'ind', thut));
    const canh = { l: 'left', c: 'center', r: 'right', j: 'both' }[tuyChon.canh || ''];
    if (canh) pPr.appendChild(NutXml.Tao(tai, 'jc', { val: canh }));
    if (pPr.firstChild) p.appendChild(pPr);
    for (const r of cacRun) p.appendChild(r);
    return p;
  }

  /** Đoạn chỉ có một run chữ. */
  static Doan(tai, chu, tuyChonRun = {}, tuyChonDoan = {}) {
    return TrinhDungDoan.TaoDoan(tai, [TrinhDungDoan.TaoRun(tai, chu, tuyChonRun)], tuyChonDoan);
  }

  /** Đoạn ngắt trang. */
  static DoanNgatTrang(tai) {
    const r = NutXml.Tao(tai, 'r');
    r.appendChild(NutXml.Tao(tai, 'br', { type: 'page' }));
    return TrinhDungDoan.TaoDoan(tai, [r]);
  }

  /**
   * Bảng độ rộng cố định.
   * @param {Document} tai
   * @param {number[]} doRongCm
   * @param {Array<Array<Element[]>>} hang mỗi ô là danh sách w:p
   * @param {{vien?:boolean, canhGiua?:boolean}} [tuyChon]
   * @returns {Element} w:tbl
   */
  static TaoBang(tai, doRongCm, hang, { vien = true, canhGiua = true } = {}) {
    const tbl = NutXml.Tao(tai, 'tbl');
    const tblPr = NutXml.Tao(tai, 'tblPr');
    tblPr.appendChild(NutXml.Tao(tai, 'tblW', { w: TrinhDungDoan.Twip(doRongCm.reduce((a, b) => a + b, 0)), type: 'dxa' }));
    if (canhGiua) tblPr.appendChild(NutXml.Tao(tai, 'jc', { val: 'center' }));
    const vienEl = NutXml.Tao(tai, 'tblBorders');
    for (const canh of ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']) {
      vienEl.appendChild(NutXml.Tao(tai, canh, vien ? { val: 'single', sz: 4, space: 0, color: '000000' } : { val: 'nil' }));
    }
    tblPr.appendChild(vienEl);
    tblPr.appendChild(NutXml.Tao(tai, 'tblLayout', { type: 'fixed' }));
    tblPr.appendChild(NutXml.Tao(tai, 'tblLook', { val: '04A0', firstRow: 1, lastRow: 0, firstColumn: 1, lastColumn: 0, noHBand: 0, noVBand: 1 }));
    tbl.appendChild(tblPr);
    const luoi = NutXml.Tao(tai, 'tblGrid');
    for (const cm of doRongCm) luoi.appendChild(NutXml.Tao(tai, 'gridCol', { w: TrinhDungDoan.Twip(cm) }));
    tbl.appendChild(luoi);
    for (const cacO of hang) {
      const tr = NutXml.Tao(tai, 'tr');
      cacO.forEach((cacDoan, k) => {
        const tc = NutXml.Tao(tai, 'tc');
        const tcPr = NutXml.Tao(tai, 'tcPr');
        tcPr.appendChild(NutXml.Tao(tai, 'tcW', { w: TrinhDungDoan.Twip(doRongCm[k] || doRongCm[doRongCm.length - 1]), type: 'dxa' }));
        tc.appendChild(tcPr);
        const ds = cacDoan.length ? cacDoan : [TrinhDungDoan.TaoDoan(tai)];
        for (const p of ds) tc.appendChild(p);
        tr.appendChild(tc);
      });
      tbl.appendChild(tr);
    }
    return tbl;
  }

  /** Thêm phần tử vào cuối thân, trước sectPr của thân. */
  static ThemVaoThan(than, el) {
    const sect = NutXml.CacCon(than).filter((c) => NutXml.LaThe(c, 'sectPr')).pop();
    if (sect) than.insertBefore(el, sect);
    else than.appendChild(el);
  }
}
