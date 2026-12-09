// Phép thử S1 – phần 1: các khả năng trang cần phải chạy được dưới CSP.
import { ThemHang, GanTrangThai } from './tien-ich.js';

const BANG = 'bang-kha-nang';

function Ghi(ten, dat, chiTiet) {
  ThemHang(BANG, [ten, dat === null ? 'Chờ bấm nút' : (dat ? 'Chạy được' : 'KHÔNG chạy'), chiTiet], dat === null ? 'cho' : (dat ? 'dat' : 'khong-dat'))
    .dataset.khaNang = ten;
}

function CapNhat(ten, dat, chiTiet) {
  const hang = document.querySelector(`#${BANG} tr[data-kha-nang="${ten}"]`);
  if (!hang) return;
  hang.children[1].textContent = dat ? 'Chạy được' : 'KHÔNG chạy';
  hang.children[2].textContent = chiTiet;
  hang.dataset.trangThai = dat ? 'dat' : 'khong-dat';
  GanTrangThai(hang.children[1], hang.dataset.trangThai);
}

async function ThuPhong() {
  const cacPhong = [
    ['Be Vietnam Pro', 400], ['Be Vietnam Pro', 600], ['Be Vietnam Pro', 700], ['Tinos', 400], ['Tinos', 700],
  ];
  const ketQua = [];
  for (const [ho, doDam] of cacPhong) {
    const moTa = `${doDam} 16px "${ho}"`;
    try {
      const ds = await document.fonts.load(moTa, 'Tiếng Việt có dấu: ẮẰẲẴẶ ơư đ');
      ketQua.push(`${ho} ${doDam}: ${ds.length ? 'đã nạp' : 'KHÔNG nạp'}`);
      if (!ds.length) return [false, ketQua.join('; ')];
    } catch (loi) {
      return [false, `${ho} ${doDam}: lỗi ${loi.name}`];
    }
  }
  return [true, ketQua.join('; ')];
}

function ThuIndexedDb() {
  return new Promise((xong) => {
    try {
      const yeuCau = indexedDB.open('thu-nghiem-s1', 1);
      yeuCau.onupgradeneeded = () => yeuCau.result.createObjectStore('kho');
      yeuCau.onerror = () => xong([false, `Lỗi mở: ${yeuCau.error && yeuCau.error.name}`]);
      yeuCau.onsuccess = () => {
        const csdl = yeuCau.result;
        const giaoDich = csdl.transaction('kho', 'readwrite');
        const giaTri = { thoiDiem: new Date().toISOString(), chu: 'Thử ghi tiếng Việt' };
        giaoDich.objectStore('kho').put(giaTri, 'mau');
        giaoDich.oncomplete = () => {
          const doc = csdl.transaction('kho').objectStore('kho').get('mau');
          doc.onsuccess = () => {
            const dung = doc.result && doc.result.chu === giaTri.chu;
            csdl.close();
            xong([dung, dung ? 'Ghi rồi đọc lại đúng' : 'Đọc lại không khớp']);
          };
          doc.onerror = () => xong([false, 'Lỗi đọc']);
        };
        giaoDich.onerror = () => xong([false, `Lỗi ghi: ${giaoDich.error && giaoDich.error.name}`]);
      };
    } catch (loi) {
      xong([false, `Ngoại lệ: ${loi.name}`]);
    }
  });
}

async function Chay() {
  Ghi('Nạp nhiều ES module', true, 'kha-nang.js nhập tien-ich.js thành công');
  const [datPhong, chiTietPhong] = await ThuPhong();
  Ghi('Phông từ thu-vien-ngoai/', datPhong, chiTietPhong);
  const [datIdb, chiTietIdb] = await ThuIndexedDb();
  Ghi('IndexedDB', datIdb, chiTietIdb);
  Ghi('Ghi Clipboard', null, 'Bấm "Thử ghi Clipboard"');
  Ghi('Tải tệp (Blob)', null, 'Bấm "Thử tải một tệp"');

  document.getElementById('nut-clipboard').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('Phép thử S1: ghi Clipboard');
      CapNhat('Ghi Clipboard', true, 'Đã ghi; dán (Ctrl+V) vào ô bất kỳ để xem "Phép thử S1: ghi Clipboard"');
    } catch (loi) {
      CapNhat('Ghi Clipboard', false, `Lỗi: ${loi.name}`);
    }
  });
  document.getElementById('nut-tai').addEventListener('click', () => {
    try {
      const tep = new Blob(['Phép thử S1: tải tệp từ Blob\n'], { type: 'text/plain;charset=utf-8' });
      const lienKet = document.createElement('a');
      lienKet.href = URL.createObjectURL(tep);
      lienKet.download = 'phep-thu-s1.txt';
      document.body.appendChild(lienKet);
      lienKet.click();
      lienKet.remove();
      setTimeout(() => URL.revokeObjectURL(lienKet.href), 10000);
      CapNhat('Tải tệp (Blob)', true, 'Đã gọi tải "phep-thu-s1.txt" – kiểm thư mục Tải về');
    } catch (loi) {
      CapNhat('Tải tệp (Blob)', false, `Lỗi: ${loi.name}`);
    }
  });

  const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
  document.getElementById('csp-meta').textContent = meta ? meta.content : '(không có thẻ meta)';
  document.body.dataset.khaNangXong = '1';
}

Chay();
