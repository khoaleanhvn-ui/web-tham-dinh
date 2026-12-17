// QĐ-47: dùng đủ chức năng trên điện thoại (khổ 375 × 812, cảm ứng). Mỗi màn: không tràn ngang, nút đủ vùng chạm.
// Bản đóng gói phat-hanh/doc-lap (cổng 4182, playwright.config.js). Dữ liệu: văn bản mẫu giả đi kèm sản phẩm.
import { test, expect } from '@playwright/test';

const GOC = 'http://127.0.0.1:4182/doc-lap/';
const THU_MUC_ANH = process.env.ANH_DIEN_THOAI || '';

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

/** Phần tử trong vùng nội dung tràn khỏi mép phải (trừ vùng cuộn ngang có chủ đích). */
async function KiemKhongTran(trang, ten) {
  const ketQua = await trang.evaluate(() => {
    const rong = document.documentElement.clientWidth;
    const tran = [...document.querySelectorAll('body *')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.right > rong + 1 && !el.closest('.dieu-huong, .bang-cuon, .hang-the, .xem-truoc, .o-chu');
    }).slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${el.className} (${Math.round(el.getBoundingClientRect().right)} px)`);
    const nutNho = [...document.querySelectorAll('main button:not([disabled]), main a.nut')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.height < 32;
    }).slice(0, 5).map((el) => `${el.textContent.trim().slice(0, 30)} (${Math.round(el.getBoundingClientRect().height)} px)`);
    return { cuonNgang: document.documentElement.scrollWidth > rong, tran, nutNho };
  });
  if (THU_MUC_ANH) await trang.screenshot({ path: `${THU_MUC_ANH}/${ten}.png`, fullPage: true });
  expect(ketQua, ten).toEqual({ cuonNgang: false, tran: [], nutNho: [] });
}

test('[QĐ-47] điện thoại: rà soát văn bản mẫu từ đầu tới tải về; các màn không tràn ngang', async ({ page: trang }) => {
  const loi = [];
  trang.on('pageerror', (e) => loi.push(e.message));
  await trang.goto(GOC);
  await expect(trang.getByRole('button', { name: 'Chọn tệp từ máy' })).toBeVisible();
  await expect(trang.getByText('Trên điện thoại chỉ xem kết quả', { exact: false })).toHaveCount(0);
  await KiemKhongTran(trang, '01-trang-chu');

  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).click();
  await expect(trang.locator('h1')).toHaveText('Đã nhận dự thảo');
  await KiemKhongTran(trang, '02-tiep-nhan');
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: 'Xem kết quả' }).click({ timeout: 30000 });
  await expect(trang.locator('h1')).toHaveText('Kết quả rà soát');
  await KiemKhongTran(trang, '03-ket-qua');
  // Duyệt từng mục trên điện thoại được.
  await trang.locator('button[aria-label^="Chấp nhận mục"]:not([disabled])').first().tap();
  await trang.getByRole('button', { name: 'Tải về', exact: true }).tap();
  await KiemKhongTran(trang, '04-tai-ve');
  const [taiBanSua] = await Promise.all([trang.waitForEvent('download'), trang.getByRole('button', { name: 'Tải bản sửa' }).tap()]);
  expect(taiBanSua.suggestedFilename()).toMatch(/_ban-sua\.docx$/u);
  expect(loi).toEqual([]);
});

test('[QĐ-47] điện thoại: thẩm định đầy đủ tới màn nhờ AI (Thủ công) – sao chép gói, dán câu trả lời được', async ({ page: trang }) => {
  await trang.goto(GOC);
  await trang.getByRole('button', { name: 'Thẩm định đầy đủ' }).tap();
  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).tap();
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).tap();
  await trang.getByRole('button', { name: 'Tiếp tục với AI' }).click({ timeout: 30000 });
  await KiemKhongTran(trang, '05-chon-ai');
  await trang.getByRole('tab', { name: /Thủ công/u }).tap();
  await trang.getByLabel(/không chứa bí mật nhà nước/u).check();
  await trang.getByRole('button', { name: 'Tạo gói lệnh' }).tap();
  await expect(trang.getByRole('link', { name: 'Sao chép và mở ChatGPT' })).toBeVisible();
  await expect(trang.locator('#cn-dan')).toBeVisible();
  await KiemKhongTran(trang, '06-cau-noi');
});

test('[QĐ-47] điện thoại: các màn phụ (thư viện, mẫu, lịch sử, cấu hình, giao diện, tổng hợp, soạn) mở được, không tràn', async ({ page: trang }) => {
  await trang.goto(GOC);
  const cacMan = [['Thư viện văn bản', '07-thu-vien'], ['Thư viện mẫu', '08-mau'], ['Lịch sử', '09-lich-su'], ['Cấu hình', '10-cau-hinh']];
  for (const [ten, anh] of cacMan) {
    await trang.getByRole('navigation').getByRole('button', { name: ten }).tap();
    await expect(trang.locator('h1')).toBeVisible();
    await KiemKhongTran(trang, anh);
  }
  await trang.getByRole('button', { name: 'Tuỳ chỉnh giao diện' }).tap();
  await expect(trang.locator('h1')).toHaveText('Tuỳ chỉnh giao diện');
  await expect(trang.getByRole('button', { name: 'Lưu giao diện' })).toBeVisible();
  await KiemKhongTran(trang, '11-giao-dien');

  await trang.getByRole('button', { name: 'Về trang đầu' }).tap();
  await trang.getByRole('button', { name: /Tổng hợp số liệu/u }).tap();
  await trang.getByRole('button', { name: 'Bắt đầu tổng hợp' }).tap();
  await expect(trang.locator('h1')).toBeVisible();
  await KiemKhongTran(trang, '12-tong-hop');

  await trang.getByRole('button', { name: 'Về trang đầu' }).tap();
  await trang.getByRole('button', { name: /Soạn từ mẫu/u }).tap();
  await trang.getByRole('button', { name: 'Chọn mẫu và soạn' }).tap();
  await expect(trang.locator('h1')).toBeVisible();
  await KiemKhongTran(trang, '13-soan-thao');
});
