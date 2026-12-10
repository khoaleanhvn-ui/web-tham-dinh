/**
 * Trợ giúp duyệt, tạo phần tử WordprocessingML trên DOM chuẩn (trình duyệt hoặc xmldom).
 * Chỉ dùng API DOM cấp 2 có ở cả hai nơi: childNodes, getElementsByTagNameNS, createElementNS.
 */
export class NutXml {
  static W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  static R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  static XML = 'http://www.w3.org/XML/1998/namespace';

  /** @returns {boolean} el là phần tử w:<ten> */
  static LaThe(el, ten) {
    return Boolean(el) && el.nodeType === 1 && el.namespaceURI === NutXml.W && el.localName === ten;
  }

  /** Con trực tiếp là phần tử (bỏ chữ, chú thích). */
  static CacCon(el) {
    const ketQua = [];
    for (let n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 1) ketQua.push(n);
    return ketQua;
  }

  /** Con trực tiếp w:<ten>. */
  static CacConTen(el, ten) {
    return NutXml.CacCon(el).filter((c) => NutXml.LaThe(c, ten));
  }

  /** Con trực tiếp w:<ten> đầu tiên hoặc null. */
  static ConDau(el, ten) {
    for (let n = el.firstChild; n; n = n.nextSibling) if (NutXml.LaThe(n, ten)) return n;
    return null;
  }

  /** Mọi hậu duệ w:<ten> theo thứ tự tài liệu. */
  static HauDue(el, ten) {
    return Array.from(el.getElementsByTagNameNS(NutXml.W, ten));
  }

  /** Giá trị thuộc tính w:<ten>. */
  static LayThuocTinh(el, ten) {
    if (!el) return null;
    const giaTri = el.getAttributeNS(NutXml.W, ten);
    return giaTri === '' && !el.hasAttributeNS(NutXml.W, ten) ? null : giaTri;
  }

  static DatThuocTinh(el, ten, giaTri) {
    el.setAttributeNS(NutXml.W, `w:${ten}`, String(giaTri));
  }

  /** Tạo phần tử w:<ten> với thuộc tính w:* cho trước. */
  static Tao(tai, ten, thuocTinh = {}) {
    const el = tai.createElementNS(NutXml.W, `w:${ten}`);
    for (const [k, v] of Object.entries(thuocTinh)) NutXml.DatThuocTinh(el, k, v);
    return el;
  }

  /** Tạo w:t giữ khoảng trắng. */
  static TaoChu(tai, chu, ten = 't') {
    const t = NutXml.Tao(tai, ten);
    t.setAttributeNS(NutXml.XML, 'xml:space', 'preserve');
    t.appendChild(tai.createTextNode(chu));
    return t;
  }

  /** Chữ của nút (textContent an toàn cho xmldom). */
  static LayChu(el) {
    return el.textContent || '';
  }

  /** Chép sâu. */
  static ChepSau(el) {
    return el.cloneNode(true);
  }

  /** Chèn `moi` ngay sau `cu`. */
  static ChenSau(cu, moi) {
    const cha = cu.parentNode;
    if (cu.nextSibling) cha.insertBefore(moi, cu.nextSibling);
    else cha.appendChild(moi);
  }

  /** Tổ tiên gần nhất là w:<ten> (không tính chính nó), dừng ở `dung` nếu có. */
  static ToTien(el, ten, dung = null) {
    for (let n = el.parentNode; n && n !== dung; n = n.parentNode) if (NutXml.LaThe(n, ten)) return n;
    return null;
  }
}
