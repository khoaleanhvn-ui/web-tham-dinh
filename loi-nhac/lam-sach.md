<!-- Phần việc LamSach (bước 2). Bản nháp v0. -->
## Việc {{STT}} – Làm sạch chữ (khoá "sua_doi" và "de_xuat")
Đọc soát TOÀN BỘ dữ liệu để bắt lỗi mà máy dò chưa bắt: sai chính tả, dùng sai từ (dành/giành, sát/xát…), thiếu hoặc thừa chữ, lặp từ, lặp ý, câu cụt, dấu câu, khoảng trắng, viết hoa sai (Phụ lục II Nghị định 30/2020/NĐ-CP). Đơn vị dùng quy ước bỏ dấu thanh kiểu cũ (hoà, thuỷ, khoẻ) – không sửa ngược lại.
- Lỗi chắc chắn → một mục "sua_doi": {"doan", "cu", "moi", "lan", "nhom", "ly_do"}. "lan" là lần xuất hiện thứ mấy của "cu" trong đoạn (1 nếu chỉ có một). Chỉ thêm chữ, không thay chữ nào: dùng "chen_sau" (cụm chữ có thật đứng ngay trước chỗ chèn) và "moi" (chữ cần chèn), bỏ "cu".
- "nhom" là một trong: Chính tả, Lặp từ, Dấu câu, Khoảng trắng, Viết hoa, Quy ước dấu thanh, Ngày tháng, Thể thức.
- Phần "PHÁT HIỆN MÁY CHƯA CHẮC CHẮN" trong dữ liệu: với từng mục, chắc chắn là lỗi → "sua_doi"; không chắc → một mục "de_xuat": {"doan", "neo", "nhom", "muc_do": "Chưa rõ", "van_de", "de_xuat"} – "neo" là cụm chữ có lỗi, "nhom" như mục đó, "van_de" nói lỗi gì, "de_xuat" là chữ nên thay (hoặc cách sửa). Đủ cả sáu trường; thiếu trường nào thì mục bị bỏ.
- Không lặp lại các lỗi trong phần "MÁY ĐÃ SỬA".
Ví dụ một mục "de_xuat": {"doan": 7, "neo": "xác xuất", "nhom": "Chính tả", "muc_do": "Chưa rõ", "van_de": "Có thể sai chính tả (xác suất).", "de_xuat": "xác suất"}
Ví dụ một mục "sua_doi": {"doan": 3, "cu": "dành được", "moi": "giành được", "lan": 1, "nhom": "Chính tả", "ly_do": "Dùng sai từ: giành được (đạt được)"}
