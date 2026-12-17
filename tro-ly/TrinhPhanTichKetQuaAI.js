import { LoiUngDung } from '../loi/LoiUngDung.js';

/**
 * Đọc câu trả lời AI dán lại: tách khối JSON, kiểm mã gói và phần, kiểm lược đồ (khoá, trường bắt buộc).
 * Kiểm neo, nguồn, phép tính do tầng Nghiệp vụ làm sau.
 */
export class TrinhPhanTichKetQuaAI {
  static TRUONG_BAT_BUOC = Object.freeze({
    sua_doi: ['doan', 'nhom', 'ly_do'],
    de_xuat: ['nhom', 'muc_do', 'van_de', 'de_xuat'],
    ['phep_tinh']: ['doan', 'mo_ta', 'bieu_thuc', 'gia_tri_ghi'],
  });

  static MUC_DO_HOP_LE = ['Trái quy định', 'Lỗi thời', 'Chưa rõ', 'Cần xác minh', 'Góp ý'];

  static KIEU_DOAN_HOP_LE = ['TieuDe1', 'TieuDe2', 'Doan'];

  /** Khối dữ liệu đặt trong cặp ``` (có hoặc không có tên ngôn ngữ). */
  static MAU_KHOI_RAO = /```[ \t]*([A-Za-z]*)[ \t]*\r?\n([\s\S]*?)```/gu;

  /**
   * Tách chữ dán vào thành từng câu trả lời (QĐ-43): mỗi khối dữ liệu có `maGoi` mang cặp (mã gói, phần) riêng là một
   * câu trả lời. Chỉ một khối, hoặc có khối trùng cặp (mã gói, phần) → trả nguyên chữ để `TachKhoiJson` xử lý như cũ.
   * @param {string} vanBan
   * @returns {string[]}
   */
  static TachCacCauTraLoi(vanBan) {
    const T = TrinhPhanTichKetQuaAI;
    const chu = String(vanBan || '');
    const cacKhoi = [];
    for (const m of chu.matchAll(T.MAU_KHOI_RAO)) {
      const doc = T.ThuDoc(m[2].trim());
      if (doc && T.CoMaGoi(doc.duLieu)) cacKhoi.push({ chu: m[0], duLieu: doc.duLieu });
    }
    if (!cacKhoi.length) {
      for (let i = chu.indexOf('{'); i >= 0; i = chu.indexOf('{', i + 1)) {
        const ung = T.CatDoiTuong(chu, i);
        if (!ung || !ung.includes('maGoi')) continue;
        const doc = T.ThuDoc(ung);
        if (!doc || !T.CoMaGoi(doc.duLieu)) continue;
        cacKhoi.push({ chu: ung, duLieu: doc.duLieu });
        i += ung.length - 1;
      }
    }
    const cacKhoa = cacKhoi.map((k) => `${k.duLieu.maGoi}|${String(k.duLieu.phan || '').replace(/\s+/gu, '')}`);
    if (cacKhoi.length < 2 || new Set(cacKhoa).size !== cacKhoa.length) return [chu];
    return cacKhoi.map((k) => k.chu);
  }

  /** Kiểm "duThao" (phần việc SoanDanY) → {duThao|null, cacLoi}. */
  static KiemDuThao(ds) {
    const cacLoi = [];
    if (!ds || typeof ds !== 'object' || Array.isArray(ds) || !Array.isArray(ds.doan)) {
      return { duThao: null, cacLoi: ['"duThao" phải là đối tượng có "tieuDe" và mảng "doan".'] };
    }
    const doan = [];
    ds.doan.forEach((d, viTri) => {
      if (!d || typeof d !== 'object' || !TrinhPhanTichKetQuaAI.KIEU_DOAN_HOP_LE.includes(d.kieu) || typeof d.noiDung !== 'string' || !d.noiDung.trim()) {
        cacLoi.push(`duThao.doan[${viTri}]: cần {"kieu": TieuDe1|TieuDe2|Doan, "noiDung": chữ}.`);
        return;
      }
      doan.push({ kieu: d.kieu, noiDung: d.noiDung });
    });
    return { duThao: { tieuDe: typeof ds.tieuDe === 'string' ? ds.tieuDe : '', doan }, cacLoi };
  }

