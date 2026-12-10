import { QuyTacKiemTra } from './QuyTacKiemTra.js';
import { TienIchChu } from './TienIchChu.js';

/** Viết hoa theo Phụ lục II NĐ 30/2020 (do_viet_hoa). Chỉ chạy khi đoạn không viết hoa toàn bộ. */
export class QuyTacVietHoa extends QuyTacKiemTra {
  get Ten() { return 'Viết hoa'; }

  static KyTuTruoc(text, s) {
    let j = s - 1;
    while (j >= 0 && ' \t '.includes(text[j])) j -= 1;
    return j >= 0 ? text[j] : '';
  }

  Kiem(i, text, ph, { vung }) {
    if (text.toUpperCase() === text) return;
    for (const m of text.matchAll(/(?<![A-Za-zÀ-ỹĐđ])điều (\p{Nd}+)/gu)) {
      ph.push({
        doan: i, vi_tri: m.index, cu: 'điều', moi: 'Điều', nhom: 'Viết hoa', chac_chan: true,
        ly_do: 'Viện dẫn điều: viết hoa chữ cái đầu (Phụ lục II NĐ 30/2020)',
      });
    }
    for (const m of text.matchAll(/(?<![A-Za-zÀ-ỹĐđ])(Khoản \p{Nd}+|Điểm [a-zđ](?![\p{L}\p{N}_]))/gu)) {
      const truoc = QuyTacVietHoa.KyTuTruoc(text, m.index);
      if (['', '.', '!', '?', ':', ';', '(', '"', '“', '-', '–', '+', '*', '•', ')'].includes(truoc)) continue;
      const w = m[0].split(/\s+/u)[0];
      ph.push({
        doan: i, vi_tri: m.index, cu: w, moi: w.toLowerCase(), nhom: 'Viết hoa', chac_chan: true,
        ly_do: 'Viện dẫn khoản, điểm giữa câu: viết thường (Phụ lục II NĐ 30/2020)',
      });
    }
    for (const m of text.matchAll(/(?<![A-Za-zÀ-ỹĐđ])(Phường|Tỉnh|Xã|Huyện|Thành phố|Ấp|Khu phố|Thị xã|Thị trấn) (?=[A-ZĐÀ-Ỹ][a-zà-ỹđ])/gu)) {
      const truoc = QuyTacVietHoa.KyTuTruoc(text, m.index);
      if (['', '.', '!', '?', ':', '"', '“', '-', '–', '+', '*', '•'].includes(truoc) || QuyTacKiemTra.Trong(vung, m.index)) continue;
      const w = m[1];
      ph.push({
        doan: i, vi_tri: m.index, cu: w, moi: w[0].toLowerCase() + w.slice(1), nhom: 'Viết hoa', chac_chan: true,
        ly_do: 'Danh từ chung chỉ đơn vị hành chính đứng trước tên riêng: viết thường (Phụ lục II NĐ 30/2020)',
      });
    }
    for (const m of text.matchAll(/(?<![A-Za-zÀ-ỹĐđ])(phường|xã) (\p{Nd}+)(?![\p{L}\p{N}_])/gu)) {
      const w = m[1];
      ph.push({
        doan: i, vi_tri: m.index, cu: w, moi: TienIchChu.VietHoaDau(w), nhom: 'Viết hoa', chac_chan: true,
        ly_do: 'Đơn vị hành chính đặt tên bằng số: viết hoa cả danh từ chung (Phụ lục II NĐ 30/2020)',
      });
    }
  }
}
