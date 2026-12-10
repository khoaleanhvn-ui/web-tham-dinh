// AC-02 trong trình duyệt: chạy lại bộ đối chứng ca-01…ca-04 bằng chính mã của trang sản phẩm (phat-hanh/doc-lap,
// cổng 4182) – JSZip, DOMParser của trình duyệt thay cho bản Node – kết quả phải trùng kết quả mong đợi sinh từ Python.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const GOC = 'http://127.0.0.1:4182/doc-lap/';
const DOI_CHUNG = new URL('../doi-chung/', import.meta.url);
const Tep = (duongDan) => readFileSync(new URL(duongDan, DOI_CHUNG));
const Json = (duongDan) => JSON.parse(Tep(duongDan).toString('utf8'));
const B64 = (duongDan) => Tep(duongDan).toString('base64');
const CAU_HINH = JSON.parse(readFileSync(new URL('../../tham-chieu/skill-giai-doan-1/cau-hinh.json', import.meta.url), 'utf8'));

test.describe.configure({ timeout: 90000 });

/** Chạy trích văn bản, kiểm tra tự động, số liệu của một dự thảo bằng mô-đun của trang. */
async function ChayDuThao(trang, b64, phepTinh) {
  return trang.evaluate(async ({ b64, cauHinh, phepTinh }) => {
    const Nap = (duong) => import(new URL(duong, document.baseURI).href);
    const { TaiLieuDocx } = await Nap('van-ban/TaiLieuDocx.js');
    const { BoKiemTraTuDong } = await Nap('nghiep-vu/kiem-tra/BoKiemTraTuDong.js');
    const { BoKiemTraSoLieu } = await Nap('nghiep-vu/so-lieu/BoKiemTraSoLieu.js');
    const nhi = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const taiLieu = await TaiLieuDocx.Mo(nhi);
    const bo = new BoKiemTraSoLieu();
    return {
      trich: taiLieu.TrichVanBan(),
      kiem: await new BoKiemTraTuDong(cauHinh).ChayTatCa(await TaiLieuDocx.Mo(nhi)),
      bang: bo.KiemBang(taiLieu, 2),
      chu: bo.KiemBangChu(taiLieu.LayDanhSachDoan().map((d) => [d.chiSo, d.LayChu()])),
      phepTinh: phepTinh ? bo.KiemPhepTinh(phepTinh, 2) : null,
    };
  }, { b64, cauHinh: CAU_HINH, phepTinh });
}

test.beforeEach(async ({ page: trang }) => {
  await trang.goto(GOC);
  await expect(trang.locator('h1')).toBeVisible();
});

for (const ca of ['ca-01-to-trinh', 'ca-03-hop-van-ban', 'ca-04-dau-mat-header']) {
  test(`[AC-02] ${ca} trong trình duyệt: trích văn bản, kiểm tra tự động, số liệu trùng bản Python`, async ({ page: trang }) => {
    const coPhepTinh = ca === 'ca-01-to-trinh';
    const kq = await ChayDuThao(trang, B64(`${ca}/dau-vao.docx`), coPhepTinh ? Json(`${ca}/phep-tinh.json`) : null);
    expect(kq.trich).toEqual(Json(`${ca}/mong-doi_trich-van-ban.json`));
    const mongDoi = Json(`${ca}/mong-doi_kiem-tra-tu-dong.json`);
    for (const khoa of Object.keys(mongDoi)) expect(kq.kiem[khoa], `khối ${khoa}`).toEqual(mongDoi[khoa]);
    expect(kq.bang).toEqual(Json(`${ca}/mong-doi_so-lieu-bang.json`));
    expect(kq.chu).toEqual(Json(`${ca}/mong-doi_so-lieu-chu.json`));
    if (coPhepTinh) expect(kq.phepTinh).toEqual(Json(`${ca}/mong-doi_so-lieu-kiem.json`));
  });
}

test('[AC-02] ca-02 trong trình duyệt: trích số liệu 5 báo cáo, tổng hợp lũy kế, chỗ trống của mẫu trùng bản Python', async ({ page: trang }) => {
  const cacTep = ['BC-thang-10.docx', 'BC-tuan-1.docx', 'BC-tuan-2.docx', 'BC-tuan-3.docx', 'BC-tuan-4.docx'].map((ten) => [ten, B64(`ca-02-tong-hop/nguon/${ten}`)]);
  const kq = await trang.evaluate(async ({ cacTep, mau, soLieu, cauHinh }) => {
    const Nap = (duong) => import(new URL(duong, document.baseURI).href);
    const Nhi = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const { BoTrichSoLieu } = await Nap('nghiep-vu/so-lieu/BoTrichSoLieu.js');
    const { BoTongHopSoLieu } = await Nap('nghiep-vu/so-lieu/BoTongHopSoLieu.js');
    const { TaiLieuDocx } = await Nap('van-ban/TaiLieuDocx.js');
    const { BoKiemTraTuDong } = await Nap('nghiep-vu/kiem-tra/BoKiemTraTuDong.js');
    const trich = new BoTrichSoLieu();
    for (const [ten, b64] of cacTep) await trich.TrichTuTep(ten, Nhi(b64));
    const gop = BoTongHopSoLieu.GopVao(null, new BoTongHopSoLieu({ soLe: Number(cauHinh.lam_tron_so_le ?? 2) }).TongHop(soLieu));
    const choTrong = (await new BoKiemTraTuDong(cauHinh).ChayTatCa(await TaiLieuDocx.Mo(Nhi(mau)))).cho_trong;
    return { trich: trich.LayKetQua(), gop, choTrong };
  }, { cacTep, mau: B64('ca-02-tong-hop/mau.docx'), soLieu: Json('ca-02-tong-hop/so-lieu.json'), cauHinh: CAU_HINH });
  expect(kq.trich).toEqual(Json('ca-02-tong-hop/mong-doi_trich-so-lieu.json'));
  const mongDoi = Json('ca-02-tong-hop/mong-doi_tong-hop.json');
  for (const khoa of ['sua_doi', 'de_xuat', 'tong_hop_so_lieu', 'van_ban']) expect(kq.gop[khoa], khoa).toEqual(mongDoi[khoa]);
  expect(kq.choTrong).toEqual(Json('ca-02-tong-hop/mong-doi_cho-trong.json'));
});

test('[AC-18] ca-04: dấu MẬT ở đầu trang bị chặn ngay khi thả tệp, không tới được bước tạo gói AI', async ({ page: trang }) => {
  await trang.getByRole('button', { name: 'Thẩm định đầy đủ' }).click();
  await trang.locator('input[type=file]').first().setInputFiles({
    name: 'du-thao-ca-04.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Tep('ca-04-dau-mat-header/dau-vao.docx'),
  });
  await expect(trang.locator('h1')).toHaveText('Văn bản có dấu độ mật – không xử lý');
  await expect(trang.locator('main')).toContainText('đầu trang');
  await expect(trang.getByRole('button', { name: /Bắt đầu|Tạo gói|Tiếp tục với AI/u })).toHaveCount(0);
  const soPhien = await trang.evaluate(() => new Promise((xong) => {
    const yc = indexedDB.open('tro-ly-tham-dinh');
    yc.onsuccess = () => {
      const csdl = yc.result;
      if (!csdl.objectStoreNames.contains('phien')) { csdl.close(); xong(0); return; }
      const d = csdl.transaction('phien', 'readonly').objectStore('phien').count();
      d.onsuccess = () => { csdl.close(); xong(d.result); };
    };
  }));
  expect(soPhien, 'không lưu phiên cho văn bản mật').toBe(0);
});
