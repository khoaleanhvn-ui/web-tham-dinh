// Phép thử S3 – bảng kết quả 9 khả năng (+ phụ). Chỉ dùng textContent.

export const CAC_KHA_NANG = [
  { so: '1', ten: 'window.claude.use có ngay khi trang chạy' },
  { so: '2', ten: 'claude.use("user") – biết ai đang mở' },
  { so: '3', ten: 'claude.use("db") – ghi/đọc vùng riêng data/users/<id>/' },
  { so: '4', ten: 'claude.use("sample") – hỏi Claude' },
  { so: '5', ten: 'claude.use("downloads") – tải tệp' },
  { so: '6', ten: 'IndexedDB của trang (dự phòng)' },
  { so: '7', ten: 'Nhiều tệp ES module' },
  { so: '8', ten: 'Ô chọn tệp + JSZip đọc .docx' },
  { so: '9', ten: 'Kích thước tối đa một tài liệu db' },
  { so: 'P', ten: 'Phụ: ghi Clipboard' },
];

const trangThai = new Map();

export function TaoBang() {
  const than = document.querySelector('#bang-kha-nang tbody');
  for (const kn of CAC_KHA_NANG) {
    const hang = document.createElement('tr');
    hang.dataset.so = kn.so;
    for (const chu of [kn.so, kn.ten, 'Đang thử…', '']) {
      const o = document.createElement('td');
      o.textContent = chu;
      hang.appendChild(o);
    }
    hang.children[2].className = 'cho';
    than.appendChild(hang);
    trangThai.set(kn.so, { ketQua: 'chưa thử', ma: '?' });
  }
}

/**
 * Cập nhật một hàng.
 * @param {string} so
 * @param {'dat'|'khong-dat'|'cho'} loai
 * @param {string} ketQua chữ ngắn
 * @param {string} chiTiet
 * @param {string} ma ký hiệu cho dòng tóm tắt (vd "có", "null", "lỗi:declined")
 */
export function CapNhat(so, loai, ketQua, chiTiet, ma) {
  const hang = document.querySelector(`#bang-kha-nang tr[data-so="${so}"]`);
  hang.children[2].textContent = ketQua;
  hang.children[2].className = loai;
  hang.children[3].textContent = chiTiet;
  hang.dataset.trangThai = loai;
  trangThai.set(so, { ketQua, ma: ma || ketQua });
  CapNhatTomTat();
}

export function CapNhatTomTat() {
  const kieu = document.getElementById('chon-kieu-nguoi-mo').value;
  const phan = CAC_KHA_NANG.map((kn) => `${kn.so}=${trangThai.get(kn.so).ma}`);
  document.getElementById('dong-tom-tat').textContent = `S3 · người mở ${kieu} · ${phan.join(' | ')}`;
}
