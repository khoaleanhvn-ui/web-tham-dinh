// QĐ-48: tổng hợp số liệu 3 bước (dòng thời gian các kỳ, bảng “Trước khi trích”, thẻ kết quả có chuỗi lũy kế)
// và lọc nhanh, tiến độ duyệt ở màn Kết quả. Bản đóng gói phat-hanh/doc-lap (cổng 4182). Dữ liệu: báo cáo giả ca-02.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const GOC = 'http://127.0.0.1:4182/doc-lap/';
const Tep = (ten) => fileURLToPath(new URL(`../doi-chung/ca-02-tong-hop/${ten}`, import.meta.url));

test('[QĐ-48] tổng hợp: dòng thời gian các kỳ, đổi thứ tự, bảng trước khi trích, thẻ kết quả có chuỗi lũy kế', async ({ page: trang }) => {
  const loi = [];
  trang.on('pageerror', (e) => loi.push(e.message));
  await trang.goto(GOC);
  await trang.getByRole('button', { name: /Tổng hợp số liệu/u }).first().click();
  await trang.getByRole('button', { name: 'Bắt đầu tổng hợp' }).click();
  await expect(trang.locator('.buoc-tong-hop [aria-current="step"]')).toContainText('Nạp báo cáo');
  await expect(trang.getByRole('button', { name: 'Trích số liệu' })).toBeDisabled();
  await expect(trang.locator('.ds-san-sang')).toContainText('Chưa có báo cáo kỳ trước');

  const cacO = trang.locator('input[type=file]');
  // Thả lẫn thứ tự: được tự xếp theo số trong tên
  await cacO.nth(1).setInputFiles(['BC-tuan-3.docx', 'BC-tuan-1.docx', 'BC-tuan-2.docx'].map((t) => Tep(`nguon/${t}`)));
  const ThuTu = () => trang.locator('.o-ky-nguon .o-ky-tep').allTextContents();
  expect(await ThuTu()).toEqual(['BC-tuan-1.docx', 'BC-tuan-2.docx', 'BC-tuan-3.docx']);
  await trang.getByRole('button', { name: 'Đưa BC-tuan-3.docx lên trước' }).click();
  expect(await ThuTu()).toEqual(['BC-tuan-1.docx', 'BC-tuan-3.docx', 'BC-tuan-2.docx']);
  await trang.getByRole('button', { name: 'Đưa BC-tuan-3.docx xuống sau' }).click();
  await trang.getByRole('button', { name: 'Bỏ BC-tuan-3.docx' }).click();
  expect(await ThuTu()).toEqual(['BC-tuan-1.docx', 'BC-tuan-2.docx']);

  await cacO.nth(0).setInputFiles(Tep('nguon/BC-thang-10.docx'));
  await expect(trang.locator('.o-ky-moc')).toHaveClass(/co-tep/u);
  await expect(trang.locator('.ds-san-sang')).toContainText('Có mốc lũy kế');
  await trang.getByRole('button', { name: 'Trích số liệu' }).click();

  await expect(trang.locator('h1')).toHaveText('Xem lại nhãn số liệu');
  await expect(trang.locator('.buoc-tong-hop [aria-current="step"]')).toContainText('Gán chỉ tiêu');
  await expect(trang.getByRole('button', { name: 'Nhờ AI lập bảng' })).toHaveCount(1);
  await trang.getByRole('button', { name: 'Thêm chỉ tiêu' }).click();
  await trang.getByLabel('Gán vào ô').selectOption('luy_ke');
  // Gán lũy kế mốc 1.230 rồi lọc “chỉ số chưa gán”: dòng đó biến mất
  const dong = trang.locator('tr', { hasText: 'BC-thang-10.docx' }).filter({ has: trang.getByRole('button', { name: 'Gán số 1.230' }) });
  await dong.getByRole('button', { name: 'Gán số 1.230' }).click();
  await expect(trang.locator('tr.da-gan').first()).toContainText('CT1 · Lũy kế');
  await trang.getByLabel('Chỉ số chưa gán').check();
  await expect(trang.getByRole('button', { name: 'Gán số 1.230' })).toHaveCount(0);

  await trang.getByRole('button', { name: 'Tổng hợp', exact: true }).click();
  await expect(trang.getByRole('heading', { name: 'Kết quả tổng hợp' })).toBeVisible();
  await expect(trang.locator('.buoc-tong-hop [aria-current="step"]')).toContainText('Kết quả và điền mẫu');
  const chuoi = trang.locator('.chuoi-luy-ke').first().locator('.mat-xich');
  await expect(chuoi).toHaveCount(3);
  await expect(chuoi.first()).toContainText('1.230');
  await expect(chuoi.first()).toContainText('lũy kế mốc');
  expect(loi).toEqual([]);
});

test('[QĐ-48] kết quả rà soát: tiến độ duyệt, lọc nhanh “Chờ duyệt” chỉ còn mục chờ, lọc chi tiết thu gọn', async ({ page: trang }) => {
  await trang.goto(GOC);
  await trang.getByRole('button', { name: 'Rà nhanh' }).click();
  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).click();
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: 'Xem kết quả' }).click({ timeout: 30000 });
  await expect(trang.locator('.loc-chi-tiet')).not.toHaveAttribute('open', '');
  const tienDo = trang.getByRole('progressbar', { name: 'Tiến độ duyệt' });
  const truoc = Number(await tienDo.getAttribute('aria-valuenow'));
  await trang.getByRole('button', { name: /^Chờ duyệt/u }).click();
  await expect(trang.getByRole('button', { name: /^Chờ duyệt/u })).toHaveAttribute('aria-pressed', 'true');
  const cacMuc = trang.locator('.ds-muc > li');
  const soCho = await cacMuc.count();
  expect(soCho).toBeGreaterThan(0);
  await expect(trang.locator('.ds-muc > li:not(.tt-muc-ChoDuyet)')).toHaveCount(0);
  await trang.locator('button[aria-label^="Chấp nhận mục"]').first().click();
  await expect(cacMuc).toHaveCount(soCho - 1);
  await expect(tienDo).toHaveAttribute('aria-valuenow', String(truoc + 1));
});
