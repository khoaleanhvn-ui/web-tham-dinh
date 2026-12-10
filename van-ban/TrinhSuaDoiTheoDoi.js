import { NutXml } from './NutXml.js';
import { DoanVanBan } from './DoanVanBan.js';

/**
 * Sửa có theo dõi (Track Changes) + tô vàng, sao y `ap_dung_sua_doi.py`:
 * vị trí tính trên văn bản GỐC, áp dụng từ phải sang trái trong mỗi đoạn, bỏ mục chồng lấn.
 */
export class TrinhSuaDoiTheoDoi {
  /** Thứ tự phần tử đứng trước w:highlight trong w:rPr. */
  static TRUOC_HIGHLIGHT = new Set(['rStyle', 'rFonts', 'b', 'bCs', 'i', 'iCs', 'caps', 'smallCaps', 'strike', 'dstrike',
    'outline', 'shadow', 'emboss', 'imprint', 'noProof', 'snapToGrid', 'vanish', 'webHidden',
    'color', 'spacing', 'w', 'kern', 'position', 'sz', 'szCs']);

  /**
   * @param {{tacGia:string, ngay:string}} tuyChon ngày dạng 2026-12-09T10:00:00Z
   */
  constructor({ tacGia, ngay }) {
    this.tacGia = tacGia;
    this.ngay = ngay;
    this.soId = null;
  }

  /** Mã w:id mới: lớn nhất trong tài liệu + 1000, tăng dần (IdSinh). */
  SinhId(tai) {
    if (this.soId === null) {
      let lonNhat = 0;
      const tatCa = tai.getElementsByTagName('*');
      for (let k = 0; k < tatCa.length; k += 1) {
        const v = tatCa[k].getAttributeNS(NutXml.W, 'id');
        if (v && /^-?\d+$/u.test(v)) lonNhat = Math.max(lonNhat, Number(v));
      }
      this.soId = lonNhat + 1000;
    }
    this.soId += 1;
    return String(this.soId);
  }

  /** Tô vàng run (to_vang). */
  static ToVang(r) {
    const tai = r.ownerDocument;
    let rPr = NutXml.ConDau(r, 'rPr');
    if (!rPr) {
      rPr = NutXml.Tao(tai, 'rPr');
      r.insertBefore(rPr, r.firstChild);
    }
    for (const h of NutXml.CacConTen(rPr, 'highlight')) rPr.removeChild(h);
    const hl = NutXml.Tao(tai, 'highlight', { val: 'yellow' });
    const cacCon = NutXml.CacCon(rPr);
    let viTri = 0;
    cacCon.forEach((c, k) => {
      if (c.namespaceURI === NutXml.W && TrinhSuaDoiTheoDoi.TRUOC_HIGHLIGHT.has(c.localName)) viTri = k + 1;
    });
    if (viTri < cacCon.length) rPr.insertBefore(hl, cacCon[viTri]);
    else rPr.appendChild(hl);
  }

  /** Tạo run mới từ rPr mẫu và dãy nguyên tố (_tao_run). */
  static TaoRun(tai, rPr, nguyenTo) {
    const r = NutXml.Tao(tai, 'r');
    if (rPr) r.appendChild(rPr.cloneNode(true));
    let dem = '';
    const Xa = () => {
      if (dem) { r.appendChild(NutXml.TaoChu(tai, dem)); dem = ''; }
    };
    for (const a of nguyenTo) {
      if (a.loai === 't') { dem += a.chu; continue; }
      Xa();
      if (a.loai === 'tab' || a.loai === 'br') r.appendChild(a.nut ? a.nut.cloneNode(true) : NutXml.Tao(tai, a.loai));
      else r.appendChild(a.nut);
    }
    Xa();
    return r;
  }

  /** Tách run tại ký tự thứ k → [trái, phải] (tach_run). */
  static TachRun(r, k) {
    const nguyenTo = DoanVanBan.NguyenToRun(r);
    let dem = 0;
    let viTri = nguyenTo.length;
    for (let j = 0; j < nguyenTo.length; j += 1) {
      if (dem === k) { viTri = j; break; }
      if (nguyenTo[j].loai !== 'khac') dem += 1;
    }
    const tai = r.ownerDocument;
    const rPr = NutXml.ConDau(r, 'rPr');
    // nguyên tố 't' trong cùng một w:t: chỉ cần chữ; nút 'khac' được chuyển sang run mới
    const ChuanHoa = (ds) => ds.map((a) => (a.loai === 't' ? { loai: 't', chu: a.chu } : a));
    const r1 = TrinhSuaDoiTheoDoi.TaoRun(tai, rPr, ChuanHoa(nguyenTo.slice(0, viTri)));
    const r2 = TrinhSuaDoiTheoDoi.TaoRun(tai, rPr, ChuanHoa(nguyenTo.slice(viTri)));
    const cha = r.parentNode;
    cha.insertBefore(r1, r);
    cha.insertBefore(r2, r);
    cha.removeChild(r);
    return [r1, r2];
  }

