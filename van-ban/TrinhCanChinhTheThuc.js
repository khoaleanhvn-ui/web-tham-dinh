import { NutXml } from './NutXml.js';
import { DinhDangND30 } from './DinhDangND30.js';

/**
 * Tự nhận dạng và căn chỉnh thể thức theo Phụ lục I Nghị định 30/2020/NĐ-CP, không dùng AI (QĐ-49):
 * khổ A4 và lề (trên 20, dưới 20, trái 30, phải 20 mm); căn đều hai lề; lùi đầu dòng 1–1,27 cm;
 * khoảng cách giữa các đoạn tối thiểu 6 pt.
 *
 * Chỉ chạm "đoạn nội dung": nằm ngoài bảng, hộp văn bản; không căn giữa/căn phải; không phải quốc hiệu,
 * tiêu ngữ, số ký hiệu, địa danh ngày tháng, "Kính gửi", dòng in hoa (tên loại, đề mục), khối chữ ký,
 * nơi nhận. Trong bản sửa, mỗi thay đổi định dạng được ghi theo dõi (w:pPrChange, w:sectPrChange).
 */
export class TrinhCanChinhTheThuc {
  /** Các loại căn chỉnh, cũng là giá trị trường `dinhDang` của mục sửa đổi. */
  static CAC_LOAI = Object.freeze(['khoLe', 'canDeu', 'thutDauDong', 'cachDoan']);

  static TEN_LOAI = Object.freeze({
    khoLe: 'Khổ giấy, lề trang',
    canDeu: 'Căn đều hai lề',
    thutDauDong: 'Lùi đầu dòng',
    cachDoan: 'Khoảng cách giữa các đoạn',
  });

  /** Thứ tự con của w:pPr theo lược đồ WordprocessingML (Word từ chối tệp sai thứ tự). */
  static THU_TU_PPR = ['pStyle', 'keepNext', 'keepLines', 'pageBreakBefore', 'framePr', 'widowControl', 'numPr',
    'suppressLineNumbers', 'pBdr', 'shd', 'tabs', 'suppressAutoHyphens', 'kinsoku', 'wordWrap', 'overflowPunct',
    'topLinePunct', 'autoSpaceDE', 'autoSpaceDN', 'bidi', 'adjustRightInd', 'snapToGrid', 'spacing', 'ind',
    'contextualSpacing', 'mirrorIndents', 'suppressOverlap', 'jc', 'textDirection', 'textAlignment',
    'textboxTightWrap', 'outlineLvl', 'divId', 'cnfStyle', 'rPr', 'sectPr', 'pPrChange'];

  /** Thứ tự con của w:sectPr. */
  static THU_TU_SECTPR = ['headerReference', 'footerReference', 'footnotePr', 'endnotePr', 'type', 'pgSz', 'pgMar',
    'paperSrc', 'pgBorders', 'lnNumType', 'pgNumType', 'cols', 'formProt', 'vAlign', 'noEndnote', 'titlePg',
    'textDirection', 'bidi', 'rtlGutter', 'docGrid', 'printerSettings', 'sectPrChange'];

  /** Sai số chấp nhận (twip): khổ giấy 1 mm, lề 0,5 mm. */
  static SAI_SO_KHO = 57;

  static SAI_SO_LE = 28;

  /** Lùi đầu dòng hợp lệ: 1 cm (567 twip) đến 1,27 cm (720 twip), cho sai số làm tròn. */
  static THUT_TOI_THIEU = 560;

  static THUT_TOI_DA = 727;

  /** Lùi trái từ 2 cm trở lên coi là khối đặt chỗ (chữ ký, nơi nhận) – không căn chỉnh. */
  static LE_TRAI_KHOI = 1134;

  static KIEU_BO_QUA = /^(toc|title|subtitle|caption|header|footer|footnote|endnote|tableofcontents|tieude)/iu;

