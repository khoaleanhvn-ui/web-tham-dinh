<!-- Phần việc LamSach (bước 2). Bản nháp v0. -->
## Việc {{STT}} – Làm sạch chữ (khoá "sua_doi" và "de_xuat")
Đọc soát TOÀN BỘ dữ liệu để bắt lỗi mà máy dò chưa bắt: sai chính tả, dùng sai từ (dành/giành, sát/xát…), thiếu hoặc thừa chữ, lặp từ, lặp ý, câu cụt, dấu câu, khoảng trắng, viết hoa sai (Phụ lục II Nghị định 30/2020/NĐ-CP). Đơn vị dùng quy ước bỏ dấu thanh kiểu cũ (hoà, thuỷ, khoẻ) – không sửa ngược lại.
- Lỗi chắc chắn → một mục "sua_doi": {"doan", "cu", "moi", "lan", "nhom", "ly_do"}. "lan" là lần xuất hiện thứ mấy của "cu" trong đoạn (1 nếu chỉ có một). Chỉ thêm chữ, không thay chữ nào: dùng "chen_sau" (cụm chữ có thật đứng ngay trước chỗ chèn) và "moi" (chữ cần chèn), bỏ "cu".
- "nhom" là một trong: Chính tả, Lặp từ, Dấu câu, Khoảng trắng, Viết hoa, Quy ước dấu thanh, Ngày tháng, Thể thức.
- Phần "PHÁT HIỆN MÁY CHƯA CHẮC CHẮN" trong dữ liệu: với từng mục, chắc chắn là lỗi → "sua_doi"; không chắc → "de_xuat" với "nhom" như mục đó, "muc_do": "Chưa rõ".
- Không lặp lại các lỗi trong phần "MÁY ĐÃ SỬA".
Ví dụ một mục: {"doan": 3, "cu": "dành được", "moi": "giành được", "lan": 1, "nhom": "Chính tả", "ly_do": "Dùng sai từ: giành được (đạt được)"}
