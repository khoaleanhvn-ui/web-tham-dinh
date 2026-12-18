/** Thông số thể thức theo Nghị định 30/2020/NĐ-CP: ngày tháng, ký hiệu, lề, khung tệp trống. */
export class DinhDangND30 {
  /** Lề phiếu trình (mm): trên, dưới, trái, phải. */
  static LE_MM = Object.freeze({ tren: 20, duoi: 20, trai: 30, phai: 15 });

  /** Lề chuẩn khi tự căn chỉnh dự thảo (mm) – trong khoảng Phụ lục I NĐ 30, theo yêu cầu đơn vị (QĐ-49). */
  static LE_VAN_BAN_MM = Object.freeze({ tren: 20, duoi: 20, trai: 30, phai: 20 });

  /** Khổ A4 210×297 mm (twip). */
  static KHO_A4_TWIP = Object.freeze({ rong: 11906, cao: 16838 });

  /** Lùi đầu dòng khi căn chỉnh: 1 cm (NĐ 30: từ 1 cm đến 1,27 cm). */
  static THUT_DONG_DAU_TWIP = 567;

  /** Khoảng cách giữa các đoạn tối thiểu 6 pt (twip). */
  static CACH_DOAN_TOI_THIEU_TWIP = 120;

  /** @returns {{tren:number, duoi:number, trai:number, phai:number}} */
  static LayThongSoLe() {
    return { ...DinhDangND30.LE_MM };
  }

  /**
   * Dòng địa danh, ngày tháng: ngày < 10 và tháng 1, 2 thêm số 0.
   * @param {string} diaDanh
   * @param {string} giaTri "auto" | "trong" | "05/3/2026"
   * @param {Date} homNay
   */
  static DinhDangNgay(diaDanh, giaTri, homNay) {
    if (giaTri === 'trong') return `${diaDanh}, ngày      tháng      năm ${homNay.getFullYear()}`;
    let d;
    let m;
    let y;
    if (giaTri && giaTri !== 'auto') {
      [d, m, y] = giaTri.split('/').map((x) => Number.parseInt(x, 10));
    } else {
      d = homNay.getDate();
      m = homNay.getMonth() + 1;
      y = homNay.getFullYear();
    }
    const thang = m < 3 ? String(m).padStart(2, '0') : String(m);
    return `${diaDanh}, ngày ${String(d).padStart(2, '0')} tháng ${thang} năm ${y}`;
  }

  /** Ký hiệu phiếu trình: "PTr-VHXH". */
  static TaoKyHieu(kyHieuPhieuTrinh, vietTatDonVi) {
    return `${kyHieuPhieuTrinh}-${vietTatDonVi}`;
  }

  /** mm → twip. */
  static Twip(mm) {
    return Math.round((mm * 1440) / 25.4);
  }

  /**
   * Các phần XML của một tệp .docx trống khổ A4, phông Times New Roman, có đầu trang số trang
   * (trang đầu khác) – thay cho mẫu mặc định của python-docx.
   * @param {number} coChu cỡ chữ nội dung
   * @returns {Record<string,string>}
   */
  static KhungTepTrong(coChu = 14) {
    const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const le = DinhDangND30.LE_MM;
    const DoiTwip = (mm) => DinhDangND30.Twip(mm);
    const khaiBao = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n';
    const phong = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/>';
    return {
      '[Content_Types].xml': `${khaiBao}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`,
      '_rels/.rels': `${khaiBao}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`,
      'docProps/core.xml': `${khaiBao}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Phiếu trình kết quả rà soát</dc:title><dc:creator>Trợ lý rà soát</dc:creator></cp:coreProperties>`,
      'docProps/app.xml': `${khaiBao}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Tro ly tham dinh du thao</Application></Properties>`,
      'word/_rels/document.xml.rels': `${khaiBao}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>`,
      'word/styles.xml': `${khaiBao}<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr>${phong}<w:sz w:val="${coChu * 2}"/><w:szCs w:val="${coChu * 2}"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:rPr>${phong}<w:sz w:val="${coChu * 2}"/><w:szCs w:val="${coChu * 2}"/></w:rPr></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style><w:style w:type="paragraph" w:styleId="Header"><w:name w:val="header"/><w:basedOn w:val="Normal"/></w:style></w:styles>`,
      'word/settings.xml': `${khaiBao}<w:settings xmlns:w="${W}"><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`,
      'word/header1.xml': `${khaiBao}<w:hdr xmlns:w="${W}" xmlns:r="${R}"><w:p><w:pPr><w:pStyle w:val="Header"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr>${phong}<w:sz w:val="26"/></w:rPr><w:fldChar w:fldCharType="begin"/><w:instrText xml:space="preserve"> PAGE </w:instrText><w:fldChar w:fldCharType="end"/></w:r></w:p></w:hdr>`,
      'word/document.xml': `${khaiBao}<w:document xmlns:w="${W}" xmlns:r="${R}"><w:body><w:sectPr><w:headerReference w:type="default" r:id="rId3"/><w:pgSz w:w="${DoiTwip(210)}" w:h="${DoiTwip(297)}"/><w:pgMar w:top="${DoiTwip(le.tren)}" w:right="${DoiTwip(le.phai)}" w:bottom="${DoiTwip(le.duoi)}" w:left="${DoiTwip(le.trai)}" w:header="720" w:footer="720" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>`,
    };
  }
}
