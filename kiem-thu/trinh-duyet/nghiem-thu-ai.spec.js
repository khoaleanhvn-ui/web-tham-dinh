// Ca nghiệm thu phần AI trên trang sản phẩm (phat-hanh/doc-lap, cổng 4182): AC-05, AC-08, AC-14, AC-17, AC-20.
// Câu trả lời AI là câu trả lời giả dán vào cầu nối; dự thảo là ca-01 (giả) hoặc tệp giả dựng bằng TrinhTaoDuThao.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { TrinhTaoDuThao } from '../../van-ban/TrinhTaoDuThao.js';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';

const GOC = 'http://127.0.0.1:4182/doc-lap/';
const CA_01 = new URL('../doi-chung/ca-01-to-trinh/', import.meta.url);
const CAU_HINH = new URL('../../tham-chieu/skill-giai-doan-1/cau-hinh.json', import.meta.url);
const KIEU_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const LaNgoai = (url) => /^(https?|wss?):/u.test(url) && new URL(url).hostname !== '127.0.0.1';

// Mỗi ca đi qua nhiều màn (tách đoạn, chạy bước máy); máy bận khi chạy cả bộ thì 30 giây mặc định không đủ
test.describe.configure({ timeout: 90000 });

async function TepCa01() {
  return { name: 'du-thao-ca-01.docx', mimeType: KIEU_DOCX, buffer: await readFile(new URL('dau-vao.docx', CA_01)) };
}

async function TepGia(cacDoan) {
  const ch = JSON.parse(await readFile(CAU_HINH, 'utf8'));
  const buffer = Buffer.from(await TrinhTaoDuThao.Tao({ tenLoaiInHoa: 'KẾ HOẠCH', kyHieuLoai: 'KH', trichYeu: 'Thử nghiệm', cacDoan }, ch, { homNay: new Date('2026-12-09T08:00:00Z') }));
  return { name: 'du-thao-gia.docx', mimeType: KIEU_DOCX, buffer };
}

/** Trang mới, chặn và đếm yêu cầu ra ngoài; cho đọc/ghi bộ nhớ tạm. */
async function MoTrang(browser) {
  const nguCanh = await browser.newContext({ acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const yeuCauNgoai = [];
  await nguCanh.route('**/*', (tuyen) => {
    if (LaNgoai(tuyen.request().url())) { yeuCauNgoai.push(tuyen.request().url()); return tuyen.abort(); }
    return tuyen.continue();
  });
  const trang = await nguCanh.newPage();
  await trang.goto(GOC);
  await expect(trang.locator('h1')).toBeVisible();
  return { nguCanh, trang, yeuCauNgoai };
}

/** Thẩm định đầy đủ một dự thảo, tới cầu nối; `che` bật/tắt che dữ liệu cá nhân; tạo gói. */
async function TaoGoi(trang, tep, { che = true } = {}) {
  await trang.getByRole('button', { name: 'Thẩm định đầy đủ' }).click();
  await trang.locator('input[type=file]').first().setInputFiles(tep);
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: 'Tiếp tục với AI' }).click({ timeout: 30000 });
  await trang.getByRole('tab', { name: /Thủ công/u }).click();
  await trang.locator('#cn-che').setChecked(che);
  await trang.getByLabel(/không chứa bí mật nhà nước/u).check();
  await trang.getByRole('button', { name: 'Tạo gói lệnh' }).click();
  await expect(trang.getByRole('button', { name: /^Sao chép gói/u })).toBeVisible();
}

/** Sao chép gói đang chờ, trả nội dung gói. */
async function SaoChepGoi(trang) {
  await trang.getByRole('button', { name: /^Sao chép gói/u }).click();
  return trang.evaluate(() => navigator.clipboard.readText());
}

const MauTraLoi = (goi) => JSON.parse(goi.match(/\{"maGoi":"G-[A-Z2-7]{8}","phan":"\d+\/\d+","ketQua":\{.*?\}\}/u)[0]);

/**
 * Dán câu trả lời giả cho mọi phần gói đang chờ; phần đầu mang `ketQuaRieng`.
 * @returns {Promise<{goi:string[], thongBao:string[]}>}
 */
