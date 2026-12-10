import { QuyTacKiemTra } from './QuyTacKiemTra.js';
import { TienIchChu } from './TienIchChu.js';

/** Chữ viết tắt chưa giải nghĩa ở lần đầu (do_viet_tat) – chạy trên toàn văn. */
export class QuyTacVietTat extends QuyTacKiemTra {
  static VT = /(?<![A-Za-zÀ-ỹĐđ/-])([A-ZĐ]{2,}[0-9]*(?:-[A-ZĐ0-9]+)*)(?![A-Za-zÀ-ỹĐđ/])/gu;

  static LA_MA = /^(?=[IVXLC]+$)M{0,3}(C[MD]|D?C{0,3})(X[CL]|L?X{0,3})(I[XV]|V?I{0,3})$/u;

  static BO_VT = new Set(['TM', 'KT', 'TL', 'TUQ', 'Q', 'VT', 'V', 'STT', 'TT', 'CHXHCN', 'PHỤ', 'LỤC', 'KÍNH', 'GỬI']);

  get Ten() { return 'Viết tắt'; }

  static ItHoa(dong) {
    const chu = [...dong].filter((c) => TienIchChu.LaChuCai(c));
    return chu.length > 0 && chu.filter((c) => TienIchChu.LaHoa(c)).length / chu.length > 0.6;
  }

  /**
   * @param {Array<[number, string]>} doanText (số đoạn, chữ)
   * @returns {Array<{viet_tat:string, so_lan:number, doan_dau_tien:number, thong_dung:boolean}>}
   */
  KiemToanVan(doanText) {
    const lanDau = new Map();
    const dinhNghia = new Set();
    const dem = new Map();
    for (const [i, text0] of doanText) {
      const text = text0.split('\n').filter((l) => !QuyTacVietTat.ItHoa(l)).join('\n');
      if (!text.trim()) continue;
      for (const m of text.matchAll(/\(\s*([A-ZĐ][A-ZĐ0-9-]{1,})\s*\)/gu)) dinhNghia.add(m[1]);
      for (const m of text.matchAll(QuyTacVietTat.VT)) {
        const t = m[1];
        if (QuyTacVietTat.BO_VT.has(t) || QuyTacVietTat.LA_MA.test(t)) continue;
        dem.set(t, (dem.get(t) || 0) + 1);
        if (!lanDau.has(t)) lanDau.set(t, i);
      }
    }
    const thongDung = new Set(this.cauHinh.viet_tat_thong_dung || []);
    return TienIchChu.SapXep([...dem.keys()], (t) => [lanDau.get(t)])
      .filter((t) => !dinhNghia.has(t))
      .map((t) => ({ viet_tat: t, so_lan: dem.get(t), doan_dau_tien: lanDau.get(t), thong_dung: thongDung.has(t) }));
  }

  Kiem() {
    // Quy tắc toàn văn: dùng KiemToanVan.
  }
}
