// Kiểm thử trang sản phẩm (bản độc lập phat-hanh/doc-lap, có header CSP): AC-12 – 0 yêu cầu ra tên
// miền khác suốt luồng rà soát văn bản mẫu; không lỗi console; bản sửa và phiếu trình tải về được.
// Bản đóng gói được phục vụ bởi thu-nghiem/may-chu-tinh.js (playwright.config.js, cổng 4182).
import { test, expect } from '@playwright/test';

const GOC = 'http://127.0.0.1:4182/doc-lap/';
const LaNgoai = (url) => /^(https?|wss?):/u.test(url) && new URL(url).hostname !== '127.0.0.1';

test('trang sản phẩm: luồng rà soát nhanh văn bản mẫu, 0 yêu cầu ra ngoài', async ({ browser }) => {
  const nguCanh = await browser.newContext({ acceptDownloads: true });
  const yeuCauNgoai = [];
  const loiConsole = [];
  await nguCanh.route('**/*', (tuyen) => {
    if (LaNgoai(tuyen.request().url())) { yeuCauNgoai.push(tuyen.request().url()); return tuyen.abort(); }
    return tuyen.continue();
  });
  const trang = await nguCanh.newPage();
  trang.on('console', (tn) => { if (tn.type() === 'error') loiConsole.push(tn.text()); });
  trang.on('pageerror', (loi) => loiConsole.push(loi.message));

  const phanHoi = await trang.goto(GOC);
  expect(phanHoi.headers()['content-security-policy']).toContain("default-src 'self'");
  expect(phanHoi.headers()['content-security-policy']).toContain("frame-ancestors 'none'");

  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).click();
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: 'Xem kết quả' }).click({ timeout: 30000 });
  await expect(trang.locator('h1')).toHaveText('Kết quả rà soát');
  await trang.getByRole('button', { name: 'Tải về', exact: true }).click();

  const [taiBanSua] = await Promise.all([trang.waitForEvent('download'), trang.getByRole('button', { name: 'Tải bản sửa' }).click()]);
  expect(taiBanSua.suggestedFilename()).toMatch(/_ban-sua\.docx$/u);
  const [taiPhieu] = await Promise.all([trang.waitForEvent('download'), trang.getByRole('button', { name: 'Tải phiếu trình kết quả rà soát' }).click()]);
  expect(taiPhieu.suggestedFilename()).toMatch(/^Phieu-trinh-ra-soat_/u);

  expect(yeuCauNgoai).toEqual([]);
  expect(loiConsole).toEqual([]);
  await nguCanh.close();
});
