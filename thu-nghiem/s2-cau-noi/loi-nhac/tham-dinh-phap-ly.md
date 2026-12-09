<!-- Phần việc PhapLy (bước 6). Bản nháp v0. -->
## Việc {{STT}} – Thẩm định pháp lý (khoá "de_xuat", "nhom": "Pháp lý")
Với từng văn bản được viện dẫn (phần "VĂN BẢN VIỆN DẪN MÁY TRÍCH" và văn bản bạn tự nhận ra) và các nội dung phụ thuộc quy định (thẩm quyền, thời hạn, mức chi, tên cơ quan, địa danh sau sắp xếp bộ máy năm 2025): TRA CỨU TRÊN WEB, kiểm số hiệu, ngày, cơ quan ban hành, trích yếu và HIỆU LỰC ở thời điểm hiện nay.
- Chỉ dẫn nguồn thuộc danh sách sau, theo thứ tự ưu tiên:
{{NGUON_HOP_LE}}
- Mỗi phát hiện → một mục "de_xuat": {"doan", "neo", "nhom": "Pháp lý", "muc_do", "van_de", "de_xuat", "can_cu", "nguon"}. "muc_do" là một trong: Trái quy định, Lỗi thời, Chưa rõ, Cần xác minh, Góp ý. "can_cu": văn bản và điều, khoản cụ thể. "nguon": đường dẫn đầy đủ https://… tới trang bạn ĐÃ MỞ đọc.
- Không mở được nguồn thuộc danh sách → "muc_do": "Cần xác minh", "nguon": "" và ghi rõ chưa xác minh trong "van_de". Không viết căn cứ từ trí nhớ.
- Văn bản viện dẫn đúng và còn hiệu lực → không cần đưa vào.
Ví dụ một mục: {"doan": 5, "neo": "Nghị định số 01/2000/NĐ-CP", "nhom": "Pháp lý", "muc_do": "Lỗi thời", "van_de": "Nghị định đã hết hiệu lực.", "de_xuat": "Thay bằng văn bản đang có hiệu lực.", "can_cu": "Điều 2 Nghị định số …", "nguon": "https://vanban.chinhphu.vn/…"}
