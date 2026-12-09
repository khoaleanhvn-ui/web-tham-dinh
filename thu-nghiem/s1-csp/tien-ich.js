// Mô-đun ES phụ: chứng minh trang nạp được nhiều tệp ES module dưới CSP script-src 'self'.

/** Thêm một hàng vào bảng (chỉ dùng textContent). */
export function ThemHang(idBang, cacO, trangThai) {
  const hang = document.createElement('tr');
  cacO.forEach((noiDung, viTri) => {
    const o = document.createElement('td');
    o.textContent = noiDung;
    if (viTri === 1 && cacO.length === 3) GanTrangThai(o, trangThai);
    if (viTri === 2 && cacO.length === 4) GanTrangThai(o, trangThai);
    hang.appendChild(o);
  });
  if (trangThai) hang.dataset.trangThai = trangThai;
  document.querySelector(`#${idBang} tbody`).appendChild(hang);
  return hang;
}

/** Tô màu ô kết quả theo trạng thái. */
export function GanTrangThai(o, trangThai) {
  o.classList.remove('dat', 'khong-dat', 'cho');
  if (trangThai === 'dat') o.classList.add('dat');
  else if (trangThai === 'khong-dat') o.classList.add('khong-dat');
  else o.classList.add('cho');
}

export const MIEN_NGOAI = 'may-chu-ngoai.example';
