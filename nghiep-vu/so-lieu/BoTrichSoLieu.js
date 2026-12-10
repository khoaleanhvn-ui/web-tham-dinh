import { ChuyenMauPython } from '../kiem-tra/ChuyenMauPython.js';
import { QuyTacChoTrong } from '../kiem-tra/QuyTacChoTrong.js';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';
import { TaiLieuXlsx } from '../../van-ban/TaiLieuXlsx.js';
import { LoiUngDung } from '../../loi/LoiUngDung.js';

/**
 * Trích các con số trong báo cáo nguồn kèm gợi ý nhãn (ky_nay / luy_ke / khong_ro), sao y `trich_so_lieu.py`.
 * Máy chỉ gợi ý; người dùng (hoặc AI) đọc câu gốc và quyết định ở bảng nhãn.
 */
export class BoTrichSoLieu {
  static LK = 'lũy\\s*kế|luỹ\\s*kế|lũy\\s*kết|từ\\s+đầu\\s+năm|đến\\s+nay|tính\\s+đến|tính\\s+từ|nâng\\s+tổng\\s+số|cộng\\s+dồn|tổng\\s+số\\s+từ';

  static KY = 'trong\\s+(tuần|tháng|quý|kỳ|năm|đợt)|tuần\\s+qua|tháng\\s+qua|kỳ\\s+này|tuần\\s+này|tháng\\s+này|phát\\s+sinh|mới\\s+(tiếp\\s+nhận|phát\\s+sinh)?';

  static NGAY = '\\d{1,2}/\\d{1,2}(/\\d{2,4})?|\\d{1,2}\\s*-\\s*\\d{1,2}/\\d{1,2}|ngày\\s+\\d{1,2}\\s+tháng\\s+\\d{1,2}(\\s+năm\\s+\\d{4})?|năm\\s+\\d{4}|(?<!trong\\s)(?:tháng|tuần)\\s+\\d{1,2}(?![\\d.,])|quý\\s+[IV\\d]+(?![\\d.,])';

  static SO_HIEU = '\\d{1,5}/(\\d{4}/)?[A-ZĐ][A-ZĐ0-9]*(-[A-ZĐ0-9]+)*';

  static SO = '(?<![\\w/,.])(\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?)(?![\\w/])';

  static DON_VI = '\\s*(%|hồ\\s+sơ|vụ|hộ|người|lượt|tỷ\\s+đồng|triệu\\s+đồng|nghìn\\s+đồng|đồng|văn\\s+bản|cuộc|buổi|trường\\s+hợp|ha|m2|km|con|cơ\\s+sở|doanh\\s+nghiệp|tin|bài)?';

  constructor() {
    this.soLieu = [];
    this.vanBan = new Map();
  }

  static Che(text, mau) {
    return text.replace(ChuyenMauPython.Tao(mau, 'g'), (m) => ' '.repeat(m.length));
  }

  static CoKhop(mau, s) {
    return ChuyenMauPython.Tim(mau, s, 'i') !== null;
  }

  /** Nhãn theo từ khoá gần nhất bên trái (trong cùng mệnh đề). */
  static NhanCho(trai, trongNgoac) {
    const B = BoTrichSoLieu;
    if (trongNgoac && B.CoKhop(B.LK, trongNgoac)) return 'luy_ke';
    const cacMenhDe = trai.split(ChuyenMauPython.Tao('[;.]\\s|,\\s(?=[^\\d])', 'g'));
    const menhDe = cacMenhDe[cacMenhDe.length - 1];
    const lk = ChuyenMauPython.TimTatCa(B.LK, menhDe, 'gi').map((m) => m.index + m[0].length);
    const ky = ChuyenMauPython.TimTatCa(B.KY, menhDe, 'gi').map((m) => m.index + m[0].length);
    if (!lk.length && !ky.length) return 'khong_ro';
    return (lk.length ? Math.max(...lk) : -1) > (ky.length ? Math.max(...ky) : -1) ? 'luy_ke' : 'ky_nay';
  }

