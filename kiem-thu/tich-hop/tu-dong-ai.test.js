// Gửi tự động (QĐ-40): chỉ bản claude.ai, bằng tài khoản Claude của người mở (khả năng `sample` giả).
// Bản độc lập: không khoá API, không đăng nhập, không có trợ lý gọi mạng (QĐ-09, thiết kế 3.3, AC-12).
// Dữ liệu: dự thảo giả ca-01.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { UngDung } from '../../loi/UngDung.js';
import { CongNenTang } from '../../cong/CongNenTang.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { DongHoGia } from '../gia/DongHoGia.js';
import { BoSinhMaGia } from '../gia/BoSinhMaGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';

const TEP_CA_01 = new URL('../doi-chung/ca-01-to-trinh/dau-vao.docx', import.meta.url);
const GOC = new URL('../../', import.meta.url);

/** Câu trả lời giả theo mẫu của gói: giữ mã gói, phần; thêm một góp ý. */
function TraLoiTheoGoi(chuGoi) {
  const [, maGoi, phan] = /GÓI (G-[A-Z2-7]{8}) · phần (\d+\/\d+)/u.exec(chuGoi);
  const mau = JSON.parse(/MẪU CÂU TRẢ LỜI[^\n]*\n```json\n([^\n]+)\n```/u.exec(chuGoi)?.[1] || '{"ketQua":{"de_xuat":[]}}');
  const ketQua = mau.ketQua || { de_xuat: [] };
  if (Array.isArray(ketQua.de_xuat)) ketQua.de_xuat = [{ doan: null, nhom: 'Nội dung', muc_do: 'Góp ý', van_de: `Góp ý tự động ${phan}`, de_xuat: 'Bổ sung' }];
  return `\`\`\`json\n${JSON.stringify({ maGoi, phan, ketQua })}\n\`\`\``;
}

async function ChuanBi(moiTruong, sample = null) {
  const boChua = UngDung.TaoBoChua({
    moiTruong, khoDuLieu: new KhoDuLieuGia({ luuBanGoc: true }), dongHo: new DongHoGia(), boSinhMa: new BoSinhMaGia(), taiXuong: new TaiXuongGia(),
    nguoiDung: { LayId: async () => 'nguoi-a', LaQuanTri: async () => true }, sample,
  });
  const raSoat = boChua.Lay('dichVuRaSoat');
  const troLy = boChua.Lay('dichVuTroLy');
  const { phienId } = (await raSoat.TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'DayDu' })).duLieu;
  await raSoat.ChayTatCa({ phienId });
  await troLy.XacNhanPhamVi({ phienId, khongPhaiVanBanMat: true });
  const suKien = [];
  boChua.Lay('bus').DangKyNghe('tien-do-ai', (d) => suKien.push(d));
  return { raSoat, troLy, phienId, suKien };
}

test('[QĐ-40] bản claude.ai: gửi tự động bằng tài khoản Claude, có sự kiện tiến độ, nhận đủ các phần', async () => {
  const cacLanHoi = [];
  const sample = async (noiDung) => { cacLanHoi.push(noiDung); return { text: TraLoiTheoGoi(noiDung), truncated: false }; };
  const { raSoat, troLy, phienId, suKien } = await ChuanBi('ClaudeAi', sample);
  const ds = (await troLy.DanhSachTroLy({})).duLieu;
  assert.equal(ds.filter((t) => t.cheDo === 'TrucTiep').length, 1);
  const ph = await troLy.GuiTuDong({ phienId, maTroLy: 'claude-truc-tiep' });
  assert.equal(ph.ok, true, JSON.stringify(ph.loi));
  assert.ok(cacLanHoi.length >= 1);
  assert.equal(ph.duLieu.soDeXuat, cacLanHoi.length, 'mỗi phần một góp ý');
  assert.deepEqual(suKien.map((s) => s.giaiDoan), [...cacLanHoi.flatMap(() => ['Gui', 'Nhan']), 'Xong']);
  const tt = (await raSoat.LayKetQua({ phienId })).duLieu.trangThaiBuoc;
  for (const b of ['LamSach', 'NoiDung', 'PhapLy']) assert.equal(tt[b], 'DaXong', b);
});

test('[L-008] bản độc lập: không có trợ lý gửi tự động, không khoá API; gửi tự động báo dùng bản claude.ai', async () => {
  const { troLy, phienId } = await ChuanBi('DocLap');
  const ds = (await troLy.DanhSachTroLy({})).duLieu;
  assert.deepEqual(ds.map((t) => t.cheDo).filter((c) => c !== 'CauNoi'), [], 'chỉ có cầu nối');
  assert.equal(typeof troLy.DatKhoaApi, 'undefined');
  const ph = await troLy.GuiTuDong({ phienId, maTroLy: 'claude-truc-tiep' });
  assert.equal(ph.loi.ma, 'E_TRO_LY_KHONG_KHA_DUNG');
  assert.match(ph.loi.thongDiep, /claude\.ai/u);
});

test('[L-008] mã chạy không có chỗ gọi API AI, CSP connect-src chỉ “self”', async () => {
  for (const tm of ['tro-ly', 'dich-vu', 'cong', 'giao-dien', 'loi']) {
    for (const tep of await readdir(new URL(`${tm}/`, GOC), { recursive: true })) {
      if (!tep.endsWith('.js')) continue;
      const chu = await readFile(new URL(`${tm}/${tep.replaceAll('\\', '/')}`, GOC), 'utf8');
      assert.doesNotMatch(chu, /api\.anthropic\.com|api\.openai\.com|generativelanguage\.googleapis\.com|x-api-key/u, `${tm}/${tep}`);
    }
  }
  const index = await readFile(new URL('index.html', GOC), 'utf8');
  assert.match(index, /connect-src 'self';/u);
});

test('[QĐ-40] liên kết bản claude.ai đọc từ thẻ meta, chỉ nhận https://claude.ai/…', () => {
  const cong = new CongNenTang();
  const cu = globalThis.document;
  const Dat = (gt) => { globalThis.document = { querySelector: () => ({ getAttribute: () => gt }) }; };
  try {
    Dat('https://claude.ai/public/artifacts/abc-123');
    assert.equal(cong.LayLienKetBanClaudeAi(), 'https://claude.ai/public/artifacts/abc-123');
    Dat('');
    assert.equal(cong.LayLienKetBanClaudeAi(), null);
    Dat('https://vi-du.com/?q=https://claude.ai/');
    assert.equal(cong.LayLienKetBanClaudeAi(), null);
    Dat('javascript:alert(1)');
    assert.equal(cong.LayLienKetBanClaudeAi(), null);
  } finally {
    globalThis.document = cu;
  }
});
