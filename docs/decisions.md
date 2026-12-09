# Nhật ký quyết định

Nội dung đầy đủ của từng quyết định ở `docs/thiet-ke-giai-doan-2.md` mục 3.2 (bản 1.0). Quyết định chỉ được chốt ở luồng 1 "Điều phối kế hoạch tổng thể". Claude Code ghi quyết định tự chọn từ QĐ-20 trở đi (chi tiết nhỏ, không đổi QĐ-01…19, hợp đồng API, lược đồ dữ liệu, danh sách mã lỗi).

## Quyết định đã chốt

| Mã | Quyết định (tóm tắt) | Lý do | Thiết kế | Trạng thái |
|---|---|---|---|---|
| QĐ-01 | JavaScript thuần, ES module, một class một tệp, không framework, không bước build khi phát triển; kho GitHub riêng tư là nguồn chuẩn | Dễ định vị, sửa từng module; chạy được cả trang tĩnh lẫn artifact | 3.2, 8 | Đã chốt 08/12/2026 |
| QĐ-02 | Viết lại script Python giai đoạn 1 sang JavaScript; bộ đối chứng phải trùng 100% | Trang không chạy Python gọn nhẹ; giữ một nghiệp vụ | 3.2, 1.3 | Đã chốt 08/12/2026 |
| QĐ-03 | Thẩm định pháp lý dựa thư viện nội bộ + AI người dùng tra cứu qua cầu nối; không nguồn hợp lệ → "Cần xác minh"; có xuất gói thẩm định (U9) | Trang không truy cập Internet | 3.2, 5.3 | Đã chốt 08/12/2026 |
| QĐ-04 | `KetQuaRaSoat` giữ đúng `ket-qua-ra-soat.json` giai đoạn 1; vỏ gói AI dùng camelCase (`maGoi`, `ketQua`), nội dung bên trong giữ tên giai đoạn 1 | Skill và web dùng chung | 3.2, 6.4 | Đã chốt 08/12/2026 |
| QĐ-05 | Thư viện chạy trong sản phẩm duy nhất: JSZip, khoá phiên bản, dùng theo MIT | Ít phụ thuộc | 3.2, 10 | Đã chốt 08/12/2026 |
| QĐ-06 | Bản claude.ai: một artifact chia sẻ bằng link; trang là cổng kết nối, ai mở tự đăng nhập tài khoản claude.ai của mình; không làm việc nhóm; chủ sở hữu là quản trị duy nhất; không có `user`/`db` thì lưu trong trình duyệt, dùng cầu nối nếu không có `sample` | Theo yêu cầu người dùng (CC-6) | 1.1, 3.1, 3.2 | Đã chốt 08/12/2026; mức khả năng từng kiểu người mở chốt ở G1 |
| QĐ-07 | Giao diện tối giản, kéo thả kèm nút và bàn phím, luồng 7 bước, không dashboard; mỗi mã lỗi một trạng thái giao diện | Theo yêu cầu người dùng | 4 | Đã chốt 08/12/2026 |
| QĐ-08 | Một bộ mã, hai phiên bản: bản độc lập (mặc định, Netlify; Mắt Bão nếu đặt được CSP) và bản claude.ai; bỏ Gemini Nano; không làm bản một tệp (CC-3) | CSP là bảo đảm kỹ thuật; Prompt API chưa nhận tiếng Việt | 3.2, 3.3, 9 | Đã chốt 08/12/2026 |
| QĐ-09 | Không đăng nhập ở bản độc lập; "Chọn trợ lý AI" chỉ hiện khi lần đầu cần AI; `E_CHUA_DANG_NHAP` chỉ ở bản claude.ai | Giảm thao tác | 3.2, 4.1 | Đã chốt 08/12/2026 |
| QĐ-10 | 5 phần việc AI (`LamSach`, `TrichPhepTinh`, `NoiDung`, `PhapLy`, `LapBangSoLieu`); gom ít gói nhất, chia theo dải đoạn; mã gói + mã băm đoạn; mọi thứ từ AI mặc định "Chờ duyệt" | Lấp 3 việc skill giao cho Claude; AI bất kỳ kém tin cậy hơn máy | 3.2, 5.3, 6.4 | Đã chốt 08/12/2026 |
| QĐ-11 | Nguồn pháp lý qua cầu nối: kiểm tên miền theo 9 nguồn của `cau-hinh.json` (CC-2); link hợp lệ → giữ mức AI đề nghị, `nguon` ghi "AI dẫn …, chưa mở kiểm" (CC-1); không link hợp lệ → "Cần xác minh"; khớp thư viện → nguồn là thư viện | Trang không kiểm được AI đã mở nguồn hay chưa, phải nói thật | 3.2, 6.4 | Đã chốt 08/12/2026 |
| QĐ-12 | Bản độc lập lưu IndexedDB: phiên, bản gốc dự thảo (để tiếp tục sau tải lại), cấu hình riêng; dọn sau 90 ngày; nút xoá dữ liệu; xuất/nhập tệp phiên không chứa nguyên văn; thư viện, mẫu là JSON tĩnh trong `kho-tinh/` | Không máy chủ, không thu thập; khắc phục mâu thuẫn tải lại | 3.2, 7.2 | Đã chốt 08/12/2026 |
| QĐ-13 | Mọi tài nguyên (JSZip, phông Be Vietnam Pro – OFL 1.1, Tinos – Apache 2.0, biểu tượng) đóng gói trong `thu-vien-ngoai/` kèm giấy phép, `SHA256SUMS` | Đạt AC-12, không phụ thuộc CDN | 3.2, 8.3 | Đã chốt 08/12/2026 |
| QĐ-14 | Làm trọn gói bằng Claude Code, 4 lệnh theo 4 cổng G1–G4 (CC-4) | Phép thử và nghiệm thu tay cần tài khoản người dùng | 3.2, 11 | Đã chốt 08/12/2026 |
| QĐ-15 | `TroLyAI` tách `HoiTrucTiep` và `TaoGoiLenh`/`NhanKetQuaDan`; Nghiệp vụ không gọi AI; máy trạng thái bước có `ChoAI` lưu bền | Cầu nối là quy trình có người tham gia, sống qua tải lại | 3.2, 5.3, 5.4 | Đã chốt 08/12/2026 |
| QĐ-16 | `node --test`; `TrinhXml` dùng `@xmldom/xmldom` trong Node; Playwright cho kiểm thử trình duyệt; gói dev chỉ MIT/Apache-2.0/BSD, không vào sản phẩm | Node không có `DOMParser` | 3.2, 10 | Đã chốt 08/12/2026 |
| QĐ-17 | Đường dẫn `db` theo quy tắc số đoạn chẵn là tài liệu | 3 đường dẫn của thiết kế cũ sai quy tắc | 7.1 | Đã chốt 08/12/2026 |
| QĐ-18 | Trước khi gửi AI: chặn mật, Đảng (quét cả đầu, chân trang); xác nhận phạm vi; xem trước nội dung gửi đi; tuỳ chọn che dữ liệu cá nhân | Văn bản chỉ rời máy qua tay cán bộ | 3.2, 4.4, 9 | Đã chốt 08/12/2026 |
| QĐ-19 | `SoThapPhan` (BigInt, làm tròn nửa lên); tự phân tích biểu thức; biểu thức chính quy Unicode tường minh; đánh số đoạn sao y Python | 4 khác biệt Python/JavaScript làm trượt AC-02 | 3.2, 8.2 | Đã chốt 08/12/2026 |