  /** [[run, đầu, cuối]] theo chữ hiển thị của đoạn (_bang_offset). */
  static BangViTri(p) {
    const ra = [];
    let lech = 0;
    for (const r of DoanVanBan.CacRunHien(p)) {
      const n = DoanVanBan.ChuCuaRun(r).length;
      ra.push([r, lech, lech + n]);
      lech += n;
    }
    return ra;
  }

  static CatTai(p, viTri) {
    for (const [r, a, b] of TrinhSuaDoiTheoDoi.BangViTri(p)) {
      if (a < viTri && viTri < b) { TrinhSuaDoiTheoDoi.TachRun(r, viTri - a); return; }
    }
  }

  /** Cô lập các run phủ đúng [đầu, cuối) (co_lap). */
  static CoLap(p, dau, cuoi) {
    TrinhSuaDoiTheoDoi.CatTai(p, dau);
    TrinhSuaDoiTheoDoi.CatTai(p, cuoi);
    return TrinhSuaDoiTheoDoi.BangViTri(p).filter(([, a, b]) => a >= dau && b <= cuoi && b > a).map(([r]) => r);
  }

  /** Phần tử anh em đứng trước (bỏ nút chữ). */
  static AnhTruoc(el) {
    let n = el.previousSibling;
    while (n && n.nodeType !== 1) n = n.previousSibling;
    return n;
  }

  /** Đổi tên thẻ (w:t → w:delText…) giữ thuộc tính và con. */
  static DoiTenThe(el, tenMoi) {
    const moi = NutXml.Tao(el.ownerDocument, tenMoi);
    for (const tt of Array.from(el.attributes)) moi.setAttributeNS(tt.namespaceURI, tt.name, tt.value);
    while (el.firstChild) moi.appendChild(el.firstChild);
    el.parentNode.replaceChild(moi, el);
    return moi;
  }

  TaoTheoDoi(tai, loai) {
    return NutXml.Tao(tai, loai, { id: this.SinhId(tai), author: this.tacGia, date: this.ngay });
  }

  /**
   * Thay [đầu, cuối) bằng `moi` có theo dõi (thay_the).
   * @returns {boolean}
   */
  ThayThe(p, dau, cuoi, moi) {
    const tai = p.ownerDocument;
    const cacRun = TrinhSuaDoiTheoDoi.CoLap(p, dau, cuoi);
    const ChuThanhNguyenTo = (s) => [...s].map((c) => ({ loai: 't', chu: c }));
    if (dau === cuoi) {
      const bang = TrinhSuaDoiTheoDoi.BangViTri(p);
      const truoc = (bang.find(([, a, b]) => a === dau && b > a) || [null])[0];
      let sau = null;
      for (const [r, a, b] of bang) if (b === dau && b > a) sau = r;
      const mau = truoc || sau;
      const ins = this.TaoTheoDoi(tai, 'ins');
      const nr = TrinhSuaDoiTheoDoi.TaoRun(tai, mau ? NutXml.ConDau(mau, 'rPr') : null, ChuThanhNguyenTo(moi));
      TrinhSuaDoiTheoDoi.ToVang(nr);
      ins.appendChild(nr);
      if (sau) NutXml.ChenSau(sau, ins);
      else if (truoc) truoc.parentNode.insertBefore(ins, truoc);
      else p.appendChild(ins);
      return true;
    }
    if (!cacRun.length) return false;
    const rPrMau = NutXml.ConDau(cacRun[0], 'rPr');
    const nhom = [];
    let hienTai = [cacRun[0]];
    for (const r of cacRun.slice(1)) {
      const truoc = hienTai[hienTai.length - 1];
      if (r.parentNode === truoc.parentNode && TrinhSuaDoiTheoDoi.AnhTruoc(r) === truoc) hienTai.push(r);
      else { nhom.push(hienTai); hienTai = [r]; }
    }
    nhom.push(hienTai);
    let cuoiCung = null;
    for (const g of nhom) {
      const del = this.TaoTheoDoi(tai, 'del');
      g[0].parentNode.insertBefore(del, g[0]);
      for (const r of g) {
        del.appendChild(r);
        for (const t of NutXml.CacConTen(r, 't')) TrinhSuaDoiTheoDoi.DoiTenThe(t, 'delText');
        for (const t of NutXml.CacConTen(r, 'instrText')) TrinhSuaDoiTheoDoi.DoiTenThe(t, 'delInstrText');
        TrinhSuaDoiTheoDoi.ToVang(r);
      }
      cuoiCung = del;
    }
    if (moi) {
      const ins = this.TaoTheoDoi(tai, 'ins');
      const nr = TrinhSuaDoiTheoDoi.TaoRun(tai, rPrMau, ChuThanhNguyenTo(moi));
      TrinhSuaDoiTheoDoi.ToVang(nr);
      ins.appendChild(nr);
      NutXml.ChenSau(cuoiCung, ins);
    }
    return true;
  }

