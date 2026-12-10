// Nhận kết quả AI qua tầng Dịch vụ: kiểm neo, mã băm đoạn (AC-14), nhãn nguồn pháp lý (AC-05).
// Ca hồi quy L-002, L-003. Dữ liệu: dự thảo giả ca-01, câu trả lời AI giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { UngDung } from '../../loi/UngDung.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { DongHoGia } from '../gia/DongHoGia.js';
import { BoSinhMaGia } from '../gia/BoSinhMaGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';

const TEP_CA_01 = new URL('../doi-chung/ca-01-to-trinh/dau-vao.docx', import.meta.url);

/** Phiên Thẩm định đầy đủ của ca-01 đã chạy các bước máy và có gói AI đang chờ. */
async function ChuanBi({ thuVien = [] } = {}) {
  const khoDuLieu = new KhoDuLieuGia({ luuBanGoc: true });
  const nguoiDung = { LayId: async () => 'nguoi-a', LaQuanTri: async () => true };
  const boChua = UngDung.TaoBoChua({ moiTruong: 'DocLap', khoDuLieu, dongHo: new DongHoGia(), boSinhMa: new BoSinhMaGia(), taiXuong: new TaiXuongGia(), nguoiDung });
  for (const thongTin of thuVien) assert.equal((await boChua.Lay('dichVuThuVien').ThemVanBan({ thongTin })).ok, true);
  const raSoat = boChua.Lay('dichVuRaSoat');
  const troLy = boChua.Lay('dichVuTroLy');
  const { phienId } = (await raSoat.TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'DayDu' })).duLieu;
  await raSoat.ChayTatCa({ phienId });
  await troLy.XacNhanPhamVi({ phienId, khongPhaiVanBanMat: true });
  const cacGoi = (await troLy.TaoGoiLenh({ phienId, tuyChon: { cheDuLieuCaNhan: false } })).duLieu;
  const goi = cacGoi.find((g) => g.cacKhoa.includes('sua_doi') && g.cacKhoa.includes('de_xuat'));
  const Dan = async (ketQuaRieng) => {
    const ketQua = Object.fromEntries(goi.cacKhoa.map((k) => [k, k === 'so_lieu' ? {} : []]));
    Object.assign(ketQua, ketQuaRieng);
    const ph = await troLy.NhapKetQua({ phienId, vanBanDan: `\`\`\`json\n${JSON.stringify({ maGoi: goi.maGoi, phan: `${goi.phan.so}/${goi.phan.tong}`, ketQua })}\n\`\`\`` });
    assert.equal(ph.ok, true, JSON.stringify(ph.loi));
    return ph.duLieu;
  };
  const CacMucAI = async () => (await raSoat.LayKetQua({ phienId })).duLieu.muc.filter((m) => m.nguonGoc === 'AI');
  return { khoDuLieu, phienId, goi, Dan, CacMucAI, troLy };
}