async function DanTraLoi(trang, ketQuaRieng = {}) {
  const goi = [];
  const thongBao = [];
  while (await trang.getByRole('button', { name: /^Sao chép gói/u }).count()) {
    const noiDung = await SaoChepGoi(trang);
    goi.push(noiDung);
    const mau = MauTraLoi(noiDung);
    if (goi.length === 1) for (const [k, v] of Object.entries(ketQuaRieng)) if (k in mau.ketQua) mau.ketQua[k] = v;
    await trang.locator('#cn-dan').fill(`Đây là kết quả:\n\`\`\`json\n${JSON.stringify(mau)}\n\`\`\``);
    await trang.getByRole('button', { name: 'Nhận kết quả' }).click();
    const nhan = trang.locator('[role=status]').filter({ hasText: /^✓/u }).first();
    await expect(nhan).toBeVisible();
    thongBao.push(await nhan.innerText());
  }
  return { goi, thongBao };
}

/** Đọc phiên rà soát duy nhất trong IndexedDB của trang. */
const DocPhien = (trang) => trang.evaluate(() => new Promise((xong, loi) => {
  const yc = indexedDB.open('tro-ly-tham-dinh');
  yc.onerror = () => loi(yc.error);
  yc.onsuccess = () => {
    const d = yc.result.transaction('phien', 'readonly').objectStore('phien').getAll();
    d.onsuccess = () => { yc.result.close(); xong(d.result[0]); };
  };
}));

test('[AC-05] nhãn nguồn pháp lý của AI: link hợp lệ ghi "AI dẫn ngày …, chưa mở kiểm", thuvienphapluat.vn là nguồn thứ cấp, không link → Cần xác minh', async ({ browser }) => {
  const { nguCanh, trang, yeuCauNgoai } = await MoTrang(browser);
  await TaoGoi(trang, await TepCa01());
  await DanTraLoi(trang, {
    de_xuat: [
      { doan: 5, neo: 'Nghị định số 30/2020/NĐ-CP', nhom: 'Pháp lý', muc_do: 'Góp ý', van_de: 'P1 nên dẫn đủ trích yếu', de_xuat: 'Bổ sung trích yếu', nguon: 'https://vbpl.vn/van-ban/thu-nghiem-1' },
      { doan: 6, neo: 'Kế hoạch số 123/KH-UBND', nhom: 'Pháp lý', muc_do: 'Lỗi thời', van_de: 'P2 căn cứ của đơn vị cũ', de_xuat: 'Thay căn cứ', nguon: 'https://thuvienphapluat.vn/van-ban/thu-nghiem-2' },
      { doan: null, nhom: 'Pháp lý', muc_do: 'Trái quy định', van_de: 'P3 thiếu căn cứ thẩm quyền', de_xuat: 'Bổ sung căn cứ' },
      { doan: null, nhom: 'Pháp lý', muc_do: 'Trái quy định', van_de: 'P4 căn cứ đã bị thay thế', de_xuat: 'Thay căn cứ', nguon: 'http://trang-ngoai.example/vb' },
    ],
  });
  const p = await DocPhien(trang);
  const Tim = (ma) => p.muc.find((m) => m.nguonGoc === 'AI' && m.duLieu.van_de.startsWith(ma)).duLieu;
  expect(Tim('P1').nguon).toMatch(/^AI dẫn ngày \d{2}\/\d{2}\/\d{4}: https:\/\/vbpl\.vn\/van-ban\/thu-nghiem-1 \(.+\), chưa mở kiểm$/u);
  expect(Tim('P1').muc_do).toBe('Góp ý');
  expect(Tim('P2').nguon).toMatch(/chưa mở kiểm; nguồn thứ cấp/u);
  expect(Tim('P2').muc_do).toBe('Lỗi thời');
  expect(Tim('P3').muc_do).toBe('Cần xác minh');
  expect(Tim('P4').muc_do).toBe('Cần xác minh');
  expect(Tim('P4').nguon).toContain('Ngoài danh sách nguồn');

  // Cán bộ thấy nhãn nguồn trên màn kết quả
  await trang.getByRole('button', { name: 'Duyệt kết quả' }).click();
  await expect(trang.locator('h1')).toHaveText('Kết quả rà soát');
  await expect(trang.locator('main')).toContainText(/Nguồn: AI dẫn ngày \d{2}\/\d{2}\/\d{4}: https:\/\/vbpl\.vn/u);
  await expect(trang.locator('main')).toContainText('nguồn thứ cấp');
  expect(yeuCauNgoai).toEqual([]);
  await nguCanh.close();
});

