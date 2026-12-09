# Thẩm định pháp lý – nguồn tra cứu và cách ghi chứng cứ

## 1. Nguyên tắc bắt buộc

1. **Không kết luận pháp lý từ trí nhớ.** Mọi phát hiện pháp lý phải có: văn bản (loại, số hiệu, ngày, cơ quan ban hành), điều/khoản/điểm, đường dẫn nguồn đã MỞ RA đọc trong phiên (WebFetch/trình duyệt) hoặc đường dẫn tệp nội bộ, ngày tra cứu. Không mở được nguồn → mức độ "Cần xác minh" và nói rõ chưa xác minh.
2. **Mọi nội dung pháp lý chỉ là ĐỀ XUẤT**, không sửa thẳng vào dự thảo (kể cả sai số hiệu, sai ngày ban hành của văn bản căn cứ).
3. **Kiểm tra hiệu lực tại thời điểm rà soát**: còn hiệu lực / hết hiệu lực một phần / bị sửa đổi, bổ sung / bị thay thế / bị bãi bỏ / chưa có hiệu lực. Tìm văn bản sửa đổi, thay thế; ưu tiên văn bản hợp nhất nếu có.
4. **Văn bản có hiệu lực pháp lý cao hơn thắng**; cùng cơ quan ban hành thì văn bản ban hành sau thắng; quy định chuyển tiếp phải đọc kỹ (đặc biệt văn bản của tỉnh Tiền Giang, tỉnh Đồng Tháp cũ, thị xã Cai Lậy cũ sau ngày 01/7/2025).
5. Ví dụ bẫy thường gặp: Luật Tổ chức chính quyền địa phương có **hai** luật năm 2025 (số 65/2025/QH15 rồi số 72/2025/QH15 thay thế) – chỉ nhìn năm 2025 là chưa đủ, phải kiểm số hiệu.

## 2. Thứ tự ưu tiên nguồn (cao → thấp)

| TT | Nguồn | Cách tra | Ghi chú |
|---|---|---|---|
| 1 | Cổng TTĐT Chính phủ – Hệ thống văn bản (chinhphu.vn, vanban.chinhphu.vn) | `site:chinhphu.vn "<số hiệu>"` | Nguồn ưu tiên cao nhất |
| 2 | Cổng Pháp luật quốc gia (phapluat.gov.vn) | `site:phapluat.gov.vn "<số hiệu>"` | Có CSDL quốc gia về pháp luật, tra hiệu lực |
| 3 | CSDL quốc gia về pháp luật (vbpl.vn) | `site:vbpl.vn "<số hiệu>"` | Phiên bản mới vận hành từ 23/4/2026; có văn bản địa phương, lọc theo xã/phường |
| 4 | Công báo Chính phủ (congbao.chinhphu.vn) | `site:congbao.chinhphu.vn "<số hiệu>"` | Bản chính thức để đối chiếu nguyên văn |
| 5 | Thư viện Pháp luật (thuvienphapluat.vn) | `site:thuvienphapluat.vn "<số hiệu>"` | Nguồn THỨ CẤP: dùng để tìm nhanh, lược đồ hiệu lực; một số thông tin cần tài khoản. Nội dung trích dẫn phải đối chiếu lại nguồn 1–4 khi có thể |
| 6 | Công báo tỉnh Đồng Tháp (congbao.dongthap.gov.vn) | `site:congbao.dongthap.gov.vn` | Nghị quyết HĐND tỉnh, quyết định UBND tỉnh (mức chi, định mức, phân cấp) |
| 7 | Cổng TTĐT tỉnh Đồng Tháp (dongthap.gov.vn) | `site:dongthap.gov.vn` | Văn bản chỉ đạo, kế hoạch của tỉnh |
| 8 | Cổng TTĐT các xã, phường, sở ngành; nguồn khác | | Báo chí chỉ dùng làm bối cảnh, ghi rõ "tham khảo" |
| 9 | Thư mục văn bản nội bộ trên máy người dùng | xem mục 4 | Ưu tiên THẤP NHẤT; dùng khi nguồn trực tuyến không có (văn bản cá biệt, chỉ đạo nội bộ) |

