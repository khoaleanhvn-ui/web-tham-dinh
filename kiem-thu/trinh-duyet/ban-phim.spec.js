// AC-11: thao tác chính làm được chỉ bằng bàn phím (Tab, Enter, Space, phím mũi tên) trên trang sản phẩm.
// Chọn tệp bằng bàn phím: Enter trên nút "Chọn tệp" mở hộp chọn tệp của hệ điều hành (Playwright thay bằng setFiles).
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const GOC = 'http://127.0.0.1:4182/doc-lap/';
const TEP_CA_01 = fileURLToPath(new URL('../doi-chung/ca-01-to-trinh/dau-vao.docx', import.meta.url));

/** Nhấn Tab tới khi phần tử đang có tiêu điểm có tên khớp; trả về tên. */
async function TabToi(trang, ten, soLanToiDa = 120) {
  const daQua = [];
  for (let k = 0; k < soLanToiDa; k += 1) {
    await trang.keyboard.press('Tab');
    const hien = await trang.evaluate(() => {
      const el = document.activeElement;
      return el ? (el.getAttribute('aria-label') || el.textContent || el.id || '').trim() : '';
    });
    daQua.push(hien.slice(0, 30));
    if (typeof ten === 'string' ? hien === ten : ten.test(hien)) return hien;
  }
  throw new Error(`Không Tab tới được “${ten}”; tiêu điểm đã qua: ${[...new Set(daQua)].slice(0, 25).join(' | ')}`);
}

/** Enter trên nút đang có tiêu điểm để mở hộp chọn tệp; trình duyệt chạy ẩn, máy bận đôi khi bỏ lần nhấn (cả Chrome) nên thử tối đa ba lần. */
async function MoHopChonTep(trang) {
  for (let lan = 0; lan < 3; lan += 1) {
    const cho = trang.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null);
    await trang.keyboard.press('Enter');
    const hop = await cho;
    if (hop) return hop;
  }
  throw new Error('Không mở được hộp chọn tệp bằng phím Enter');
}

test('bàn phím: rà nhanh văn bản mẫu, duyệt mục bằng phím tắt, sang tải về', async ({ page: trang }) => {
  await trang.goto(GOC);
  // Edge chạy sau nhiều ca đôi khi để tiêu điểm ở gốc tài liệu, Tab không đi tiếp: bắt đầu từ phần tử đầu tiên
  // của thứ tự Tab (liên kết “Bỏ qua tới nội dung”) – chỗ lần nhấn Tab đầu tiên vẫn tới
  await trang.locator('a[href="#noi-dung"]').focus();
  await expect(trang.locator('h1')).toBeVisible();
  await TabToi(trang, 'Thử với văn bản mẫu');
  await trang.keyboard.press('Enter');
  await expect(trang.locator('h1')).toHaveText('Đã nhận dự thảo');
  await TabToi(trang, 'Bắt đầu rà soát');
  await trang.keyboard.press('Enter');
  await expect(trang.getByRole('button', { name: 'Xem kết quả' })).toBeVisible({ timeout: 30000 });
  await TabToi(trang, 'Xem kết quả');
  await trang.keyboard.press('Space');
  await expect(trang.locator('h1')).toHaveText('Kết quả rà soát');
  // Phím tắt của màn kết quả: j xuống mục sau, a chấp nhận
  await trang.keyboard.press('j');
  await trang.keyboard.press('a');
  await expect(trang.getByText(/Đã chấp nhận|chờ duyệt/u).first()).toBeVisible();
  await TabToi(trang, 'Tải về');
  await trang.keyboard.press('Enter');
  await expect(trang.getByRole('button', { name: 'Tải bản sửa' })).toBeVisible();
});

test('bàn phím: thêm mẫu (chọn loại bằng phím mũi tên), soạn khung không dùng AI, sang tiếp nhận', async ({ page: trang }) => {
  await trang.goto(GOC);
  // Edge chạy sau nhiều ca đôi khi để tiêu điểm ở gốc tài liệu, Tab không đi tiếp: bắt đầu từ phần tử đầu tiên
  // của thứ tự Tab (liên kết “Bỏ qua tới nội dung”) – chỗ lần nhấn Tab đầu tiên vẫn tới
  await trang.locator('a[href="#noi-dung"]').focus();
  await expect(trang.locator('h1')).toBeVisible();
  await TabToi(trang, 'Thư viện mẫu');
  await trang.keyboard.press('Enter');
  await expect(trang.locator('h1')).toHaveText('Thư viện mẫu của đơn vị');
  await TabToi(trang, 'Thêm mẫu');
  await trang.keyboard.press('Enter');
  await TabToi(trang, 'mau-ten');
  await trang.keyboard.type('Kế hoạch thử bàn phím');
  await trang.keyboard.press('Tab');
  // Ô "Loại": từ Báo cáo tháng xuống hai mục → Báo cáo năm, thêm một → Kế hoạch
  for (let k = 0; k < 3; k += 1) await trang.keyboard.press('ArrowDown');
  await expect(trang.locator('#mau-loai')).toHaveValue('KeHoach');
  await TabToi(trang, 'Chọn tệp');
  const hop = await MoHopChonTep(trang);
  await hop.setFiles(TEP_CA_01);
  await expect(trang.getByText('✓ dau-vao.docx')).toBeVisible();
  await TabToi(trang, 'Lưu mẫu');
  await trang.keyboard.press('Enter');
  await expect(trang.getByRole('cell', { name: 'Kế hoạch thử bàn phím', exact: true })).toBeVisible();
  await TabToi(trang, 'Soạn từ mẫu Kế hoạch thử bàn phím');
  await trang.keyboard.press('Enter');
  await expect(trang.locator('h1')).toHaveText('Soạn văn bản từ mẫu của đơn vị');
  await TabToi(trang, 'st-chu-de');
  await trang.keyboard.type('Phát triển văn hoá đọc');
  await TabToi(trang, 'Tạo khung, không dùng AI');
  await trang.keyboard.press('Enter');
  await expect(trang.locator('h1')).toHaveText('Đã nhận dự thảo', { timeout: 15000 });
});
