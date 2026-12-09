// Phép thử S3 – điều phối: thử 9 khả năng của bản claude.ai cho kiểu người mở đang chọn.
// Trang vẫn chạy ngoài claude.ai (khi đó khả năng 1–5, 9 báo "không có").
import { TaoBang, CapNhat, CapNhatTomTat } from './bang-ket-qua.js';
import { CoClaudeUse, LayNangLuc, MoTaLoi, CHO_TOI_DA_MS } from './nang-luc.js';
import { ThuGhiDoc, DoKichThuoc } from './thu-db.js';
import { CoJsZip, DemDoan } from './thu-tep.js';

const $ = (id) => document.getElementById(id);
const nangLuc = {};

/** Ghi kết quả claude.use(ten) vào hàng; trả Promise giá trị (hoặc null). */
function ThuNangLuc(so, ten) {
  return new Promise((xong) => {
    let daXong = false;
    LayNangLuc(ten, (kq) => {
      const muon = kq.muon ? ` (trả lời muộn, sau ${kq.giay} giây)` : '';
      if (kq.trangThai === 'co') {
        CapNhat(so, 'dat', 'Có', `claude.use("${ten}") trả không gian tên sau ${kq.giay} giây${muon}`, kq.muon ? `có-muộn-${kq.giay}s` : 'có');
      } else if (kq.trangThai === 'null') {
        CapNhat(so, 'khong-dat', 'Không có', `claude.use("${ten}") trả null sau ${kq.giay} giây${kq.loi ? ` (${kq.loi})` : ''}${muon}`, 'null');
      } else if (kq.trangThai === 'qua-han') {
        CapNhat(so, 'cho', 'Chưa trả lời', `claude.use("${ten}") chưa trả lời sau ${kq.giay} giây (giới hạn chờ ${CHO_TOI_DA_MS / 1000} giây); vẫn chờ tiếp tới 90 giây`, `quá-${kq.giay}s`);
      } else {
        CapNhat(so, 'khong-dat', 'Lỗi', `claude.use("${ten}") lỗi: ${kq.loi}`, 'lỗi');
      }
      if (kq.trangThai !== 'qua-han' && !daXong) { daXong = true; xong(kq.giaTri || null); }
      if (kq.trangThai === 'qua-han' && kq.muon === undefined) { /* chờ tiếp */ }
      if (kq.trangThai === 'qua-han' && kq.muon) { daXong = true; xong(null); }
    });
  });
}

function ThuIndexedDb() {
  return new Promise((xong) => {
    try {
      const yc = indexedDB.open('thu-nghiem-s3', 1);
      yc.onupgradeneeded = () => yc.result.createObjectStore('kho');
      yc.onerror = () => xong({ dat: false, chiTiet: `Lỗi mở: ${yc.error && yc.error.name}` });
      yc.onsuccess = () => {
        try {
          const csdl = yc.result;
          const gd = csdl.transaction('kho', 'readwrite');
          gd.objectStore('kho').put({ chu: 'Thử IndexedDB' }, 'mau');
          gd.oncomplete = () => {
            const doc = csdl.transaction('kho').objectStore('kho').get('mau');
            doc.onsuccess = () => { csdl.close(); xong({ dat: doc.result && doc.result.chu === 'Thử IndexedDB', chiTiet: 'Ghi rồi đọc lại' }); };
            doc.onerror = () => xong({ dat: false, chiTiet: 'Lỗi đọc' });
          };
          gd.onerror = () => xong({ dat: false, chiTiet: `Lỗi ghi: ${gd.error && gd.error.name}` });
        } catch (loi) {
          xong({ dat: false, chiTiet: `Ngoại lệ: ${loi.name}` });
        }
      };
    } catch (loi) {
      xong({ dat: false, chiTiet: `Ngoại lệ: ${loi.name}: ${loi.message}` });
    }
  });
}

async function XuLyTep(layNhiPhan, nguon) {
  if (!CoJsZip()) { CapNhat('8', 'khong-dat', 'Không chạy', 'Không nạp được JSZip (thẻ script)', 'không-jszip'); return; }
  try {
    const kq = await DemDoan(await layNhiPhan());
    CapNhat('8', 'dat', 'Chạy được', `${nguon}: ${kq.soPhan} phần trong tệp nén, ${kq.soDoan} thẻ w:p, ${kq.soDoanCoChu} đoạn có chữ`, `đọc-được-${kq.soDoan}p`);
  } catch (loi) {
    CapNhat('8', 'khong-dat', 'Lỗi', `${nguon}: ${loi.message}`, 'lỗi');
  }
}