test('[AC-14] sửa đổi AI sai neo, sai lần xuất hiện: chuyển thành đề xuất kèm ghi chú, không áp vào tệp bản sửa', async ({ browser }) => {
  const { nguCanh, trang } = await MoTrang(browser);
  await TaoGoi(trang, await TepCa01());
  const { thongBao } = await DanTraLoi(trang, {
    sua_doi: [
      { doan: 4, cu: 'ngày 19 tháng 6 năm 2015', moi: 'ngày 19/6/2015', lan: 1, nhom: 'Thể thức', ly_do: 'thống nhất cách ghi ngày' },
      { doan: 4, cu: 'chuỗi không có trong đoạn', moi: 'CHỮ-THỬ-A', lan: 1, nhom: 'Chính tả', ly_do: 'neo sai' },
      { doan: 5, cu: 'Chính phủ', moi: 'CHỮ-THỬ-B', lan: 2, nhom: 'Chính tả', ly_do: 'sai lần xuất hiện' },
      { doan: 999, cu: 'gì đó', moi: 'CHỮ-THỬ-C', lan: 1, nhom: 'Chính tả', ly_do: 'đoạn không có' },
    ],
  });
  expect(thongBao[0]).toContain('3 chỗ sửa không khớp văn bản đã chuyển thành đề xuất');
  const p = await DocPhien(trang);
  const ai = p.muc.filter((m) => m.nguonGoc === 'AI');
  expect(ai.filter((m) => m.loai === 'sua_doi').map((m) => m.duLieu.moi)).toEqual(['ngày 19/6/2015']);
  for (const chu of ['CHỮ-THỬ-A', 'CHỮ-THỬ-B', 'CHỮ-THỬ-C']) {
    const d = ai.find((m) => m.loai === 'de_xuat' && m.duLieu.de_xuat === chu);
    expect(d, chu).toBeTruthy();
    expect(d.duLieu.van_de).toContain('chưa áp vào văn bản');
  }

  // Chấp nhận hết mục của AI rồi tải bản sửa: chỉ sửa đổi đúng neo có trong tệp
  await trang.getByRole('button', { name: 'Duyệt kết quả' }).click();
  await trang.getByRole('button', { name: /^Chấp nhận \d+ mục của AI$/u }).click();
  await trang.getByRole('button', { name: 'Tải về' }).click();
  const [tai] = await Promise.all([trang.waitForEvent('download'), trang.getByRole('button', { name: 'Tải bản sửa' }).click()]);
  const tl = await TaiLieuDocx.Mo(new Uint8Array(await readFile(await tai.path())));
  // Chữ được chèn theo dõi thay đổi (w:ins); đề xuất được phép nằm trong chú thích, bảng theo dõi
  const xml = await tl.zip.file(TaiLieuDocx.PHAN_CHINH).async('string');
  const chuChen = [...xml.matchAll(/<w:ins\b[\s\S]*?<\/w:ins>/gu)]
    .map((m) => [...m[0].matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/gu)].map((x) => x[1]).join('')).join(' | ');
  expect(chuChen).toContain('19/6/2015');
  for (const chu of ['CHỮ-THỬ-A', 'CHỮ-THỬ-B', 'CHỮ-THỬ-C']) expect(chuChen).not.toContain(chu);
  await nguCanh.close();
});