  /**
   * Vị trí của `cu` trong chữ đoạn: đúng vi_tri, hoặc lần xuất hiện gần nhất, hoặc lần thứ `lan` (tim).
   * @returns {number|null}
   */
  static Tim(text, cu, lan = 1, viTri = null) {
    if (viTri !== null && viTri !== undefined && text.slice(viTri, viTri + cu.length) === cu) return viTri;
    const ds = [];
    if (cu) {
      let k = text.indexOf(cu);
      while (k >= 0) { ds.push(k); k = text.indexOf(cu, k + cu.length); }
    }
    if (viTri !== null && viTri !== undefined) {
      if (!ds.length) return null;
      return ds.reduce((tot, x) => (Math.abs(x - viTri) < Math.abs(tot - viTri) ? x : tot), ds[0]);
    }
    return ds.length >= lan ? ds[lan - 1] : null;
  }

  /** Mô tả vị trí dễ hiểu (mo_ta_vi_tri). */
  static MoTaViTri(doan, text) {
    const vt = doan.LayViTriBang();
    if (vt) return `Bảng ${vt[0]}, hàng ${vt[1]}, cột ${vt[2]}`;
    const dau = text.split(/\s+/u).filter(Boolean).slice(0, 8).join(' ');
    return `Đoạn ${doan.chiSo}: “${dau}…”`;
  }

  /**
   * Áp dụng danh sách sửa đổi lên tài liệu (bước 2 của main()).
   * @param {import('./TaiLieuDocx.js').TaiLieuDocx} taiLieu
   * @param {object[]} dsSuaDoi mục `sua_doi` dạng giai đoạn 1
   * @param {{goc:string[], moTa:Map<string,string>, loi:string[]}} nhatKy chữ gốc đã chụp trước khi sửa
   * @returns {{soSua:number, cacMaDaApDung:string[], cacMaLoi:Array<{id:string, ma:string}>}}
   */
  ApDung(taiLieu, dsSuaDoi, nhatKy) {
    const cacDoan = taiLieu.LayDanhSachDoan();
    const { goc, moTa, loi } = nhatKy;
    const theoDoan = new Map();
    const cacMaLoi = [];
    for (const s of dsSuaDoi) {
      const i = s.doan;
      if (i === null || i === undefined || !(i >= 0 && i < cacDoan.length)) {
        loi.push(`${s.id}: đoạn ${i} không tồn tại`);
        cacMaLoi.push({ id: s.id, ma: 'E_KHONG_TIM_THAY_NEO' });
        continue;
      }
      const text = goc[i];
      moTa.set(`s:${s.id}`, TrinhSuaDoiTheoDoi.MoTaViTri(cacDoan[i], text));
      let dau;
      let cuoi;
      if (s.chen_sau) {
        const k = TrinhSuaDoiTheoDoi.Tim(text, s.chen_sau, Number.parseInt(s.lan ?? 1, 10));
        if (k === null) { loi.push(`${s.id}: không thấy “${s.chen_sau}” ở đoạn ${i}`); cacMaLoi.push({ id: s.id, ma: 'E_KHONG_TIM_THAY_NEO' }); continue; }
        dau = k + s.chen_sau.length;
        cuoi = dau;
      } else {
        const cu = s.cu || '';
        if (!cu && !text.trim()) dau = 0;
        else dau = cu ? TrinhSuaDoiTheoDoi.Tim(text, cu, Number.parseInt(s.lan ?? 1, 10), s.vi_tri ?? null) : null;
        if (dau === null) { loi.push(`${s.id}: không thấy “${cu}” ở đoạn ${i}`); cacMaLoi.push({ id: s.id, ma: 'E_KHONG_TIM_THAY_NEO' }); continue; }
        cuoi = dau + cu.length;
      }
      if (!theoDoan.has(i)) theoDoan.set(i, []);
      theoDoan.get(i).push({ dau, cuoi, s, bo: false });
    }
    let soSua = 0;
    const cacMaDaApDung = [];
    for (const [i, ds] of theoDoan) {
      const sapXep = ds.map((x, k) => [x, k]).sort((a, b) => a[0].dau - b[0].dau || a[0].cuoi - b[0].cuoi || a[1] - b[1]).map((x) => x[0]);
      for (let k = 0; k + 1 < sapXep.length; k += 1) {
        const [x1, x2] = [sapXep[k], sapXep[k + 1]];
        if (x2.dau < x1.cuoi) {
          loi.push(`${x2.s.id} chồng lấn ${x1.s.id} ở đoạn ${i} → bỏ ${x2.s.id}`);
          x2.bo = true;
          cacMaLoi.push({ id: x2.s.id, ma: 'E_CHONG_LAN' });
        }
      }
      const tuPhai = sapXep.map((x, k) => [x, k]).sort((a, b) => b[0].dau - a[0].dau || a[1] - b[1]).map((x) => x[0]);
      for (const x of tuPhai) {
        if (x.bo) continue;
        if (this.ThayThe(cacDoan[i].p, x.dau, x.cuoi, x.s.moi || '')) {
          soSua += 1;
          cacMaDaApDung.push(x.s.id);
        } else {
          loi.push(`${x.s.id}: không áp dụng được ở đoạn ${i}`);
          cacMaLoi.push({ id: x.s.id, ma: 'E_KHONG_TIM_THAY_NEO' });
        }
      }
    }
    taiLieu.DanhDauDaSua();
    return { soSua, cacMaDaApDung, cacMaLoi };
  }
}
