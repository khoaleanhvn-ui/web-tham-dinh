// Dựng lại chỉ mục kho tĩnh (thiết kế QĐ-12, mục 7): kiểm mọi tệp JSON trong `kho-tinh/van-ban/` và `kho-tinh/mau/`
// theo `hop-dong/v1/du-lieu.schema.json`, rồi ghi `chi-muc.json` của từng thư mục.
// Cách dùng: chép tệp JSON xuất từ màn Thư viện (nút "Xuất") hoặc Thư viện mẫu ("Xuất cho kho chung") vào thư mục
// tương ứng, chạy `npm run kho-tinh`, rồi `npm run dong-goi`. Tuỳ chọn `--goc <thư mục>` (mặc định gốc kho mã).
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TrinhKiemTraHopDong } from '../dich-vu/TrinhKiemTraHopDong.js';

const GOC_KHO_MA = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * @param {string} thuMuc thư mục `kho-tinh/<loai>`
 * @param {'VanBanPhapLuat'|'MauVanBan'} luocDo
 * @param {(duLieu:object, tep:string) => object} taoMuc
 * @returns {{cacMuc:object[], cacLoi:string[]}}
 */
function QuetThuMuc(thuMuc, luocDo, taoMuc) {
  const cacMuc = [];
  const cacLoi = [];
  const daCo = new Map();
  if (!existsSync(thuMuc)) mkdirSync(thuMuc, { recursive: true });
  for (const tep of readdirSync(thuMuc).filter((t) => t.endsWith('.json') && t !== 'chi-muc.json').sort()) {
    let duLieu;
    try { duLieu = JSON.parse(readFileSync(join(thuMuc, tep), 'utf8')); } catch { cacLoi.push(`${tep}: không phải JSON`); continue; }
    const loi = TrinhKiemTraHopDong.KiemDuLieu(luocDo, duLieu);
    if (loi.length) { cacLoi.push(...loi.slice(0, 5).map((l) => `${tep}: ${l}`)); continue; }
    const muc = taoMuc(duLieu, tep);
    const khoaTrung = [muc.id, muc.soHieu && muc.soHieu.replace(/\s+/gu, '').toUpperCase()].filter(Boolean);
    const trung = khoaTrung.find((k) => daCo.has(k));
    if (trung) { cacLoi.push(`${tep}: trùng ${trung} với ${daCo.get(trung)}`); continue; }
    for (const k of khoaTrung) daCo.set(k, tep);
    cacMuc.push(muc);
  }
  return { cacMuc, cacLoi };
}

/** @param {string} goc thư mục chứa `kho-tinh/` @returns {{soVanBan:number, soMau:number, cacLoi:string[]}} */
export function CapNhatKhoTinh(goc = GOC_KHO_MA) {
  const ngayCapNhat = new Date().toISOString().slice(0, 10);
  const vb = QuetThuMuc(join(goc, 'kho-tinh', 'van-ban'), 'VanBanPhapLuat', (v, tep) => ({ id: v.id, soHieu: v.soHieu, trichYeu: v.trichYeu, hieuLuc: v.hieuLuc, tep }));
  const mau = QuetThuMuc(join(goc, 'kho-tinh', 'mau'), 'MauVanBan', (m, tep) => ({ id: m.id, ten: m.ten, loai: m.loai, tep }));
  const chiMucVb = { ngayCapNhat, vanBan: vb.cacMuc };
  const chiMucMau = { ngayCapNhat, mau: mau.cacMuc };
  const cacLoi = [...vb.cacLoi, ...mau.cacLoi,
    ...TrinhKiemTraHopDong.KiemDuLieu('ChiMucVanBan', chiMucVb), ...TrinhKiemTraHopDong.KiemDuLieu('ChiMucMau', chiMucMau)];
  writeFileSync(join(goc, 'kho-tinh', 'van-ban', 'chi-muc.json'), `${JSON.stringify(chiMucVb, null, 1)}\n`);
  writeFileSync(join(goc, 'kho-tinh', 'mau', 'chi-muc.json'), `${JSON.stringify(chiMucMau, null, 1)}\n`);
  return { soVanBan: vb.cacMuc.length, soMau: mau.cacMuc.length, cacLoi };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const k = process.argv.indexOf('--goc');
  const kq = CapNhatKhoTinh(k > 0 ? resolve(process.argv[k + 1]) : GOC_KHO_MA);
  for (const l of kq.cacLoi) console.error(`  ✗ ${l}`);
  console.log(`Kho tĩnh: ${kq.soVanBan} văn bản, ${kq.soMau} mẫu; ${kq.cacLoi.length} lỗi (tệp lỗi không vào chỉ mục).`);
  if (kq.cacLoi.length) process.exitCode = 1;
}
