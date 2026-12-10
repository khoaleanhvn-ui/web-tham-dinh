import { MayTinhSo } from './MayTinhSo.js';
import { SoThapPhan } from './SoThapPhan.js';
import { ChuyenMauPython } from '../kiem-tra/ChuyenMauPython.js';
import { NutXml } from '../../van-ban/NutXml.js';

/** Kiểm số liệu bằng máy: dòng tổng của bảng, phép tính, số bằng chữ (kiem_tra_so_lieu.py). */
export class BoKiemTraSoLieu {
  static TONG = /^\s*(tổng\s*cộng|tổng\s*số|tổng|cộng|toàn\s*phường)(?![\p{L}\p{N}_])/iu;

  static BO_COT = '\\bstt\\b|^tt$|%|tỷ lệ|tỉ lệ|xếp hạng|năm\\b';

  static BANG_CHU = /(\p{Nd}{1,3}(?:\.\p{Nd}{3})+(?:,\p{Nd}+)?|\p{Nd}+(?:,\p{Nd}+)?)\s*(?:đồng|đ|VNĐ|vnđ)?\s*[([]?\s*[;,]?\s*[Bb]ằng\s+chữ\s*:\s*([^)\]\n;]+)/gu;

  /**
   * Chế độ `kiem`: kiểm phép tính đã liệt kê (`phep_tinh.json`).
   * @param {object[]} dsPhepTinh
   * @param {number} [soLeMacDinh]
   * @returns {object[]}
   */
  KiemPhepTinh(dsPhepTinh, soLeMacDinh = 2) {
    return dsPhepTinh.map((it) => {
      const soLe = Number.parseInt(it.so_le ?? soLeMacDinh, 10);
      const r = { ...it };
      try {
        const gt = MayTinhSo.Tinh(it.bieu_thuc);
        const kq = MayTinhSo.LamTron(gt, soLe);
        const ghi = MayTinhSo.DocSoVn(String(it.gia_tri_ghi ?? ''));
        r.ket_qua_may = MayTinhSo.VietSoVn(kq, soLe);
        if (ghi === null) r.trang_thai = 'khong_doc_duoc_gia_tri_ghi';
        else if (ghi.Bang(kq)) r.trang_thai = 'dung';
        else {
          r.trang_thai = 'sai';
          r.de_nghi_sua = MayTinhSo.VietSoVn(kq, soLe);
          r.chenh_lech = MayTinhSo.VietSoVn(ghi.Tru(kq), soLe);
        }
      } catch (loi) {
        delete r.ket_qua_may;
        r.trang_thai = 'loi_bieu_thuc';
        r.loi = String(loi && loi.message ? loi.message : loi);
      }
      return r;
    });
  }

  /** Chữ của ô: chữ w:t của từng đoạn, nối bằng dấu cách (_o). */
  static ChuO(tc) {
    return NutXml.HauDue(tc, 'p').map((p) => NutXml.HauDue(p, 't').map((t) => NutXml.LayChu(t)).join('')).join(' ').trim();
  }

  /** Số trong ô hoặc null (_so_trong_o). */
  static SoTrongO(text) {
    const t = text.trim().replaceAll(' ', '');
    if (!t || ['-', '–', 'x', 'X'].includes(t)) return null;
    if (/^[\p{Nd}.,]+%?$/u.test(t)) return MayTinhSo.DocSoVn(t);
    return null;
  }

