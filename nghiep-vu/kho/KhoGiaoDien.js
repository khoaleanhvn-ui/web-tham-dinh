import danhMucChu from '../../du-lieu/chu-giao-dien.json' with { type: 'json' };
import { LoiUngDung } from '../../loi/LoiUngDung.js';

/**
 * Tuỳ chỉnh giao diện của người quản trị (QĐ-46): chữ hiển thị, màu, phông, cỡ chữ, căn lề tiêu đề, hình nền.
 * Thứ tự áp: mặc định ← kho chung (`kho-tinh/giao-dien/tuy-chinh.json`, bản độc lập) ← bản đã lưu
 * (kho `giaoDien`, khoá `giao-dien`; bản claude.ai: tài liệu dùng chung `cau-hinh/giao-dien`, chỉ chủ sở hữu ghi).
 */
export class KhoGiaoDien {
  static KHO = 'giaoDien';

  static KHOA = 'giao-dien';

  static TEP_CHUNG = 'giao-dien/tuy-chinh.json';

  static PHIEN_BAN_LUOC_DO = 1;

  static MAU_HEX = /^#[0-9a-fA-F]{6}$/u;

  static CAC_PHONG = ['BeVietnamPro', 'Tinos', 'HeThong'];

  static CAC_CAN_LE = ['trai', 'giua'];

  static CO_CHU_NHO_NHAT = 14;

  static CO_CHU_LON_NHAT = 20;

  static DO_DAI_CHU_TOI_DA = 300;

  /** Ngưỡng tương phản chữ thường (thiết kế 4.3). */
  static TUONG_PHAN_TOI_THIEU = 4.5;

  /** Màu chữ phụ cố định (`--mauChuPhu`), phải đọc được trên nền trang. */
  static MAU_CHU_PHU = '#5d625f';

  static MAU_MAC_DINH = Object.freeze({ nhan: '#b3122b', dauTrang: '#1f2a44', nen: '#f6f2e9', chu: '#1b1f1d' });

  /** @returns {object} giao diện mặc định (không có chữ riêng) */
  static LayMacDinh() {
    return {
      phienBanLuocDo: KhoGiaoDien.PHIEN_BAN_LUOC_DO, chu: {}, mau: { ...KhoGiaoDien.MAU_MAC_DINH },
      phongChu: 'BeVietnamPro', phongTieuDe: 'BeVietnamPro', coChu: 16, canLeTieuDe: 'trai', hinhNen: true,
    };
  }

  /** @returns {{ten:string, cacChu:{khoa:string, moTa:string, macDinh:string}[]}[]} */
  static LayDanhMuc() {
    return structuredClone(danhMucChu.nhom);
  }

  /** @returns {Map<string,string>} khoa → chữ mặc định */
  static ChuMacDinh() {
    return new Map(danhMucChu.nhom.flatMap((n) => n.cacChu.map((c) => [c.khoa, c.macDinh])));
  }

  /**
   * @param {import('../../cong/KhoDuLieu.js').KhoDuLieu} kho
   * @param {import('../../cong/KhoTinh.js').KhoTinh|null} [khoTinh]
   */
  constructor(kho, khoTinh = null) {
    this.kho = kho;
    this.khoTinh = khoTinh;
  }

  /**
   * Giữ đúng các trường biết; chữ rỗng, khoá lạ, màu sai dạng bị bỏ (dùng mặc định). Không ném lỗi.
   * @param {object|null} gd
   * @returns {object} phần tuỳ chỉnh đã làm sạch (có thể thiếu trường)
   */
  static LamSach(gd) {
    const ra = {};
    if (!gd || typeof gd !== 'object' || Array.isArray(gd)) return ra;
    const macDinh = KhoGiaoDien.ChuMacDinh();
    if (gd.chu && typeof gd.chu === 'object') {
      ra.chu = {};
      for (const [khoa, giaTri] of Object.entries(gd.chu)) {
        if (!macDinh.has(khoa) || typeof giaTri !== 'string') continue;
        const sach = giaTri.replace(/[\u0000-\u001f\u007f]/gu, ' ').trim().slice(0, KhoGiaoDien.DO_DAI_CHU_TOI_DA);
        if (sach && sach !== macDinh.get(khoa)) ra.chu[khoa] = sach;
      }
    }
    if (gd.mau && typeof gd.mau === 'object') {
      ra.mau = {};
      for (const ten of Object.keys(KhoGiaoDien.MAU_MAC_DINH)) {
        if (typeof gd.mau[ten] === 'string' && KhoGiaoDien.MAU_HEX.test(gd.mau[ten])) ra.mau[ten] = gd.mau[ten].toLowerCase();
      }
    }
    for (const truong of ['phongChu', 'phongTieuDe']) if (KhoGiaoDien.CAC_PHONG.includes(gd[truong])) ra[truong] = gd[truong];
    if (Number.isInteger(gd.coChu) && gd.coChu >= KhoGiaoDien.CO_CHU_NHO_NHAT && gd.coChu <= KhoGiaoDien.CO_CHU_LON_NHAT) ra.coChu = gd.coChu;
    if (KhoGiaoDien.CAC_CAN_LE.includes(gd.canLeTieuDe)) ra.canLeTieuDe = gd.canLeTieuDe;
    if (typeof gd.hinhNen === 'boolean') ra.hinhNen = gd.hinhNen;
    return ra;
  }