test('[AC-17] phép tính AI trích từ ca-01 được máy tính lại trùng mong-doi_so-lieu-kiem.json; số không có trong đoạn không dùng để sửa', async ({ browser }) => {
  const phepTinh = JSON.parse(await readFile(new URL('phep-tinh.json', CA_01), 'utf8'));
  const mongDoi = JSON.parse(await readFile(new URL('mong-doi_so-lieu-kiem.json', CA_01), 'utf8'));
  const { nguCanh, trang } = await MoTrang(browser);
  await TaoGoi(trang, await TepCa01());
  const traLoi = phepTinh.map(({ id, ...p }) => p);
  traLoi.push({ doan: 8, mo_ta: 'Phép tính bịa', bieu_thuc: "vn('99.999')/vn('15.000')*100", gia_tri_ghi: '82,3' });
  await DanTraLoi(trang, { phep_tinh: traLoi });
  const p = await DocPhien(trang);
  const Bo = ({ id, chung_minh, ...x }) => x;
  expect(p.phepTinh.slice(0, 2).map(Bo)).toEqual(mongDoi.map(Bo));
  expect(p.phepTinh.slice(0, 2).every((x) => x.chung_minh)).toBe(true);
  expect(p.phepTinh[2].chung_minh).toBe(false);
  // T2 sai → sửa đổi 15 → 13,26 do máy tính lại; phép tính bịa chỉ thành đề xuất "chưa chứng minh được"
  const suaSoLieu = p.muc.filter((m) => m.nguonGoc === 'AI' && m.loai === 'sua_doi' && m.duLieu.nhom === 'Số liệu');
  expect(suaSoLieu.map((m) => [m.duLieu.doan, m.duLieu.cu, m.duLieu.moi])).toEqual([[8, '15', '13,26']]);
  expect(p.muc.some((m) => m.loai === 'de_xuat' && /Phép tính bịa: chưa chứng minh được/u.test(m.duLieu.van_de))).toBe(true);
  await nguCanh.close();
});

test('[AC-20] che dữ liệu cá nhân: gói không còn số điện thoại, số định danh, thư điện tử, họ tên; kết quả được khôi phục chữ gốc trước khi kiểm neo', async ({ browser }) => {
  const cau = 'Liên hệ ông Trần Văn Thử, điện thoại 0912 345 678, thư điện tử thu.nghiem@phuong-thu.gov.vn, số định danh 012345678901.';
  const cacDuLieu = ['Trần Văn Thử', '0912 345 678', 'thu.nghiem@phuong-thu.gov.vn', '012345678901'];
  const { nguCanh, trang, yeuCauNgoai } = await MoTrang(browser);
  await TaoGoi(trang, await TepGia([{ kieu: 'Doan', noiDung: 'Nội dung giả thứ nhất.' }, { kieu: 'Doan', noiDung: cau }]), { che: true });
  const goi = await SaoChepGoi(trang);
  for (const d of cacDuLieu) expect(goi, `gói còn "${d}"`).not.toContain(d);
  const dong = goi.split('\n').find((l) => l.includes('Liên hệ ông [DL'));
  const doan = Number(dong.match(/^\[(\d+)\]/u)[1]);
  const [ten, dienThoai, , dinhDanh] = [...dong.matchAll(/\[DL\d+\]/gu)].map((m) => m[0]);
  await DanTraLoi(trang, {
    sua_doi: [{ doan, cu: `điện thoại ${dienThoai}`, moi: `điện thoại di động ${dienThoai}`, lan: 1, nhom: 'Chính tả', ly_do: 'ghi rõ loại số' }],
    de_xuat: [{ doan, neo: `số định danh ${dinhDanh}`, nhom: 'Nội dung', muc_do: 'Góp ý', van_de: `Không nên ghi số định danh của ông ${ten} trong kế hoạch`, de_xuat: 'Bỏ số định danh' }],
  });
  const p = await DocPhien(trang);
  const sua = p.muc.find((m) => m.nguonGoc === 'AI' && m.loai === 'sua_doi');
  expect(sua.duLieu).toMatchObject({ doan, cu: 'điện thoại 0912 345 678', moi: 'điện thoại di động 0912 345 678' });
  const dx = p.muc.find((m) => m.nguonGoc === 'AI' && m.loai === 'de_xuat');
  expect(dx.duLieu).toMatchObject({ doan, neo: 'số định danh 012345678901', van_de: 'Không nên ghi số định danh của ông Trần Văn Thử trong kế hoạch' });
  expect(JSON.stringify(p.muc)).not.toMatch(/\[DL\d+\]/u);
  expect(yeuCauNgoai).toEqual([]);
  await nguCanh.close();
});

