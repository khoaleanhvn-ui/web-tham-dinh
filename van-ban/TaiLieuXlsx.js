import { TrinhZip } from '../cong/TrinhZip.js';
import { TrinhXml } from '../cong/TrinhXml.js';
import { TrinhDocTep } from '../cong/TrinhDocTep.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';

/**
 * Đọc .xlsx báo cáo nguồn: mỗi trang tính thành lưới chữ chữ nhật bắt đầu từ A1,
 * giá trị như openpyxl `data_only=True` rồi `str(v)` (ô trống → "").
 */
export class TaiLieuXlsx {
  static NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';

  static NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

  /** @param {Array<{ten:string, hang:string[][]}>} cacTrang */
  constructor(cacTrang) {
    this.cacTrang = cacTrang;
  }

  /**
   * @param {Uint8Array} nhiPhan
   * @returns {Promise<TaiLieuXlsx>}
   * @throws {LoiUngDung} E_DINH_DANG_TEP
   */
  static async Mo(nhiPhan) {
    let zip;
    try {
      zip = await TrinhZip.Mo(nhiPhan);
    } catch {
      throw new LoiUngDung('E_DINH_DANG_TEP', 'Tệp không phải .xlsx hoặc đã hỏng.');
    }
    TrinhDocTep.KiemTraGioiHan(zip);
    const Doc = async (duongDan) => {
      const tep = zip.file(duongDan);
      if (!tep) return null;
      try {
        return TrinhXml.PhanTich(await tep.async('string'));
      } catch {
        throw new LoiUngDung('E_DINH_DANG_TEP', 'Tệp .xlsx có phần nội dung hỏng.');
      }
    };
    const soDo = await Doc('xl/workbook.xml');
    if (!soDo) throw new LoiUngDung('E_DINH_DANG_TEP', 'Tệp không phải bảng tính Excel (.xlsx).');
    const chuoiChung = [];
    const ss = await Doc('xl/sharedStrings.xml');
    if (ss) {
      for (const si of Array.from(ss.getElementsByTagNameNS(TaiLieuXlsx.NS, 'si'))) {
        chuoiChung.push(Array.from(si.getElementsByTagNameNS(TaiLieuXlsx.NS, 't'))
          .filter((t) => !TaiLieuXlsx.TrongPhienAm(t)).map((t) => t.textContent).join(''));
      }
    }
    const quanHe = await Doc('xl/_rels/workbook.xml.rels');
    const dich = new Map();
    if (quanHe) {
      for (const r of Array.from(quanHe.getElementsByTagName('Relationship'))) {
        const dich0 = r.getAttribute('Target');
        dich.set(r.getAttribute('Id'), dich0.startsWith('/') ? dich0.slice(1) : `xl/${dich0}`);
      }
    }
    const cacTrang = [];
    const sheets = Array.from(soDo.getElementsByTagNameNS(TaiLieuXlsx.NS, 'sheet'));
    for (let k = 0; k < sheets.length; k += 1) {
      const s = sheets[k];
      const duongDan = dich.get(s.getAttributeNS(TaiLieuXlsx.NS_R, 'id')) || `xl/worksheets/sheet${k + 1}.xml`;
      const tai = await Doc(duongDan);
      cacTrang.push({ ten: s.getAttribute('name') || `Sheet${k + 1}`, hang: tai ? TaiLieuXlsx.DocLuoi(tai, chuoiChung) : [] });
    }
    return new TaiLieuXlsx(cacTrang);
  }

  static TrongPhienAm(t) {
    for (let n = t.parentNode; n; n = n.parentNode) if (n.localName === 'rPh') return true;
    return false;
  }

  /** "BC12" → [hàng 12, cột 55] (đếm từ 1). */
  static TachThamChieu(ref) {
    const m = /^([A-Z]+)(\d+)$/u.exec(ref || '');
    if (!m) return null;
    let cot = 0;
    for (const c of m[1]) cot = cot * 26 + (c.charCodeAt(0) - 64);
    return [Number(m[2]), cot];
  }

  /** Giá trị số như Python: số nguyên không có ".0"; số thực giữ dạng ngắn nhất. */
  static ChuSo(v) {
    if (/^-?\d+$/u.test(v)) return String(BigInt(v));
    const x = Number(v);
    if (!Number.isFinite(x)) return v;
    if (/[.eE]/u.test(v)) {
      const s = String(x);
      if (Number.isInteger(x) && !/e/u.test(s)) return `${s}.0`;
      return s.replace(/e\+?/u, 'e+').replace('e+-', 'e-');
    }
    return String(x);
  }

  static DocLuoi(tai, chuoiChung) {
    const o = new Map();
    let maxHang = 0;
    let maxCot = 0;
    let hangTiep = 1;
    for (const row of Array.from(tai.getElementsByTagNameNS(TaiLieuXlsx.NS, 'row'))) {
      const soHang = Number(row.getAttribute('r')) || hangTiep;
      hangTiep = soHang + 1;
      let cotTiep = 1;
      for (const c of Array.from(row.getElementsByTagNameNS(TaiLieuXlsx.NS, 'c'))) {
        const vt = TaiLieuXlsx.TachThamChieu(c.getAttribute('r')) || [soHang, cotTiep];
        cotTiep = vt[1] + 1;
        const loai = c.getAttribute('t') || 'n';
        const vEl = c.getElementsByTagNameNS(TaiLieuXlsx.NS, 'v')[0];
        const v = vEl ? vEl.textContent : null;
        let gt = '';
        if (loai === 's' && v !== null) gt = chuoiChung[Number(v)] ?? '';
        else if (loai === 'inlineStr') gt = Array.from(c.getElementsByTagNameNS(TaiLieuXlsx.NS, 't')).map((t) => t.textContent).join('');
        else if (loai === 'b' && v !== null) gt = v === '1' ? 'True' : 'False';
        else if (loai === 'str' || loai === 'e') gt = v ?? '';
        else if (v !== null && v !== '') gt = TaiLieuXlsx.ChuSo(v);
        o.set(`${vt[0]}:${vt[1]}`, gt);
        if (v !== null || loai === 'inlineStr') {
          maxHang = Math.max(maxHang, vt[0]);
          maxCot = Math.max(maxCot, vt[1]);
        }
      }
    }
    const hang = [];
    for (let h = 1; h <= maxHang; h += 1) {
      const dong = [];
      for (let c = 1; c <= maxCot; c += 1) dong.push(o.get(`${h}:${c}`) ?? '');
      hang.push(dong);
    }
    return hang;
  }

  /** @returns {Array<{ten:string, hang:string[][]}>} */
  LayCacO() {
    return this.cacTrang;
  }
}