  static MAU_BO_QUA = [
    /^C[ỘO]NG\s+HO[ÀA]\s+X[ÃA]\s+H[ỘO]I/iu,
    /^Độc\s+lập\s*[-–]\s*Tự\s+do/iu,
    /^Số\s*:/u,
    /^V\/v\s/u,
    /^Kính\s+gửi\s*:/iu,
    /^[\p{L}\s.'-]{2,40},\s*ngày\s/u,
    /^(TM|KT|Q|TL|TUQ)\.\s/u,
  ];

  /**
   * @param {Document|null} kieu word/styles.xml đã phân tích
   */
  constructor(kieu) {
    this.kieu = new Map();
    this.kieuMacDinh = null;
    this.pPrMacDinh = null;
    if (!kieu) return;
    const goc = kieu.documentElement;
    const docDefaults = NutXml.ConDau(goc, 'docDefaults');
    const pPrDefault = docDefaults && NutXml.ConDau(docDefaults, 'pPrDefault');
    this.pPrMacDinh = pPrDefault && NutXml.ConDau(pPrDefault, 'pPr');
    for (const s of NutXml.CacConTen(goc, 'style')) {
      if (s.getAttributeNS(NutXml.W, 'type') !== 'paragraph') continue;
      const id = NutXml.LayThuocTinh(s, 'styleId');
      const ten = NutXml.ConDau(s, 'name');
      const dua = NutXml.ConDau(s, 'basedOn');
      this.kieu.set(id, {
        ten: (ten && NutXml.LayThuocTinh(ten, 'val')) || id || '',
        dua: dua && NutXml.LayThuocTinh(dua, 'val'),
        pPr: NutXml.ConDau(s, 'pPr'),
      });
      if (NutXml.LayThuocTinh(s, 'default') === '1') this.kieuMacDinh = id;
    }
  }

  /** Chuỗi pPr từ thấp đến cao: mặc định tài liệu → kiểu gốc → … → kiểu của đoạn. */
  ChuoiKieu(idKieu) {
    const chuoi = [];
    const daQua = new Set();
    for (let id = idKieu || this.kieuMacDinh; id && this.kieu.has(id) && !daQua.has(id); id = this.kieu.get(id).dua) {
      daQua.add(id);
      chuoi.unshift(this.kieu.get(id));
    }
    return chuoi;
  }

  /**
   * Thuộc tính đoạn có hiệu lực (trực tiếp đè kiểu, kiểu đè mặc định).
   * @param {Element} p
   * @returns {{jc:string|null, ind:Record<string,number>, spacing:Record<string,number>, coDanhSo:boolean, khungDat:boolean, giuDuoi:boolean, tenKieu:string}}
   */
  HieuLuc(p) {
    const pPr = NutXml.ConDau(p, 'pPr');
    const pStyle = pPr && NutXml.ConDau(pPr, 'pStyle');
    const chuoiKieu = this.ChuoiKieu(pStyle && NutXml.LayThuocTinh(pStyle, 'val'));
    const lop = [this.pPrMacDinh, ...chuoiKieu.map((k) => k.pPr), pPr].filter(Boolean);
    const kq = { jc: null, ind: {}, spacing: {}, coDanhSo: false, khungDat: false, giuDuoi: false, tenKieu: chuoiKieu.length ? chuoiKieu[chuoiKieu.length - 1].ten : '' };
    const DocSo = (el, dich) => {
      for (const a of Array.from(el.attributes)) {
        if (a.namespaceURI !== NutXml.W) continue;
        if (a.localName === 'beforeAutospacing' || a.localName === 'afterAutospacing') dich[a.localName] = /^(1|true|on)$/u.test(a.value) ? 1 : 0;
        else if (/^-?\d+$/u.test(a.value)) dich[a.localName] = Number(a.value);
      }
    };
    for (const l of lop) {
      const jc = NutXml.ConDau(l, 'jc');
      if (jc) kq.jc = NutXml.LayThuocTinh(jc, 'val');
      const ind = NutXml.ConDau(l, 'ind');
      if (ind) DocSo(ind, kq.ind);
      const sp = NutXml.ConDau(l, 'spacing');
      if (sp) DocSo(sp, kq.spacing);
      const numPr = NutXml.ConDau(l, 'numPr');
      if (numPr) {
        const numId = NutXml.ConDau(numPr, 'numId');
        kq.coDanhSo = !(numId && NutXml.LayThuocTinh(numId, 'val') === '0');
      }
      if (NutXml.ConDau(l, 'framePr')) kq.khungDat = true;
      const cs = NutXml.ConDau(l, 'contextualSpacing');
      if (cs) kq.giuDuoi = !/^(0|false|off)$/u.test(NutXml.LayThuocTinh(cs, 'val') || '1');
    }
    return kq;
  }

  /** Lùi trái (twip), theo w:left hoặc w:start. */
  static LeTrai(ind) {
    return ind.left ?? ind.start ?? 0;
  }

  /** Lùi đầu dòng (twip): dương = firstLine, âm = hanging; null nếu tính theo ký tự. */
  static ThutDau(ind) {
    if (ind.firstLineChars > 0 || ind.hangingChars > 0) return null;
    if (ind.hanging > 0) return -ind.hanging;
    return ind.firstLine || 0;
  }

  /** Khoảng trước/sau đoạn (twip, 1 dòng ≈ 240 twip); null nếu tự động. */
  static CachDoan(sp) {
    if (sp.beforeAutospacing || sp.afterAutospacing) return null;
    const truoc = sp.beforeLines !== undefined ? Math.round(sp.beforeLines * 2.4) : (sp.before || 0);
    const sau = sp.afterLines !== undefined ? Math.round(sp.afterLines * 2.4) : (sp.after || 0);
    return { truoc, sau };
  }

  /** Dòng in hoa (tên loại, đề mục, chức vụ): có ít nhất 3 chữ cái và không có chữ thường. */
  static LaDongInHoa(chu) {
    const chuCai = chu.match(/\p{L}/gu) || [];
    return chuCai.length >= 3 && !/\p{Ll}/u.test(chu);
  }

  /**
   * Phân loại đoạn: có phải đoạn nội dung và cần căn chỉnh loại nào.
   * @param {{p:Element, chiSo:number, LayChu:()=>string}} doan
   * @param {boolean} sauNoiNhan
   * @returns {{noiDung:boolean, can:string[], hl?:object}}
   */
  PhanLoai(doan, sauNoiNhan) {
    const p = doan.p;
    if (sauNoiNhan || NutXml.ToTien(p, 'tbl') || NutXml.ToTien(p, 'txbxContent')) return { noiDung: false, can: [] };
    const chuGoc = doan.LayChu();
    const chu = chuGoc.trim();
    if (chu.length < 2) return { noiDung: false, can: [] };
    const hl = this.HieuLuc(p);
    if (hl.khungDat || TrinhCanChinhTheThuc.KIEU_BO_QUA.test(hl.tenKieu)) return { noiDung: false, can: [] };
    if (['center', 'right', 'end'].includes(hl.jc)) return { noiDung: false, can: [] };
    if (TrinhCanChinhTheThuc.LeTrai(hl.ind) >= TrinhCanChinhTheThuc.LE_TRAI_KHOI) return { noiDung: false, can: [] };
    if (TrinhCanChinhTheThuc.MAU_BO_QUA.some((m) => m.test(chu)) || TrinhCanChinhTheThuc.LaDongInHoa(chu)) return { noiDung: false, can: [] };
    // Dòng dàn bằng phím Tab ở giữa (ví dụ "Nơi nhận:<Tab>CHỦ TỊCH") là dòng bố cục
    if (/\S\t/u.test(chuGoc)) return { noiDung: false, can: [] };
    const can = [];
    if (hl.jc !== 'both') can.push('canDeu');
    const thut = TrinhCanChinhTheThuc.ThutDau(hl.ind);
    const thutTay = /^[\t ]/u.test(chuGoc);
    if (!hl.coDanhSo && !thutTay && !(thut < 0) && (thut === null || thut < TrinhCanChinhTheThuc.THUT_TOI_THIEU || thut > TrinhCanChinhTheThuc.THUT_TOI_DA)) can.push('thutDauDong');
    const cd = TrinhCanChinhTheThuc.CachDoan(hl.spacing);
    if (cd && (hl.giuDuoi || cd.truoc + cd.sau < DinhDangND30.CACH_DOAN_TOI_THIEU_TWIP)) can.push('cachDoan');
    return { noiDung: true, can, hl };
  }

  /** Mọi w:sectPr của thân (trong đoạn và cuối thân). */
  static CacSectPr(taiLieu) {
    return NutXml.HauDue(taiLieu.LayThan(), 'sectPr').filter((s) => !NutXml.ToTien(s, 'sectPrChange'));
  }

  /** Khổ và lề đích cho một phần: giữ hướng giấy (ngang/dọc). */
  static DichTrang(sect) {
    const pgSz = NutXml.ConDau(sect, 'pgSz');
    const w = Number(NutXml.LayThuocTinh(pgSz, 'w')) || 0;
    const h = Number(NutXml.LayThuocTinh(pgSz, 'h')) || 0;
    const ngang = NutXml.LayThuocTinh(pgSz, 'orient') === 'landscape' || w > h;
    const a4 = DinhDangND30.KHO_A4_TWIP;
    const le = DinhDangND30.LE_VAN_BAN_MM;
    return {
      ngang,
      w: ngang ? a4.cao : a4.rong,
      h: ngang ? a4.rong : a4.cao,
      top: DinhDangND30.Twip(le.tren), bottom: DinhDangND30.Twip(le.duoi), left: DinhDangND30.Twip(le.trai), right: DinhDangND30.Twip(le.phai),
    };
  }

  static TrangCanSua(sect) {
    const d = TrinhCanChinhTheThuc.DichTrang(sect);
    const pgSz = NutXml.ConDau(sect, 'pgSz');
    const pgMar = NutXml.ConDau(sect, 'pgMar');
    const Lech = (el, ten, dich, saiSo) => {
      const v = NutXml.LayThuocTinh(el, ten);
      return v === null || Math.abs(Number(v) - dich) > saiSo;
    };
    if (!pgSz || Lech(pgSz, 'w', d.w, TrinhCanChinhTheThuc.SAI_SO_KHO) || Lech(pgSz, 'h', d.h, TrinhCanChinhTheThuc.SAI_SO_KHO)) return true;
    return !pgMar || ['top', 'bottom', 'left', 'right'].some((k) => Lech(pgMar, k, d[k], TrinhCanChinhTheThuc.SAI_SO_LE));
  }

  /** "25,4" – mm, dấu phẩy thập phân. */
  static ChuMm(twip) {
    if (twip === null || twip === undefined || Number.isNaN(twip)) return '?';
    const mm = Math.round((twip * 254) / 1440) / 10;
    return String(mm).replace('.', ',');
  }

  static MoTaTrang(sect) {
    const pgSz = sect && NutXml.ConDau(sect, 'pgSz');
    const pgMar = sect && NutXml.ConDau(sect, 'pgMar');
    const Lay = (el, ten) => { const v = NutXml.LayThuocTinh(el, ten); return v === null ? null : Number(v); };
    const M = TrinhCanChinhTheThuc.ChuMm;
    return `Khổ ${M(Lay(pgSz, 'w'))}×${M(Lay(pgSz, 'h'))} mm; lề trên ${M(Lay(pgMar, 'top'))}, dưới ${M(Lay(pgMar, 'bottom'))}, trái ${M(Lay(pgMar, 'left'))}, phải ${M(Lay(pgMar, 'right'))} mm`;
  }

  /**
   * Duyệt các đoạn theo thứ tự. Bỏ qua: trích yếu (đoạn ngay sau tên loại in hoa, trước đoạn nội dung đầu tiên)
   * và mọi đoạn từ dòng "Nơi nhận:" (khối cuối văn bản).
   */
  static DuyetDoan(taiLieu, boCanChinh, xuLy) {
    let sauNoiNhan = false;
    let daCoNoiDung = false;
    let choTrichYeu = false;
    for (const doan of taiLieu.LayDanhSachDoan()) {
      const ngoaiBang = !NutXml.ToTien(doan.p, 'tbl') && !NutXml.ToTien(doan.p, 'txbxContent');
      const chu = doan.LayChu().trim();
      if (!sauNoiNhan && ngoaiBang && /^Nơi\s+nhận\s*:/iu.test(chu)) sauNoiNhan = true;
      if (ngoaiBang && chu && !daCoNoiDung) {
        if (TrinhCanChinhTheThuc.LaDongInHoa(chu) && chu.split(/\s+/u).length <= 5) {
          choTrichYeu = true;
          xuLy(doan, { noiDung: false, can: [] });
          continue;
        }
        if (choTrichYeu) {
          choTrichYeu = false;
          xuLy(doan, { noiDung: false, can: [] });
          continue;
        }
      }
      const pl = boCanChinh.PhanLoai(doan, sauNoiNhan);
      if (pl.noiDung) daCoNoiDung = true;
      xuLy(doan, pl);
    }
  }

  /**
   * Đo: những gì lệch thể thức và tự căn chỉnh được.
   * @param {import('./TaiLieuDocx.js').TaiLieuDocx} taiLieu
   * @returns {Promise<{soDoanNoiDung:number, khoLe:{canSua:boolean, cu:string, moi:string, soPhan:number}, canDeu:{cacDoan:number[]}, thutDauDong:{cacDoan:number[]}, cachDoan:{cacDoan:number[]}}>}
   */
  static async Do(taiLieu) {
    const bo = new TrinhCanChinhTheThuc(await taiLieu.LayPhanXml('word/styles.xml'));
    const kq = { soDoanNoiDung: 0, canDeu: { cacDoan: [] }, thutDauDong: { cacDoan: [] }, cachDoan: { cacDoan: [] } };
    TrinhCanChinhTheThuc.DuyetDoan(taiLieu, bo, (doan, pl) => {
      if (!pl.noiDung) return;
      kq.soDoanNoiDung += 1;
      for (const loai of pl.can) kq[loai].cacDoan.push(doan.chiSo);
    });
    const cacPhan = TrinhCanChinhTheThuc.CacSectPr(taiLieu);
    const lech = cacPhan.filter((s) => TrinhCanChinhTheThuc.TrangCanSua(s));
    const le = DinhDangND30.LE_VAN_BAN_MM;
    kq.khoLe = {
      canSua: lech.length > 0,
      soPhan: lech.length,
      cu: lech.length ? TrinhCanChinhTheThuc.MoTaTrang(lech[0]) : '',
      moi: `Khổ A4 210×297 mm; lề trên ${le.tren}, dưới ${le.duoi}, trái ${le.trai}, phải ${le.phai} mm`,
    };
    return kq;
  }

  /** Lấy hoặc tạo con w:<ten> của `cha`, chèn đúng thứ tự lược đồ. */
  static ConTheoThuTu(cha, ten, thuTu) {
    const co = NutXml.ConDau(cha, ten);
    if (co) return co;
    const moi = NutXml.Tao(cha.ownerDocument, ten);
    const viTri = thuTu.indexOf(ten);
    const sau = NutXml.CacCon(cha).find((c) => c.namespaceURI === NutXml.W && thuTu.indexOf(c.localName) > viTri);
    if (sau) cha.insertBefore(moi, sau);
    else cha.appendChild(moi);
    return moi;
  }

  static BoThuocTinh(el, ...cacTen) {
    for (const t of cacTen) if (el.hasAttributeNS(NutXml.W, t)) el.removeAttributeNS(NutXml.W, t);
  }

  /**
   * Áp dụng căn chỉnh.
   * @param {import('./TaiLieuDocx.js').TaiLieuDocx} taiLieu
   * @param {Iterable<string>} cacLoai trong CAC_LOAI
   * @param {{theoDoi?:boolean, tacGia?:string, ngay?:string}} tuyChon theoDoi: ghi thay đổi định dạng có theo dõi
   * @returns {Promise<Record<string, number>>} số đoạn (hoặc số phần trang) đã căn chỉnh theo loại
   */
  static async ApDung(taiLieu, cacLoai, tuyChon = {}) {
    const chon = new Set(cacLoai);
    const dem = { khoLe: 0, canDeu: 0, thutDauDong: 0, cachDoan: 0 };
    const tai = taiLieu.tai;
    let soId = null;
    const SinhId = () => {
      if (soId === null) {
        let lonNhat = 0;
        const tatCa = tai.getElementsByTagName('*');
        for (let k = 0; k < tatCa.length; k += 1) {
          const v = tatCa[k].getAttributeNS(NutXml.W, 'id');
          if (v && /^-?\d+$/u.test(v)) lonNhat = Math.max(lonNhat, Number(v));
        }
        soId = lonNhat + 1000;
      }
      soId += 1;
      return String(soId);
    };
    const TaoGhiNhan = (ten) => NutXml.Tao(tai, ten, { id: SinhId(), author: tuyChon.tacGia || 'Trợ lý rà soát', date: tuyChon.ngay || '2026-01-01T00:00:00Z' });
    const THU_PPR = TrinhCanChinhTheThuc.THU_TU_PPR;

    const bo = new TrinhCanChinhTheThuc(await taiLieu.LayPhanXml('word/styles.xml'));
    const canSua = [];
    TrinhCanChinhTheThuc.DuyetDoan(taiLieu, bo, (doan, pl) => {
      const loai = pl.can.filter((l) => chon.has(l));
      if (pl.noiDung && loai.length) canSua.push({ p: doan.p, loai, hl: pl.hl });
    });
    for (const { p, loai, hl } of canSua) {
      let pPr = NutXml.ConDau(p, 'pPr');
      if (!pPr) {
        pPr = NutXml.Tao(tai, 'pPr');
        p.insertBefore(pPr, p.firstChild);
      }
      if (tuyChon.theoDoi && !NutXml.ConDau(pPr, 'pPrChange')) {
        const cu = NutXml.ChepSau(pPr);
        for (const c of NutXml.CacCon(cu)) if (['rPr', 'sectPr', 'pPrChange'].includes(c.localName)) cu.removeChild(c);
        const thayDoi = TaoGhiNhan('pPrChange');
        thayDoi.appendChild(cu);
        pPr.appendChild(thayDoi);
      }
      if (loai.includes('cachDoan')) {
        const sp = TrinhCanChinhTheThuc.ConTheoThuTu(pPr, 'spacing', THU_PPR);
        const cd = TrinhCanChinhTheThuc.CachDoan(hl.spacing);
        TrinhCanChinhTheThuc.BoThuocTinh(sp, 'beforeLines', 'afterLines');
        NutXml.DatThuocTinh(sp, 'before', String(Math.max(cd.truoc, DinhDangND30.CACH_DOAN_TOI_THIEU_TWIP - cd.sau)));
        NutXml.DatThuocTinh(sp, 'after', String(cd.sau));
        if (hl.giuDuoi) TrinhCanChinhTheThuc.ConTheoThuTu(pPr, 'contextualSpacing', THU_PPR).setAttributeNS(NutXml.W, 'w:val', '0');
        dem.cachDoan += 1;
      }
      if (loai.includes('thutDauDong')) {
        const ind = TrinhCanChinhTheThuc.ConTheoThuTu(pPr, 'ind', THU_PPR);
        TrinhCanChinhTheThuc.BoThuocTinh(ind, 'hanging', 'hangingChars', 'firstLineChars');
        if (hl.ind.firstLineChars > 0) NutXml.DatThuocTinh(ind, 'firstLineChars', '0');
        NutXml.DatThuocTinh(ind, 'firstLine', String(DinhDangND30.THUT_DONG_DAU_TWIP));
        dem.thutDauDong += 1;
      }
      if (loai.includes('canDeu')) {
        NutXml.DatThuocTinh(TrinhCanChinhTheThuc.ConTheoThuTu(pPr, 'jc', THU_PPR), 'val', 'both');
        dem.canDeu += 1;
      }
    }

    if (chon.has('khoLe')) {
      const THU_SECT = TrinhCanChinhTheThuc.THU_TU_SECTPR;
      for (const sect of TrinhCanChinhTheThuc.CacSectPr(taiLieu)) {
        if (!TrinhCanChinhTheThuc.TrangCanSua(sect)) continue;
        if (tuyChon.theoDoi && !NutXml.ConDau(sect, 'sectPrChange')) {
          const cu = NutXml.Tao(tai, 'sectPr');
          for (const ten of ['pgSz', 'pgMar']) {
            const el = NutXml.ConDau(sect, ten);
            if (el) cu.appendChild(NutXml.ChepSau(el));
          }
          const thayDoi = TaoGhiNhan('sectPrChange');
          thayDoi.appendChild(cu);
          sect.appendChild(thayDoi);
        }
        const d = TrinhCanChinhTheThuc.DichTrang(sect);
        const pgSz = TrinhCanChinhTheThuc.ConTheoThuTu(sect, 'pgSz', THU_SECT);
        NutXml.DatThuocTinh(pgSz, 'w', String(d.w));
        NutXml.DatThuocTinh(pgSz, 'h', String(d.h));
        if (d.ngang) NutXml.DatThuocTinh(pgSz, 'orient', 'landscape');
        else TrinhCanChinhTheThuc.BoThuocTinh(pgSz, 'orient');
        TrinhCanChinhTheThuc.BoThuocTinh(pgSz, 'code');
        const pgMar = TrinhCanChinhTheThuc.ConTheoThuTu(sect, 'pgMar', THU_SECT);
        for (const k of ['top', 'bottom', 'left', 'right']) NutXml.DatThuocTinh(pgMar, k, String(d[k]));
        for (const [k, v] of [['header', '720'], ['footer', '720'], ['gutter', '0']]) {
          if (NutXml.LayThuocTinh(pgMar, k) === null) NutXml.DatThuocTinh(pgMar, k, v);
        }
        dem.khoLe += 1;
      }
    }
    taiLieu.DanhDauDaSua();
    return dem;
  }
}
