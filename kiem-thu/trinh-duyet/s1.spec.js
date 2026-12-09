// Phép thử S1 (chặng 1A, thiết kế mục 11.2): CSP chặn mọi đường gửi ra ngoài; 0 yêu cầu ra tên
// miền khác; ES module, phông, IndexedDB, Clipboard, tải Blob vẫn chạy. Trang thử ở
// thu-nghiem/s1-csp/, được đóng gói và phục vụ bởi thu-nghiem/may-chu-tinh.js (playwright.config.js).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const CSP_HEADER = readFileSync(new URL('../../thu-nghiem/s1-csp/_headers', import.meta.url), 'utf8')
  .split(/\r?\n/).find((dong) => dong.trim().startsWith('Content-Security-Policy:'))
  .split('Content-Security-Policy:')[1].trim();

const LaNgoai = (url) => {
  if (!/^(https?|wss?):/.test(url)) return false;
  return new URL(url).hostname !== '127.0.0.1';
};

/**
 * Mở trang S1 với bộ ghi yêu cầu mạng. "Yêu cầu ra ngoài" = yêu cầu tới được tầng mạng của trình
 * duyệt (đi qua bộ chặn route), tức là sẽ rời máy nếu không bị huỷ; bộ chặn huỷ hết để dữ liệu giả
 * cũng không rời máy. Sự kiện "request" của Chromium còn phát cả cho yêu cầu đã bị CSP chặn ngay
 * trong trang (lý do net::ERR_BLOCKED_BY_CSP) nên chỉ dùng để ghi lý do, không dùng để đếm.
 */
async function MoTrang(trinhDuyet, { boHeaderCsp = false, tatCsp = false } = {}) {
  const ngữCảnh = await trinhDuyet.newContext({ bypassCSP: tatCsp, acceptDownloads: true });
  await ngữCảnh.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:4173' });
  const yeuCauNgoai = [];
  const lyDoThatBai = {};
  ngữCảnh.on('requestfailed', (yc) => {
    if (LaNgoai(yc.url())) lyDoThatBai[new URL(yc.url()).hostname.split('.')[0]] = yc.failure() && yc.failure().errorText;
  });
  await ngữCảnh.route('**/*', async (tuyen) => {
    const url = tuyen.request().url();
    if (LaNgoai(url)) { yeuCauNgoai.push(url); return tuyen.abort(); }
    if (boHeaderCsp && tuyen.request().resourceType() === 'document') {
      const phanHoi = await tuyen.fetch();
      const headers = { ...phanHoi.headers() };
      delete headers['content-security-policy'];
      return tuyen.fulfill({ response: phanHoi, headers });
    }
    return tuyen.continue();
  });
  const trang = await ngữCảnh.newPage();
  trang.on('websocket', (ws) => { if (LaNgoai(ws.url())) yeuCauNgoai.push(ws.url()); });
  const phanHoi = await trang.goto('/s1-csp/');
  await trang.locator('body[data-gui-xong="1"][data-kha-nang-xong="1"]').waitFor({ timeout: 20000 });
  await trang.waitForTimeout(500);
  return { ngữCảnh, trang, phanHoi, yeuCauNgoai, lyDoThatBai };
}

async function DocBang(trang, idBang) {
  return trang.locator(`#${idBang} tbody tr`).evaluateAll((cacHang) => cacHang.map((h) => ({
    ten: h.children[0].textContent,
    ketQua: h.children[h.children.length === 4 ? 2 : 1].textContent,
    chiTiet: h.children[h.children.length - 1].textContent,
    trangThai: h.dataset.trangThai,
  })));
}

async function ThuNutBam(trang) {
  await trang.getByRole('button', { name: 'Thử ghi Clipboard' }).click();
  await expect(trang.locator('#bang-kha-nang tr[data-kha-nang="Ghi Clipboard"]')).toHaveAttribute('data-trang-thai', 'dat');
  expect(await trang.evaluate(() => navigator.clipboard.readText())).toBe('Phép thử S1: ghi Clipboard');
  const [taiVe] = await Promise.all([
    trang.waitForEvent('download'),
    trang.getByRole('button', { name: 'Thử tải một tệp' }).click(),
  ]);
  expect(taiVe.suggestedFilename()).toBe('phep-thu-s1.txt');
}

test('[S1] CSP bằng header + meta: mọi đường gửi bị chặn, 0 yêu cầu ra ngoài, khả năng chạy được', async ({ browser }, thongTin) => {
  const { ngữCảnh, trang, phanHoi, yeuCauNgoai, lyDoThatBai } = await MoTrang(browser);
  console.log(`
[${thongTin.project.name}] Lý do thất bại do trình duyệt ghi: ${JSON.stringify(lyDoThatBai)}`);
  expect(phanHoi.headers()['content-security-policy']).toBe(CSP_HEADER);
  await ThuNutBam(trang);
  const bangGui = await DocBang(trang, 'bang-gui');
  const bangKhaNang = await DocBang(trang, 'bang-kha-nang');
  console.log(`\n[${thongTin.project.name}] S1 header + meta – đường gửi:`);
  console.table(bangGui);
  console.log(`[${thongTin.project.name}] S1 – khả năng:`);
  console.table(bangKhaNang);
  expect(bangGui.length).toBe(11);
  expect(bangGui.filter((h) => h.trangThai !== 'dat')).toEqual([]);
  expect(bangKhaNang.filter((h) => h.trangThai !== 'dat')).toEqual([]);
  expect(yeuCauNgoai).toEqual([]);
  await ngữCảnh.close();
});

test('[S1] Chỉ có thẻ meta (máy chủ không đặt header): mọi đường gửi vẫn bị chặn', async ({ browser }, thongTin) => {
  const { ngữCảnh, trang, phanHoi, yeuCauNgoai } = await MoTrang(browser, { boHeaderCsp: true });
  expect(phanHoi.headers()['content-security-policy']).toBeUndefined();
  await ThuNutBam(trang);
  const bangGui = await DocBang(trang, 'bang-gui');
  console.log(`\n[${thongTin.project.name}] S1 chỉ meta – số đường bị chặn: ${bangGui.filter((h) => h.trangThai === 'dat').length}/${bangGui.length}`);
  expect(bangGui.filter((h) => h.trangThai !== 'dat')).toEqual([]);
  expect(yeuCauNgoai).toEqual([]);
  await ngữCảnh.close();
});

test('[S1] Đối chứng: tắt CSP thì bộ ghi mạng thấy các yêu cầu ra ngoài (chứng minh phép đo có tác dụng)', async ({ browser }, thongTin) => {
  const { ngữCảnh, trang, yeuCauNgoai } = await MoTrang(browser, { tatCsp: true });
  const bangGui = await DocBang(trang, 'bang-gui');
  const cacMien = [...new Set(yeuCauNgoai.map((u) => new URL(u).hostname.split('.')[0]))].sort();
  console.log(`\n[${thongTin.project.name}] Đối chứng không CSP – tên miền con có yêu cầu ra ngoài: ${cacMien.join(', ')}`);
  expect(bangGui.filter((h) => h.trangThai === 'dat')).toEqual([]);
  expect(cacMien.length).toBeGreaterThanOrEqual(9);
  await ngữCảnh.close();
});
