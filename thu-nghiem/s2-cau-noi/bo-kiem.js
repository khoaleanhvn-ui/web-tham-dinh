// Phép thử S2 – bộ kiểm tối thiểu câu trả lời AI dán lại (thiết kế mục 6.4, bản rút gọn):
// tách khối json → mã gói, phần → khoá bắt buộc → neo có trong đoạn → tên miền nguồn.
// Mô-đun thuần, không chạm DOM.
import { DienMau, KY_HIEU_XUONG_DONG } from './goi-v0.js';

const TRUONG_BAT_BUOC = {
  sua_doi: ['doan', 'moi', 'nhom', 'ly_do'],
  de_xuat: ['nhom', 'muc_do', 'van_de', 'de_xuat'],
  phep_tinh: ['doan', 'mo_ta', 'bieu_thuc', 'gia_tri_ghi'],
};
const MUC_DO_HOP_LE = ['Trái quy định', 'Lỗi thời', 'Chưa rõ', 'Cần xác minh', 'Góp ý'];

/** Tìm đối tượng JSON cân ngoặc bắt đầu tại vị trí "{" (bỏ qua ngoặc trong chuỗi). */
function CatDoiTuong(chuoi, batDau) {
  let sau = 0;
  let trongChuoi = false;
  for (let i = batDau; i < chuoi.length; i++) {
    const c = chuoi[i];
    if (trongChuoi) {
      if (c === '\\') i++;
      else if (c === '"') trongChuoi = false;
    } else if (c === '"') trongChuoi = true;
    else if (c === '{') sau++;
    else if (c === '}' && --sau === 0) return chuoi.slice(batDau, i + 1);
  }
  return null;
}

function ThuDoc(chuoi) {
  try { return { duLieu: JSON.parse(chuoi) }; } catch { /* thử sửa ngoặc kép cong */ }
  const daSua = chuoi.replace(/[“”]/g, '"');
  if (daSua !== chuoi) {
    try { return { duLieu: JSON.parse(daSua), daSuaNgoacCong: true }; } catch { /* hỏng */ }
  }
  return null;
}

/**
 * Tách khối dữ liệu từ câu trả lời.
 * @returns {{duLieu?: object, cach?: string, loi?: string, daSuaNgoacCong?: boolean}}
 */
export function TachKhoiJson(vanBan) {
  const chu = vanBan.replace(/^﻿/, '');
  const cacKhoi = [];
  const reKhoi = /```[ \t]*([A-Za-z]*)[ \t]*\r?\n([\s\S]*?)```/g;
  let m;
  while ((m = reKhoi.exec(chu))) {
    const doc = ThuDoc(m[2].trim());
    if (doc && doc.duLieu && typeof doc.duLieu === 'object' && 'maGoi' in doc.duLieu) cacKhoi.push({ ...doc, nhan: m[1].toLowerCase() });
  }
  if (cacKhoi.length > 1) return { loi: `Có ${cacKhoi.length} khối dữ liệu; chỉ được có một.` };
  if (cacKhoi.length === 1) {
    const k = cacKhoi[0];
    return { duLieu: k.duLieu, cach: k.nhan === 'json' ? 'khối ```json' : `khối \`\`\`${k.nhan || ' (không nhãn)'}`, daSuaNgoacCong: k.daSuaNgoacCong };
  }
  // không có khối ``` hợp lệ: tìm đối tượng JSON trần có "maGoi" (lần hai: sau khi đổi ngoặc kép cong)
  const chuThang = chu.replace(/[“”]/g, '"');
  for (const [nguon, daSua] of [[chu, false], [chuThang, true]]) {
    if (daSua && chuThang === chu) break;
    for (let i = nguon.indexOf('{'); i >= 0; i = nguon.indexOf('{', i + 1)) {
      const ung = CatDoiTuong(nguon, i);
      if (!ung || !ung.includes('maGoi')) continue;
      const doc = ThuDoc(ung);
      if (doc && doc.duLieu && typeof doc.duLieu === 'object' && 'maGoi' in doc.duLieu) {
        return { duLieu: doc.duLieu, cach: 'JSON trần (không có khối ```)', daSuaNgoacCong: daSua || doc.daSuaNgoacCong };
      }
    }
  }
  return { loi: 'Không tìm thấy khối dữ liệu JSON có "maGoi" trong câu trả lời.' };
}