test('[L-002] [AC-14] sửa đổi AI sai neo, sai lần, đoạn đã đổi chữ: chuyển thành đề xuất kèm ghi chú, không áp vào tệp', async () => {
  const { khoDuLieu, phienId, goi, Dan, CacMucAI } = await ChuanBi();
  assert.ok(['4', '5', '6'].every((k) => k in goi.maBamDoan), 'gói có mã băm các đoạn căn cứ');
  // Giả lập đoạn 6 đã khác lúc tạo gói: sửa mã băm đoạn 6 của gói đã lưu
  const json = await khoDuLieu.Doc('phien', phienId);
  json.goi.find((g) => g.maGoi === goi.maGoi).maBamDoan['6'] = '00000000';
  await khoDuLieu.Ghi('phien', phienId, json);

  const ra = await Dan({
    sua_doi: [
      { doan: 4, cu: 'ngày 19 tháng 6 năm 2015', moi: 'ngày 19/6/2015', lan: 1, nhom: 'Thể thức', ly_do: 'thống nhất cách ghi ngày' },
      { doan: 4, cu: 'chuỗi không có trong đoạn', moi: 'X', lan: 1, nhom: 'Chính tả', ly_do: 'thử neo sai' },
      { doan: 5, cu: 'Chính phủ', moi: 'Chính phủ (cũ)', lan: 2, nhom: 'Chính tả', ly_do: 'thử sai lần xuất hiện' },
      { doan: 6, cu: 'Cai Lậy', moi: 'Cai Lậy (cũ)', lan: 1, nhom: 'Chính tả', ly_do: 'thử đoạn đã đổi chữ' },
      { doan: 999, cu: 'gì đó', moi: 'Y', lan: 1, nhom: 'Chính tả', ly_do: 'thử đoạn không có' },
    ],
  });
  const muc = await CacMucAI();
  const suaDoi = muc.filter((m) => m.loai === 'sua_doi');
  assert.deepEqual(suaDoi.map((m) => [m.duLieu.doan, m.duLieu.cu]), [[4, 'ngày 19 tháng 6 năm 2015']], 'chỉ sửa đổi đúng neo được giữ làm sửa đổi');
  const deXuat = muc.filter((m) => m.loai === 'de_xuat');
  for (const [doan, chu] of [[4, 'chuỗi không có trong đoạn'], [5, 'Chính phủ'], [6, 'Cai Lậy'], [null, 'gì đó']]) {
    const d = deXuat.find((m) => m.duLieu.doan === doan && m.duLieu.van_de.includes(`“${chu}”`));
    assert.ok(d, `có đề xuất thay cho sửa đổi “${chu}”`);
    assert.match(d.duLieu.van_de, /chưa áp vào văn bản/u);
    assert.equal(d.trangThai, 'ChoDuyet');
  }
  assert.match(deXuat.find((m) => m.duLieu.doan === 6).duLieu.van_de, /đã khác lúc tạo gói/u);
  assert.equal(ra.soMucChuyenDeXuat, 4);
});

test('[L-003] [AC-05] nhãn nguồn pháp lý: AI dẫn ngày …, chưa mở kiểm; thuvienphapluat.vn là nguồn thứ cấp; không link → Cần xác minh; khớp thư viện → nguồn là thư viện', async () => {
  const { Dan, CacMucAI } = await ChuanBi({ thuVien: [{ soHieu: '12/2026/NĐ-CP', trichYeu: 'Quy định thử nghiệm', loai: 'Nghị định', hieuLuc: 'ConHieuLuc' }] });
  await Dan({
    de_xuat: [
      { doan: null, nhom: 'Pháp lý', muc_do: 'Trái quy định', van_de: 'P1 căn cứ cũ', de_xuat: 'Thay căn cứ', nguon: 'https://vbpl.vn/van-ban/thu-nghiem-1' },
      { doan: null, nhom: 'Pháp lý', muc_do: 'Lỗi thời', van_de: 'P2 căn cứ cũ', de_xuat: 'Thay căn cứ', nguon: 'https://thuvienphapluat.vn/van-ban/thu-nghiem-2' },
      { doan: null, nhom: 'Pháp lý', muc_do: 'Trái quy định', van_de: 'P3 căn cứ cũ', de_xuat: 'Thay căn cứ' },
      { doan: null, nhom: 'Pháp lý', muc_do: 'Trái quy định', van_de: 'P4 căn cứ cũ', de_xuat: 'Thay căn cứ', nguon: 'http://trang-ngoai.example/vb' },
      { doan: null, nhom: 'Pháp lý', muc_do: 'Góp ý', van_de: 'P5 nên dẫn thêm', de_xuat: 'Bổ sung căn cứ', can_cu: 'Nghị định số 12/2026/NĐ-CP' },
    ],
  });
  const Tim = async (ma) => (await CacMucAI()).find((m) => m.duLieu.van_de.startsWith(ma)).duLieu;
  const p1 = await Tim('P1');
  assert.equal(p1.muc_do, 'Trái quy định', 'link hợp lệ: giữ mức AI đề nghị');
  assert.match(p1.nguon, /^AI dẫn ngày 09\/12\/2026: https:\/\/vbpl\.vn\/van-ban\/thu-nghiem-1 \(Cơ sở dữ liệu quốc gia về pháp luật\), chưa mở kiểm$/u);
  const p2 = await Tim('P2');
  assert.equal(p2.muc_do, 'Lỗi thời');
  assert.match(p2.nguon, /^AI dẫn ngày 09\/12\/2026: https:\/\/thuvienphapluat\.vn\/.*chưa mở kiểm; nguồn thứ cấp/u);
  for (const ma of ['P3', 'P4']) assert.equal((await Tim(ma)).muc_do, 'Cần xác minh', `${ma}: không có link hợp lệ`);
  const p5 = await Tim('P5');
  assert.equal(p5.muc_do, 'Góp ý', 'khớp thư viện: giữ mức');
  assert.equal(p5.nguon, 'Thư viện văn bản của đơn vị: Nghị định 12/2026/NĐ-CP');
});

