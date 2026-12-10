// Chế độ gửi tự động bằng khoá API (QĐ-39) qua tầng Dịch vụ, với hàm gọi mạng giả: không gọi AI thật.
// Dữ liệu: dự thảo giả ca-01; khoá giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { UngDung } from '../../loi/UngDung.js';
import { KhoDuLieuGia } from '../gia/KhoDuLieuGia.js';
import { DongHoGia } from '../gia/DongHoGia.js';
import { BoSinhMaGia } from '../gia/BoSinhMaGia.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';
import { TroLyQuaApi } from '../../tro-ly/TroLyQuaApi.js';

const TEP_CA_01 = new URL('../doi-chung/ca-01-to-trinh/dau-vao.docx', import.meta.url);
const KHOA_GIA = 'sk-ant-thu-nghiem-0000000000000000abcd';

/** Câu trả lời giả theo mẫu của gói: đọc mã gói, phần và các khoá từ chữ gói. */
function TraLoiTheoGoi(chuGoi, { thieuTruong = false } = {}) {
  const [, maGoi, phan] = /\[GÓI (G-[A-Z0-9]+) · phần (\d+\/\d+)\]/u.exec(chuGoi) || /GÓI (G-[A-Z0-9]+) · phần (\d+\/\d+)/u.exec(chuGoi);
  const mau = JSON.parse(/MẪU CÂU TRẢ LỜI[^\n]*\n```json\n([^\n]+)\n```/u.exec(chuGoi)?.[1] || `{"ketQua":{"de_xuat":[]}}`);
  const ketQua = mau.ketQua || { de_xuat: [] };
  if (Array.isArray(ketQua.de_xuat)) {
    ketQua.de_xuat = [{ doan: null, nhom: 'Nội dung', muc_do: 'Góp ý', van_de: `Góp ý tự động ${phan}`, de_xuat: 'Bổ sung' }];
    if (thieuTruong) ketQua.de_xuat.push({ doan: 16, nhom: 'Chính tả', muc_do: 'Chưa rõ' });
  }
  return `Đây là kết quả:\n\`\`\`json\n${JSON.stringify({ maGoi, phan, ketQua })}\n\`\`\``;
}

/** Hàm gọi mạng giả kiểu Anthropic; ghi lại mọi yêu cầu. */
function MangGia({ trangThai = 200, thieuTruongLanDau = false } = {}) {
  const cacYeuCau = [];
  const goiMang = async (diaChi, tuyChon) => {
    const than = JSON.parse(tuyChon.body);
    cacYeuCau.push({ diaChi, dau: tuyChon.headers, than });
    if (trangThai !== 200) return { ok: false, status: trangThai, json: async () => ({}) };
    const cuoi = than.messages[than.messages.length - 1].content;
    const laBoSung = /SỬA KẾT QUẢ GÓI/u.test(cuoi);
    let chu;
    if (laBoSung) {
      const [, maGoi, phan] = /SỬA KẾT QUẢ GÓI (G-[A-Z0-9]+) · phần (\d+\/\d+)/u.exec(cuoi);
      chu = `\`\`\`json\n${JSON.stringify({ maGoi, phan, ketQua: { de_xuat: [{ doan: null, nhom: 'Chính tả', muc_do: 'Chưa rõ', van_de: 'Mục bổ sung', de_xuat: 'Sửa' }] } })}\n\`\`\``;
    } else chu = TraLoiTheoGoi(cuoi, { thieuTruong: thieuTruongLanDau });
    return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: chu }], stop_reason: 'end_turn' }) };
  };
  return { goiMang, cacYeuCau };
}

