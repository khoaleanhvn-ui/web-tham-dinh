// AC-19: tổng hợp không dùng AI – gán nhãn tay trên màn Xem lại nhãn theo so-lieu.json của ca-02,
// kết quả phải trùng mong-doi_tong-hop.json (sinh từ skill Python). Kèm ca hồi quy L-001.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const GOC = 'http://127.0.0.1:4182/doc-lap/';
const CA_02 = new URL('../doi-chung/ca-02-tong-hop/', import.meta.url);
const Tep = (ten) => fileURLToPath(new URL(ten, CA_02));
const DocJson = async (ten) => JSON.parse(await readFile(new URL(ten, CA_02), 'utf8'));

/** Thả 5 báo cáo giả và mẫu, trích số liệu, tới màn Xem lại nhãn. */
async function MoXemLaiNhan(trang) {
  await trang.goto(GOC);
  await trang.getByRole('button', { name: /Tổng hợp số liệu/u }).first().click();
  await trang.getByRole('button', { name: 'Bắt đầu tổng hợp' }).click();
  await expect(trang.locator('h1')).toHaveText('Tổng hợp số liệu trong kỳ và lũy kế');
  const cacO = trang.locator('input[type=file]');
  await cacO.nth(0).setInputFiles(Tep('nguon/BC-thang-10.docx'));
  await cacO.nth(1).setInputFiles(['BC-tuan-1.docx', 'BC-tuan-2.docx', 'BC-tuan-3.docx', 'BC-tuan-4.docx'].map((t) => Tep(`nguon/${t}`)));
  await cacO.nth(2).setInputFiles(Tep('mau.docx'));
  await trang.getByRole('button', { name: 'Trích số liệu' }).click();
  await expect(trang.locator('h1')).toHaveText('Xem lại nhãn số liệu');
}

/** Bấm "Gán" ở dòng con số của tệp `tep` có giá trị `so` (lấy dòng đầu tiên khớp). */
async function GanSo(trang, tep, so) {
  const daBam = await trang.evaluate(([tep, so]) => {
    const bang = [...document.querySelectorAll('table')].find((b) => b.caption && b.caption.textContent === 'Con số máy trích được');
    const hang = [...bang.tBodies[0].rows].find((r) => r.cells[0].textContent.startsWith(`${tep} ·`) && r.cells[1].textContent.trim().split(' ')[0] === so);
    if (!hang) return false;
    window.bangTruocKhiGan = bang;
    hang.cells[4].querySelector('button').click();
    return true;
  }, [tep, so]);
  expect(daBam, `không thấy số ${so} trong ${tep}`).toBe(true);
  // Bấm Gán thì màn vẽ lại (bất đồng bộ): chờ bảng cũ bị thay trước khi thao tác tiếp
  await trang.waitForFunction(() => !window.bangTruocKhiGan.isConnected);
}

test('[L-001] Xem lại nhãn: chỉ tiêu và ô đang chọn để gán giữ nguyên sau mỗi lần bấm Gán', async ({ page: trang }) => {
  await MoXemLaiNhan(trang);
  for (let k = 0; k < 2; k += 1) await trang.getByRole('button', { name: 'Thêm chỉ tiêu' }).click();
  await trang.getByLabel('Gán vào chỉ tiêu').selectOption('CT2');
  await trang.getByLabel('Gán vào ô').selectOption('luy_ke');
  await GanSo(trang, 'BC-tuan-1.docx', '1.260');
  await expect(trang.getByLabel('Gán vào chỉ tiêu')).toHaveValue('CT2');
  await expect(trang.getByLabel('Gán vào ô')).toHaveValue('luy_ke');
  await GanSo(trang, 'BC-tuan-3.docx', '1.312');
  const daGan = await trang.evaluate(() => {
    const bang = [...document.querySelectorAll('table')].find((b) => b.caption && b.caption.textContent === 'Giá trị đã gán');
    return [...bang.tBodies[0].rows].map((r) => [...r.querySelectorAll('select, input')].map((o) => o.value).join('|'));
  });
  expect(daGan.length).toBe(2);
  expect(daGan.every((d) => d.startsWith('CT2|'))).toBe(true);
});

