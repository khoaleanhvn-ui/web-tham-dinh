// Áp dụng đề xuất vào văn bản và bản đã sửa sạch (QĐ-38) qua tầng Dịch vụ. Dữ liệu: dự thảo giả ca-01, câu trả lời AI giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { UngDung } from '../../loi/UngDung.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { DongHoGia } from '../gia/DongHoGia.js';
import { BoSinhMaGia } from '../gia/BoSinhMaGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';

const TEP_CA_01 = new URL('../doi-chung/ca-01-to-trinh/dau-vao.docx', import.meta.url);

async function ChuanBi() {
  const taiXuong = new TaiXuongGia();
  const nguoiDung = { LayId: async () => 'nguoi-a', LaQuanTri: async () => true };
  const boChua = UngDung.TaoBoChua({ moiTruong: 'DocLap', khoDuLieu: new KhoDuLieuGia({ luuBanGoc: true }), dongHo: new DongHoGia(), boSinhMa: new BoSinhMaGia(), taiXuong, nguoiDung });
  const raSoat = boChua.Lay('dichVuRaSoat');
  const troLy = boChua.Lay('dichVuTroLy');
  const { phienId } = (await raSoat.TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'DayDu' })).duLieu;
  await raSoat.ChayTatCa({ phienId });
  const CacMuc = async () => (await raSoat.LayKetQua({ phienId })).duLieu.muc;
  const suaMay = (await CacMuc()).find((m) => m.nguonGoc === 'May' && m.loai === 'sua_doi' && m.duLieu.cu && m.duLieu.cu.length > 3);
  await troLy.XacNhanPhamVi({ phienId, khongPhaiVanBanMat: true });
  const goi = (await troLy.TaoGoiLenh({ phienId, tuyChon: { cheDuLieuCaNhan: false } })).duLieu.find((g) => g.cacKhoa.includes('de_xuat'));
  const ketQua = Object.fromEntries(goi.cacKhoa.map((k) => [k, []]));
  ketQua.de_xuat = [
    { doan: 4, neo: 'Luật Tổ chức chính quyền địa phương', nhom: 'Pháp lý', muc_do: 'Lỗi thời', van_de: 'D1 căn cứ cũ', de_xuat: 'Luật Tổ chức chính quyền địa phương số 72/2025/QH15', nguon: 'https://vbpl.vn/thu-nghiem' },
    { doan: null, nhom: 'Nội dung', muc_do: 'Góp ý', van_de: 'D2 thiếu phân công', de_xuat: 'Bổ sung đơn vị chủ trì' },
    { doan: suaMay.duLieu.doan, neo: suaMay.duLieu.cu, nhom: 'Chính tả', muc_do: 'Góp ý', van_de: 'D3 trùng chỗ máy đã sửa', de_xuat: 'X' },
  ];
  const nhap = await troLy.NhapKetQua({ phienId, vanBanDan: `\`\`\`json\n${JSON.stringify({ maGoi: goi.maGoi, phan: `${goi.phan.so}/${goi.phan.tong}`, ketQua })}\n\`\`\`` });
  assert.equal(nhap.ok, true, JSON.stringify(nhap.loi));
  const Tim = async (ma) => (await CacMuc()).find((m) => m.loai === 'de_xuat' && m.duLieu.van_de.startsWith(ma));
  return { raSoat, taiXuong, phienId, CacMuc, Tim };
}

test('Áp dụng đề xuất: thành chỗ sửa đã chấp nhận, đề xuất không còn là chú thích; báo lỗi rõ khi không áp được', async () => {
  const { raSoat, phienId, CacMuc, Tim } = await ChuanBi();
  const d1 = await Tim('D1');
  const ph = await raSoat.CapNhatMuc({ phienId, maMuc: d1.id, hanhDong: 'ApDung', noiDungMoi: '  Luật Tổ chức chính quyền địa phương số 72/2025/QH15 ' });
  assert.equal(ph.ok, true, JSON.stringify(ph.loi));
  assert.deepEqual([ph.duLieu.loai, ph.duLieu.trangThai, ph.duLieu.nguonGoc, ph.duLieu.duLieu.doan, ph.duLieu.duLieu.cu, ph.duLieu.duLieu.moi],
    ['sua_doi', 'DaChapNhan', 'AI', 4, 'Luật Tổ chức chính quyền địa phương', 'Luật Tổ chức chính quyền địa phương số 72/2025/QH15']);
  assert.match(ph.duLieu.duLieu.ly_do, new RegExp(`^Theo đề xuất ${d1.id}: D1`, 'u'));
  const d1Sau = (await CacMuc()).find((m) => m.id === d1.id);
  assert.deepEqual([d1Sau.trangThai, d1Sau.daApDung], ['Bo', ph.duLieu.id]);

  const Loi = async (maMuc, noiDungMoi) => (await raSoat.CapNhatMuc({ phienId, maMuc, hanhDong: 'ApDung', noiDungMoi })).loi;
  assert.match((await Loi(d1.id, 'Y')).thongDiep, /đã áp dụng/u);
  assert.match((await Loi((await Tim('D2')).id, 'Y')).thongDiep, /không gắn với một chữ cụ thể/u);
  assert.equal((await Loi((await Tim('D3')).id, 'Z')).ma, 'E_CHONG_LAN');
  assert.match((await Loi((await Tim('D3')).id, '   ')).thongDiep, /nhập chữ mới/u);
  assert.equal((await Loi(ph.duLieu.id, 'Y')).ma, 'E_DAU_VAO', 'chỗ sửa không “áp dụng” được');
});

test('Bản đã sửa (BanSach): chữ đã thay, không còn theo dõi thay đổi, tô vàng, chú thích, trang theo dõi; có trong gói thẩm định', async () => {
  const { raSoat, taiXuong, phienId, Tim } = await ChuanBi();
  await raSoat.CapNhatMuc({ phienId, maMuc: (await Tim('D1')).id, hanhDong: 'ApDung', noiDungMoi: 'Luật Tổ chức chính quyền địa phương số 72/2025/QH15' });
  const ph = await raSoat.XuatTep({ phienId, loai: 'BanSach' });
  assert.equal(ph.ok, true, JSON.stringify(ph.loi));
  assert.equal(ph.duLieu.tenTep, 'du-thao_da-sua.docx');
  assert.equal(ph.duLieu.baoCao.banSach, true);
  assert.ok(ph.duLieu.baoCao.soSua >= 2);
  const tl = await TaiLieuDocx.Mo(taiXuong.LayTep('du-thao_da-sua.docx').nhiPhan);
  const xml = await tl.zip.file(TaiLieuDocx.PHAN_CHINH).async('string');
  assert.doesNotMatch(xml, /<w:(ins|del|commentRangeStart|commentReference|highlight)\b/u);
  const chu = tl.TrichVanBan().map((d) => d.text);
  assert.ok(chu[4].includes('Luật Tổ chức chính quyền địa phương số 72/2025/QH15'), chu[4]);
  assert.ok(!chu.some((t) => /BẢNG THEO DÕI/iu.test(t)), 'không có trang theo dõi');
  assert.ok(chu.length < 60, 'không thêm phụ lục');

  const goiTd = await raSoat.XuatTep({ phienId, loai: 'GoiThamDinh' });
  assert.equal(goiTd.ok, true, JSON.stringify(goiTd.loi));
  const { TrinhZip } = await import('../../cong/TrinhZip.js');
  const zip = await TrinhZip.Mo(taiXuong.LayTep(goiTd.duLieu.tenTep).nhiPhan);
  assert.ok(zip.file('du-thao_da-sua.docx'), 'gói thẩm định có bản đã sửa');
});