## Lựa chọn của người dùng

| Mã | Lựa chọn | Kết quả | Ngày |
|---|---|---|---|
| CC-1 | Mức kết luận pháp lý qua cầu nối khi có link hợp lệ | Giữ mức AI đề nghị, ghi "AI dẫn …, chưa mở kiểm" | 08/12/2026 |
| CC-2 | Danh sách nguồn hợp lệ | 9 nguồn của `cau-hinh.json` giai đoạn 1 (có vbpl.vn) | 08/12/2026 |
| CC-3 | Bản gộp một tệp | Không làm | 08/12/2026 |
| CC-4 | Cách thực hiện | Làm trọn gói, 4 lệnh, 4 cổng | 08/12/2026 |
| CC-5 | Thông tin cơ quan trong cấu hình | Để trống, công chức tự điền | 08/12/2026 |
| CC-6 | Tài khoản claude.ai | Không cố định; ai dùng người đó tự đăng nhập | 08/12/2026 |
| CC-7 | Máy tham chiếu AC-01 | Windows 11, RAM 8 GB | 08/12/2026 |
| CC-8 | Số cán bộ dự kiến | Chưa có (không chặn) | – |

## Quyết định theo kết quả thử (chốt ở cổng G1)

| Mã | Nội dung cần chốt | Kết quả | Ngày |
|---|---|---|---|
| (QĐ-20…) | CSP cuối cùng và cách đặt trên Netlify, Mắt Bão | | |
| | `GIOI_HAN_KY_TU_GOI` và định dạng gói v0 | | |
| | Mức khả năng bản claude.ai cho 4 kiểu người mở | | |
| | Kích thước tối đa một tài liệu `db` | | |

## Quyết định tự chọn của Claude Code (QĐ-20 trở đi)

Mẫu ghi: `| QĐ-xx | dd/mm/yyyy | Nội dung | Lý do | Ảnh hưởng (module, tệp) |`

| Mã | Ngày | Nội dung | Lý do | Ảnh hưởng |
|---|---|---|---|---|
