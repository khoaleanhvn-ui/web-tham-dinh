// QĐ-38 trên trang sản phẩm (phat-hanh/doc-lap, cổng 4182): áp dụng một đề xuất vào văn bản từ màn kết quả,
// rồi tải "Bản đã sửa" – văn bản sạch có chữ mới, không còn theo dõi thay đổi, tô vàng, chú thích. Dữ liệu: văn bản mẫu giả.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';

const GOC = 'http://127.0.0.1:4182/doc-lap/';

test.describe.configure({ timeout: 90000 });

test('áp dụng đề xuất thành chỗ sửa, tải bản đã sửa sạch có chữ mới', async ({ browser }) => {
  const nguCanh = await browser.newContext({ acceptDownloads: true });
  const trang = await nguCanh.newPage();
  const loiConsole = [];
  trang.on('pageerror', (loi) => loiConsole.push(loi.message));
  await trang.goto(GOC);
  await trang.getByRole('button', { name: 'Rà nhanh' }).click();
  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).click();
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: 'Xem kết quả' }).click({ timeout: 30000 });
  await expect(trang.locator('h1')).toHaveText('Kết quả rà soát');

  // Đề xuất "ngày không tồn tại 30/02/2026": ô nhập điền sẵn chữ gốc vì đề xuất của máy là câu hướng dẫn
  const mucNgay = trang.locator('li', { hasText: 'Ngày không tồn tại: 30/02/2026' });
  const nut = mucNgay.getByRole('button', { name: /^Áp dụng đề xuất M\d+ vào văn bản$/u });
  const maDeXuat = (await nut.getAttribute('aria-label')).match(/M\d+/u)[0];
  await nut.click();
  const o = trang.getByRole('dialog').getByRole('textbox');
  await expect(o).toHaveValue('30/02/2026');
  await o.fill('28/02/2026');
  await trang.getByRole('dialog').getByRole('button', { name: 'Áp dụng', exact: true }).click();
  await expect(trang.locator(`#muc-${maDeXuat}`)).toContainText('Đã áp dụng thành chỗ sửa');
  await expect(trang.locator('li', { hasText: '30/02/2026 → 28/02/2026' })).toContainText('Đã chấp nhận');

  await trang.getByRole('button', { name: 'Tải về', exact: true }).click();
  const [tai] = await Promise.all([trang.waitForEvent('download'), trang.getByRole('button', { name: 'Tải bản đã sửa' }).click()]);
  expect(tai.suggestedFilename()).toMatch(/_da-sua\.docx$/u);
  await expect(trang.getByRole('status').filter({ hasText: 'đã áp vào văn bản' })).toBeVisible();
  const tl = await TaiLieuDocx.Mo(new Uint8Array(await readFile(await tai.path())));
  const xml = await tl.zip.file(TaiLieuDocx.PHAN_CHINH).async('string');
  expect(xml).not.toMatch(/<w:(ins|del|commentReference|highlight)\b/u);
  const chu = tl.TrichVanBan().map((d) => d.text).join('\n');
  expect(chu).toContain('28/02/2026');
  expect(chu).not.toContain('30/02/2026');
  expect(loiConsole).toEqual([]);
  await nguCanh.close();
});
