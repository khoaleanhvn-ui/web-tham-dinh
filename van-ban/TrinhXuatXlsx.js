import { TrinhZip } from '../cong/TrinhZip.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';

/**
 * Xuất Bảng tổng hợp số liệu ra .xlsx (chuỗi nội tuyến, không công thức).
 */
export class TrinhXuatXlsx {
  static KHAI_BAO = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n';

  static TIEU_DE = ['STT', 'Mã', 'Chỉ tiêu', 'Đơn vị', 'Trong kỳ', 'Lũy kế', 'Cách tính, đối chiếu', 'Mức tin cậy', 'Lưu ý'];

  static Thoat(s) {
    return String(s ?? '')
      .replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/gu, '');
  }

  static TenCot(k) {
    let s = '';
    let n = k + 1;
    while (n > 0) {
      const du = (n - 1) % 26;
      s = String.fromCharCode(65 + du) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  /**
   * @param {{ky_bao_cao?:string, luy_ke_tu?:string, nguon?:string, chi_tieu:object[]}} ketQuaTongHop khối `tong_hop_so_lieu`
   * @returns {Promise<Uint8Array>}
   * @throws {LoiUngDung} E_XUAT_TEP
   */
  static async Tao(ketQuaTongHop) {
    try {
      const T = TrinhXuatXlsx;
      const hang = [
        [`BẢNG TỔNG HỢP SỐ LIỆU – KỲ ${ketQuaTongHop.ky_bao_cao || ''}`],
        [`Lũy kế tính từ: ${ketQuaTongHop.luy_ke_tu || ''}`],
        [`Nguồn: ${ketQuaTongHop.nguon || ''}`],
        [],
        T.TIEU_DE,
      ];
      (ketQuaTongHop.chi_tieu || []).forEach((t, k) => {
        hang.push([String(k + 1), t.ma || '', t.ten || '', t.don_vi || '', t.ky_nay || '', t.luy_ke || '', t.cach_tinh || '', t.muc || '', t.canh_bao || '']);
      });
      const dongXml = hang.map((dong, h) => `<row r="${h + 1}">${dong.map((gt, c) => {
        const kieu = h === 4 ? ' s="1"' : '';
        return `<c r="${T.TenCot(c)}${h + 1}" t="inlineStr"${kieu}><is><t xml:space="preserve">${T.Thoat(gt)}</t></is></c>`;
      }).join('')}</row>`).join('');
      const doRong = [6, 8, 36, 12, 12, 12, 48, 14, 40];
      const cot = doRong.map((w, k) => `<col min="${k + 1}" max="${k + 1}" width="${w}" customWidth="1"/>`).join('');
      const zip = TrinhZip.TaoMoi();
      const K = T.KHAI_BAO;
      zip.file('[Content_Types].xml', `${K}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
      zip.file('_rels/.rels', `${K}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
      zip.file('xl/workbook.xml', `${K}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Tổng hợp" sheetId="1" r:id="rId1"/></sheets></workbook>`);
      zip.file('xl/_rels/workbook.xml.rels', `${K}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
      zip.file('xl/styles.xml', `${K}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="12"/><name val="Times New Roman"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"><alignment wrapText="1" vertical="top"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"><alignment wrapText="1" horizontal="center" vertical="center"/></xf></cellXfs></styleSheet>`);
      zip.file('xl/worksheets/sheet1.xml', `${K}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${cot}</cols><sheetData>${dongXml}</sheetData></worksheet>`);
      return await TrinhZip.XuatNhiPhan(zip);
    } catch (loi) {
      throw new LoiUngDung('E_XUAT_TEP', 'Chưa tạo được tệp Excel tổng hợp số liệu.', { loai: loi && loi.name ? loi.name : 'Loi' });
    }
  }
}
