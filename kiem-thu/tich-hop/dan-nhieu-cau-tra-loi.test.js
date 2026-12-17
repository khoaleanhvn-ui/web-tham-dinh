// QĐ-43: dán chung nhiều câu trả lời của AI một lần; giới hạn mỗi phần 30.000 ký tự.
// Dữ liệu: dự thảo giả dài (bịa), câu trả lời AI giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { UngDung } from '../../loi/UngDung.js';
import { CauHinhUngDung } from '../../loi/CauHinhUngDung.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { DongHoGia } from '../gia/DongHoGia.js';
import { BoSinhMaGia } from '../gia/BoSinhMaGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';
import { TrinhTaoDuThao } from '../../van-ban/TrinhTaoDuThao.js';
import { TrinhPhanTichKetQuaAI } from '../../tro-ly/TrinhPhanTichKetQuaAI.js';

const CAU_HINH = new URL('../../tham-chieu/skill-giai-doan-1/cau-hinh.json', import.meta.url);
const CAU = 'Ủy ban nhân dân phường Thử Nghiệm triển khai thực hiện nhiệm vụ phát triển văn hoá đọc trong cộng đồng dân cư, bảo đảm tiến độ, chất lượng và hiệu quả; huy động các nguồn lực xã hội hoá, phân công rõ trách nhiệm của từng cơ quan, đơn vị và cá nhân có liên quan.';

/** Phiên Thẩm định đầy đủ của dự thảo giả dài, đã tạo gói AI nhiều phần. */
async function ChuanBi() {
  const ch = JSON.parse(await readFile(CAU_HINH, 'utf8'));
  const cacDoan = [];
  for (let k = 0; k < 330; k += 1) cacDoan.push(k % 15 === 0 ? { kieu: 'TieuDe1', noiDung: `${'IVX'[k % 3]}. NỘI DUNG PHẦN ${k / 15 + 1}` } : { kieu: 'Doan', noiDung: `${k}. ${CAU}` });
  const tep = await TrinhTaoDuThao.Tao({ tenLoaiInHoa: 'KẾ HOẠCH', kyHieuLoai: 'KH', trichYeu: 'Thử nghiệm', cacDoan }, ch, { homNay: new Date('2026-12-09T08:00:00Z') });
  const boChua = UngDung.TaoBoChua({ moiTruong: 'DocLap', khoDuLieu: new KhoDuLieuGia({ luuBanGoc: true }), dongHo: new DongHoGia(), boSinhMa: new BoSinhMaGia(), taiXuong: new TaiXuongGia() });
  const raSoat = boChua.Lay('dichVuRaSoat');
  const troLy = boChua.Lay('dichVuTroLy');
  const { phienId } = (await raSoat.TaoPhien({ tep: new Uint8Array(tep), tenTep: 'du-thao-dai.docx', cheDo: 'DayDu' })).duLieu;
  await raSoat.ChayTatCa({ phienId });
  await troLy.XacNhanPhamVi({ phienId, khongPhaiVanBanMat: true });
  const cacGoi = (await troLy.TaoGoiLenh({ phienId, tuyChon: { cheDuLieuCaNhan: false } })).duLieu;
  return { phienId, troLy, raSoat, cacGoi };
}

/** Câu trả lời giả cho một phần: một khối ```json theo mẫu, kèm lời dẫn như AI thật. */
function TraLoi(goi) {
  const ketQua = Object.fromEntries(goi.cacKhoa.map((k) => [k, k === 'so_lieu' ? {} : []]));
  return `Đây là kết quả phần ${goi.phan.so}:\n\`\`\`json\n${JSON.stringify({ maGoi: goi.maGoi, phan: `${goi.phan.so}/${goi.phan.tong}`, ketQua })}\n\`\`\`\n`;
}

test('QĐ-43: giới hạn mỗi phần 30.000 ký tự; mỗi phần không vượt giới hạn', async () => {
  assert.equal(CauHinhUngDung.LayGiaTri('GIOI_HAN_KY_TU_GOI'), 30000);
  const { cacGoi } = await ChuanBi();
  assert.ok(cacGoi.length >= 2, `dự thảo dài cần nhiều phần (có ${cacGoi.length})`);
  for (const g of cacGoi) assert.ok(g.noiDung.length <= 30000 + 2000, `phần ${g.phan.so}: ${g.noiDung.length} ký tự`);
});