  /**
   * Chế độ `bang`: đối chiếu dòng Tổng/Cộng với tổng các dòng chi tiết.
   * @param {import('../../van-ban/TaiLieuDocx.js').TaiLieuDocx} taiLieu
   * @param {number} [soLe]
   */
  KiemBang(taiLieu, soLe = 2) {
    const ketQua = [];
    taiLieu.LayBangCapMot().forEach((tbl, viTri) => {
      const bi = viTri + 1;
      let rows = NutXml.HauDue(tbl, 'tr').map((tr) => NutXml.HauDue(tr, 'tc').map((tc) => BoKiemTraSoLieu.ChuO(tc)));
      if (!rows.length) return;
      const ncol = Math.max(...rows.map((r) => r.length));
      rows = rows.map((r) => r.concat(Array(ncol - r.length).fill('')));
      let h = 0;
      while (h < rows.length && !rows[h].slice(1).some((c) => BoKiemTraSoLieu.SoTrongO(c) !== null)) h += 1;
      const tieuDe = [];
      for (let c = 0; c < ncol; c += 1) tieuDe.push(rows.slice(0, h).map((r) => r[c]).join(' ').toLowerCase());
      const boCot = new Set();
      for (let c = 0; c < ncol; c += 1) if (ChuyenMauPython.Tim(BoKiemTraSoLieu.BO_COT, tieuDe[c])) boCot.add(c);
      const laTong = rows.map((r) => BoKiemTraSoLieu.TONG.test(r.slice(0, 2).join(' ')));
      for (let ri = h; ri < rows.length; ri += 1) {
        if (!laTong[ri]) continue;
        const khoi = [];
        for (let k = ri - 1; k > h - 1; k -= 1) {
          if (laTong[k]) break;
          khoi.push(k);
        }
        let viTriKhoi = 'phía trên';
        if (!khoi.length) {
          for (let k = ri + 1; k < rows.length; k += 1) {
            if (laTong[k]) break;
            khoi.push(k);
          }
          viTriKhoi = 'phía dưới';
        }
        for (let c = 1; c < ncol; c += 1) {
          if (boCot.has(c)) continue;
          const tongGhi = BoKiemTraSoLieu.SoTrongO(rows[ri][c]);
          const vals = khoi.map((k) => BoKiemTraSoLieu.SoTrongO(rows[k][c])).filter((v) => v !== null);
          if (tongGhi === null || !vals.length) continue;
          const tongMay = MayTinhSo.LamTron(vals.reduce((a, b) => a.Cong(b), SoThapPhan.KHONG), soLe);
          if (!tongMay.Bang(tongGhi)) {
            ketQua.push({
              bang: bi, hang_tong: ri + 1, cot: c + 1,
              tieu_de_cot: tieuDe[c].trim(), nhan_dong: rows[ri].slice(0, 2).join(' ').trim(),
              gia_tri_ghi: rows[ri][c], tong_may: MayTinhSo.VietSoVn(tongMay, soLe),
              so_dong_cong: vals.length, khoi: viTriKhoi,
              luu_y: 'Nếu bảng có dòng nhóm/tiểu mục thì tổng máy có thể cộng trùng – Claude phải xem lại cấu trúc trước khi kết luận.',
            });
          }
        }
      }
      if (boCot.size) {
        ketQua.push({
          bang: bi,
          thong_tin: `Bỏ qua cột STT/tỷ lệ/năm: ${[...boCot].sort((a, b) => a - b).map((c) => String(c + 1)).join(', ')}. Cột tỷ lệ phải kiểm bằng chế độ 'kiem'.`,
        });
      }
    });
    return ketQua;
  }

  /**
   * Chế độ `chu`: đối chiếu số bằng số với "(bằng chữ: …)".
   * @param {Array<[number, string]>} doanText
   */
  KiemBangChu(doanText) {
    const ra = [];
    for (const [i, text] of doanText) {
      for (const m of text.matchAll(BoKiemTraSoLieu.BANG_CHU)) {
        const so = MayTinhSo.DocSoVn(m[1]);
        const chu = m[2].trim().replace(/\.+$/u, '');
        const gt = MayTinhSo.ChuSangSo(chu);
        const r = { doan: i, so: m[1], chu };
        if (so === null || gt === null) r.trang_thai = 'khong_doc_duoc';
        else if (so.Bang(gt)) r.trang_thai = 'dung';
        else {
          r.trang_thai = 'sai';
          r.chu_doc_ra = MayTinhSo.VietSoVn(gt, 2);
        }
        ra.push(r);
      }
    }
    return ra;
  }
}