test('[AC-19] tổng hợp không dùng AI: gán nhãn tay theo so-lieu.json ca-02 cho kết quả trùng mong-doi_tong-hop.json', async ({ page: trang }) => {
  test.setTimeout(120000);
  const sl = await DocJson('so-lieu.json');
  const mongDoi = await DocJson('mong-doi_tong-hop.json');
  const choTrong = await DocJson('mong-doi_cho-trong.json');
  await MoXemLaiNhan(trang);

  // Kỳ báo cáo và nguồn
  await trang.locator('#xn-ky').fill(sl.ky_bao_cao);
  await trang.locator('#xn-luy-ke').fill(sl.luy_ke_tu);
  for (const n of sl.nguon) {
    await trang.getByLabel(`Tên kỳ của ${n.file}`).fill(n.ky);
    await trang.getByLabel(`${n.file} là mốc lũy kế`).setChecked(Boolean(n.la_moc));
  }

  // Chỉ tiêu
  for (const [k, c] of sl.chi_tieu.entries()) {
    await trang.getByRole('button', { name: 'Thêm chỉ tiêu' }).click();
    await trang.getByLabel('Tên chỉ tiêu').nth(k).fill(c.ten);
    await trang.getByLabel('Đơn vị').nth(k).fill(c.don_vi);
    await trang.getByLabel('Mã chỉ tiêu').nth(k).fill(c.ma);
    await trang.getByLabel('Mã chỉ tiêu').nth(k).press('Tab');
    await trang.getByLabel('Loại chỉ tiêu').nth(k).selectOption(c.loai);
  }
  const tl = sl.chi_tieu.find((c) => c.loai === 'ty_le');
  await trang.getByLabel('Tử số').selectOption(tl.tu_so);
  await trang.getByLabel('Mẫu số').selectOption(tl.mau_so);

  // Gán từng con số: chọn chỉ tiêu, chọn ô, bấm Gán ở dòng của tệp nguồn
  const tepCua = new Map(sl.nguon.map((n) => [n.id, n.file]));
  for (const g of sl.gia_tri) {
    for (const [truong, o] of [['ky_nay', 'ky_nay'], ['luy_ke', 'luy_ke'], ['khong_ro', 'khong_ro'], ['so', 'khong_ro']]) {
      if (g[truong] === undefined || g[truong] === null) continue;
      await trang.getByLabel('Gán vào chỉ tiêu').selectOption(g.ma);
      await trang.getByLabel('Gán vào ô').selectOption(o);
      await GanSo(trang, tepCua.get(g.nguon), g[truong]);
    }
  }

  // Chỗ điền trong mẫu (hàng theo thứ tự chỗ trống máy tìm được)
  for (const [k, ct] of choTrong.entries()) {
    const c = sl.chi_tieu.find((x) => (x.dien_vao || []).some((d) => d.doan === ct.doan && d.cu === ct.cu && (d.lan ?? 1) === ct.lan));
    if (!c) continue;
    const dv = c.dien_vao.find((d) => d.doan === ct.doan && d.cu === ct.cu && (d.lan ?? 1) === ct.lan);
    await trang.getByLabel('Chỉ tiêu điền').nth(k).selectOption(c.ma);
    await trang.getByLabel('Điền số').nth(k).selectOption(dv.truong);
  }

  await trang.getByRole('button', { name: 'Lưu bảng nhãn' }).click();
  await trang.getByRole('button', { name: 'Tổng hợp', exact: true }).click();
  await expect(trang.getByRole('heading', { name: 'Kết quả tổng hợp' })).toBeVisible();

  // Đọc kết quả đã lưu của phiên tổng hợp và so với bản Python
  const ketQua = await trang.evaluate(() => new Promise((xong, loi) => {
    const yc = indexedDB.open('tro-ly-tham-dinh');
    yc.onerror = () => loi(yc.error);
    yc.onsuccess = () => {
      const d = yc.result.transaction('phienTongHop', 'readonly').objectStore('phienTongHop').getAll();
      d.onsuccess = () => { yc.result.close(); xong(d.result.map((p) => (p.duLieu || p).ketQua).find(Boolean)); };
    };
  }));
  expect(ketQua.tong_hop_so_lieu).toEqual(mongDoi.tong_hop_so_lieu);
  expect(ketQua.sua_doi).toEqual(mongDoi.sua_doi);
  expect(ketQua.de_xuat).toEqual(mongDoi.de_xuat);
});
