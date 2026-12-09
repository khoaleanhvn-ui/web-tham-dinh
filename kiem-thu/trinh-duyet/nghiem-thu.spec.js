// Ca nghiệm thu trên trang sản phẩm (phat-hanh/doc-lap, cổng 4182): AC-01, AC-04, AC-15, AC-16, AC-21.
// Chỉ dùng dữ liệu giả: dự thảo, văn bản pháp luật dựng bằng TrinhTaoDuThao với nội dung bịa.
import { test, expect } from '@playwright/test';
import { readFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { TrinhTaoDuThao } from '../../van-ban/TrinhTaoDuThao.js';

const GOC = 'http://127.0.0.1:4182/doc-lap/';
const GOC_KHO_MA = fileURLToPath(new URL('../../', import.meta.url));
const THU_MUC_PHAT_HANH = fileURLToPath(new URL('../../phat-hanh/doc-lap/', import.meta.url));
const CAU_HINH = new URL('../../tham-chieu/skill-giai-doan-1/cau-hinh.json', import.meta.url);
const KIEU_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const LaNgoai = (url) => /^(https?|wss?):/u.test(url) && new URL(url).hostname !== '127.0.0.1';

// Mỗi ca đi qua nhiều màn (tách đoạn, chạy bước máy); máy bận khi chạy cả bộ thì 30 giây mặc định không đủ
test.describe.configure({ timeout: 90000 });

async function TepGia(cacDoan, { tenLoaiInHoa = 'KẾ HOẠCH', kyHieuLoai = 'KH', trichYeu = 'Thử nghiệm' } = {}) {
  const ch = JSON.parse(await readFile(CAU_HINH, 'utf8'));
  return Buffer.from(await TrinhTaoDuThao.Tao({ tenLoaiInHoa, kyHieuLoai, trichYeu, cacDoan }, ch, { homNay: new Date('2026-12-09T08:00:00Z') }));
}

/** Mở trang, chặn và đếm mọi yêu cầu ra tên miền khác. */
async function MoTrang(browser, tuyChon = {}) {
  const nguCanh = await browser.newContext({ acceptDownloads: true, ...tuyChon });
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

const ThaDuThao = (trang, ten, buffer) => trang.locator('input[type=file]').first().setInputFiles({ name: ten, mimeType: KIEU_DOCX, buffer });

test('[AC-01] dự thảo khoảng 30 trang: tách đoạn và hiện màn tiếp nhận trong 5 giây', async ({ browser }) => {
  const cau = 'Ủy ban nhân dân phường Thử Nghiệm triển khai thực hiện nhiệm vụ phát triển văn hoá đọc trong cộng đồng dân cư, bảo đảm tiến độ, chất lượng và hiệu quả; huy động các nguồn lực xã hội hoá, phân công rõ trách nhiệm của từng cơ quan, đơn vị và cá nhân có liên quan.';
  const cacDoan = [];
  for (let k = 0; k < 330; k += 1) cacDoan.push(k % 15 === 0 ? { kieu: 'TieuDe1', noiDung: `${'IVX'[k % 3]}. NỘI DUNG PHẦN ${k / 15 + 1}` } : { kieu: 'Doan', noiDung: `${k}. ${cau}` });
  const tep = await TepGia(cacDoan);
  expect(tep.length).toBeLessThan(10 * 1024 * 1024);
  const { nguCanh, trang, yeuCauNgoai } = await MoTrang(browser);
  const batDau = Date.now();
  await ThaDuThao(trang, 'du-thao-30-trang.docx', tep);
  await expect(trang.locator('h1')).toHaveText('Đã nhận dự thảo', { timeout: 5000 });
  const thoiGian = Date.now() - batDau;
  test.info().annotations.push({ type: 'AC-01', description: `tách ${cacDoan.length} đoạn trong ${thoiGian} ms` });
  expect(thoiGian).toBeLessThanOrEqual(5000);
  const soDoan = Number((await trang.getByText(/\d+ đoạn/u).first().textContent()).match(/(\d+) đoạn/u)[1]);
  expect(soDoan).toBeGreaterThanOrEqual(330);
  // Danh sách đoạn hiện ở cột văn bản của màn kết quả
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: /^Xem kết quả/u }).click({ timeout: 30000 });
  await expect(trang.locator('main')).toContainText('329. ');
  expect(yeuCauNgoai).toEqual([]);
  await nguCanh.close();
});

