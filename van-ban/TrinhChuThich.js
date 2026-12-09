import { NutXml } from './NutXml.js';
import { TrinhXml } from '../cong/TrinhXml.js';
import { TrinhSuaDoiTheoDoi } from './TrinhSuaDoiTheoDoi.js';

/**
 * Chú thích "ĐỀ XUẤT" (comment Word) gắn đúng chỗ neo, không đổi chữ (bước 1 của ap_dung_sua_doi.py).
 */
export class TrinhChuThich {
  static DUONG_DAN = 'word/comments.xml';

  static KIEU_QUAN_HE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments';

  static KIEU_NOI_DUNG = 'application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml';

  /** @param {{tacGia:string, ngay:string, viTat?:string}} tuyChon */
  constructor({ tacGia, ngay, viTat = 'CL' }) {
    this.tacGia = tacGia;
    this.ngay = ngay;
    this.viTat = viTat;
  }

  /** Mở (hoặc tạo) phần comments.xml, quan hệ và kiểu nội dung. */
  async LayPhanChuThich(taiLieu) {
    let tai = await taiLieu.LayPhanXml(TrinhChuThich.DUONG_DAN);
    if (tai) return tai;
    tai = TrinhXml.PhanTich(`<w:comments xmlns:w="${NutXml.W}" xmlns:r="${NutXml.R}"/>`);
    taiLieu.DatPhanXml(TrinhChuThich.DUONG_DAN, tai);
    const quanHe = await taiLieu.LayPhanXml('word/_rels/document.xml.rels');
    const goc = quanHe.documentElement;
    const cacMa = new Set(Array.from(goc.getElementsByTagName('Relationship')).map((x) => x.getAttribute('Id')));
    let so = 1;
    while (cacMa.has(`rId${so}`)) so += 1;
    const qh = quanHe.createElementNS(goc.namespaceURI, 'Relationship');
    qh.setAttribute('Id', `rId${so}`);
    qh.setAttribute('Type', TrinhChuThich.KIEU_QUAN_HE);
    qh.setAttribute('Target', 'comments.xml');
    goc.appendChild(qh);
    taiLieu.DatPhanXml('word/_rels/document.xml.rels', quanHe);
    const kieu = await taiLieu.LayPhanXml('[Content_Types].xml');
    const gocKieu = kieu.documentElement;
    const daCo = Array.from(gocKieu.getElementsByTagName('Override')).some((x) => x.getAttribute('PartName') === '/word/comments.xml');
    if (!daCo) {
      const o = kieu.createElementNS(gocKieu.namespaceURI, 'Override');
      o.setAttribute('PartName', '/word/comments.xml');
      o.setAttribute('ContentType', TrinhChuThich.KIEU_NOI_DUNG);
      gocKieu.appendChild(o);
      taiLieu.DatPhanXml('[Content_Types].xml', kieu);
    }
    return tai;
  }

  /** Nội dung chú thích (các dòng) của một đề xuất. */
  static NoiDung(d) {
    const tieuDe = `ĐỀ XUẤT ${d.id || ''} – ${d.nhom || ''} – ${d.muc_do || ''}`.replace(/^[ –]+|[ –]+$/gu, '');
    return [
      tieuDe,
      d.van_de || '',
      d.de_xuat ? `Đề xuất sửa: ${d.de_xuat}` : '',
      d.can_cu ? `Căn cứ: ${d.can_cu}` : '',
      d.nguon ? `Nguồn: ${d.nguon}` : '',
    ].filter(Boolean);
  }

