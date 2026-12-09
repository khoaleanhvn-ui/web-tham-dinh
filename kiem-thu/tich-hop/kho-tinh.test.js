// Kho tĩnh `kho-tinh/` (QĐ-12, QĐ-34): nạp văn bản → xuất JSON đúng lược đồ → dựng chỉ mục → bản khác tra cứu được (AC-21 phần dịch vụ).
// Dữ liệu giả: văn bản pháp luật bịa, mẫu từ bộ đối chứng ca-02.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { UngDung } from '../../loi/UngDung.js';
import { KhoTinh } from '../../cong/KhoTinh.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { DongHoGia } from '../gia/DongHoGia.js';
import { BoSinhMaGia } from '../gia/BoSinhMaGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';
import { TrinhTaoDuThao } from '../../van-ban/TrinhTaoDuThao.js';
import { TrinhKiemTraHopDong } from '../../dich-vu/TrinhKiemTraHopDong.js';
import { CapNhatKhoTinh } from '../../cong-cu/CapNhatKhoTinh.js';

const CAU_HINH = new URL('../../tham-chieu/skill-giai-doan-1/cau-hinh.json', import.meta.url);
const MAU_CA_02 = new URL('../doi-chung/ca-02-tong-hop/mau.docx', import.meta.url);

function TaoUngDung({ quanTri = true, khoTinh = null, boSinhMa = new BoSinhMaGia() } = {}) {
  const taiXuong = new TaiXuongGia();
  const boChua = UngDung.TaoBoChua({
    moiTruong: 'DocLap', khoDuLieu: new KhoDuLieuGia({ luuBanGoc: true }), dongHo: new DongHoGia(), boSinhMa, taiXuong,
    nguoiDung: { LayId: async () => 'nguoi-a', LaQuanTri: async () => quanTri }, khoTinh: khoTinh || new KhoTinh(async () => null),
  });
  return { boChua, taiXuong, thuVien: boChua.Lay('dichVuThuVien'), mau: boChua.Lay('dichVuMau'), soanThao: boChua.Lay('dichVuSoanThao') };
}

/** Văn bản pháp luật giả dạng .docx: có Điều 1, Điều 2. */
async function TepLuatGia() {
  const ch = JSON.parse(await readFile(CAU_HINH, 'utf8'));
  return TrinhTaoDuThao.Tao({ tenLoaiInHoa: 'NGHỊ ĐỊNH', kyHieuLoai: 'NĐ-CP', trichYeu: 'Quy định thử nghiệm về thư viện số', cacDoan: [
    { kieu: 'TieuDe2', noiDung: 'Điều 1. Phạm vi điều chỉnh' },
    { kieu: 'Doan', noiDung: 'Nghị định này quy định thử nghiệm về thư viện số cấp xã.' },
    { kieu: 'TieuDe2', noiDung: 'Điều 2. Đối tượng áp dụng' },
    { kieu: 'Doan', noiDung: 'Áp dụng đối với Ủy ban nhân dân phường Thử Nghiệm.' },
  ] }, ch, { homNay: new Date('2026-11-01T08:00:00Z') });
}

