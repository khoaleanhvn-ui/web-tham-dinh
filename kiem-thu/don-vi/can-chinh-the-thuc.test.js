import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';
import { NutXml } from '../../van-ban/NutXml.js';
import { DinhDangND30 } from '../../van-ban/DinhDangND30.js';
import { TrinhCanChinhTheThuc } from '../../van-ban/TrinhCanChinhTheThuc.js';
import { TrinhTaoBanSua } from '../../van-ban/TrinhTaoBanSua.js';
import { TrinhZip } from '../../cong/TrinhZip.js';

// Dữ liệu giả: dự thảo kế hoạch khổ Letter, lề 1 inch, đoạn nội dung căn trái, không lùi đầu dòng
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const P = (chu, pPr = '') => `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}<w:r><w:t xml:space="preserve">${chu}</w:t></w:r></w:p>`;
const O = (chu) => `<w:tc><w:p><w:r><w:t>${chu}</w:t></w:r></w:p></w:tc>`;
const THAN = [
  `<w:tbl><w:tr>${O('UỶ BAN NHÂN DÂN')}${O('CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM')}</w:tr></w:tbl>`, // 0, 1
  P('KẾ HOẠCH', '<w:jc w:val="center"/>'), // 2 tên loại
  P('Tổ chức hội thi văn nghệ năm 2026'), // 3 trích yếu
  P('Căn cứ Luật Tổ chức chính quyền địa phương năm 2025;'), // 4 → căn đều, lùi đầu dòng
  P('I. MỤC ĐÍCH, YÊU CẦU'), // 5 đề mục in hoa – bỏ qua
  P('Tổ chức hội thi nhằm nâng cao đời sống tinh thần của Nhân dân.', '<w:spacing w:before="0" w:after="0"/><w:jc w:val="left"/>'), // 6 → cả ba
  P('Nội dung có đánh số tự động.', '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>'), // 7 → chỉ căn đều
  P('\tĐoạn lùi bằng phím Tab.'), // 8 → căn đều, không thêm lùi đầu dòng
  P('Đoạn đã đúng thể thức theo kiểu.', '<w:pStyle w:val="NoiDung"/>'), // 9 → không đổi
  P('Đoạn treo dòng.', '<w:ind w:left="720" w:hanging="360"/><w:jc w:val="both"/>'), // 10 → chỉ cách đoạn (giữ treo dòng)
  P('Thanh Hoà, ngày 05 tháng 02 năm 2026'), // 11 địa danh ngày tháng – bỏ qua
  P('Nơi nhận:'), // 12
  P('- Như trên;'), // 13 – bỏ qua
  P('Nguyễn Văn A'), // 14 – bỏ qua
].join('');
const KIEU = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="${W}"><w:docDefaults><w:pPrDefault><w:pPr><w:spacing w:after="0"/></w:pPr></w:pPrDefault></w:docDefaults>`
  + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'
  + '<w:style w:type="paragraph" w:styleId="NoiDung"><w:name w:val="Noi dung"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="120"/><w:ind w:firstLine="720"/><w:jc w:val="both"/></w:pPr></w:style></w:styles>';

async function TaoTep() {
  const zip = TrinhZip.TaoMoi();
  const khung = DinhDangND30.KhungTepTrong();
  khung['word/styles.xml'] = KIEU;
  khung['word/document.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="${W}"><w:body>${THAN}`
    + '<w:sectPr><w:pgSz w:w="12240" w:h="15840" w:code="1"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>';
  for (const [duongDan, noiDung] of Object.entries(khung)) zip.file(duongDan, noiDung);
  return TrinhZip.XuatNhiPhan(zip);
}

/** Con của w:pPr đúng thứ tự lược đồ. */
function DungThuTu(cha, thuTu) {
  const vt = NutXml.CacCon(cha).map((c) => thuTu.indexOf(c.localName));
  return vt.every((v, i) => v >= 0 && (i === 0 || v >= vt[i - 1]));
}

test('[QĐ-49] đo đúng các đoạn nội dung lệch thể thức, bỏ qua tiêu đề, trích yếu, nơi nhận', async () => {
  const kq = await TrinhCanChinhTheThuc.Do(await TaiLieuDocx.Mo(await TaoTep()));
  assert.deepEqual(kq.canDeu.cacDoan, [4, 6, 7, 8]);
  assert.deepEqual(kq.thutDauDong.cacDoan, [4, 6]);
  assert.deepEqual(kq.cachDoan.cacDoan, [4, 6, 7, 8, 10]);
  assert.equal(kq.soDoanNoiDung, 6);
  assert.equal(kq.khoLe.canSua, true);
  assert.match(kq.khoLe.cu, /215,9×279,4 mm; lề trên 25,4/u);
});