  /** Cắt đối tượng JSON cân ngoặc bắt đầu tại "{" (bỏ qua ngoặc trong chuỗi). */
  static CatDoiTuong(chuoi, batDau) {
    let sau = 0;
    let trongChuoi = false;
    for (let i = batDau; i < chuoi.length; i += 1) {
      const c = chuoi[i];
      if (trongChuoi) {
        if (c === '\\') i += 1;
        else if (c === '"') trongChuoi = false;
      } else if (c === '"') trongChuoi = true;
      else if (c === '{') sau += 1;
      else if (c === '}') {
        sau -= 1;
        if (sau === 0) return chuoi.slice(batDau, i + 1);
      }
    }
    return null;
  }

  static ThuDoc(chuoi) {
    try { return { duLieu: JSON.parse(chuoi) }; } catch { /* thử đổi ngoặc kép cong */ }
    const daSua = chuoi.replace(/[“”]/gu, '"');
    if (daSua !== chuoi) {
      try { return { duLieu: JSON.parse(daSua), daSuaNgoacCong: true }; } catch { /* hỏng */ }
    }
    return null;
  }

  static CoMaGoi(x) {
    return x && typeof x === 'object' && !Array.isArray(x) && 'maGoi' in x;
  }

  /**
   * @param {string} vanBan
   * @returns {{duLieu:object, daSuaNgoacCong?:boolean}}
   * @throws {LoiUngDung} E_KET_QUA_SAI_DINH_DANG
   */
  static TachKhoiJson(vanBan) {
    const T = TrinhPhanTichKetQuaAI;
    const chu = String(vanBan || '').replace(/^﻿/u, '');
    if (!chu.trim()) throw new LoiUngDung('E_KET_QUA_SAI_DINH_DANG', 'Chưa dán câu trả lời của AI.');
    const cacKhoi = [];
    for (const m of chu.matchAll(T.MAU_KHOI_RAO)) {
      const doc = T.ThuDoc(m[2].trim());
      if (doc && T.CoMaGoi(doc.duLieu)) cacKhoi.push(doc);
    }
    if (cacKhoi.length > 1) throw new LoiUngDung('E_KET_QUA_SAI_DINH_DANG', `Câu trả lời có ${cacKhoi.length} khối dữ liệu; chỉ được có một. Dán từng câu trả lời một.`);
    if (cacKhoi.length === 1) return cacKhoi[0];
    const thang = chu.replace(/[“”]/gu, '"');
    for (const [nguon, daSua] of [[chu, false], [thang, true]]) {
      if (daSua && thang === chu) break;
      for (let i = nguon.indexOf('{'); i >= 0; i = nguon.indexOf('{', i + 1)) {
        const ung = T.CatDoiTuong(nguon, i);
        if (!ung || !ung.includes('maGoi')) continue;
        const doc = T.ThuDoc(ung);
        if (doc && T.CoMaGoi(doc.duLieu)) return { duLieu: doc.duLieu, daSuaNgoacCong: daSua || doc.daSuaNgoacCong };
      }
    }
    throw new LoiUngDung('E_KET_QUA_SAI_DINH_DANG', 'Câu trả lời của AI chưa có phần kết quả theo mẫu. Hãy dán toàn bộ câu trả lời; nếu AI quên, nhắc AI trả lời đúng theo “MẪU CÂU TRẢ LỜI” trong gói lệnh.');
  }

  /**
   * Tìm gói đang chờ khớp mã gói và phần.
   * @param {object} duLieu
   * @param {object[]} cacGoi các gói của phiên (maGoi, phan {so,tong}, trangThai)
   * @returns {object} gói
   * @throws {LoiUngDung} E_SAI_MA_GOI
   */
  static KiemTraMaGoi(duLieu, cacGoi) {
    const cungMa = cacGoi.filter((g) => g.maGoi === duLieu.maGoi);
    if (!cungMa.length) {
      throw new LoiUngDung('E_SAI_MA_GOI', `Kết quả này của gói ${duLieu.maGoi || '(không có mã)'}, không phải gói của phiên đang mở.`, { maGoi: duLieu.maGoi || null });
    }
    const goi = cungMa.find((g) => `${g.phan.so}/${g.phan.tong}` === String(duLieu.phan || '').replace(/\s+/gu, ''));
    if (!goi) {
      throw new LoiUngDung('E_SAI_MA_GOI', `Phần "${duLieu.phan}" không có trong gói ${duLieu.maGoi} (gói có ${cungMa[0].phan.tong} phần).`, { maGoi: duLieu.maGoi });
    }
    if (goi.trangThai === 'Huy') throw new LoiUngDung('E_SAI_MA_GOI', `Gói ${goi.maGoi} đã bị huỷ (đã tạo gói mới). Hãy dùng gói mới.`, { maGoi: goi.maGoi });
    // Gói đã nhận một phần, còn mục thiếu (L-007): nhận thêm một câu trả lời bổ sung
    if (goi.trangThai === 'DaNhan' && goi.choBoSung) return goi;
    if (goi.trangThai === 'DaNhan') throw new LoiUngDung('E_SAI_MA_GOI', `Phần ${duLieu.phan} của gói ${goi.maGoi} đã nhận rồi.`, { maGoi: goi.maGoi });
    return goi;
  }

