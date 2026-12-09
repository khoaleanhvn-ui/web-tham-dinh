import { NutXml } from '../../van-ban/NutXml.js';

/** Khổ giấy, lề, phông, cỡ chữ theo Nghị định 30/2020 (do_the_thuc). */
export class BoKiemTraTheThuc {
  /** round(x, 1) của Python cho số thực (nửa chẵn khi đúng điểm giữa). */
  static LamTronMot(x) {
    const nhan4 = x * 4;
    if (Number.isInteger(nhan4) && !Number.isInteger(x * 2)) {
      const duoi = Math.floor(x * 10) / 10;
      const tren = Math.round((duoi + 0.1) * 10) / 10;
      return Math.round(duoi * 10) % 2 === 0 ? duoi : tren;
    }
    return Number(x.toFixed(1));
  }

  /** str(float) của Python cho số đã làm tròn. */
  static ChuoiSoThuc(x) {
    if (x === null || x === undefined) return 'None';
    return Number.isInteger(x) ? x.toFixed(1) : String(x);
  }

  static Mm(v) {
    return v === null || v === undefined ? null : BoKiemTraTheThuc.LamTronMot(v / 36000);
  }

  /**
   * @param {import('../../van-ban/TaiLieuDocx.js').TaiLieuDocx} taiLieu
   * @returns {Promise<object>} khối `the_thuc` như giai đoạn 1
   */
  async Do(taiLieu) {
    const ts = taiLieu.LayThongSoTrang();
    const doiMm = BoKiemTraTheThuc.Mm;
    const tt = {
      kho_giay: `${BoKiemTraTheThuc.ChuoiSoThuc(doiMm(ts.rong))}x${BoKiemTraTheThuc.ChuoiSoThuc(doiMm(ts.cao))}`,
      le: { tren: doiMm(ts.tren), duoi: doiMm(ts.duoi), trai: doiMm(ts.trai), phai: doiMm(ts.phai) },
    };
    const vanDe = [];
    const rong = doiMm(ts.rong) || 0;
    const cao = doiMm(ts.cao) || 0;
    if (!(rong >= 209 && rong <= 211 && cao >= 296 && cao <= 298)) vanDe.push('Khổ giấy không phải A4 (210x297 mm)');
    const gioiHan = { tren: [20, 25], duoi: [20, 25], trai: [30, 35], phai: [15, 20] };
    for (const [k, [a, b]] of Object.entries(gioiHan)) {
      const v = tt.le[k];
      if (v !== null && !(a - 0.6 <= v && v <= b + 0.6)) vanDe.push(`Lề ${k} ${BoKiemTraTheThuc.ChuoiSoThuc(v)} mm ngoài khoảng ${a}–${b} mm`);
    }
    const phong = new Map();
    const co = new Map();
    const Them = (bang, khoa) => bang.set(khoa, (bang.get(khoa) || 0) + 1);
    const kieu = await taiLieu.LayPhanXml('word/styles.xml');
    if (kieu) {
      const normal = NutXml.HauDue(kieu.documentElement, 'style').find((s) => {
        const ten = NutXml.ConDau(s, 'name');
        return ten && NutXml.LayThuocTinh(ten, 'val') === 'Normal';
      });
      if (normal) {
        const rPr = NutXml.ConDau(normal, 'rPr');
        const rFonts = rPr && NutXml.ConDau(rPr, 'rFonts');
        const ten = rFonts && NutXml.LayThuocTinh(rFonts, 'ascii');
        if (ten) Them(phong, ten);
        const sz = rPr && NutXml.ConDau(rPr, 'sz');
        const giaTri = sz && NutXml.LayThuocTinh(sz, 'val');
        if (giaTri) Them(co, Number(giaTri) / 2);
      }
    }
    for (const r of NutXml.HauDue(taiLieu.LayThan(), 'r')) {
      const rp = NutXml.ConDau(r, 'rPr');
      if (!rp) continue;
      const rf = NutXml.ConDau(rp, 'rFonts');
      const ascii = rf && NutXml.LayThuocTinh(rf, 'ascii');
      if (ascii) Them(phong, ascii);
      const sz = NutXml.ConDau(rp, 'sz');
      if (sz) Them(co, Math.trunc(Number(NutXml.LayThuocTinh(sz, 'val'))) / 2);
    }
    tt.phong_chu = Object.fromEntries(phong);
    const coSapXep = [...co.entries()].map((x, i) => [x, i]).sort((a, b) => b[0][1] - a[0][1] || a[1] - b[1]).map((x) => x[0]);
    tt.co_chu = Object.fromEntries(coSapXep.map(([k, v]) => [BoKiemTraTheThuc.ChuoiSoThuc(k), v]));
    const la = [...phong.keys()].filter((f) => !f.toLowerCase().includes('times new roman'));
    if (la.length) vanDe.push(`Có phông khác Times New Roman: ${la.join(', ')}`);
    tt.van_de = vanDe;
    return tt;
  }
}
