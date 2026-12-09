/**
 * Đóng gói các trang phép thử chặng 1A thành thư mục tự đủ trong `phat-hanh/thu-nghiem/`
 * (không commit), để kéo thả lên Netlify/Mắt Bão hoặc phục vụ bằng máy chủ tĩnh cục bộ.
 * Mỗi trang được chép kèm tài nguyên cần dùng từ `thu-vien-ngoai/` và dữ liệu giả.
 *
 * Chạy: node thu-nghiem/dong-goi-thu-nghiem.js
 */
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Đã đóng gói trang thử vào ${DongGoi()}`);
}