test('[QĐ-49] căn chỉnh có theo dõi: chữ giữ nguyên, đo lại không còn lệch, XML đúng thứ tự', async () => {
  const tai = await TaiLieuDocx.Mo(await TaoTep());
  const chuTruoc = tai.TrichVanBan();
  const dem = await TrinhCanChinhTheThuc.ApDung(tai, TrinhCanChinhTheThuc.CAC_LOAI, { theoDoi: true, tacGia: 'Thử', ngay: '2026-12-18T00:00:00Z' });
  assert.deepEqual(dem, { khoLe: 1, canDeu: 4, thutDauDong: 2, cachDoan: 5 });
  const sau = await TaiLieuDocx.Mo(await tai.XuatNhiPhan());
  assert.deepEqual(sau.TrichVanBan(), chuTruoc);
  const doLai = await TrinhCanChinhTheThuc.Do(sau);
  assert.equal(doLai.khoLe.canSua, false);
  for (const l of ['canDeu', 'thutDauDong', 'cachDoan']) assert.deepEqual(doLai[l].cacDoan, [], l);
  const than = sau.LayThan();
  assert.equal(NutXml.HauDue(than, 'pPrChange').length, 5);
  assert.equal(NutXml.HauDue(than, 'sectPrChange').length, 1);
  for (const pPr of NutXml.HauDue(than, 'pPr').filter((x) => !NutXml.ToTien(x, 'pPrChange'))) {
    assert.ok(DungThuTu(pPr, TrinhCanChinhTheThuc.THU_TU_PPR), 'thứ tự con w:pPr');
  }
  const sect = NutXml.ConDau(than, 'sectPr');
  assert.ok(DungThuTu(sect, TrinhCanChinhTheThuc.THU_TU_SECTPR), 'thứ tự con w:sectPr');
  const pgMar = NutXml.ConDau(sect, 'pgMar');
  assert.deepEqual(['top', 'bottom', 'left', 'right'].map((k) => NutXml.LayThuocTinh(pgMar, k)), ['1134', '1134', '1701', '1134']);
  // Bản ghi cũ trong w:pPrChange giữ định dạng trước khi sửa (đoạn 6: căn trái)
  const cu = NutXml.ConDau(NutXml.HauDue(sau.LayDoan(6).p, 'pPrChange')[0], 'pPr');
  assert.equal(NutXml.LayThuocTinh(NutXml.ConDau(cu, 'jc'), 'val'), 'left');
  // Đoạn đánh số: không thêm lùi đầu dòng; đoạn treo dòng: giữ treo dòng
  assert.equal(NutXml.ConDau(NutXml.ConDau(sau.LayDoan(7).p, 'pPr'), 'ind'), null);
  assert.equal(NutXml.LayThuocTinh(NutXml.ConDau(NutXml.ConDau(sau.LayDoan(10).p, 'pPr'), 'ind'), 'hanging'), '360');
});

test('[QĐ-49] bản sửa và bản sạch áp dụng mục căn chỉnh thể thức', async () => {
  const goc = await TaoTep();
  const kq = {
    sua_doi: [
      { id: 'M1', doan: null, dinhDang: 'khoLe', nhom: 'Thể thức', cu: 'Khổ Letter', moi: 'Khổ A4', ly_do: 'NĐ 30' },
      { id: 'M2', doan: null, dinhDang: 'canDeu', nhom: 'Thể thức', cu: '4 đoạn', moi: 'Căn đều hai lề', ly_do: 'NĐ 30', vi_tri_mo_ta: 'Đoạn 4, 6, 7, 8' },
      { id: 'M3', doan: 6, cu: 'Nhân dân', moi: 'Nhân dân phường', nhom: 'Thử', ly_do: 'thử' },
    ],
    de_xuat: [],
  };
  const { nhiPhan, baoCao } = await TrinhTaoBanSua.Tao(goc, kq, { tacGia: 'Thử', ngay: '2026-12-18T00:00:00Z' });
  assert.equal(baoCao.soSua, 3);
  assert.deepEqual(baoCao.cacMaLoi, []);
  assert.deepEqual([...baoCao.cacMaDaApDung].sort(), ['M1', 'M2', 'M3']);
  const ban = await TaiLieuDocx.Mo(nhiPhan);
  assert.equal(NutXml.HauDue(ban.LayThan(), 'sectPrChange').length, 1);
  assert.ok(ban.TrichVanBan().some((d) => d.text.includes('Căn đều hai lề')), 'trang theo dõi ghi mục căn chỉnh');
  const doLai = await TrinhCanChinhTheThuc.Do(ban);
  assert.deepEqual(doLai.canDeu.cacDoan, []);
  assert.equal(doLai.thutDauDong.cacDoan.length, 2, 'chỉ áp loại đã chọn');

  const sach = await TrinhTaoBanSua.TaoBanSach(goc, kq.sua_doi, { tacGia: 'Thử', ngay: '2026-12-18T00:00:00Z' });
  const banSach = await TaiLieuDocx.Mo(sach.nhiPhan);
  for (const ten of ['pPrChange', 'sectPrChange', 'ins', 'del']) assert.equal(NutXml.HauDue(banSach.LayThan(), ten).length, 0, ten);
  assert.equal((await TrinhCanChinhTheThuc.Do(banSach)).khoLe.canSua, false);
  assert.ok(banSach.LayDoan(6).LayChu().includes('Nhân dân phường'));
});
