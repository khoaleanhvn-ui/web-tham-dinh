import { QuyTacKiemTra } from './QuyTacKiemTra.js';
import { ChuyenMauPython } from './ChuyenMauPython.js';
import { TienIchChu } from './TienIchChu.js';

/** Lỗi chính tả chắc chắn theo `du-lieu/chinh-ta.json` (do_chinh_ta). */
export class QuyTacChinhTa extends QuyTacKiemTra {
  get Ten() { return 'Chính tả'; }

  Kiem(i, text, ph, { vung }) {
    for (const [sai, dung] of Object.entries(this.duLieu.chinh_ta || {})) {
      const mau = new RegExp(`(?<![A-Za-zÀ-ỹĐđ])${ChuyenMauPython.Thoat(sai)}(?![A-Za-zÀ-ỹĐđ])`, 'giu');
      for (const m of text.matchAll(mau)) {
        if (QuyTacKiemTra.Trong(vung, m.index)) continue;
        const goc = m[0];
        let moi = TienIchChu.LaHoa(goc[0]) ? dung[0].toUpperCase() + dung.slice(1) : dung;
        if (TienIchChu.LaHoa(goc)) moi = dung.toUpperCase();
        ph.push({
          doan: i, vi_tri: m.index, cu: goc, moi, nhom: 'Chính tả', chac_chan: true,
          ly_do: `Viết sai chính tả: "${goc}" → "${moi}"`,
        });
      }
    }
  }
}