Hai nguồn mâu thuẫn → nguồn có thứ tự cao hơn thắng, ghi chú mâu thuẫn trong đề xuất.
WebFetch không mở được trang → dùng trình duyệt (nếu có); không vượt giới hạn truy cập của trang.

## 3. Quy trình thẩm định một văn bản căn cứ

Đầu vào: danh sách `van_ban_vien_dan` do `kiem_tra_tu_dong.py` trích ra + các văn bản Claude tự nhận ra khi đọc (văn bản nêu không kèm số hiệu).

Với từng văn bản:
1. **Tồn tại & đúng thông tin**: số hiệu, ngày ban hành, cơ quan ban hành, trích yếu có khớp nguồn không.
2. **Hiệu lực**: như nguyên tắc 3.
3. **Thẩm quyền & thứ bậc**: văn bản cấp dưới có được dùng làm căn cứ ban hành không (căn cứ ban hành của quyết định phải là VBQPPL quy định thẩm quyền, nhiệm vụ; văn bản hành chính, kế hoạch chỉ đạo thường đưa vào "Thực hiện…" hoặc phần nội dung).
4. **Thứ tự sắp xếp căn cứ**: văn bản quy định thẩm quyền đứng đầu, sau đó theo thứ bậc hiệu lực, cùng loại theo thời gian.

Với nội dung dự thảo (không chỉ phần căn cứ), tìm các chỗ phụ thuộc vào quy định: thẩm quyền phê duyệt, thời hạn, đối tượng, điều kiện, mức chi/định mức, thủ tục, chế độ báo cáo, tên cơ quan. Đối chiếu từng chỗ với văn bản hiện hành.

## 4. Thư mục nội bộ (ưu tiên thấp nhất)

- Nếu chưa biết đường dẫn: hỏi người dùng (một lần). Nếu có công cụ truy cập máy tính (`mcp__remote-devices__…`): `get_device_info` → `device_request_folder_access` cho đúng thư mục → `device_list_dir` (recursive) lưu kết quả ra `danh_sach.json` → `python scripts/tra_cuu_noi_bo.py loc-ten danh_sach.json --tim "<số hiệu>" --tim "<từ khoá>"` → `device_stage_files` CHỈ các tệp ứng viên → `lap-chi-muc` + `tim`.
- Nếu có `device_bash`: có thể tìm trực tiếp trên máy (grep tên tệp) rồi chỉ lấy về tệp cần.
- Không có công cụ máy tính: đề nghị người dùng đính kèm văn bản cần đối chiếu; vẫn tiếp tục phần việc khác.
- PDF scan (gần như không có chữ): đọc bằng cách xem ảnh trang, ghi rõ "đọc từ bản scan".
- Văn bản lấy từ thư mục nội bộ phải ghi nguồn là đường dẫn tệp và lưu ý "bản lưu nội bộ – chưa đối chiếu nguồn chính thống" nếu không tìm được trực tuyến.

## 5. Mẫu ghi một đề xuất pháp lý (trong ket-qua-ra-soat.json)

```json
{"id": "D3", "doan": 5, "neo": "Luật Tổ chức chính quyền địa phương ngày 19 tháng 6 năm 2015",
 "nhom": "Pháp lý", "muc_do": "Lỗi thời",
 "van_de": "Căn cứ đã hết hiệu lực từ 01/7/2025.",
 "de_xuat": "Thay bằng: Căn cứ Luật Tổ chức chính quyền địa phương ngày …;",
 "can_cu": "Điều … Luật số …/2025/QH15",
 "nguon": "https://vanban.chinhphu.vn/… (tra cứu ngày 08/12/2026)"}
```

Mức độ dùng thống nhất: **Trái quy định** (mâu thuẫn rõ với VBQPPL còn hiệu lực) · **Lỗi thời** (căn cứ hết hiệu lực, tên cơ quan/đơn vị cũ) · **Chưa rõ** (nội dung mơ hồ, thiếu chủ thể, thời hạn, nguồn lực) · **Cần xác minh** (chưa tìm được nguồn đủ tin cậy) · **Góp ý** (văn phong, bố cục, thể thức).
