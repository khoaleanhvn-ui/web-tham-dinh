import { QuyTacKiemTra } from './QuyTacKiemTra.js';

/** Lặp từ, lặp cụm 2–5 từ (do_lap_tu). */
export class QuyTacLapTu extends QuyTacKiemTra {
  get Ten() { return 'Lặp từ'; }

  Kiem(i, text, ph) {
    const toks = [...text.matchAll(/[A-Za-zÀ-ỹĐđ0-9]+/gu)].map((m) => [m.index, m.index + m[0].length, m[0]]);
    const hopLe = new Set(this.duLieu.lap_hop_le || []);
    const chucNang = new Set(this.duLieu.tu_chuc_nang || []);
    const LaKhoangTrang = (s) => /^\s+$/u.test(s);
    let k = 0;
    while (k < toks.length - 1) {
      const a = toks[k];
      const b = toks[k + 1];
      if (a[2].toLowerCase() === b[2].toLowerCase() && LaKhoangTrang(text.slice(a[1], b[0])) && !/^\p{Nd}+$/u.test(a[2])) {
        const cap = `${a[2].toLowerCase()} ${b[2].toLowerCase()}`;
        if (!hopLe.has(cap)) {
          const laChucNang = chucNang.has(a[2].toLowerCase());
          ph.push({
            doan: i, vi_tri: a[0], cu: text.slice(a[0], b[1]), moi: a[2], nhom: 'Lặp từ', chac_chan: laChucNang,
            ly_do: `Lặp từ "${a[2]}"${laChucNang ? '' : ' – kiểm tra có phải từ láy/ý đồ diễn đạt'}`,
          });
          k += 2;
          continue;
        }
      }
      let thay = false;
      for (let n = 5; n > 1; n -= 1) {
        if (k + 2 * n > toks.length) continue;
        const A = toks.slice(k, k + n);
        const B = toks.slice(k + n, k + 2 * n);
        const giongNhau = A.every((x, j) => x[2].toLowerCase() === B[j][2].toLowerCase());
        if (!giongNhau) continue;
        let lienTiep = true;
        for (let j = k; j < k + 2 * n - 1; j += 1) {
          if (!LaKhoangTrang(text.slice(toks[j][1], toks[j + 1][0]))) { lienTiep = false; break; }
        }
        if (!lienTiep) continue;
        const moi = text.slice(A[0][0], A[A.length - 1][1]);
        ph.push({
          doan: i, vi_tri: A[0][0], cu: text.slice(A[0][0], B[B.length - 1][1]), moi,
          nhom: 'Lặp từ', chac_chan: true, ly_do: `Lặp cụm "${moi}"`,
        });
        k += 2 * n;
        thay = true;
        break;
      }
      if (thay) continue;
      k += 1;
    }
  }
}