test('[AC-08] dán sai câu trả lời: thông báo rõ, kết quả các bước đã xong còn nguyên, vẫn tải được bản sửa', async ({ browser }) => {
  const { nguCanh, trang } = await MoTrang(browser);
  await TaoGoi(trang, await TepCa01());
  const truoc = (await DocPhien(trang)).muc.length;
  for (const sai of ['AI trả lời bằng chữ thường, không có khối kết quả.', '```json\n{"maGoi":"G-ZZZZZZZZ","phan":"1/1","ketQua":{"de_xuat":[]}}\n```']) {
    await trang.locator('#cn-dan').fill(sai);
    await trang.getByRole('button', { name: 'Nhận kết quả' }).click();
    const canhBao = trang.getByRole('alert').first();
    await expect(canhBao).toBeVisible();
    const chu = await canhBao.innerText();
    expect(chu.length).toBeGreaterThan(20);
    expect(chu).not.toMatch(/JSON|SyntaxError|undefined|E_[A-Z_]+|lược đồ/u);
  }
  expect((await DocPhien(trang)).muc.length).toBe(truoc);
  await trang.getByRole('button', { name: 'Xem kết quả đã có' }).click();
  await expect(trang.locator('h1')).toHaveText('Kết quả rà soát');
  await trang.getByRole('button', { name: 'Tải về' }).click();
  const [tai] = await Promise.all([trang.waitForEvent('download'), trang.getByRole('button', { name: 'Tải bản sửa' }).click()]);
  expect(tai.suggestedFilename()).toMatch(/\.docx$/u);
  await nguCanh.close();
});

test('[QĐ-43] dự thảo dài: “Sao chép và mở ChatGPT” chép gói rồi mở trang chủ AI không kèm dữ liệu; dán chung câu trả lời mọi phần một lần', async ({ browser }) => {
  const cau = 'Ủy ban nhân dân phường Thử Nghiệm triển khai thực hiện nhiệm vụ phát triển văn hoá đọc trong cộng đồng dân cư, bảo đảm tiến độ, chất lượng và hiệu quả; huy động các nguồn lực xã hội hoá, phân công rõ trách nhiệm của từng cơ quan, đơn vị và cá nhân có liên quan.';
  const cacDoan = [];
  for (let k = 0; k < 330; k += 1) cacDoan.push(k % 15 === 0 ? { kieu: 'TieuDe1', noiDung: `I. NỘI DUNG PHẦN ${k / 15 + 1}` } : { kieu: 'Doan', noiDung: `${k}. ${cau}` });
  const { nguCanh, trang, yeuCauNgoai } = await MoTrang(browser);
  await TaoGoi(trang, await TepGia(cacDoan), { che: false });
  const [cuaSo] = await Promise.all([trang.waitForEvent('popup'), trang.getByRole('link', { name: /^Sao chép và mở ChatGPT/u }).click()]);
  expect(cuaSo.url()).toMatch(/^(https:\/\/chatgpt\.com\/|about:blank|chrome-error:)/u);
  expect(yeuCauNgoai.every((u) => u === 'https://chatgpt.com/')).toBe(true);
  const goi = await trang.evaluate(() => navigator.clipboard.readText());
  const mau = MauTraLoi(goi);
  const tong = Number(mau.phan.split('/')[1]);
  expect(tong).toBeGreaterThan(1);
  await cuaSo.close();
  await expect(trang.getByRole('button', { name: /^Sao chép gói/u })).toHaveClass(/nut-da-chep/u);
  // Ghép câu trả lời của mọi phần, dán một lần
  const traLoi = [];
  for (let so = 1; so <= tong; so += 1) traLoi.push(`Phần ${so}:\n\`\`\`json\n${JSON.stringify({ maGoi: mau.maGoi, phan: `${so}/${tong}`, ketQua: {} })}\n\`\`\``);
  await trang.locator('#cn-dan').fill(traLoi.join('\n\n'));
  await trang.getByRole('button', { name: 'Nhận kết quả' }).click();
  await expect(trang.locator('[role=status]').filter({ hasText: `${tong} phần` }).first()).toBeVisible();
  await expect(trang.getByText('✓ Đã nhận đủ kết quả của AI.')).toBeVisible();
  await nguCanh.close();
});