function DemLanXuatHien(chuoi, con) {
  if (!con) return 0;
  let dem = 0;
  for (let i = chuoi.indexOf(con); i >= 0; i = chuoi.indexOf(con, i + 1)) dem++;
  return dem;
}

/** Phân loại một link theo danh sách nguồn hợp lệ (QĐ-11). */
export function PhanLoaiNguon(nguon, nguonTraCuu) {
  const cacLink = String(nguon || '').match(/https?:\/\/[^\s)"'<>]+/g) || [];
  if (!cacLink.length) return { loai: 'khong-link', nhan: 'Cần xác minh (không có link)' };
  for (const link of cacLink) {
    let mien;
    try { mien = new URL(link).hostname.toLowerCase(); } catch { continue; }
    const khop = nguonTraCuu.find((n) => n.mien.some((d) => mien === d || mien.endsWith(`.${d}`)));
    if (khop && link.startsWith('https://')) {
      return { loai: 'hop-le', link, nhan: `hợp lệ – ${khop.ten}${khop.mien.includes('thuvienphapluat.vn') ? ' (nguồn thứ cấp)' : ''}` };
    }
  }
  return { loai: 'ngoai-danh-sach', link: cacLink[0], nhan: 'Cần xác minh (link ngoài danh sách nguồn)' };
}

/**
 * Kiểm câu trả lời.
 * @param {string} vanBan câu trả lời dán vào
 * @param {object} goi gói đã dựng (maGoi, phan, cacKhoa, cacDoan)
 * @param {object} cauHinh (nguon_tra_cuu)
 * @param {string} mauSua nội dung loi-nhac/sua-ket-qua.md
 * @returns {{cacCau: {dat: boolean|null, cau: string}[], cacLoi: string[], tomTat: object, cauNhacSua: string, cacNguon: object[]}}
 */
export function KiemTraTraLoi(vanBan, goi, cauHinh, mauSua) {
  const cacCau = [];
  const cacLoi = [];
  const tomTat = { soKyTuDan: vanBan.length };
  const cacNguon = [];
  const Ghi = (dat, cau) => cacCau.push({ dat, cau });
  const Loi = (cau) => { cacLoi.push(cau); Ghi(false, cau); };
  const KetThuc = () => ({
    cacCau, cacLoi, tomTat, cacNguon,
    cauNhacSua: cacLoi.length ? DienMau(mauSua, { MA_GOI: goi.maGoi, PHAN: goi.phan, CAC_LOI: cacLoi.map((l) => `- ${l}`).join('\n') }) : '',
  });

  if (!vanBan.trim()) { Loi('Chưa dán câu trả lời.'); return KetThuc(); }

  // 1. tách khối
  const tach = TachKhoiJson(vanBan);
  tomTat.dinhDang = tach.loi ? 'không tách được' : tach.cach;
  if (tach.loi) { Loi(tach.loi); return KetThuc(); }
  Ghi(tach.cach === 'khối ```json', `Đã tách được khối dữ liệu (dạng ${tach.cach}).`);
  if (tach.daSuaNgoacCong) Ghi(null, 'Câu trả lời có ngoặc kép cong “ ”, trang đã tự đổi thành ngoặc thẳng.');
  const d = tach.duLieu;

  // 2. mã gói, phần
  tomTat.maGoi = d.maGoi === goi.maGoi ? 'đúng' : 'sai';
  if (d.maGoi === goi.maGoi) Ghi(true, `Mã gói đúng (${goi.maGoi}).`);
  else Loi(`Mã gói sai: câu trả lời ghi "${d.maGoi}", gói đang chờ là "${goi.maGoi}".`);
  if (d.phan === goi.phan) Ghi(true, `Phần đúng (${goi.phan}).`);
  else Loi(`"phan" phải là "${goi.phan}", câu trả lời ghi "${d.phan}".`);

  // 3. khoá
  const khoaThua = Object.keys(d).filter((k) => !['maGoi', 'phan', 'ketQua'].includes(k));
  if (!d.ketQua || typeof d.ketQua !== 'object' || Array.isArray(d.ketQua)) {
    tomTat.khoa = 'thiếu ketQua';
    Loi('Thiếu khoá "ketQua" (phải là một đối tượng).');
    return KetThuc();
  }
  const khoaKetQuaThua = Object.keys(d.ketQua).filter((k) => !goi.cacKhoa.includes(k));
  const khoaKetQuaThieu = goi.cacKhoa.filter((k) => !(k in d.ketQua));
  if (khoaThua.length) Loi(`Có khoá ngoài mẫu: ${khoaThua.join(', ')}.`);
  if (khoaKetQuaThua.length) Loi(`"ketQua" có khoá ngoài mẫu: ${khoaKetQuaThua.join(', ')}.`);
  if (khoaKetQuaThieu.length) Ghi(null, `"ketQua" thiếu khoá ${khoaKetQuaThieu.join(', ')} (coi như không có kết quả).`);
  tomTat.khoa = khoaThua.length || khoaKetQuaThua.length ? 'thừa khoá' : (khoaKetQuaThieu.length ? 'thiếu khoá' : 'đủ');
  if (tomTat.khoa === 'đủ') Ghi(true, 'Các khoá đúng mẫu.');

  // 4. trường bắt buộc và neo
  const chuDoan = new Map(goi.cacDoan.map((x) => [x.doan, x.text]));
  const BoKyHieu = (s) => String(s).split(KY_HIEU_XUONG_DONG).join('\n');
  for (const khoa of goi.cacKhoa) {
    const ds = d.ketQua[khoa];
    if (ds === undefined) continue;
    if (!Array.isArray(ds)) { Loi(`"${khoa}" phải là mảng.`); continue; }
    let dungNeo = 0;
    const loiMuc = [];
    ds.forEach((muc, viTri) => {
      const nhanMuc = `${khoa}[${viTri}]${muc && muc.doan !== undefined ? ` (đoạn ${muc.doan})` : ''}`;
      if (!muc || typeof muc !== 'object') { loiMuc.push(`${nhanMuc}: không phải đối tượng`); return; }
      const thieu = TRUONG_BAT_BUOC[khoa].filter((t) => muc[t] === undefined || muc[t] === '');
      if (khoa === 'sua_doi' && !muc.cu && !muc.chen_sau) thieu.push('cu hoặc chen_sau');
      if (khoa === 'de_xuat' && muc.doan !== null && muc.doan !== undefined && !muc.neo) thieu.push('neo');
      if (thieu.length) { loiMuc.push(`${nhanMuc}: thiếu ${thieu.join(', ')}`); return; }
      if (khoa === 'de_xuat' && !MUC_DO_HOP_LE.includes(muc.muc_do)) loiMuc.push(`${nhanMuc}: "muc_do" "${muc.muc_do}" không thuộc ${MUC_DO_HOP_LE.join(', ')}`);
      if (khoa === 'de_xuat' && (muc.doan === null || muc.doan === undefined)) { dungNeo++; return; }
      const chu = chuDoan.get(muc.doan);
      if (chu === undefined) { loiMuc.push(`${nhanMuc}: không có đoạn số ${muc.doan}`); return; }
      if (khoa === 'sua_doi') {
        const neo = BoKyHieu(muc.cu || muc.chen_sau);
        const soLan = DemLanXuatHien(chu, neo);
        const lan = Number.isInteger(muc.lan) ? muc.lan : 1;
        if (soLan === 0) loiMuc.push(`${nhanMuc}: chữ "${neo}" không có trong đoạn ${muc.doan}`);
        else if (lan > soLan) loiMuc.push(`${nhanMuc}: "lan" = ${lan} nhưng "${neo}" chỉ xuất hiện ${soLan} lần`);
        else dungNeo++;
      } else if (khoa === 'de_xuat') {
        if (DemLanXuatHien(chu, BoKyHieu(muc.neo)) === 0) loiMuc.push(`${nhanMuc}: neo "${muc.neo}" không có trong đoạn ${muc.doan}`);
        else dungNeo++;
      } else if (khoa === 'phep_tinh') {
        const cacSo = [...String(muc.bieu_thuc).matchAll(/vn\('([^']*)'\)/g)].map((x) => x[1]);
        const soKhongCo = cacSo.filter((s) => !chu.includes(s));
        const conLai = String(muc.bieu_thuc).replace(/vn\('[^']*'\)/g, '').replace(/\b(sum|round|abs)\b/g, '');
        if (!cacSo.length) loiMuc.push(`${nhanMuc}: biểu thức không có số nào bọc vn('…')`);
        else if (soKhongCo.length) loiMuc.push(`${nhanMuc}: số ${soKhongCo.map((s) => `"${s}"`).join(', ')} không có trong đoạn ${muc.doan}`);
        else if (/[^0-9+\-*/()., \t]/.test(conLai)) loiMuc.push(`${nhanMuc}: biểu thức có ký tự ngoài + - * / ( ) và hàm cho phép`);
        else dungNeo++;
      }
    });
    tomTat[khoa] = `${dungNeo}/${ds.length}`;
    if (!ds.length) Ghi(null, `"${khoa}": không có mục nào.`);
    else if (!loiMuc.length) Ghi(true, `"${khoa}": ${ds.length} mục, tất cả đúng neo.`);
    else {
      Ghi(false, `"${khoa}": ${dungNeo}/${ds.length} mục đúng; ${loiMuc.length} mục có vấn đề.`);
      for (const l of loiMuc) Loi(l);
    }
  }

  // 5. nguồn pháp lý
  const dsDeXuat = Array.isArray(d.ketQua.de_xuat) ? d.ketQua.de_xuat : [];
  const dem = { 'hop-le': 0, 'ngoai-danh-sach': 0, 'khong-link': 0 };
  for (const muc of dsDeXuat) {
    if (!muc || (muc.nhom !== 'Pháp lý' && !muc.nguon)) continue;
    const pl = PhanLoaiNguon(muc.nguon, cauHinh.nguon_tra_cuu);
    dem[pl.loai]++;
    cacNguon.push({ doan: muc.doan, neo: muc.neo, ...pl });
  }
  tomTat.nguon = `hợp lệ ${dem['hop-le']}, ngoài danh sách ${dem['ngoai-danh-sach']}, không link ${dem['khong-link']}`;
  if (cacNguon.length) Ghi(dem['hop-le'] === cacNguon.length ? true : null, `Đề xuất pháp lý: ${tomTat.nguon}.`);
  return KetThuc();
}

/** Dòng tóm tắt để chép vào phiếu thử. */
export function DongTomTat(tomTat, goi, tenAi) {
  return [
    `S2 · ${tenAi || 'AI ?'} · gói ${goi.maGoi} (${goi.soKyTu} ký tự)`,
    `định dạng: ${tomTat.dinhDang || '-'}`,
    `mã gói: ${tomTat.maGoi || '-'}`,
    `khoá: ${tomTat.khoa || '-'}`,
    `sửa đổi đúng neo: ${tomTat.sua_doi || '-'}`,
    `đề xuất đúng neo: ${tomTat.de_xuat || '-'}`,
    `phép tính số có thật: ${tomTat.phep_tinh || '-'}`,
    `nguồn: ${tomTat.nguon || '-'}`,
    `ký tự dán lại: ${tomTat.soKyTuDan}`,
  ].join(' | ');
}