  SoTrongCau(text, tep, viTri) {
    const B = BoTrichSoLieu;
    const sach = B.Che(B.Che(text, B.SO_HIEU), B.NGAY);
    let truoc = 0;
    for (const m of ChuyenMauPython.TimTatCa(B.SO, sach, 'g')) {
      const dau = m.index;
      const cuoi = dau + m[0].length;
      const trai = sach.slice(truoc, dau);
      let ngoac = '';
      const k = sach.slice(0, dau).lastIndexOf('(');
      if (k !== -1 && sach.indexOf(')', k) > dau) ngoac = sach.slice(k, dau);
      const reDv = ChuyenMauPython.Tao(B.DON_VI, 'iy');
      reDv.lastIndex = cuoi;
      const mDv = reDv.exec(sach);
      const dv = (mDv && mDv[1]) || '';
      let nhan = B.NhanCho(trai, ngoac);
      if (nhan === 'khong_ro' && ChuyenMauPython.KhopDau(`[^\\d;.()]{0,15}[(,]\\s*(${B.LK})`, sach.slice(cuoi, cuoi + 45), 'i')) {
        nhan = 'ky_nay';
      }
      this.soLieu.push({
        file: tep, vi_tri: viTri, so: m[0], don_vi: dv.trim(), nhan_goi_y: nhan,
        cau: text.slice(Math.max(0, dau - 120), cuoi + 60).replace(/\n/gu, ' ').trim(),
      });
      truoc = cuoi;
    }
  }

  VanBanTrong(text, tep, viTri) {
    for (const m of ChuyenMauPython.TimTatCa(BoTrichSoLieu.SO_HIEU, text, 'g')) {
      const khoa = m[0];
      if (!this.vanBan.has(khoa)) {
        this.vanBan.set(khoa, { so_hieu: khoa, nguon: [], ngu_canh: text.slice(Math.max(0, m.index - 60), m.index + khoa.length + 140).trim() });
      }
      this.vanBan.get(khoa).nguon.push(`${tep} (${viTri})`);
    }
  }

  static NhanCot(h) {
    const B = BoTrichSoLieu;
    if (B.CoKhop(B.LK, h)) return 'luy_ke';
    if (B.CoKhop(B.KY, h)) return 'ky_nay';
    return 'khong_ro';
  }

  async TuDocx(nhiPhan, tep) {
    const B = BoTrichSoLieu;
    const taiLieu = await TaiLieuDocx.Mo(nhiPhan);
    taiLieu.LayBangCapMot().forEach((tbl, k) => {
      const bi = k + 1;
      const hang = QuyTacChoTrong.LuoiO(tbl);
      if (!hang.length) return;
      const Chu = (tc) => QuyTacChoTrong.ChuCuaO(tc);
      let hdr = hang[0].map(Chu);
      if (hang.length > 1 && !hang[1].slice(1).some((c) => ChuyenMauPython.Tim(B.SO, Chu(c)))) {
        hdr = hdr.slice(0, hang[1].length).map((a, j) => `${a} ${Chu(hang[1][j])}`);
      }
      const nhanCot = hdr.map((h) => B.NhanCot(h));
      hang.forEach((cacO, h) => {
        const hi = h + 1;
        let nhanDong = cacO.length ? Chu(cacO[0]).trim() : '';
        if (!(cacO.length > 1 && !/^\p{Nd}+$/u.test(nhanDong))) {
          nhanDong = cacO.length > 1 ? Chu(cacO[1]).trim() : nhanDong;
        }
        cacO.forEach((tc, ci) => {
          const t = Chu(tc).trim().replaceAll(' ', '');
          if (hi === 1 || ci === 0 || !/^[\p{Nd}.,]+%?$/u.test(t)) return;
          this.soLieu.push({
            file: tep, vi_tri: `Bảng ${bi}, hàng ${hi}, cột ${ci + 1}`, so: t, don_vi: '',
            nhan_goi_y: ci < nhanCot.length ? nhanCot[ci] : 'khong_ro',
            cau: `[${nhanDong}] cột “${ci < hdr.length ? hdr[ci].trim() : ''}”`,
          });
        });
      });
    });
    for (const doan of taiLieu.LayDanhSachDoan()) {
      if (doan.LayViTriBang()) continue;
      const text = doan.LayChu();
      if (text.trim()) {
        this.SoTrongCau(text, tep, `đoạn ${doan.chiSo}`);
        this.VanBanTrong(text, tep, `đoạn ${doan.chiSo}`);
      }
    }
  }