  /**
   * Kiểm khoá và trường bắt buộc; mục sai được bỏ, ghi lỗi để tạo câu nhắc sửa.
   * @param {object} duLieu
   * @param {{cacKhoa:string[]}} goi
   * @returns {{ketQua:object, cacLoi:string[]}}
   * @throws {LoiUngDung} E_KET_QUA_SAI_DINH_DANG khi thiếu `ketQua`
   */
  static KiemTraLuocDo(duLieu, goi) {
    const T = TrinhPhanTichKetQuaAI;
    const kq = duLieu.ketQua;
    if (!kq || typeof kq !== 'object' || Array.isArray(kq)) {
      throw new LoiUngDung('E_KET_QUA_SAI_DINH_DANG', 'Câu trả lời của AI thiếu phần kết quả. Hãy gửi câu nhắc sửa cho AI rồi dán lại câu trả lời mới.', { cacLoi: ['Thiếu khoá "ketQua" (phải là một đối tượng).'] });
    }
    const cacLoi = [];
    const ra = {};
    for (const k of Object.keys(kq)) if (!goi.cacKhoa.includes(k)) cacLoi.push(`"ketQua" có khoá ngoài mẫu: ${k}.`);
    for (const khoa of goi.cacKhoa) {
      const ds = kq[khoa];
      if (ds === undefined || ds === null) continue;
      if (khoa === 'duThao') {
        const { duThao, cacLoi: loiDuThao } = T.KiemDuThao(ds);
        cacLoi.push(...loiDuThao);
        if (duThao && duThao.doan.length) ra.duThao = duThao;
        continue;
      }
      if (khoa === 'so_lieu') {
        if (typeof ds !== 'object' || Array.isArray(ds) || !Array.isArray(ds.nguon) || !Array.isArray(ds.chi_tieu) || !Array.isArray(ds.gia_tri)) {
          cacLoi.push('"so_lieu" phải có các mảng "nguon", "chi_tieu", "gia_tri".');
        } else ra.so_lieu = ds;
        continue;
      }
      if (!Array.isArray(ds)) { cacLoi.push(`"${khoa}" phải là mảng.`); continue; }
      ra[khoa] = [];
      ds.forEach((muc, viTri) => {
        const nhan = `${khoa}[${viTri}]${muc && muc.doan !== undefined ? ` (đoạn ${muc.doan})` : ''}`;
        if (!muc || typeof muc !== 'object' || Array.isArray(muc)) { cacLoi.push(`${nhan}: không phải đối tượng.`); return; }
        const thieu = T.TRUONG_BAT_BUOC[khoa].filter((t) => muc[t] === undefined || muc[t] === '');
        if (khoa === 'sua_doi' && !muc.cu && !muc.chen_sau) thieu.push('cu hoặc chen_sau');
        if (khoa === 'sua_doi' && (muc.moi === undefined || muc.moi === null)) thieu.push('moi');
        if (khoa === 'de_xuat' && muc.doan !== null && muc.doan !== undefined && !muc.neo) thieu.push('neo');
        if (thieu.length) { cacLoi.push(`${nhan}: thiếu ${thieu.join(', ')}.`); return; }
        if ((khoa === 'sua_doi' || khoa === 'phep_tinh') && !Number.isInteger(muc.doan)) { cacLoi.push(`${nhan}: "doan" phải là số nguyên.`); return; }
        if (khoa === 'de_xuat' && muc.doan !== null && muc.doan !== undefined && !Number.isInteger(muc.doan)) { cacLoi.push(`${nhan}: "doan" phải là số nguyên hoặc null.`); return; }
        if (khoa === 'de_xuat' && !T.MUC_DO_HOP_LE.includes(muc.muc_do)) {
          cacLoi.push(`${nhan}: "muc_do" "${muc.muc_do}" không thuộc ${T.MUC_DO_HOP_LE.join(', ')}.`);
          return;
        }
        const sach = {};
        for (const [t, v] of Object.entries(muc)) if (t !== 'id' && (typeof v === 'string' || typeof v === 'number' || v === null)) sach[t] = v;
        ra[khoa].push(sach);
      });
    }
    return { ketQua: ra, cacLoi };
  }
}
