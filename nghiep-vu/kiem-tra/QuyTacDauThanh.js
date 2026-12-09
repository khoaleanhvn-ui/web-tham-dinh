import { QuyTacKiemTra } from './QuyTacKiemTra.js';
import { TienIchChu } from './TienIchChu.js';

/** Quy ước đặt dấu thanh oa/oe/uy (do_dau_thanh, chuyen_dau_thanh, _co_the_la_ten_nguoi). */
export class QuyTacDauThanh extends QuyTacKiemTra {
  static DAU = new Set(['̀', '́', '̉', '̃', '̣']);

  static XUNG_HO = new Set(['ông', 'bà', 'anh', 'chị', 'em', 'cháu', 'đồng', 'chí', 'đ/c', 'cô', 'thầy', 'bé']);

  static HO = new Set(['nguyễn', 'trần', 'lê', 'phạm', 'hoàng', 'huỳnh', 'phan', 'vũ', 'võ', 'đặng', 'bùi', 'đỗ', 'hồ', 'ngô',
    'dương', 'lý', 'đào', 'đoàn', 'trương', 'lương', 'lâm', 'mai', 'tô', 'châu', 'cao', 'đinh', 'trịnh', 'tạ',
    'hà', 'quách', 'thái', 'la', 'từ', 'kiều', 'lưu', 'tăng', 'thạch', 'kim', 'diệp', 'triệu', 'phùng', 'văn',
    'nghiêm', 'khổng', 'mạc', 'lạc', 'giang', 'tôn', 'đồng', 'chu', 'trang', 'doãn', 'hứa', 'lữ', 'âu', 'tống']);

  get Ten() { return 'Quy ước dấu thanh'; }

  /** Tách chữ thành (gốc không dấu thanh, dấu thanh đầu tiên). */
  static Tach(c) {
    const n = [...c.normalize('NFD')];
    const dau = n.filter((x) => QuyTacDauThanh.DAU.has(x));
    const goc = n.filter((x) => !QuyTacDauThanh.DAU.has(x)).join('').normalize('NFC');
    return [goc, dau.length ? dau[0] : null];
  }

  static Ghep(goc, dau) {
    return (goc + dau).normalize('NFC');
  }

  /**
   * @param {string} text
   * @param {"cu"|"moi"} kieu
   * @returns {Array<[number, number, string, string]>} (bắt đầu, kết thúc, cũ, mới)
   */
  static ChuyenDauThanh(text, kieu) {
    const ketQua = [];
    for (const m of text.matchAll(/(?<![A-Za-zÀ-ỹĐđ])([A-Za-zÀ-ỹĐđ]*?)([oOuUò-ỹÒ-Ỹ][aAeEyYà-ỹÀ-Ỹ])(?![A-Za-zÀ-ỹĐđ])/gu)) {
      const dauTu = m[1];
      const cap = m[2];
      const [g1, d1] = QuyTacDauThanh.Tach(cap[0]);
      const [g2, d2] = QuyTacDauThanh.Tach(cap[1]);
      const l1 = g1.toLowerCase();
      const l2 = g2.toLowerCase();
      if (!['o', 'u'].includes(l1) || !['a', 'e', 'y'].includes(l2)) continue;
      if (!((l1 === 'o' && l2 === 'a') || (l1 === 'o' && l2 === 'e') || (l1 === 'u' && l2 === 'y'))) continue;
      if (dauTu.toLowerCase().endsWith('q') || (l1 === 'u' && dauTu.toLowerCase().endsWith('g'))) continue;
      let moi;
      if (kieu === 'cu' && d1 && !d2) moi = g1 + QuyTacDauThanh.Ghep(g2, d1);
      else if (kieu === 'moi' && d2 && !d1) moi = QuyTacDauThanh.Ghep(g1, d2) + g2;
      else continue;
      const s = m.index + m[1].length;
      ketQua.push([s, s + 2, cap, moi]);
    }
    return ketQua;
  }

  /** Âm tiết tại s thuộc chuỗi tên viết hoa bắt đầu bằng họ phổ biến, hoặc đứng sau từ xưng hô. */
  static CoTheLaTenNguoi(text, s) {
    const toks = [...text.matchAll(/[A-Za-zÀ-ỹĐđ/]+/gu)].map((m) => [m.index, m.index + m[0].length, m[0]]);
    const k = toks.findIndex((t) => t[0] <= s && s < t[1]);
    if (k < 0) return false;
    const Hoa = (t) => TienIchChu.LaHoa(t[2].slice(0, 1)) && !TienIchChu.LaHoa(t[2]);
    if (!Hoa(toks[k])) return false;
    let a = k;
    while (a > 0 && Hoa(toks[a - 1]) && text.slice(toks[a - 1][1], toks[a][0]) === ' ') a -= 1;
    if (k - a >= 1 && QuyTacDauThanh.HO.has(toks[a][2].toLowerCase())) return true;
    return a > 0 && QuyTacDauThanh.XUNG_HO.has(toks[a - 1][2].toLowerCase());
  }

  Kiem(i, text, ph, { vung }) {
    const kieu = this.cauHinh.quy_uoc_dau_thanh || 'cu';
    const vd = kieu === 'cu' ? 'hoà, thuỷ' : 'hòa, thủy';
    for (const [s, , cu, moi] of QuyTacDauThanh.ChuyenDauThanh(text, kieu)) {
      if (QuyTacKiemTra.Trong(vung, s)) continue;
      if (QuyTacDauThanh.CoTheLaTenNguoi(text, s)) {
        ph.push({
          doan: i, vi_tri: s, cu, moi, nhom: 'Quy ước dấu thanh', chac_chan: false,
          ly_do: `Nghi là tên người – giữ đúng như giấy tờ tuỳ thân; chỉ sửa theo quy ước (${vd}) nếu đúng tên giấy tờ`,
        });
        continue;
      }
      ph.push({
        doan: i, vi_tri: s, cu, moi, nhom: 'Quy ước dấu thanh', chac_chan: true,
        ly_do: `Thống nhất cách bỏ dấu theo quy ước của đơn vị (${vd})`,
      });
    }
  }
}
