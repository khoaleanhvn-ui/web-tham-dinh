<!-- Phần việc TrichPhepTinh (bước 3). Bản nháp v0. -->
## Việc {{STT}} – Trích phép tính (khoá "phep_tinh")
Liệt kê MỌI con số trong dữ liệu được tính ra từ số khác (tổng, hiệu, tỷ lệ %, tăng/giảm so cùng kỳ, % hoàn thành kế hoạch, bình quân, lũy kế). KHÔNG tự tính, KHÔNG kết luận đúng sai – máy sẽ tính lại.
Mỗi mục: {"doan", "mo_ta", "bieu_thuc", "gia_tri_ghi"}
- "bieu_thuc": chỉ dùng + - * / ( ), sum(a, b, …), round(x, n), abs(x). MỌI số lấy từ dự thảo phải bọc vn('…') và chép đúng như chữ trong dự thảo (giữ dấu chấm, dấu phẩy kiểu Việt Nam). Hằng số tự đặt (như 100) không bọc.
- "gia_tri_ghi": con số kết quả đúng như đang ghi trong dự thảo, không kèm đơn vị, không kèm %.
Ví dụ một mục: {"doan": 9, "mo_ta": "Tỷ lệ giải ngân so kế hoạch", "bieu_thuc": "vn('1.250')/vn('2.000')*100", "gia_tri_ghi": "62,5"}
