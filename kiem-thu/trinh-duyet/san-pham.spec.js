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

// QĐ-36: Vibe Host không gửi được header frame-ancestors. Bỏ header khỏi phản hồi để kiểm riêng lớp
// tự chặn trong mã: bản độc lập bị nhúng khung thì không khởi động; bản claude.ai (chạy trong khung) vẫn chạy.
test('trang sản phẩm: bản độc lập từ chối chạy khi bị nhúng khung, bản claude.ai vẫn chạy', async ({ browser }) => {
  const nguCanh = await browser.newContext();
  await nguCanh.route('http://127.0.0.1:4182/khung-thu/*', (tuyen) => {
    const ban = tuyen.request().url().endsWith('/claude-ai') ? 'claude-ai' : 'doc-lap';
    return tuyen.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html><iframe title="khung" src="/${ban}/" width="900" height="600"></iframe>` });
  });
  await nguCanh.route(/\/(doc-lap|claude-ai)\/$/u, async (tuyen) => {
    const phanHoi = await tuyen.fetch();
    const header = { ...phanHoi.headers() };
    delete header['content-security-policy'];
    delete header['x-frame-options'];
    return tuyen.fulfill({ response: phanHoi, headers: header });
  });
  const trang = await nguCanh.newPage();

  await trang.goto('http://127.0.0.1:4182/khung-thu/doc-lap');
  const khungDocLap = trang.frameLocator('iframe');
  await expect(khungDocLap.locator('.dan-nhap')).toHaveText(/chỉ chạy khi mở trực tiếp/u);
  await expect(khungDocLap.getByRole('button', { name: 'Chọn tệp từ máy' })).toHaveCount(0);

  await trang.goto('http://127.0.0.1:4182/khung-thu/claude-ai');
  await expect(trang.frameLocator('iframe').getByRole('button', { name: 'Chọn tệp từ máy' })).toBeVisible({ timeout: 15000 });
  await nguCanh.close();
});

test('[QĐ-44] bản claude.ai: máy chủ không phục vụ .docx, .woff2 → “Thử với văn bản mẫu” vẫn mở (bản .json); phông trỏ tài sản /_blob', async ({ browser }) => {
  const nguCanh = await browser.newContext();
  const yeuCauNgoai = [];
  await nguCanh.route('**/*', (tuyen) => {
    const url = tuyen.request().url();
    if (LaNgoai(url)) { yeuCauNgoai.push(url); return tuyen.abort(); }
    // Giả máy chủ artifact: không phục vụ .docx, .woff2 như tệp trang
    if (/\.(docx|woff2)$/u.test(new URL(url).pathname) || new URL(url).pathname.startsWith('/_blob/')) return tuyen.fulfill({ status: 404, body: '' });
    return tuyen.continue();
  });
  const trang = await nguCanh.newPage();
  await trang.goto('http://127.0.0.1:4182/claude-ai/');
  const css = await (await trang.request.get('http://127.0.0.1:4182/claude-ai/thu-vien-ngoai/phong-chu/phong-chu.css')).text();
  expect(css.match(/url\('\/_blob\/[0-9a-f]+'\)/gu)).toHaveLength(10);
  expect(css).not.toContain("url('./");
  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).click();
  await expect(trang.locator('h1')).toHaveText('Đã nhận dự thảo');
  await expect(trang.locator('main')).toContainText('To-trinh-thu.docx');
  expect(yeuCauNgoai).toEqual([]);
  await nguCanh.close();
});

test('[QĐ-45/46] trang chủ không còn dải 7 bước; quản trị đổi tên, màu, lưu – nạp lại vẫn giữ; về mặc định', async ({ page: trang }) => {
  const loiConsole = [];
  // Trình duyệt tự tìm /favicon.ico (ngoài trang) – không tính.
  trang.on('console', (tn) => { if (tn.type() === 'error' && !/favicon\.ico$/u.test(tn.location().url)) loiConsole.push(`${tn.text()} ${tn.location().url}`); });
  trang.on('pageerror', (loi) => loiConsole.push(loi.message));
  trang.on('response', (ph) => { if (ph.status() >= 400) loiConsole.push(`${ph.status()} ${ph.url()}`); });
  await trang.goto(GOC);
  await expect(trang.getByRole('list', { name: 'Quy trình' }).getByRole('listitem')).toHaveCount(4);
  await expect(trang.getByText('Phiếu xử lý · 7 bước')).toHaveCount(0);

  await trang.getByRole('button', { name: 'Cấu hình' }).click();
  await trang.getByRole('button', { name: 'Tuỳ chỉnh giao diện' }).click();
  await expect(trang.locator('h1')).toHaveText('Tuỳ chỉnh giao diện');
  // Màu thiếu tương phản: báo chưa đạt, không lưu được.
  await trang.getByLabel('Màu nhấn (nút chính, điểm nhấn) – mã hex').fill('#ffd84d');
  await expect(trang.locator('.tp-khong').first()).toBeVisible();
  await trang.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(trang.getByText('Màu chưa đủ tương phản', { exact: false })).toBeVisible();
  // Bảng màu gợi ý + tên phần mềm mới.
  await trang.getByRole('button', { name: 'Xanh công vụ' }).click();
  await trang.getByLabel('Tên phần mềm (đầu trang, tiêu đề thẻ trình duyệt)').fill('Trợ lý văn bản thử');
  await trang.locator('summary', { hasText: 'Trang chủ' }).click();
  await trang.getByLabel('Nút mở văn bản mẫu').fill('Dùng thử ngay');
  await expect(trang.locator('.thuong-hieu-ten strong')).toHaveText('Trợ lý văn bản thử');
  await trang.getByRole('button', { name: 'Lưu giao diện' }).click();
  await expect(trang.getByText('Đã lưu giao diện.')).toBeVisible();

  await trang.reload();
  await expect(trang.locator('.thuong-hieu-ten strong')).toHaveText('Trợ lý văn bản thử');
  await expect(trang).toHaveTitle('Trợ lý văn bản thử');
  await expect(trang.getByRole('button', { name: 'Dùng thử ngay' })).toBeVisible();
  expect(await trang.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--mauNhan').trim())).toBe('#0b5cad');

  await trang.getByRole('button', { name: 'Cấu hình' }).click();
  await trang.getByRole('button', { name: 'Tuỳ chỉnh giao diện' }).click();
  await trang.getByRole('button', { name: 'Về mặc định' }).click();
  await expect(trang.locator('.thuong-hieu-ten strong')).toHaveText('Trợ lý thẩm định dự thảo');
  await trang.getByRole('button', { name: 'Về trang đầu' }).click();
  await expect(trang.getByRole('button', { name: 'Thử với văn bản mẫu' })).toBeVisible();
  expect(loiConsole).toEqual([]);
});
