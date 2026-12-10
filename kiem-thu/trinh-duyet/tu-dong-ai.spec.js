// Thẻ “Tự động” ở bản độc lập (QĐ-40): không ô khoá, không đăng nhập trên trang; nút “Đăng nhập bằng Claude”
// mở bản claude.ai (liên kết thường). 0 yêu cầu ra ngoài (AC-12).
import { test, expect } from '@playwright/test';

const GOC = 'http://127.0.0.1:4182/doc-lap/';
const LaNgoai = (url) => /^(https?|wss?):/u.test(url) && new URL(url).hostname !== '127.0.0.1';

test.describe.configure({ timeout: 90000 });

async function MoManNhoAI(browser, { lienKet = null } = {}) {
  const nguCanh = await browser.newContext();
  const yeuCauNgoai = [];
  await nguCanh.route('**/*', async (tuyen) => {
    const yc = tuyen.request();
    if (LaNgoai(yc.url())) { yeuCauNgoai.push(yc.url()); return tuyen.abort(); }
    // Đặt liên kết bản claude.ai trong index.html theo ca kiểm (null = chủ dự án chưa điền)
    if (yc.url() === GOC) {
      const tl = await tuyen.fetch();
      const chu = (await tl.text()).replace(/<meta name="lien-ket-claude-ai" content="[^"]*">/u, `<meta name="lien-ket-claude-ai" content="${lienKet || ''}">`);
      return tuyen.fulfill({ response: tl, body: chu });
    }
    return tuyen.continue();
  });
  const trang = await nguCanh.newPage();
  await trang.goto(GOC);
  await trang.getByRole('button', { name: 'Thẩm định đầy đủ' }).click();
  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).click();
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: 'Tiếp tục với AI' }).click({ timeout: 30000 });
  await expect(trang.getByRole('tab', { name: /Tự động/u })).toHaveAttribute('aria-selected', 'true');
  return { nguCanh, trang, yeuCauNgoai };
}

test('[L-008] bản độc lập, thẻ Tự động mặc định: “Đăng nhập bằng Claude” mở bản claude.ai, không ô khoá, 0 yêu cầu ra ngoài', async ({ browser }) => {
  const lienKet = 'https://claude.ai/public/artifacts/thu-nghiem';
  const { nguCanh, trang, yeuCauNgoai } = await MoManNhoAI(browser, { lienKet });
  const nut = trang.getByRole('link', { name: 'Đăng nhập bằng Claude ↗' });
  await expect(nut).toHaveAttribute('href', lienKet);
  await expect(nut).toHaveAttribute('target', '_blank');
  await expect(trang.locator('input[type=password]')).toHaveCount(0);
  await expect(trang.getByText(/khoá API/iu)).toHaveCount(0);
  await expect(trang.getByText(/OpenAI chưa cấp quyền/u)).toBeVisible();
  await trang.getByRole('button', { name: 'Dùng thẻ Thủ công' }).click();
  await expect(trang.getByRole('tab', { name: /Thủ công/u })).toHaveAttribute('aria-selected', 'true');
  expect(yeuCauNgoai).toEqual([]);
  await nguCanh.close();
});

test('[QĐ-40] chưa điền liên kết bản claude.ai: báo chưa đăng, chỉ đường sang Thủ công', async ({ browser }) => {
  const { nguCanh, trang, yeuCauNgoai } = await MoManNhoAI(browser);
  await expect(trang.getByText('Bản trên claude.ai chưa được chủ trang đăng. Trong lúc chờ, dùng thẻ Thủ công.')).toBeVisible();
  await expect(trang.getByRole('link', { name: /Đăng nhập bằng Claude/u })).toHaveCount(0);
  expect(yeuCauNgoai).toEqual([]);
  await nguCanh.close();
});