  /** Gộp nhiều lớp tuỳ chỉnh lên mặc định. */
  static Gop(...cacLop) {
    const ra = KhoGiaoDien.LayMacDinh();
    for (const lop of cacLop) {
      const sach = KhoGiaoDien.LamSach(lop);
      if (sach.chu) Object.assign(ra.chu, sach.chu);
      if (sach.mau) Object.assign(ra.mau, sach.mau);
      for (const truong of ['phongChu', 'phongTieuDe', 'coChu', 'canLeTieuDe', 'hinhNen']) if (sach[truong] !== undefined) ra[truong] = sach[truong];
    }
    return ra;
  }

  /** Độ sáng tương đối (WCAG 2.1) của màu #rrggbb. */
  static DoSang(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /** Tỷ lệ tương phản giữa hai màu (1–21). */
  static TuongPhan(mau1, mau2) {
    const [sang, toi] = [KhoGiaoDien.DoSang(mau1), KhoGiaoDien.DoSang(mau2)].sort((a, b) => b - a);
    return (sang + 0.05) / (toi + 0.05);
  }

  /**
   * Các cặp màu phải đủ tương phản (chữ ≥ 4,5:1).
   * @param {{nhan:string, dauTrang:string, nen:string, chu:string}} mau
   * @returns {{ten:string, tyLe:number, dat:boolean}[]}
   */
  static KiemTuongPhan(mau) {
    const T = KhoGiaoDien.TuongPhan;
    return [
      ['Chữ trên nền trang', T(mau.chu, mau.nen)],
      ['Chữ trên thẻ trắng', T(mau.chu, '#ffffff')],
      ['Chữ phụ (xám) trên nền trang', T(KhoGiaoDien.MAU_CHU_PHU, mau.nen)],
      ['Chữ trắng trên nút màu nhấn', T('#ffffff', mau.nhan)],
      ['Chữ trắng trên dải đầu trang', T('#ffffff', mau.dauTrang)],
      ['Chữ màu nhấn trên thẻ trắng', T(mau.nhan, '#ffffff')],
    ].map(([ten, tyLe]) => ({ ten, tyLe: Math.round(tyLe * 100) / 100, dat: tyLe >= KhoGiaoDien.TUONG_PHAN_TOI_THIEU }));
  }

  /** Kho chung (bản độc lập: tệp trong `kho-tinh/`). */
  async DocChung() {
    if (!this.khoTinh) return null;
    return this.khoTinh.DocJson(KhoGiaoDien.TEP_CHUNG);
  }

  /** @returns {Promise<{chung:object|null, daLuu:object|null, apDung:object}>} */
  async Doc() {
    const [chung, daLuu] = await Promise.all([this.DocChung(), this.kho.Doc(KhoGiaoDien.KHO, KhoGiaoDien.KHOA)]);
    return { chung: chung ? KhoGiaoDien.LamSach(chung) : null, daLuu: daLuu ? KhoGiaoDien.LamSach(daLuu) : null, apDung: KhoGiaoDien.Gop(chung, daLuu) };
  }

  /**
   * Kiểm rồi lưu. Màu thiếu tương phản → E_DAU_VAO kèm danh sách cặp không đạt.
   * @param {object} gd
   * @returns {Promise<object>} giao diện áp dụng sau khi lưu
   */
  async Luu(gd) {
    const sach = KhoGiaoDien.LamSach(gd);
    const apDung = KhoGiaoDien.Gop(await this.DocChung(), sach);
    const khongDat = KhoGiaoDien.KiemTuongPhan(apDung.mau).filter((c) => !c.dat);
    if (khongDat.length) {
      throw new LoiUngDung('E_DAU_VAO', 'Màu chưa đủ tương phản, chữ sẽ khó đọc. Hãy chọn màu đậm hơn hoặc nhạt hơn.', {
        cacLoi: khongDat.map((c) => `${c.ten}: ${String(c.tyLe).replace('.', ',')}:1 (cần từ 4,5:1)`),
      });
    }
    await this.kho.Ghi(KhoGiaoDien.KHO, KhoGiaoDien.KHOA, { phienBanLuocDo: KhoGiaoDien.PHIEN_BAN_LUOC_DO, ...sach });
    return apDung;
  }

  /** Bỏ bản đã lưu (về kho chung hoặc mặc định). */
  async Xoa() {
    await this.kho.Xoa(KhoGiaoDien.KHO, KhoGiaoDien.KHOA);
    return (await this.Doc()).apDung;
  }
}
