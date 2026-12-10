import { TrinhZip } from '../cong/TrinhZip.js';
import { TrinhXml } from '../cong/TrinhXml.js';
import { TrinhDocTep } from '../cong/TrinhDocTep.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { NutXml } from './NutXml.js';
import { DoanVanBan } from './DoanVanBan.js';

/**
 * Tài liệu .docx: mở, đánh số đoạn sao y Python (QĐ-19), đọc đầu/chân trang, thông số trang, ghi lại.
 */
export class TaiLieuDocx {
  static PHAN_CHINH = 'word/document.xml';

  constructor(zip, tai) {
    this.zip = zip;
    this.tai = tai;
    this.cacPhanDaSua = new Map([[TaiLieuDocx.PHAN_CHINH, tai]]);
    this.cacPhanXml = new Map();
    this.boNhoDoan = null;
  }

  /**
   * @param {Uint8Array|ArrayBuffer} nhiPhan
   * @returns {Promise<TaiLieuDocx>}
   * @throws {LoiUngDung} E_DINH_DANG_TEP, E_TEP_QUA_LON
   */
  static async Mo(nhiPhan) {
    const bytes = nhiPhan instanceof Uint8Array ? nhiPhan : new Uint8Array(nhiPhan);
    if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
      throw new LoiUngDung('E_DINH_DANG_TEP', 'Đây là tệp PDF. Tệp PDF không theo dõi thay đổi được – hãy dùng bản .docx.', { loai: 'pdf' });
    }
    if (bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
      throw new LoiUngDung('E_DINH_DANG_TEP', 'Đây là tệp .doc cũ. Mở trong Word, chọn Lưu thành → Tài liệu Word (.docx) rồi chọn lại.', { loai: 'doc' });
    }
    let zip;
    try {
      zip = await TrinhZip.Mo(bytes);
    } catch {
      throw new LoiUngDung('E_DINH_DANG_TEP', 'Tệp không phải .docx hoặc đã hỏng.');
    }
    TrinhDocTep.KiemTraGioiHan(zip);
    const tep = zip.file(TaiLieuDocx.PHAN_CHINH);
    if (!tep) throw new LoiUngDung('E_DINH_DANG_TEP', 'Tệp không phải văn bản Word (.docx).');
    const tai = TaiLieuDocx.PhanTichXml(await tep.async('string'));
    const taiLieu = new TaiLieuDocx(zip, tai);
    if (!taiLieu.LayThan()) throw new LoiUngDung('E_DINH_DANG_TEP', 'Tệp Word không có phần thân.');
    return taiLieu;
  }

  static PhanTichXml(chuoi) {
    try {
      return TrinhXml.PhanTich(chuoi);
    } catch (loi) {
      if (loi.maLoi === 'DOCTYPE') throw new LoiUngDung('E_DINH_DANG_TEP', 'Tệp chứa khai báo không an toàn (DOCTYPE) nên không mở.', { loai: 'doctype' });
      throw new LoiUngDung('E_DINH_DANG_TEP', 'Tệp Word đã hỏng.');
    }
  }

  /** @returns {Element} w:body */
  LayThan() {
    return NutXml.ConDau(this.tai.documentElement, 'body');
  }

  /** Báo đã sửa DOM: xoá bộ nhớ đánh số. */
  DanhDauDaSua() {
    this.boNhoDoan = null;
  }

  /** @returns {DoanVanBan[]} mọi w:p trong thân theo thứ tự tài liệu */
  LayDanhSachDoan() {
    if (!this.boNhoDoan) {
      const than = this.LayThan();
      const cacBang = NutXml.HauDue(than, 'tbl');
      this.boNhoDoan = NutXml.HauDue(than, 'p').map((p, i) => new DoanVanBan(p, i, cacBang));
    }
    return this.boNhoDoan;
  }

  /** @param {number} chiSo @returns {DoanVanBan|null} */
  LayDoan(chiSo) {
    return this.LayDanhSachDoan()[chiSo] || null;
  }

  /** @returns {Array<{doan:number, bang:number[]|null, text:string}>} như trich_van_ban.py --json */
  TrichVanBan() {
    return this.LayDanhSachDoan().map((d) => ({ doan: d.chiSo, bang: d.LayViTriBang(), text: d.LayChu() }));
  }

  /** @returns {Element[]} mọi w:tbl của thân (kể cả bảng lồng) */
  LayBang() {
    return NutXml.HauDue(this.LayThan(), 'tbl');
  }

  /** Bảng cấp ngoài cùng (doc.tables của python-docx). */
  LayBangCapMot() {
    return NutXml.CacConTen(this.LayThan(), 'tbl');
  }

  /** Đọc một phần XML khác (đã phân tích, có bộ nhớ). */
  async LayPhanXml(duongDan) {
    if (this.cacPhanDaSua.has(duongDan)) return this.cacPhanDaSua.get(duongDan);
    if (this.cacPhanXml.has(duongDan)) return this.cacPhanXml.get(duongDan);
    const tep = this.zip.file(duongDan);
    const tai = tep ? TaiLieuDocx.PhanTichXml(await tep.async('string')) : null;
    this.cacPhanXml.set(duongDan, tai);
    return tai;
  }

  /** Đánh dấu phần XML đã sửa để ghi lại khi xuất. */
  DatPhanXml(duongDan, tai) {
    this.cacPhanDaSua.set(duongDan, tai);
    this.cacPhanXml.delete(duongDan);
  }

  /** @returns {Promise<Array<{loai:'dau'|'chan', duongDan:string, chu:string}>>} */
  async LayDauChanTrang() {
    const ketQua = [];
    const quanHe = await this.LayPhanXml('word/_rels/document.xml.rels');
    if (!quanHe) return ketQua;
    for (const qh of Array.from(quanHe.getElementsByTagName('Relationship'))) {
      const kieu = qh.getAttribute('Type') || '';
      const loai = kieu.endsWith('/header') ? 'dau' : kieu.endsWith('/footer') ? 'chan' : null;
      if (!loai) continue;
      const dich = (qh.getAttribute('Target') || '').replace(/^\/?(word\/)?/u, '');
      const duongDan = `word/${dich}`;
      const tai = await this.LayPhanXml(duongDan);
      if (!tai) continue;
      const chu = NutXml.HauDue(tai.documentElement, 'p').map((p) => DoanVanBan.ChuCuaDoan(p)).join('\n');
      ketQua.push({ loai, duongDan, chu });
    }
    return ketQua;
  }

  /** sectPr đầu tiên (như doc.sections[0] của python-docx). */
  LaySectPrDau() {
    const than = this.LayThan();
    for (const p of NutXml.CacConTen(than, 'p')) {
      const pPr = NutXml.ConDau(p, 'pPr');
      const sect = pPr && NutXml.ConDau(pPr, 'sectPr');
      if (sect) return sect;
    }
    return NutXml.ConDau(than, 'sectPr');
  }

  /**
   * Thông số trang của phần đầu, đơn vị EMU như python-docx (twip × 635).
   * @returns {{rong:number|null, cao:number|null, tren:number|null, duoi:number|null, trai:number|null, phai:number|null}}
   */
  LayThongSoTrang() {
    const sect = this.LaySectPrDau();
    const pgSz = sect && NutXml.ConDau(sect, 'pgSz');
    const pgMar = sect && NutXml.ConDau(sect, 'pgMar');
    const Doc = (el, ten) => {
      const giaTri = NutXml.LayThuocTinh(el, ten);
      return giaTri === null || giaTri === '' ? null : Math.round(Number(giaTri)) * 635;
    };
    return {
      rong: Doc(pgSz, 'w'), cao: Doc(pgSz, 'h'),
      tren: Doc(pgMar, 'top'), duoi: Doc(pgMar, 'bottom'), trai: Doc(pgMar, 'left'), phai: Doc(pgMar, 'right'),
    };
  }

  /** @returns {Promise<Uint8Array>} */
  async XuatNhiPhan() {
    for (const [duongDan, tai] of this.cacPhanDaSua) this.zip.file(duongDan, TrinhXml.TuanTuHoa(tai));
    return TrinhZip.XuatNhiPhan(this.zip);
  }
}
