// Phép thử S3 (chặng 1A) – phần tự động: kiểm logic trang thử trước khi luồng 1 đăng artifact.
// (1) Ngoài claude.ai: các khả năng nền tảng báo "Không có", trang không treo, JSZip đọc được .docx.
// (2) Giả lập window.claude.use (user, db giới hạn 300 KB, sample, downloads; "user" trả lời muộn 12 giây
//     để kiểm nhánh chờ quá 10 giây). Kết quả thật phải thử trên claude.ai theo docs/phieu-thu-nghiem-1a.md.
import { test, expect } from '@playwright/test';

const Hang = (page, so) => page.locator(`#bang-kha-nang tr[data-so="${so}"]`);

test('[S3] ngoài claude.ai: báo không có khả năng nền tảng, vẫn đọc được .docx bằng JSZip', async ({ page }) => {
  await page.goto('/s3-claude-ai/');
  await page.locator('body[data-san-sang="1"]').waitFor();
  await expect(Hang(page, '1')).toHaveAttribute('data-trang-thai', 'khong-dat');
  for (const so of ['2', '3', '4', '5']) await expect(Hang(page, so)).toHaveAttribute('data-trang-thai', 'khong-dat');
  await expect(Hang(page, '6')).toHaveAttribute('data-trang-thai', 'dat');
  await expect(Hang(page, '7')).toHaveAttribute('data-trang-thai', 'dat');
  await page.getByRole('button', { name: /8b\./ }).click();
  await expect(Hang(page, '8')).toHaveAttribute('data-trang-thai', 'dat');
  await page.locator('#o-chon-tep').setInputFiles(new URL('../doi-chung/ca-01-to-trinh/dau-vao.docx', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  await expect(Hang(page, '8').locator('td').nth(3)).toContainText('Tệp chọn "dau-vao.docx"');
  console.log(`\nS3 ngoài claude.ai – ${await page.locator('#dong-tom-tat').textContent()}`);
});

test('[S3] giả lập claude.use: user trả lời muộn, db ghi/đọc, đo kích thước, sample, downloads', async ({ page }) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    const kho = new Map();
    const GIOI_HAN = 300 * 1024;
    const db = Object.freeze({
      doc: (duongDan) => ({
        set: async (gt) => {
          if (JSON.stringify(gt).length > GIOI_HAN) { const loi = new Error('Tài liệu quá lớn'); loi.code = 'too_large'; throw loi; }
          kho.set(duongDan, JSON.parse(JSON.stringify(gt)));
        },
        get: async () => ({ exists: kho.has(duongDan), data: () => kho.get(duongDan) }),
        delete: async () => { kho.delete(duongDan); },
      }),
    });
    const user = Object.freeze({ id: async () => 'nguoi-dung-gia-123', isOwner: async () => true, me: async () => ({ id: 'nguoi-dung-gia-123' }) });
    const sample = Object.assign(async () => ({ text: 'Hà Nội.', truncated: false }), {});
    const downloads = Object.freeze({ save: async () => ({ status: 'saved' }) });
    const tre = { user: 12000, db: 50, sample: 50, downloads: 50 };
    const giaTri = { user, db, sample, downloads };
    window.claude = { use: (ten) => new Promise((xong) => setTimeout(() => xong(giaTri[ten] || null), tre[ten] || 0)) };
  });
  await page.goto('/s3-claude-ai/');
  await page.locator('body[data-san-sang="1"]').waitFor();
  await expect(Hang(page, '1')).toHaveAttribute('data-trang-thai', 'dat');
  // user chưa trả lời sau 10 giây → "Chưa trả lời", rồi có
  await expect(Hang(page, '2')).toHaveAttribute('data-trang-thai', 'cho', { timeout: 11500 });
  await expect(Hang(page, '2').locator('td').nth(2)).toHaveText('Chưa trả lời');
  await expect(Hang(page, '2')).toHaveAttribute('data-trang-thai', 'dat', { timeout: 5000 });
  await expect(Hang(page, '3')).toHaveAttribute('data-trang-thai', 'dat');
  await page.getByRole('button', { name: /^9\./ }).click();
  await expect(Hang(page, '9').locator('td').nth(2)).toHaveText('≥ 200 KB');
  await expect(Hang(page, '9').locator('td').nth(3)).toContainText('lỗi đầu tiên ở 400 KB: too_large');
  await page.getByRole('button', { name: /^4\./ }).click();
  await expect(Hang(page, '4')).toHaveAttribute('data-trang-thai', 'dat');
  await page.getByRole('button', { name: /^5\./ }).click();
  await expect(Hang(page, '5')).toHaveAttribute('data-trang-thai', 'dat');
  console.log(`\nS3 giả lập – ${await page.locator('#dong-tom-tat').textContent()}`);
});
