/**
 * Đóng gói các trang phép thử chặng 1A thành thư mục tự đủ trong `phat-hanh/thu-nghiem/`
 * (không commit), để tải lên hosting Mắt Bão hoặc phục vụ bằng máy chủ tĩnh cục bộ.
 * Mỗi trang được chép kèm tài nguyên cần dùng từ `thu-vien-ngoai/` và dữ liệu giả.
 * Thêm hai tệp nén cho Vibe Host (Mắt Bão) trong `phat-hanh/thu-nghiem/vibe-host/`:
 *   - `s1-tinh.zip`: trang S1 thuần tĩnh (index.html ở gốc tệp nén);
 *   - `s1-node.zip`: trang S1 + `may-chu.js`, `package.json` (máy chủ Node tự gắn header CSP).
 *
 * Chạy: node thu-nghiem/dong-goi-thu-nghiem.js
 */
import { cpSync, rmSync, mkdirSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
const DICH = join(GOC, 'phat-hanh', 'thu-nghiem');

/** Danh sách trang và tài nguyên kèm theo: [nguồn trong kho, đích trong trang]. */
const CAC_TRANG = {
  's1-csp': [
    ['thu-vien-ngoai/phong-chu', 'thu-vien-ngoai/phong-chu'],
  ],
  's2-cau-noi': [
    ['thu-vien-ngoai/phong-chu', 'thu-vien-ngoai/phong-chu'],
    ['kiem-thu/doi-chung/ca-01-to-trinh/mong-doi_trich-van-ban.json', 'du-lieu/mong-doi_trich-van-ban.json'],
    ['kiem-thu/doi-chung/ca-01-to-trinh/mong-doi_kiem-tra-tu-dong.json', 'du-lieu/mong-doi_kiem-tra-tu-dong.json'],
    ['du-lieu/cau-hinh-mac-dinh.json', 'du-lieu/cau-hinh-mac-dinh.json'],
    ['tham-chieu/skill-giai-doan-1/references/loai-van-ban.md', 'du-lieu/loai-van-ban.md'],
  ],
  's3-claude-ai': [
    ['thu-vien-ngoai/jszip', 'thu-vien-ngoai/jszip'],
    ['thu-vien-ngoai/phong-chu', 'thu-vien-ngoai/phong-chu'],
    ['kiem-thu/doi-chung/ca-01-to-trinh/dau-vao.docx', 'du-lieu/dau-vao.docx'],
  ],
};

export function DongGoi() {
  rmSync(DICH, { recursive: true, force: true });
  mkdirSync(DICH, { recursive: true });
  for (const [trang, taiNguyen] of Object.entries(CAC_TRANG)) {
    const nguonTrang = join(GOC, 'thu-nghiem', trang);
    if (!existsSync(nguonTrang)) continue;
    const dichTrang = join(DICH, trang);
    cpSync(nguonTrang, dichTrang, { recursive: true });
    for (const [nguon, dich] of taiNguyen) {
      cpSync(join(GOC, nguon), join(dichTrang, dich), { recursive: true });
    }
  }
  return DICH;
}

/** Nạp JSZip bản UMD trong kho (không cần gói npm). */
function NapJsZip() {
  const moDun = { exports: {} };
  const ma = readFileSync(join(GOC, 'thu-vien-ngoai', 'jszip', 'jszip.min.js'), 'utf8');
  vm.runInNewContext(ma, { module: moDun, exports: moDun.exports, Buffer, setImmediate, setTimeout, clearTimeout, Promise, Uint8Array, ArrayBuffer, TextEncoder, TextDecoder });
  return moDun.exports;
}

function LietKeTep(thuMuc) {
  return readdirSync(thuMuc).flatMap((ten) => {
    const duongDan = join(thuMuc, ten);
    return statSync(duongDan).isDirectory() ? LietKeTep(duongDan) : [duongDan];
  });
}

/** Nén nội dung các thư mục (không kèm tên thư mục) thành một tệp .zip. */
async function NenThuMuc(cacThuMuc, tepZip) {
  const JSZip = NapJsZip();
  const zip = new JSZip();
  for (const thuMuc of cacThuMuc) {
    for (const tep of LietKeTep(thuMuc)) zip.file(relative(thuMuc, tep).split(sep).join('/'), readFileSync(tep));
  }
  writeFileSync(tepZip, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}

export async function DongGoiVibeHost() {
  const thuMuc = join(DICH, 'vibe-host');
  mkdirSync(thuMuc, { recursive: true });
  const s1 = join(DICH, 's1-csp');
  await NenThuMuc([s1], join(thuMuc, 's1-tinh.zip'));
  await NenThuMuc([s1, join(GOC, 'thu-nghiem', 'vibe-host')], join(thuMuc, 's1-node.zip'));
  return thuMuc;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Đã đóng gói trang thử vào ${DongGoi()}`);
  console.log(`Tệp nén cho Vibe Host: ${await DongGoiVibeHost()}`);
}
