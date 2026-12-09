import { QuyTacKiemTra } from './QuyTacKiemTra.js';

/** Ngày không tồn tại; số 0 ở ngày, tháng của dòng địa danh (do_ngay_thang). */
export class QuyTacNgayThang extends QuyTacKiemTra {
  static NGAY_CHU = /ngày\s+(\p{Nd}{1,2})\s+tháng\s+(\p{Nd}{1,2})\s+năm\s+(\p{Nd}{4})/dgu;

  static NGAY_SO = /(?<![\p{Nd}/])(\p{Nd}{1,2})\/(\p{Nd}{1,2})\/(\p{Nd}{4})(?![\p{Nd}/])/dgu;

  get Ten() { return 'Ngày tháng'; }

  /** Số ngày của tháng theo lịch Gregory (năm ngoài 1–9999 quy về chu kỳ 400 năm như Python). */
  static SoNgay(nam, thang) {
    let y = nam;
    if (y < 1 || y > 9999) y = 2000 + (((y % 400) + 400) % 400);
    const nhuan = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
    return [31, nhuan ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][thang - 1];
  }

  Kiem(i, text, ph, { laDongDiaDanh }) {
    for (const mau of [QuyTacNgayThang.NGAY_CHU, QuyTacNgayThang.NGAY_SO]) {
      mau.lastIndex = 0;
      for (const m of text.matchAll(mau)) {
        const d = Number(m[1]);
        const mo = Number(m[2]);
        const y = Number(m[3]);
        if (!(mo >= 1 && mo <= 12) || !(d >= 1 && d <= QuyTacNgayThang.SoNgay(y, mo))) {
          ph.push({
            doan: i, vi_tri: m.index, cu: m[0], moi: null, nhom: 'Ngày tháng', chac_chan: false,
            ly_do: `Ngày không tồn tại: ${m[0]} – đề nghị cơ quan soạn thảo kiểm tra`,
          });
        }
      }
    }
    if (laDongDiaDanh) {
      const mau = new RegExp(QuyTacNgayThang.NGAY_CHU.source, 'du');
      const m = mau.exec(text);
      if (m) {
        const d = m[1];
        const mo = m[2];
        if (d.length === 1) {
          ph.push({
            doan: i, vi_tri: m.indices[1][0], cu: d, moi: `0${d}`, nhom: 'Thể thức', chac_chan: true,
            ly_do: 'Ngày nhỏ hơn 10 phải thêm số 0 phía trước (Phụ lục I NĐ 30/2020)',
          });
        }
        if (mo === '1' || mo === '2') {
          ph.push({
            doan: i, vi_tri: m.indices[2][0], cu: mo, moi: `0${mo}`, nhom: 'Thể thức', chac_chan: true,
            ly_do: 'Tháng 1, 2 phải thêm số 0 phía trước (Phụ lục I NĐ 30/2020)',
          });
        }
      }
    }
  }
}