test('[AC-04] văn bản mật, văn bản Đảng bị chặn; chưa xác nhận phạm vi thì không tạo được gói AI', async ({ browser }) => {
  const { nguCanh, trang, yeuCauNgoai } = await MoTrang(browser);
  await ThaDuThao(trang, 'mat.docx', await TepGia([{ kieu: 'Doan', noiDung: 'TỐI MẬT' }, { kieu: 'Doan', noiDung: 'Nội dung giả.' }]));
  await expect(trang.locator('h1')).toHaveText('Văn bản có dấu độ mật – không xử lý');
  await expect(trang.getByRole('button', { name: /Bắt đầu|Tạo gói|Tiếp tục/u })).toHaveCount(0);
  await trang.getByRole('button', { name: 'Đóng' }).click();
  await ThaDuThao(trang, 'dang.docx', await TepGia([{ kieu: 'Doan', noiDung: 'ĐẢNG CỘNG SẢN VIỆT NAM' }, { kieu: 'Doan', noiDung: 'ĐẢNG UỶ PHƯỜNG THỬ NGHIỆM' }]));
  await expect(trang.locator('h1')).toHaveText('Văn bản của Đảng – ngoài phạm vi công cụ');
  await trang.getByRole('button', { name: 'Đóng' }).click();

  // Thẩm định đầy đủ: nút tạo gói khoá tới khi tick xác nhận; trước đó trang không có gói nào
  await trang.getByRole('button', { name: 'Thẩm định đầy đủ' }).click();
  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).click();
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: 'Tiếp tục với AI' }).click({ timeout: 30000 });
  await trang.getByRole('button', { name: 'Tiếp tục với trợ lý đang chọn' }).click();
  const nutTao = trang.getByRole('button', { name: 'Tạo gói lệnh' });
  await expect(nutTao).toBeDisabled();
  await expect(trang.getByRole('button', { name: /^Sao chép gói/u })).toHaveCount(0);
  await trang.getByLabel(/không chứa bí mật nhà nước/u).check();
  await expect(nutTao).toBeEnabled();
  expect(yeuCauNgoai).toEqual([]);
  await nguCanh.close();
});

test('[AC-15] tải lại trang khi đang chờ AI: dán kết quả vẫn được nhận, kết quả các bước trước còn nguyên', async ({ browser }) => {
  const { nguCanh, trang, yeuCauNgoai } = await MoTrang(browser, { permissions: ['clipboard-read', 'clipboard-write'] });
  await trang.getByRole('button', { name: 'Thẩm định đầy đủ' }).click();
  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).click();
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: 'Xem kết quả của máy trước' }).click({ timeout: 30000 });
  const DemMuc = async () => Number((await trang.getByText(/\d+ mục, \d+ chờ duyệt/u).textContent()).match(/(\d+) mục/u)[1]);
  const soMucMay = await DemMuc();
  expect(soMucMay).toBeGreaterThan(0);
  await trang.getByRole('button', { name: 'Tiếp tục với AI' }).click();
  await trang.getByRole('button', { name: 'Tiếp tục với trợ lý đang chọn' }).click();
  await trang.getByLabel(/không chứa bí mật nhà nước/u).check();
  await trang.getByRole('button', { name: 'Tạo gói lệnh' }).click();
  await trang.getByRole('button', { name: /^Sao chép gói/u }).click();
  const goiTruoc = await trang.evaluate(() => navigator.clipboard.readText());
  const maGoi = goiTruoc.match(/G-[A-Z2-7]{8}/u)[0];

  await trang.reload();
  await trang.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await expect(trang.locator('h1')).toHaveText('Kết quả rà soát');
  expect(await DemMuc()).toBe(soMucMay);
  await trang.getByRole('button', { name: 'Tiếp tục với AI' }).click();
  await trang.getByRole('button', { name: 'Tiếp tục với trợ lý đang chọn' }).click();
  await trang.getByRole('button', { name: /^Sao chép gói/u }).click();
  const goiSau = await trang.evaluate(() => navigator.clipboard.readText());
  expect(goiSau).toContain(maGoi);

  const mau = JSON.parse(goiSau.match(/\{"maGoi":"G-[A-Z2-7]{8}","phan":"\d+\/\d+","ketQua":\{.*?\}\}/u)[0]);
  if (mau.ketQua.de_xuat) mau.ketQua.de_xuat.push({ doan: null, nhom: 'Nội dung', muc_do: 'Góp ý', van_de: 'Thiếu phân công cụ thể', de_xuat: 'Bổ sung đơn vị chủ trì' });
  await trang.locator('#cn-dan').fill(`Đây là kết quả:\n\`\`\`json\n${JSON.stringify(mau)}\n\`\`\``);
  await trang.getByRole('button', { name: 'Nhận kết quả' }).click();
  await expect(trang.getByText(/^✓ Đã nhận/u).first()).toBeVisible();
  await trang.goto(GOC);
  await trang.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  expect(await DemMuc()).toBe(soMucMay + (mau.ketQua.de_xuat ? 1 : 0));
  expect(yeuCauNgoai).toEqual([]);
  await nguCanh.close();
});