async function ChuanBi(mang) {
  const khoDuLieu = new KhoDuLieuGia({ luuBanGoc: true });
  const nguoiDung = { LayId: async () => 'nguoi-a', LaQuanTri: async () => true };
  const boChua = UngDung.TaoBoChua({ moiTruong: 'DocLap', khoDuLieu, dongHo: new DongHoGia(), boSinhMa: new BoSinhMaGia(), taiXuong: new TaiXuongGia(), nguoiDung, goiMang: mang.goiMang });
  const raSoat = boChua.Lay('dichVuRaSoat');
  const troLy = boChua.Lay('dichVuTroLy');
  const { phienId } = (await raSoat.TaoPhien({ tep: new Uint8Array(await readFile(TEP_CA_01)), tenTep: 'du-thao.docx', cheDo: 'DayDu' })).duLieu;
  await raSoat.ChayTatCa({ phienId });
  await troLy.XacNhanPhamVi({ phienId, khongPhaiVanBanMat: true });
  const suKien = [];
  boChua.Lay('bus').DangKyNghe('tien-do-ai', (d) => suKien.push(d));
  return { boChua, raSoat, troLy, phienId, khoDuLieu, suKien };
}

test('tự động qua khoá API Claude: gửi đủ các phần, nhận vào phiên, báo tiến độ; khoá nhớ trên máy chỉ hiện rút gọn', async () => {
  const mang = MangGia();
  const { troLy, raSoat, phienId, suKien } = await ChuanBi(mang);
  const ds = (await troLy.DanhSachTroLy({})).duLieu;
  assert.deepEqual(ds.filter((t) => t.cheDo === 'QuaApi').map((t) => t.ma), ['anthropic-api', 'openai-api', 'google-api']);
  assert.equal(ds.find((t) => t.cheDo === 'QuaApi' && t.dangChon), undefined, 'trợ lý cầu nối vẫn là mặc định của tab thủ công');

  const chuaKhoa = await troLy.GuiTuDong({ phienId, maTroLy: 'anthropic-api' });
  assert.equal(chuaKhoa.loi.ma, 'E_TRO_LY_KHONG_KHA_DUNG');
  assert.equal(chuaKhoa.loi.chiTiet.canKhoa, true);
  assert.equal((await troLy.DatKhoaApi({ ma: 'anthropic-api', khoa: 'ngan' })).loi.ma, 'E_DAU_VAO');

  const dat = await troLy.DatKhoaApi({ ma: 'anthropic-api', khoa: ` ${KHOA_GIA} `, nho: true });
  assert.equal(dat.ok, true, JSON.stringify(dat.loi));
  assert.equal(dat.duLieu.coKhoa, true);
  assert.ok(!JSON.stringify(dat.duLieu).includes(KHOA_GIA), 'không trả khoá đầy đủ ra giao diện');
  assert.match(dat.duLieu.khoaRutGon, /…abcd$/u);

  const ph = await troLy.GuiTuDong({ phienId, maTroLy: 'anthropic-api', tuyChon: { cheDuLieuCaNhan: false } });
  assert.equal(ph.ok, true, JSON.stringify(ph.loi));
  const soPhan = mang.cacYeuCau.length;
  assert.ok(soPhan >= 1);
  assert.equal(ph.duLieu.soDeXuat, soPhan);
  const y = mang.cacYeuCau[0];
  assert.equal(y.diaChi, 'https://api.anthropic.com/v1/messages');
  assert.equal(y.dau['x-api-key'], KHOA_GIA);
  assert.equal(y.dau['anthropic-dangerous-direct-browser-access'], 'true');
  assert.equal(y.than.model, 'claude-opus-5-5');
  const coPhapLy = mang.cacYeuCau.filter((r) => /Thẩm định pháp lý/u.test(r.than.messages[0].content));
  assert.ok(coPhapLy.length && coPhapLy.every((r) => r.than.tools && r.than.tools[0].type === 'web_search_20260318'), 'gói pháp lý được tra cứu web');
  assert.deepEqual(suKien.map((s) => s.giaiDoan).slice(-1), ['Xong']);
  assert.ok(suKien.some((s) => s.giaiDoan === 'Gui' && s.tong === soPhan));
  const kq = (await raSoat.LayKetQua({ phienId })).duLieu;
  assert.ok(!Object.values(kq.trangThaiBuoc).includes('ChoAI'), 'không còn bước chờ AI');
  assert.ok(kq.goi.every((g) => g.trangThai !== 'Cho'));
});

