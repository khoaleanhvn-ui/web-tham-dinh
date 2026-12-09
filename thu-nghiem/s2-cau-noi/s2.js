// Phép thử S2 – giao diện: hiện gói, sao chép, dán câu trả lời, kiểm và báo bằng câu thường.
// Chỉ gán chữ bằng textContent. Gói đang chờ được giữ trong localStorage để tải lại trang vẫn
// kiểm được câu trả lời (giống trạng thái ChoAI của bản chính).
import { PHAN_VIEC, TaoMaGoi, DungGoi, TinhMaBamDoan, LayDanhMucKiemTra } from './goi-v0.js';
import { KiemTraTraLoi, DongTomTat } from './bo-kiem.js';

const KHOA_LUU = 's2-goi-dang-cho';
const $ = (id) => document.getElementById(id);

async function DocChu(duongDan) {
  const phanHoi = await fetch(duongDan);
  if (!phanHoi.ok) throw new Error(`Không đọc được ${duongDan}`);
  return phanHoi.text();
}

const nguon = {};
let goi = null;

async function NapDuLieu() {
  const [doan, tuDong, cauHinh, loaiVanBan] = await Promise.all([
    DocChu('./du-lieu/mong-doi_trich-van-ban.json').then(JSON.parse),
    DocChu('./du-lieu/mong-doi_kiem-tra-tu-dong.json').then(JSON.parse),
    DocChu('./du-lieu/cau-hinh-mac-dinh.json').then(JSON.parse),
    DocChu('./du-lieu/loai-van-ban.md'),
  ]);
  const tenTep = ['khung-goi.md', 'sua-ket-qua.md', ...Object.values(PHAN_VIEC).map((p) => p.tep)];
  const loiNhac = {};
  await Promise.all(tenTep.map(async (t) => { loiNhac[t] = await DocChu(`./loi-nhac/${t}`); }));
  Object.assign(nguon, { doan, tuDong, cauHinh, loiNhac, danhMucKiemTra: LayDanhMucKiemTra(loaiVanBan, ['Chung cho mọi loại', 'Kinh phí', 'Tờ trình']) });
}

function CacPhanViecDangChon() {
  return [...document.querySelectorAll('#cac-phan-viec input:checked')].map((o) => o.value);
}

async function HienGoi() {
  $('o-goi').value = goi.noiDung;
  $('thong-tin-goi').textContent = `Gói ${goi.maGoi} · phần ${goi.phan} · ${goi.soKyTu.toLocaleString('vi-VN')} ký tự · ${goi.cacDoan.length} đoạn · phần việc: ${goi.cacPhanViec.map((m) => PHAN_VIEC[m].ten).join(', ')}.`;
  document.body.dataset.maGoi = goi.maGoi;
  document.body.dataset.soKyTu = String(goi.soKyTu);
  const bam = await TinhMaBamDoan(goi.cacDoan);
  $('bang-ma-bam').textContent = Object.entries(bam).map(([so, ma]) => `[${so}] ${ma}`).join('  ');
}

function TaoGoi(maGoi, soKyTuMucTieu, cacPhanViec) {
  goi = DungGoi({
    ...nguon,
    cacDoan: nguon.doan,
    loaiVanBan: 'Tờ trình',
    cacPhanViec,
    maGoi,
    soKyTuMucTieu,
  });
  localStorage.setItem(KHOA_LUU, JSON.stringify({ maGoi, soKyTuMucTieu, cacPhanViec }));
  return HienGoi();
}

function HienKetQua(ketQua) {
  const ds = $('ds-ket-qua');
  ds.replaceChildren();
  for (const { dat, cau } of ketQua.cacCau) {
    const muc = document.createElement('li');
    muc.className = dat === true ? 'dat' : (dat === false ? 'khong-dat' : 'luu-y');
    muc.textContent = cau;
    ds.appendChild(muc);
  }
  const dsNguon = $('ds-nguon');
  dsNguon.replaceChildren();
  if (!ketQua.cacNguon.length) {
    const muc = document.createElement('li');
    muc.textContent = 'Không có đề xuất pháp lý nào.';
    dsNguon.appendChild(muc);
  }
  for (const n of ketQua.cacNguon) {
    const muc = document.createElement('li');
    muc.append(`Đoạn ${n.doan ?? '–'} – ${n.nhan}${n.link ? ': ' : ''}`);
    if (n.link && n.loai === 'hop-le') {
      const lienKet = document.createElement('a');
      lienKet.href = n.link;
      lienKet.target = '_blank';
      lienKet.rel = 'noopener noreferrer';
      lienKet.textContent = n.link;
      muc.appendChild(lienKet);
    } else if (n.link) {
      muc.append(n.link);
    }
    dsNguon.appendChild(muc);
  }
  $('dong-tom-tat').textContent = DongTomTat(ketQua.tomTat, goi, $('chon-ai').value);
  $('khoi-cau-nhac').hidden = !ketQua.cauNhacSua;
  $('o-cau-nhac').value = ketQua.cauNhacSua;
  document.body.dataset.daKiem = String(Date.now());
}

async function SaoChep(chu, oBao) {
  try {
    await navigator.clipboard.writeText(chu);
    if (oBao) oBao.textContent = `Đã sao chép ${chu.length.toLocaleString('vi-VN')} ký tự.`;
  } catch {
    if (oBao) oBao.textContent = 'Trình duyệt không cho sao chép tự động – bấm vào ô, Ctrl+A rồi Ctrl+C.';
  }
}

async function KhoiDong() {
  await NapDuLieu();
  const khung = $('cac-phan-viec');
  for (const [ma, pv] of Object.entries(PHAN_VIEC)) {
    const nhan = document.createElement('label');
    const o = document.createElement('input');
    o.type = 'checkbox';
    o.value = ma;
    o.checked = true;
    nhan.append(o, ` ${pv.ten} `);
    khung.appendChild(nhan);
  }
  const daLuu = JSON.parse(localStorage.getItem(KHOA_LUU) || 'null');
  if (daLuu) {
    $('chon-kich-thuoc').value = String(daLuu.soKyTuMucTieu || 0);
    for (const o of khung.querySelectorAll('input')) o.checked = daLuu.cacPhanViec.includes(o.value);
    await TaoGoi(daLuu.maGoi, daLuu.soKyTuMucTieu, daLuu.cacPhanViec);
  } else {
    await TaoGoi(TaoMaGoi(), 0, CacPhanViecDangChon());
  }

  $('nut-tao-goi').addEventListener('click', () => {
    const cacPv = CacPhanViecDangChon();
    if (!cacPv.length) { $('thong-tin-goi').textContent = 'Chọn ít nhất một phần việc.'; return; }
    TaoGoi(TaoMaGoi(), Number($('chon-kich-thuoc').value), cacPv);
  });
  $('nut-sao-chep-goi').addEventListener('click', () => SaoChep(goi.noiDung, $('bao-sao-chep')));
  $('nut-kiem').addEventListener('click', () => {
    HienKetQua(KiemTraTraLoi($('o-tra-loi').value, goi, nguon.cauHinh, nguon.loiNhac['sua-ket-qua.md']));
  });
  $('nut-sao-chep-tom-tat').addEventListener('click', () => SaoChep($('dong-tom-tat').textContent));
  $('nut-sao-chep-cau-nhac').addEventListener('click', () => SaoChep($('o-cau-nhac').value));
  document.body.dataset.sanSang = '1';
}

KhoiDong().catch((loi) => {
  $('thong-tin-goi').textContent = `Không khởi động được trang thử: ${loi.message}`;
});