test('[AC-16] "Xoá dữ liệu trên máy này" xoá hết phiên, bản gốc, cấu hình riêng trong IndexedDB', async ({ browser }) => {
  const { nguCanh, trang } = await MoTrang(browser);
  await trang.getByRole('button', { name: 'Rà nhanh' }).click();
  await trang.getByRole('button', { name: 'Thử với văn bản mẫu' }).click();
  await trang.getByRole('button', { name: 'Bắt đầu rà soát' }).click();
  await trang.getByRole('button', { name: 'Xem kết quả' }).click({ timeout: 30000 });
  const DemBanGhi = () => trang.evaluate(() => new Promise((xong, loi) => {
    const yc = indexedDB.open('tro-ly-tham-dinh');
    yc.onerror = () => loi(yc.error);
    yc.onsuccess = () => {
      const csdl = yc.result;
      const cacKho = [...csdl.objectStoreNames];
      const kq = {};
      if (!cacKho.length) { csdl.close(); xong(kq); return; }
      const gd = csdl.transaction(cacKho, 'readonly');
      for (const k of cacKho) { const d = gd.objectStore(k).count(); d.onsuccess = () => { kq[k] = d.result; }; }
      gd.oncomplete = () => { csdl.close(); xong(kq); };
    };
  }));
  const truoc = await DemBanGhi();
  expect(truoc.phien).toBeGreaterThan(0);
  expect(truoc.banGoc).toBeGreaterThan(0);
  await trang.getByRole('button', { name: 'Xoá dữ liệu trên máy này' }).click();
  await trang.getByRole('button', { name: 'Xoá hết' }).click();
  await expect(trang.getByText('Đã xoá dữ liệu trên máy này.')).toBeVisible();
  const sau = await DemBanGhi();
  for (const kho of ['phien', 'banGoc', 'phienTongHop', 'cauHinh', 'troLy', 'thuVien', 'mau']) {
    expect(sau[kho] || 0, `kho ${kho} còn dữ liệu`).toBe(0);
  }
  await expect(trang.getByText(/Có phiên dở dang/u)).toHaveCount(0);
  await nguCanh.close();
});