test('[L-006] mọi phần việc trả "de_xuat" đều nêu đủ trường bắt buộc của một đề xuất trong gói lệnh', async () => {
  const { goi } = await ChuanBi();
  const viec = goi.noiDung.split(/^## Việc /mu).slice(1);
  const coDeXuat = viec.filter((v) => /"de_xuat"/u.test(v.split('\n')[0]));
  assert.ok(coDeXuat.length >= 1, 'gói có phần việc trả de_xuat');
  for (const v of coDeXuat) {
    for (const truong of ['"doan"', '"neo"', '"nhom"', '"muc_do"', '"van_de"', '"de_xuat"']) {
      assert.ok(v.includes(truong), `Việc ${v.split('\n')[0]} thiếu mô tả trường ${truong}`);
    }
  }
});

test('[L-007] câu trả lời thiếu trường ở vài mục: cảnh báo dễ hiểu, nhận được câu trả lời bổ sung chỉ gồm các mục đã sửa', async () => {
  const { phienId, goi, Dan, CacMucAI, troLy } = await ChuanBi();
  const troLyCua = () => troLy;
  const r = await Dan({ de_xuat: [
    { doan: 4, neo: 'Luật Tổ chức chính quyền địa phương', nhom: 'Pháp lý', muc_do: 'Lỗi thời', van_de: 'Đủ trường', de_xuat: 'Thay luật mới' },
    { doan: 16, nhom: 'Chính tả', muc_do: 'Chưa rõ' },
    { doan: 34, nhom: 'Chính tả', muc_do: 'Chưa rõ' },
  ] });
  assert.equal(r.soDeXuat, 1);
  assert.ok(r.canhBao.every((c) => !/de_xuat\[|van_de|"/u.test(c)), `cảnh báo còn thuật ngữ kỹ thuật: ${r.canhBao.join(' | ')}`);
  assert.ok(r.canhBao.some((c) => /2 mục .*đoạn 16, 34/u.test(c)), r.canhBao.join(' | '));
  assert.match(r.cauNhacSua, /CHỈ trả lời các mục bị nêu/u);
  const truoc = (await CacMucAI()).length;
  const bs = await Dan({ de_xuat: [
    { doan: 16, neo: 'x', nhom: 'Chính tả', muc_do: 'Chưa rõ', van_de: 'Bổ sung 1', de_xuat: 'Sửa 1' },
    { doan: null, nhom: 'Chính tả', muc_do: 'Chưa rõ', van_de: 'Bổ sung 2', de_xuat: 'Sửa 2' },
  ] });
  assert.equal(bs.soDeXuat, 2);
  assert.equal((await CacMucAI()).length, truoc + 2, 'chỉ thêm các mục bổ sung, không nhân đôi mục cũ');
  assert.equal(goi.maGoi, bs.maGoi);
  // Đã bổ sung đủ: dán lần nữa bị từ chối như gói đã nhận
  const lai = await troLyCua(phienId).NhapKetQua({ phienId, vanBanDan: `\`\`\`json\n${JSON.stringify({ maGoi: goi.maGoi, phan: `${goi.phan.so}/${goi.phan.tong}`, ketQua: { de_xuat: [] } })}\n\`\`\`` });
  assert.equal(lai.loi && lai.loi.ma, 'E_SAI_MA_GOI');
});
