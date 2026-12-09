import { QuyTacKiemTra } from './QuyTacKiemTra.js';
import { ChuyenMauPython } from './ChuyenMauPython.js';
import { NutXml } from '../../van-ban/NutXml.js';
import { DoanVanBan } from '../../van-ban/DoanVanBan.js';

/** Chỗ trống cần điền: …, xxx, [ ], ___ và ô bảng trống trong cột số (do_cho_trong). */
export class QuyTacChoTrong extends QuyTacKiemTra {
  static MAU = '…+|\\.{3,}|\\b[xX]{2,}\\b|\\[\\s*\\]|\\[cần bổ sung[^\\]]*\\]|_{3,}|\\(\\s*\\.\\.\\.\\s*\\)';

  get Ten() { return 'Chỗ trống'; }

  Kiem() {
    // Quy tắc toàn văn: dùng KiemToanVan.
  }

  /**
   * Ô theo lưới như python-docx (`Table._cells`): ô gộp ngang lặp lại, ô gộp dọc trỏ lên ô trên.
   * @param {Element} tbl
   * @returns {Element[][]} hàng → danh sách w:tc
   */
  static LuoiO(tbl) {
    const luoi = NutXml.ConDau(tbl, 'tblGrid');
    const soCot = luoi ? NutXml.CacConTen(luoi, 'gridCol').length : 0;
    const cacO = [];
    const cacHang = NutXml.CacConTen(tbl, 'tr');
    for (const tr of cacHang) {
      for (const tc of NutXml.CacConTen(tr, 'tc')) {
        const tcPr = NutXml.ConDau(tc, 'tcPr');
        const span = tcPr && NutXml.ConDau(tcPr, 'gridSpan');
        const soO = span ? Number(NutXml.LayThuocTinh(span, 'val')) || 1 : 1;
        const vMerge = tcPr && NutXml.ConDau(tcPr, 'vMerge');
        const tiepTuc = vMerge && (NutXml.LayThuocTinh(vMerge, 'val') || 'continue') === 'continue';
        for (let k = 0; k < soO; k += 1) {
          if (tiepTuc && soCot && cacO.length >= soCot) cacO.push(cacO[cacO.length - soCot]);
          else if (k > 0) cacO.push(cacO[cacO.length - 1]);
          else cacO.push(tc);
        }
      }
    }
    if (!soCot) return cacHang.map((tr) => NutXml.CacConTen(tr, 'tc'));
    const ketQua = [];
    for (let h = 0; h < cacHang.length; h += 1) ketQua.push(cacO.slice(h * soCot, (h + 1) * soCot));
    return ketQua;
  }

  /** cell.text của python-docx: chữ các đoạn con trực tiếp nối bằng xuống dòng. */
  static ChuCuaO(tc) {
    return NutXml.CacConTen(tc, 'p').map((p) => DoanVanBan.ChuCuaDoan(p)).join('\n');
  }

  /**
   * @param {import('../../van-ban/TaiLieuDocx.js').TaiLieuDocx} taiLieu
   * @param {Array<[number, string]>} doanText
   * @returns {Array<{doan:number|null, cu:string, lan:number, ngu_canh:string}>}
   */
  KiemToanVan(taiLieu, doanText) {
    const ra = [];
    for (const [i, t] of doanText) {
      const dem = new Map();
      for (const m of ChuyenMauPython.TimTatCa(QuyTacChoTrong.MAU, t)) {
        if (/v\.v|vân vân/iu.test(t.slice(Math.max(0, m.index - 6), m.index))) continue;
        dem.set(m[0], (dem.get(m[0]) || 0) + 1);
        ra.push({ doan: i, cu: m[0], lan: dem.get(m[0]), ngu_canh: t.slice(Math.max(0, m.index - 80), m.index + m[0].length + 40) });
      }
    }
    const chiSo = new Map(taiLieu.LayDanhSachDoan().map((d) => [d.p, d.chiSo]));
    const Chu = (tc) => (tc ? QuyTacChoTrong.ChuCuaO(tc).trim() : '');
    taiLieu.LayBangCapMot().forEach((tbl, viTriBang) => {
      const bi = viTriBang + 1;
      const rows = QuyTacChoTrong.LuoiO(tbl);
      for (let hi = 2; hi <= rows.length; hi += 1) {
        const row = rows[hi - 1];
        for (let ci = 2; ci <= row.length; ci += 1) {
          const cell = row[ci - 1];
          if (Chu(cell)) continue;
          const cot = rows.slice(1).filter((r) => r.length >= ci).map((r) => Chu(r[ci - 1]));
          const coSo = cot.some((c) => /^[\p{Nd}.,]+%?$/u.test(c.replaceAll(' ', '')));
          if (coSo || !cot.some(Boolean)) {
            const p = NutXml.ConDau(cell, 'p');
            ra.push({
              doan: p && chiSo.has(p) ? chiSo.get(p) : null, cu: '', lan: 1,
              ngu_canh: `Bảng ${bi}, hàng ${hi}, cột ${ci}: [${Chu(row[0])} | ${Chu(rows[0][ci - 1])}] – ô trống`,
            });
          }
        }
      }
    });
    return ra;
  }
}