test('[AC-21] Nạp văn bản → tệp JSON đúng lược đồ → đưa vào kho-tinh/ → máy khác tra cứu được theo số hiệu và từ khoá', async ({ browser }) => {
  const tepLuat = await TepGia([
    { kieu: 'TieuDe2', noiDung: 'Điều 1. Phạm vi điều chỉnh' },
    { kieu: 'Doan', noiDung: 'Nghị định này quy định thử nghiệm về thư viện số cấp xã.' },
    { kieu: 'TieuDe2', noiDung: 'Điều 2. Đối tượng áp dụng' },
    { kieu: 'Doan', noiDung: 'Áp dụng đối với Ủy ban nhân dân phường Thử Nghiệm.' },
  ], { tenLoaiInHoa: 'NGHỊ ĐỊNH', kyHieuLoai: 'NĐ-CP', trichYeu: 'Quy định thử nghiệm về thư viện số' });
  const tenJson = '98-2026-NĐ-CP.json';
  const duongDanJson = `${THU_MUC_PHAT_HANH}kho-tinh/van-ban/${tenJson}`;
  const { nguCanh, trang } = await MoTrang(browser);
  try {
    await trang.getByRole('button', { name: 'Thư viện văn bản' }).click();
    await trang.getByRole('button', { name: 'Nạp văn bản từ tệp .docx' }).click();
    await trang.locator('input[type=file]').first().setInputFiles({ name: 'nd-98.docx', mimeType: KIEU_DOCX, buffer: tepLuat });
    await trang.locator('#nv-soHieu').fill('98/2026/NĐ-CP');
    await trang.locator('#nv-loai').fill('Nghị định');
    await trang.locator('#nv-coQuanBanHanh').fill('Chính phủ');
    await trang.locator('#nv-ngayBanHanh').fill('01/11/2026');
    await trang.locator('#nv-trich-yeu').fill('Quy định thử nghiệm về thư viện số');
    await trang.getByRole('button', { name: 'Thêm vào thư viện' }).click();
    await expect(trang.getByText(/Đã thêm 98\/2026\/NĐ-CP vào thư viện \(2 điều\)/u)).toBeVisible();
    await expect(trang.locator('h1')).toHaveText('Thư viện văn bản pháp luật');
    const [tai] = await Promise.all([trang.waitForEvent('download'), trang.getByRole('button', { name: 'Xuất 98/2026/NĐ-CP' }).click()]);
    expect(tai.suggestedFilename()).toBe(tenJson);
    await tai.saveAs(duongDanJson);

    // Đưa vào kho-tinh/ của bản phát hành và dựng chỉ mục (công cụ kiểm lược đồ VanBanPhapLuat, sai thì thoát mã 1)
    execFileSync(process.execPath, ['cong-cu/CapNhatKhoTinh.js', '--goc', THU_MUC_PHAT_HANH], { cwd: GOC_KHO_MA });
    const chiMuc = JSON.parse(await readFile(`${THU_MUC_PHAT_HANH}kho-tinh/van-ban/chi-muc.json`, 'utf8'));
    expect(chiMuc.vanBan.map((v) => v.soHieu)).toEqual(['98/2026/NĐ-CP']);

    // Máy khác (kho trình duyệt trống) tra cứu được
    const khac = await MoTrang(browser);
    await khac.trang.getByRole('button', { name: 'Thư viện văn bản' }).click();
    await khac.trang.locator('#tv-tim').fill('98/2026');
    await khac.trang.locator('#tv-tim').press('Enter');
    await expect(khac.trang.getByRole('cell', { name: /98\/2026\/NĐ-CP\s*Thư viện chung/u })).toBeVisible();
    await khac.trang.locator('#tv-tim').fill('thu vien so');
    await khac.trang.locator('#tv-tim').press('Enter');
    await expect(khac.trang.getByRole('cell', { name: /Quy định thử nghiệm về thư viện số/u })).toBeVisible();
    await expect(khac.trang.getByRole('button', { name: 'Xoá 98/2026/NĐ-CP' })).toHaveCount(0);
    expect(khac.yeuCauNgoai).toEqual([]);
    await khac.nguCanh.close();
  } finally {
    await rm(duongDanJson, { force: true });
    execFileSync(process.execPath, ['cong-cu/CapNhatKhoTinh.js', '--goc', THU_MUC_PHAT_HANH], { cwd: GOC_KHO_MA });
    await nguCanh.close();
  }
});