test('QĐ-43: dán chung câu trả lời của mọi phần một lần → nhận đủ, không còn phần chờ', async () => {
  const { phienId, troLy, raSoat, cacGoi } = await ChuanBi();
  const vanBanDan = cacGoi.map(TraLoi).join('\n---\n');
  const ph = await troLy.NhapKetQua({ phienId, vanBanDan });
  assert.equal(ph.ok, true, JSON.stringify(ph.loi));
  assert.deepEqual(ph.duLieu.cacPhan, cacGoi.map((g) => `${g.phan.so}/${g.phan.tong}`));
  assert.equal(ph.duLieu.soPhanLoi, 0);
  assert.deepEqual(ph.duLieu.conCho, [], 'không còn bước chờ AI');
  const kq = (await raSoat.LayKetQua({ phienId })).duLieu;
  assert.equal(kq.goi.filter((g) => g.trangThai === 'Cho').length, 0, 'không còn phần chờ');
});

test('QĐ-43: một câu trả lời trong lần dán bị lỗi (phần đã nhận) → các phần khác vẫn nhận, có cảnh báo', async () => {
  const { phienId, troLy, cacGoi } = await ChuanBi();
  assert.equal((await troLy.NhapKetQua({ phienId, vanBanDan: TraLoi(cacGoi[0]) })).ok, true);
  const ph = await troLy.NhapKetQua({ phienId, vanBanDan: cacGoi.map(TraLoi).join('\n') });
  assert.equal(ph.ok, true, JSON.stringify(ph.loi));
  assert.equal(ph.duLieu.soPhanLoi, 1);
  assert.deepEqual(ph.duLieu.cacPhan, cacGoi.slice(1).map((g) => `${g.phan.so}/${g.phan.tong}`));
  assert.ok(ph.duLieu.canhBao.some((c) => /^Phần 1\/\d+ chưa nhận được: .*đã nhận rồi/u.test(c)), ph.duLieu.canhBao.join(' | '));
  assert.equal(ph.duLieu.cacPhanLoi[0].phan, `1/${cacGoi.length}`);
});

test('QĐ-43: tách câu trả lời – một khối, khối trùng phần, đối tượng không rào', () => {
  const T = TrinhPhanTichKetQuaAI;
  const khoi = (phan) => `\`\`\`json\n{"maGoi":"G-1","phan":"${phan}","ketQua":{}}\n\`\`\``;
  assert.equal(T.TachCacCauTraLoi(`Lời dẫn\n${khoi('1/2')}`).length, 1);
  assert.equal(T.TachCacCauTraLoi(`${khoi('1/2')}\n${khoi('1/2')}`).length, 1, 'trùng phần: giữ nguyên để báo lỗi như cũ');
  assert.deepEqual(T.TachCacCauTraLoi(`${khoi('1/2')}\nxen giữa\n${khoi('2/2')}`), [khoi('1/2'), khoi('2/2')]);
  const tron = 'Phần 1: {"maGoi":"G-1","phan":"1/2","ketQua":{"de_xuat":[{"x":"{"}]}} rồi phần 2: {"maGoi":"G-1","phan":"2/2","ketQua":{}}';
  assert.deepEqual(T.TachCacCauTraLoi(tron).map((c) => JSON.parse(c).phan), ['1/2', '2/2']);
});

test('[L-009] gói nhiều phần: dán từng câu trả lời → đúng phần vừa nhận được ghi “đã nhận”, nhận hết thì không còn bước chờ AI', async () => {
  const { phienId, troLy, raSoat, cacGoi } = await ChuanBi();
  assert.ok(cacGoi.length >= 2);
  for (const [k, g] of cacGoi.entries()) {
    const ph = await troLy.NhapKetQua({ phienId, vanBanDan: TraLoi(g) });
    assert.equal(ph.ok, true, JSON.stringify(ph.loi));
    const goi = (await raSoat.LayKetQua({ phienId })).duLieu.goi;
    assert.equal(goi.filter((x) => x.trangThai === 'DaNhan').length, k + 1, `sau phần ${g.phan.so}: số phần đã nhận`);
    assert.equal(goi.find((x) => x.phan.so === g.phan.so).trangThai, 'DaNhan', `phần ${g.phan.so} đã nhận`);
  }
  const kq = (await raSoat.LayKetQua({ phienId })).duLieu;
  assert.ok(Object.values(kq.trangThaiBuoc).every((tt) => tt !== 'ChoAI'), 'không còn bước Chờ AI');
});
