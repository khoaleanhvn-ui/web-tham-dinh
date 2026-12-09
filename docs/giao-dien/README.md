# Giao diện mẫu

7 tệp `*.dc.html` là bản xuất từ canvas thiết kế của luồng 2: dùng làm mẫu bố cục, màu, chữ, nội dung chữ – **không phải mã chạy**.

Khi dựng giao diện, thiết kế 1.0 (mục 4) thắng các tệp mẫu ở những điểm sau:

- Không chép thẻ nạp phông từ fonts.googleapis.com: phông lấy từ `thu-vien-ngoai/phong-chu/` (QĐ-13, AC-12).
- Màn chính không hỏi chọn AI từ đầu; AI chỉ được hỏi khi tới bước cần AI (QĐ-09).
- Vỏ câu trả lời AI là `{"maGoi", "phan", "ketQua": {"sua_doi", "de_xuat", "phep_tinh", "so_lieu"}}` (mục 6.4), không phải `maGoi`/`deXuat` như ví dụ trong `CauNoi.dc.html`.
- Gemini Nano không còn trong danh sách trợ lý (QĐ-08).
- Màu, ký hiệu theo nghĩa và các sửa tương phản theo mục 4.3.

Luồng 2 sẽ bổ sung vào thư mục này: 14 artboard đã vẽ, `design-token.css`, và 5 màn mới (Tải về, Xem lại nhãn, Nạp văn bản, Giới thiệu, Xem trước gói trong Cầu nối) – trước cổng G2.