test('kho tĩnh: xuất JSON đúng lược đồ → chỉ mục → bản khác tra cứu theo số hiệu, từ khoá; chỉ đọc; mẫu dùng được để soạn', async () => {
  // Bản của chủ sở hữu: nạp văn bản, thêm mẫu, xuất JSON
  const chu = TaoUngDung();
  const nap = await chu.thuVien.NapTuTep({ tep: await TepLuatGia(), thongTin: {
    soHieu: '99/2026/NĐ-CP', loai: 'Nghị định', coQuanBanHanh: 'Chính phủ', ngayBanHanh: '01/11/2026', trichYeu: 'Quy định thử nghiệm về thư viện số', hieuLuc: 'ConHieuLuc',
  } });
  assert.equal(nap.ok, true, JSON.stringify(nap.loi));
  assert.equal(nap.duLieu.cacDieu.length, 2);
  const xuatVb = await chu.thuVien.XuatTepThuVien({ vanBanId: nap.duLieu.id });
  const jsonVb = JSON.parse(new TextDecoder().decode(chu.taiXuong.LayTep(xuatVb.duLieu.tenTep).nhiPhan));
  assert.deepEqual(TrinhKiemTraHopDong.KiemDuLieu('VanBanPhapLuat', jsonVb), [], 'JSON xuất đúng lược đồ VanBanPhapLuat');

  const { mauId } = (await chu.mau.ThemMau({ ten: 'Kế hoạch chung', loai: 'KeHoach', tepMau: { tenTep: 'mau.docx', duLieu: new Uint8Array(await readFile(MAU_CA_02)) } })).duLieu;
  const xuatMau = await chu.mau.XuatTepMau({ mauId, kieu: 'KhoTinh' });
  assert.equal(xuatMau.ok, true, JSON.stringify(xuatMau.loi));
  const jsonMau = JSON.parse(new TextDecoder().decode(chu.taiXuong.LayTep(xuatMau.duLieu.tenTep).nhiPhan));
  assert.deepEqual(TrinhKiemTraHopDong.KiemDuLieu('MauVanBan', jsonMau), [], 'JSON mẫu đúng lược đồ MauVanBan');

  // Đưa vào kho-tinh/ (thư mục tạm), dựng chỉ mục; tệp hỏng bị loại
  const goc = await mkdtemp(join(tmpdir(), 'kho-tinh-'));
  try {
    await mkdir(join(goc, 'kho-tinh', 'van-ban'), { recursive: true });
    await mkdir(join(goc, 'kho-tinh', 'mau'), { recursive: true });
    await writeFile(join(goc, 'kho-tinh', 'van-ban', xuatVb.duLieu.tenTep), JSON.stringify(jsonVb));
    await writeFile(join(goc, 'kho-tinh', 'van-ban', 'hong.json'), '{"soHieu": 1}');
    await writeFile(join(goc, 'kho-tinh', 'mau', xuatMau.duLieu.tenTep), JSON.stringify(jsonMau));
    const kq = CapNhatKhoTinh(goc);
    assert.equal(kq.soVanBan, 1);
    assert.equal(kq.soMau, 1);
    assert.ok(kq.cacLoi.some((l) => l.startsWith('hong.json')), 'tệp sai lược đồ được báo');

    // Bản phát hành mới: máy khác, kho dữ liệu trống, đọc kho tĩnh
    const DocTuThuMuc = async (duongDan) => JSON.parse(await readFile(join(goc, 'kho-tinh', duongDan), 'utf8'));
    const khach = TaoUngDung({ quanTri: false, khoTinh: new KhoTinh(DocTuThuMuc) });
    const theoSo = await khach.thuVien.TraCuu({ soHieu: '99/2026' });
    assert.equal(theoSo.duLieu.tongSo, 1);
    assert.equal(theoSo.duLieu.muc[0].laKhoTinh, true);
    assert.equal((await khach.thuVien.TraCuu({ tuKhoa: 'thu vien so' })).duLieu.tongSo, 1, 'tra theo từ khoá không dấu');
    const dieu = await khach.thuVien.LayDieuKhoan({ vanBanId: jsonVb.id, dieu: 2 });
    assert.match(dieu.duLieu.trichDan, /Ủy ban nhân dân phường Thử Nghiệm/u);
    const ds = await khach.mau.DanhSachMau({});
    assert.equal(ds.duLieu.tongSo, 1);
    assert.equal(ds.duLieu.muc[0].laKhoTinh, true);
    const st = await khach.soanThao.SoanDanY({ mauId: jsonMau.id, chuDe: 'Ngày hội đọc sách' });
    assert.equal(st.ok, true, JSON.stringify(st.loi));

    // Quản trị: không xoá được mục kho tĩnh; đổi hiệu lực thành bản ưu tiên trên máy; không nạp trùng số hiệu
    const qt = TaoUngDung({ khoTinh: new KhoTinh(DocTuThuMuc), boSinhMa: new BoSinhMaGia() });
    assert.equal((await qt.thuVien.XoaVanBan({ vanBanId: jsonVb.id })).loi.ma, 'E_KHONG_CO_QUYEN');
    assert.equal((await qt.mau.XoaMau({ mauId: jsonMau.id })).loi.ma, 'E_KHONG_CO_QUYEN');
    assert.equal((await qt.thuVien.CapNhatHieuLuc({ vanBanId: jsonVb.id, hieuLuc: 'HetHieuLuc' })).duLieu.hieuLuc, 'HetHieuLuc');
    assert.equal((await qt.thuVien.TraCuu({ soHieu: '99/2026' })).duLieu.muc[0].hieuLuc, 'HetHieuLuc');
    assert.equal((await qt.thuVien.ThemVanBan({ thongTin: { soHieu: '99/2026/NĐ-CP' } })).loi.ma, 'E_TRUNG_SO_HIEU');
  } finally {
    await rm(goc, { recursive: true, force: true });
  }
});

test('kho tĩnh trống hoặc không đọc được: thư viện chỉ có dữ liệu trên máy', async () => {
  const { thuVien } = TaoUngDung({ khoTinh: new KhoTinh(async () => { throw new Error('mất mạng'); }) });
  assert.equal((await thuVien.TraCuu({})).duLieu.tongSo, 0);
  assert.equal((await thuVien.ThemVanBan({ thongTin: { soHieu: '01/2026/TT-BVHTTDL' } })).ok, true);
  assert.equal((await thuVien.TraCuu({})).duLieu.tongSo, 1);
});