async function KhoiDong() {
  TaoBang();
  CapNhat('1', CoClaudeUse() ? 'dat' : 'khong-dat', CoClaudeUse() ? 'Có' : 'Không có', CoClaudeUse() ? 'Có ngay khi trang chạy (không chờ)' : 'Trang đang chạy ngoài claude.ai', CoClaudeUse() ? 'có' : 'không');
  CapNhat('7', 'dat', 'Chạy được', 's3.js nhập 4 mô-đun: bang-ket-qua.js, nang-luc.js, thu-db.js, thu-tep.js', 'chạy');
  CapNhat('8', CoJsZip() ? 'cho' : 'khong-dat', CoJsZip() ? 'Chờ chọn tệp' : 'Không nạp được JSZip', CoJsZip() ? 'JSZip đã nạp; chọn tệp ở ô 8 hoặc bấm 8b' : 'Thẻ script jszip.min.js không chạy', CoJsZip() ? 'chờ' : 'không-jszip');
  CapNhat('9', 'cho', 'Chờ db', 'Cần db và user', 'chờ');
  CapNhat('P', 'cho', 'Chờ bấm nút', '', 'chờ');
  $('chon-kieu-nguoi-mo').addEventListener('change', CapNhatTomTat);

  ThuIndexedDb().then((kq) => CapNhat('6', kq.dat ? 'dat' : 'khong-dat', kq.dat ? 'Chạy được' : 'Không chạy', kq.chiTiet, kq.dat ? 'chạy' : 'lỗi'));

  // user
  const hứaUser = ThuNangLuc('2', 'user').then(async (user) => {
    if (!user) return null;
    try {
      const id = await user.id();
      const laChu = await user.isOwner();
      const toi = await user.me();
      const laKhach = toi && toi.guest === true;
      CapNhat('2', 'dat', 'Có', `id: ${String(id).slice(0, 6)}… · chủ sở hữu: ${laChu ? 'có' : 'không'} · khách mời: ${laKhach ? 'có' : 'không'}`, `có(chủ=${laChu ? 1 : 0},khách=${laKhach ? 1 : 0})`);
      return { user, id };
    } catch (loi) {
      CapNhat('2', 'khong-dat', 'Có nhưng lỗi', `user.id()/isOwner()/me() lỗi: ${MoTaLoi(loi)}`, `lỗi:${loi && loi.code}`);
      return null;
    }
  });

  // db
  ThuNangLuc('3', 'db').then(async (db) => {
    nangLuc.db = db;
    if (!db) { CapNhat('9', 'khong-dat', 'Không đo được', 'Không có db', 'không-db'); return; }
    const u = await hứaUser;
    if (!u) {
      CapNhat('3', 'khong-dat', 'Có db, không có user', 'Không lấy được id người mở nên không ghi được vùng riêng data/users/<id>/', 'db-không-id');
      CapNhat('9', 'khong-dat', 'Không đo được', 'Không có user id', 'không-id');
      return;
    }
    nangLuc.id = u.id;
    const kq = await ThuGhiDoc(db, u.id);
    CapNhat('3', kq.dat ? 'dat' : 'khong-dat', kq.dat ? 'Ghi/đọc được' : 'Không ghi/đọc được', kq.chiTiet, kq.ma);
    CapNhat('9', 'cho', 'Chờ bấm nút 9', 'Bấm "9. Đo kích thước tối đa tài liệu db"', 'chờ');
    $('nut-kich-thuoc').disabled = false;
  });

  // sample
  ThuNangLuc('4', 'sample').then((sample) => {
    nangLuc.sample = sample;
    $('nut-sample').disabled = !sample;
    if (sample) CapNhat('4', 'cho', 'Có – chờ bấm nút 4', 'claude.use("sample") có; bấm nút 4 để gọi thử một câu', 'có-chưa-gọi');
  });

  // downloads
  ThuNangLuc('5', 'downloads').then((downloads) => {
    nangLuc.downloads = downloads;
    $('nut-tai').disabled = false;
    if (downloads) CapNhat('5', 'cho', 'Có – chờ bấm nút 5', 'claude.use("downloads") có; bấm nút 5 để tải tệp mẫu', 'có-chưa-tải');
    else $('nut-tai').textContent = '5. Thử tải tệp mẫu bằng Blob thường (downloads không có)';
  });

  $('nut-sample').addEventListener('click', async () => {
    const batDau = performance.now();
    $('nut-sample').disabled = true;
    try {
      const kq = await nangLuc.sample('Trả lời đúng một câu ngắn bằng tiếng Việt: Thủ đô của Việt Nam là thành phố nào?', { modelTier: 'quick' });
      const giay = Math.round((performance.now() - batDau) / 100) / 10;
      CapNhat('4', 'dat', 'Gọi được', `Claude trả lời sau ${giay} giây: "${String(kq.text).slice(0, 160)}"${kq.truncated ? ' (bị cắt)' : ''}`, `gọi-được-${giay}s`);
    } catch (loi) {
      CapNhat('4', 'khong-dat', 'Gọi lỗi', MoTaLoi(loi), `lỗi:${loi && loi.code}`);
    } finally {
      $('nut-sample').disabled = false;
    }
  });

  $('nut-tai').addEventListener('click', async () => {
    try {
      const nhiPhan = await (await fetch('./du-lieu/dau-vao.docx')).arrayBuffer();
      if (nangLuc.downloads) {
        const kq = await nangLuc.downloads.save({ filename: 'dau-vao.docx', data: new Blob([nhiPhan]) });
        CapNhat('5', 'dat', 'Tải được', `downloads.save → ${kq.status}`, 'tải-được');
      } else {
        const lienKet = document.createElement('a');
        lienKet.href = URL.createObjectURL(new Blob([nhiPhan]));
        lienKet.download = 'dau-vao.docx';
        document.body.appendChild(lienKet);
        lienKet.click();
        lienKet.remove();
        CapNhat('5', 'cho', 'Không có downloads – đã thử Blob', 'Đã gọi tải bằng Blob + liên kết; xem trình duyệt có tải tệp không và ghi vào phiếu', 'null+blob-đã-gọi');
      }
    } catch (loi) {
      CapNhat('5', 'khong-dat', 'Tải lỗi', MoTaLoi(loi), `lỗi:${loi && loi.code}`);
    }
  });

  $('nut-kich-thuoc').addEventListener('click', async () => {
    $('nut-kich-thuoc').disabled = true;
    const kq = await DoKichThuoc(nangLuc.db, nangLuc.id, (chu) => CapNhat('9', 'cho', 'Đang đo', chu, 'đang-đo'));
    CapNhat('9', kq.lonNhatDat ? 'dat' : 'khong-dat', kq.lonNhatDat ? `≥ ${kq.lonNhatDat} KB` : 'Dưới 50 KB',
      `Lớn nhất ghi + đọc lại được: ${kq.lonNhatDat} KB${kq.loiDau ? `; lỗi đầu tiên ở ${kq.loiDau}` : '; mọi mức tới 800 KB đều được'}. Tài liệu đo đã được xoá.`,
      `${kq.lonNhatDat}KB${kq.loiDau ? '' : '+'}`);
    $('nut-kich-thuoc').disabled = false;
  });

  $('nut-clipboard').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('Phép thử S3: ghi Clipboard');
      CapNhat('P', 'dat', 'Chạy được', 'Đã ghi; dán (Ctrl+V) vào đâu đó để thấy "Phép thử S3: ghi Clipboard"', 'chạy');
    } catch (loi) {
      CapNhat('P', 'khong-dat', 'Không chạy', MoTaLoi(loi), 'lỗi');
    }
  });

  $('o-chon-tep').addEventListener('change', (sk) => {
    const tep = sk.target.files && sk.target.files[0];
    if (tep) XuLyTep(() => tep.arrayBuffer(), `Tệp chọn "${tep.name}"`);
  });
  $('nut-tep-san').addEventListener('click', () => XuLyTep(async () => (await fetch('./du-lieu/dau-vao.docx')).arrayBuffer(), 'Tệp mẫu trong trang'));

  $('nut-sao-chep-tom-tat').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('dong-tom-tat').textContent);
      $('bao-sao-chep').textContent = 'Đã sao chép.';
    } catch {
      $('bao-sao-chep').textContent = 'Không sao chép tự động được – bôi đen dòng trên rồi Ctrl+C.';
    }
  });
  document.body.dataset.sanSang = '1';
}

KhoiDong();
