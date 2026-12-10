// Ca trình duyệt cho thẻ “Tự động” của màn Nhờ AI (QĐ-39): máy chủ Claude là giả (page.route), khoá là khoá thử.
// Ngoài api.anthropic.com không có yêu cầu nào ra ngoài; khoá không hiện nguyên văn trên trang.
import { test, expect } from '@playwright/test';

const GOC = 'http://127.0.0.1:4182/doc-lap/';
const KHOA_THU = 'sk-ant-thu-nghiem-0000000000000000abcd';
const API = 'https://api.anthropic.com/v1/messages';
const LaNgoai = (url) => /^(https?|wss?):/u.test(url) && new URL(url).hostname !== '127.0.0.1';

test.describe.configure({ timeout: 90000 });

/** Câu trả lời giả theo mẫu trong gói: giữ mã gói, phần; thêm một góp ý. */
function TraLoiTheoGoi(chuGoi) {
  const [, maGoi, phan] = /GÓI (G-[A-Z2-7]{8}) · phần (\d+\/\d+)/u.exec(chuGoi);
  const mau = JSON.parse(/MẪU CÂU TRẢ LỜI[^\n]*\n```json\n([^\n]+)\n```/u.exec(chuGoi)?.[1] || '{"ketQua":{"de_xuat":[]}}');
  const ketQua = mau.ketQua || { de_xuat: [] };
  if (Array.isArray(ketQua.de_xuat)) ketQua.de_xuat = [{ doan: null, nhom: 'Nội dung', muc_do: 'Góp ý', van_de: `Góp ý tự động ${phan}`, de_xuat: 'Bổ sung' }];
  return `\`\`\`json\n${JSON.stringify({ maGoi, phan, ketQua })}\n\`\`\``;
}

async function MoTrang(browser, { trangThai = 200 } = {}) {
  const nguCanh = await browser.newContext();
  const yeuCauNgoai = [];
  const yeuCauApi = [];
  await nguCanh.route('**/*', async (tuyen) => {
    const yc = tuyen.request();
    if (yc.url() === API && yc.method() === 'OPTIONS') return tuyen.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } });
    if (yc.url() === API) {
      const than = JSON.parse(yc.postData());
      yeuCauApi.push({ dau: yc.headers(), than });
      if (trangThai !== 200) return tuyen.fulfill({ status: trangThai, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"type":"error"}' });
      const cuoi = than.messages[than.messages.length - 1].content;
      return tuyen.fulfill({
        status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json',
        body: JSON.stringify({ content: [{ type: 'text', text: TraLoiTheoGoi(cuoi) }], stop_reason: 'end_turn' }),
      });
    }
    if (LaNgoai(yc.url())) { yeuCauNgoai.push(yc.url()); return tuyen.abort(); }
    return tuyen.continue();
  });
  const trang = await nguCanh.newPage();
  await trang.goto(GOC);
  await trang.getByRole('button', { name: 'Thẩm định đầy đủ' }).click();
  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).click();
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: 'Tiếp tục với AI' }).click({ timeout: 30000 });
  return { nguCanh, trang, yeuCauNgoai, yeuCauApi };
}

async function NhapKhoaVaGui(trang) {
  await expect(trang.getByRole('tab', { name: /Tự động/u })).toHaveAttribute('aria-selected', 'true');
  const nutGui = trang.getByRole('button', { name: 'Gửi cho Claude và nhận kết quả' });
  await expect(nutGui).toBeDisabled();
  await trang.getByLabel(/không chứa bí mật nhà nước/u).check();
  await expect(nutGui).toBeDisabled();
  await trang.getByLabel('Khoá API Claude').fill(KHOA_THU);
  await trang.getByRole('button', { name: 'Lưu khoá' }).click();
  await expect(trang.getByText('Khoá sk-ant…abcd', { exact: true })).toBeVisible();
  await expect(nutGui).toBeEnabled();
  await nutGui.click();
}

test('[QĐ-39] thẻ Tự động mặc định: nhập khoá, gửi, trang tự nhận đủ kết quả; khoá không hiện nguyên văn', async ({ browser }) => {
  const { nguCanh, trang, yeuCauNgoai, yeuCauApi } = await MoTrang(browser);
  await NhapKhoaVaGui(trang);
  await expect(trang.getByText('✓ Đã nhận đủ kết quả của AI.')).toBeVisible({ timeout: 30000 });
  await expect(trang.getByText(/^✓ Đã nhận: \d+ đề xuất/u)).toBeVisible();
  expect(yeuCauApi.length).toBeGreaterThan(0);
  expect(yeuCauApi[0].dau['x-api-key']).toBe(KHOA_THU);
  expect(yeuCauApi[0].dau['anthropic-dangerous-direct-browser-access']).toBe('true');
  expect(await trang.locator('body').innerText()).not.toContain(KHOA_THU);
  expect(yeuCauNgoai).toEqual([]);
  await trang.getByRole('button', { name: 'Duyệt kết quả' }).click();
  await expect(trang.locator('h1')).toHaveText('Kết quả rà soát');
  await expect(trang.getByText(/Góp ý tự động/u).first()).toBeVisible();
  await nguCanh.close();
});

test('[QĐ-39] khoá sai (401): báo rõ, có nút nhập lại khoá và chuyển sang thủ công', async ({ browser }) => {
  const { nguCanh, trang, yeuCauNgoai } = await MoTrang(browser, { trangThai: 401 });
  await NhapKhoaVaGui(trang);
  const loi = trang.getByRole('alert');
  await expect(loi).toContainText('Khoá API Claude không đúng', { timeout: 30000 });
  await expect(loi.getByRole('button', { name: 'Nhập lại khoá' })).toBeVisible();
  await loi.getByRole('button', { name: 'Chuyển sang thủ công' }).click();
  await expect(trang.getByRole('tab', { name: /Thủ công/u })).toHaveAttribute('aria-selected', 'true');
  await expect(trang.getByRole('button', { name: /^Sao chép gói/u })).toBeVisible();
  expect(yeuCauNgoai).toEqual([]);
  await nguCanh.close();
});