  /**
   * Gắn chú thích cho mọi đề xuất có `doan`.
   * @param {import('./TaiLieuDocx.js').TaiLieuDocx} taiLieu
   * @param {object[]} dsDeXuat
   * @param {{goc:string[], moTa:Map<string,string>, loi:string[]}} nhatKy
   * @returns {Promise<{soChuThich:number, cacMaLoi:Array<{id:string, ma:string}>}>}
   */
  async GanChuThich(taiLieu, dsDeXuat, nhatKy) {
    const cacDoan = taiLieu.LayDanhSachDoan();
    const { goc, moTa, loi } = nhatKy;
    const cacMaLoi = [];
    let soChuThich = 0;
    let phan = null;
    let maTiep = 0;
    for (const d of dsDeXuat) {
      const i = d.doan;
      if (i === null || i === undefined) continue;
      if (!(i >= 0 && i < cacDoan.length)) {
        loi.push(`${d.id}: đoạn ${i} không tồn tại`);
        cacMaLoi.push({ id: d.id, ma: 'E_KHONG_TIM_THAY_NEO' });
        continue;
      }
      const doan = cacDoan[i];
      const text = goc[i];
      moTa.set(`d:${d.id}`, TrinhSuaDoiTheoDoi.MoTaViTri(doan, text));
      const neo = d.neo || '';
      let dau = 0;
      let cuoi = text.length;
      if (neo) {
        const s = TrinhSuaDoiTheoDoi.Tim(text, neo, Number.parseInt(d.lan ?? 1, 10), d.vi_tri ?? null);
        if (s === null) {
          loi.push(`${d.id}: không thấy neo “${neo}” ở đoạn ${i} → gắn vào cả đoạn`);
          cacMaLoi.push({ id: d.id, ma: 'E_KHONG_TIM_THAY_NEO' });
        } else {
          dau = s;
          cuoi = s + neo.length;
        }
      }
      let cacRun = TrinhSuaDoiTheoDoi.CoLap(doan.p, dau, cuoi);
      if (!cacRun.length && !text.trim()) {
        const r0 = NutXml.Tao(doan.p.ownerDocument, 'r');
        doan.p.appendChild(r0);
        cacRun = [r0];
      }
      if (!cacRun.length) {
        loi.push(`${d.id}: đoạn ${i} rỗng, không gắn được chú thích`);
        continue;
      }
      if (!phan) {
        phan = await this.LayPhanChuThich(taiLieu);
        for (const c of NutXml.CacConTen(phan.documentElement, 'comment')) {
          maTiep = Math.max(maTiep, Number(NutXml.LayThuocTinh(c, 'id')) + 1 || 0);
        }
      }
      const ma = String(maTiep);
      maTiep += 1;
      this.ThemChuThich(phan, ma, TrinhChuThich.NoiDung(d));
      const tai = doan.p.ownerDocument;
      const dauRun = cacRun[0];
      const cuoiRun = cacRun[cacRun.length - 1];
      dauRun.parentNode.insertBefore(NutXml.Tao(tai, 'commentRangeStart', { id: ma }), dauRun);
      const ketThuc = NutXml.Tao(tai, 'commentRangeEnd', { id: ma });
      NutXml.ChenSau(cuoiRun, ketThuc);
      const rThamChieu = NutXml.Tao(tai, 'r');
      const rPr = NutXml.Tao(tai, 'rPr');
      rPr.appendChild(NutXml.Tao(tai, 'rStyle', { val: 'CommentReference' }));
      rThamChieu.appendChild(rPr);
      rThamChieu.appendChild(NutXml.Tao(tai, 'commentReference', { id: ma }));
      NutXml.ChenSau(ketThuc, rThamChieu);
      soChuThich += 1;
    }
    taiLieu.DanhDauDaSua();
    return { soChuThich, cacMaLoi };
  }

  /** Thêm w:comment vào comments.xml, mỗi dòng một đoạn. */
  ThemChuThich(phan, ma, cacDong) {
    const goc = phan.documentElement;
    const c = NutXml.Tao(phan, 'comment', { id: ma, author: this.tacGia, initials: this.viTat, date: this.ngay });
    cacDong.forEach((dong, k) => {
      const p = NutXml.Tao(phan, 'p');
      const pPr = NutXml.Tao(phan, 'pPr');
      pPr.appendChild(NutXml.Tao(phan, 'pStyle', { val: 'CommentText' }));
      p.appendChild(pPr);
      if (k === 0) {
        const rRef = NutXml.Tao(phan, 'r');
        const rPr = NutXml.Tao(phan, 'rPr');
        rPr.appendChild(NutXml.Tao(phan, 'rStyle', { val: 'CommentReference' }));
        rRef.appendChild(rPr);
        rRef.appendChild(NutXml.Tao(phan, 'annotationRef'));
        p.appendChild(rRef);
      }
      const r = NutXml.Tao(phan, 'r');
      r.appendChild(NutXml.TaoChu(phan, dong));
      p.appendChild(r);
      c.appendChild(p);
    });
    goc.appendChild(c);
  }
}