  async TuXlsx(nhiPhan, tep) {
    const B = BoTrichSoLieu;
    const LaSo = (v) => /^[\p{Nd}.,]+$/u.test(v);
    for (const trang of (await TaiLieuXlsx.Mo(nhiPhan)).LayCacO()) {
      const hang = trang.hang;
      let hdrI = hang.findIndex((r) => r.filter((v) => v && !LaSo(v)).length >= 2);
      if (hdrI < 0) hdrI = 0;
      const hdr = hang.length ? hang[hdrI] : [];
      const nhanCot = hdr.map((h) => B.NhanCot(h));
      for (let ri = hdrI + 1; ri < hang.length; ri += 1) {
        const r = hang[ri];
        const nhanDong = r.find((v) => v && !LaSo(v)) || '';
        r.forEach((v, ci) => {
          if (!(/^-?\p{Nd}+(\.\p{Nd}+)?$/u.test(v) || /^[\p{Nd}.,]+%?$/u.test(v))) {
            if (v) this.VanBanTrong(v, tep, `${trang.ten}!${ri + 1}`);
            return;
          }
          this.soLieu.push({
            file: tep, vi_tri: `${trang.ten}!R${ri + 1}C${ci + 1}`, so: v, don_vi: '',
            nhan_goi_y: ci < nhanCot.length ? nhanCot[ci] : 'khong_ro',
            cau: `[${nhanDong}] cột “${ci < hdr.length ? hdr[ci] : ''}”`,
          });
        });
      }
    }
  }

  TuChu(text, tep) {
    text.split(/\r\n|[\n\r\v\f\u001c-\u001e\u0085\u2028\u2029]/u).forEach((dong, k) => {
      if (dong.trim()) {
        this.SoTrongCau(dong, tep, `dòng ${k + 1}`);
        this.VanBanTrong(dong, tep, `dòng ${k + 1}`);
      }
    });
  }

  /**
   * Trích một tệp nguồn (.docx, .xlsx, .txt, .md) – cộng dồn vào kết quả của bộ trích.
   * @param {string} tenTep
   * @param {Uint8Array|string} noiDung nhị phân (docx/xlsx) hoặc chữ (txt/md)
   * @throws {LoiUngDung} E_DINH_DANG_TEP
   */
  async TrichTuTep(tenTep, noiDung) {
    const duoi = tenTep.toLowerCase().split('.').pop();
    if (duoi === 'docx') await this.TuDocx(noiDung, tenTep);
    else if (duoi === 'xlsx' || duoi === 'xlsm') await this.TuXlsx(noiDung, tenTep);
    else if (duoi === 'txt' || duoi === 'md') this.TuChu(typeof noiDung === 'string' ? noiDung : new TextDecoder('utf-8').decode(noiDung), tenTep);
    else throw new LoiUngDung('E_DINH_DANG_TEP', `Chưa đọc được tệp “${tenTep}”. Hãy dùng .docx, .xlsx hoặc .txt (tệp .pdf, .doc, .xls: lưu lại thành .docx/.xlsx).`, { loai: duoi });
  }

  /** @returns {{so_lieu:object[], van_ban:object[]}} */
  LayKetQua() {
    return { so_lieu: this.soLieu, van_ban: [...this.vanBan.values()] };
  }
}