test('tự động: mục thiếu trường được tự nhờ AI bổ sung một lần; khoá sai báo rõ, không đổi phiên', async () => {
  const mang = MangGia({ thieuTruongLanDau: true });
  const { troLy, raSoat, phienId } = await ChuanBi(mang);
  await troLy.DatKhoaApi({ ma: 'anthropic-api', khoa: KHOA_GIA, nho: false });
  const ph = await troLy.GuiTuDong({ phienId, maTroLy: 'anthropic-api', tuyChon: { cheDuLieuCaNhan: false } });
  assert.equal(ph.ok, true, JSON.stringify(ph.loi));
  const boSung = mang.cacYeuCau.filter((r) => r.than.messages.length === 3);
  assert.ok(boSung.length >= 1, 'có lượt nhờ bổ sung');
  assert.equal(boSung[0].than.messages[1].role, 'assistant');
  assert.ok(!ph.duLieu.cauNhacSua, 'đã bổ sung đủ, không còn câu nhắc');
  const muc = (await raSoat.LayKetQua({ phienId })).duLieu.muc.filter((m) => m.nguonGoc === 'AI');
  assert.ok(muc.some((m) => m.duLieu.van_de === 'Mục bổ sung'));

  const sai = MangGia({ trangThai: 401 });
  const b = await ChuanBi(sai);
  await b.troLy.DatKhoaApi({ ma: 'anthropic-api', khoa: KHOA_GIA, nho: false });
  const loi = await b.troLy.GuiTuDong({ phienId: b.phienId, maTroLy: 'anthropic-api' });
  assert.equal(loi.loi.ma, 'E_TRO_LY_KHONG_KHA_DUNG');
  assert.match(loi.loi.thongDiep, /Khoá API Claude không đúng/u);
});

test('TroLyQuaApi: ChatGPT và Gemini dựng đúng yêu cầu, đọc đúng câu trả lời; quá tải thì thử lại rồi báo hạn mức', async () => {
  const oa = new TroLyQuaApi({ nhaCungCap: 'openai' });
  oa.DatKhoa({ khoa: 'sk-proj-thu', moHinh: '' });
  const ycOa = oa.TaoYeuCau([{ vaiTro: 'user', chu: 'gói' }], true);
  assert.equal(ycOa.dau.authorization, 'Bearer sk-proj-thu');
  assert.deepEqual(ycOa.than.tools, [{ type: 'web_search' }]);
  assert.equal(oa.DocTraLoi({ output: [{ type: 'web_search_call' }, { type: 'message', content: [{ type: 'output_text', text: 'A' }, { type: 'output_text', text: 'B' }] }] }).chu, 'AB');

  const gm = new TroLyQuaApi({ nhaCungCap: 'google' });
  gm.DatKhoa({ khoa: 'AIza-thu', moHinh: 'gemini-thu' });
  const ycGm = gm.TaoYeuCau([{ vaiTro: 'user', chu: 'gói' }, { vaiTro: 'assistant', chu: 'đáp' }], false);
  assert.equal(ycGm.diaChi, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-thu:generateContent');
  assert.equal(ycGm.dau['x-goog-api-key'], 'AIza-thu');
  assert.equal(ycGm.than.contents[1].role, 'model');
  assert.equal(gm.DocTraLoi({ candidates: [{ content: { parts: [{ text: 'X' }, { text: 'Y' }] } }] }).chu, 'XY');

  let dem = 0;
  const qt = new TroLyQuaApi({ nhaCungCap: 'anthropic', goiMang: async () => { dem += 1; return { ok: false, status: 529, json: async () => ({}) }; }, choMs: async () => {} });
  qt.DatKhoa({ khoa: KHOA_GIA });
  await assert.rejects(qt.HoiTrucTiep({ noiDung: 'x' }), (e) => e.ma === 'E_GIOI_HAN_CLAUDE');
  assert.equal(dem, 3, 'thử lại hai lần rồi mới báo');
});
