# Tiêu chí chấp nhận (mỗi dòng là một ca kiểm thử)

Căn cứ: `docs/thiet-ke-giai-doan-2.md` bản 1.0, mục 1.3. Tên ca kiểm thử bắt đầu bằng mã tiêu chí, ví dụ `[AC-14] sửa đổi AI sai neo chuyển thành đề xuất`. Dữ liệu thử chỉ là dữ liệu giả trong `kiem-thu/`.
Máy tham chiếu: Windows 11, RAM 8 GB, Chrome hoặc Edge bản ổn định mới nhất.

| Mã | Tiêu chí | Cách kiểm | Tự động? | Chặng | Cổng |
|---|---|---|---|---|---|
| AC-01 | Dự thảo .docx ≤ 10 MB, khoảng 30 trang: hiện danh sách đoạn trong ≤ 5 giây | Tệp thử 30 trang giả; đo trong Playwright trên máy tham chiếu | Có (đo trên máy tham chiếu) | 2 | G2 |
| AC-02 | Kết quả kiểm tra tự động, số liệu (bảng, phép tính, bằng chữ), trích văn bản, trích số liệu, tổng hợp trùng 100% bộ đối chứng | So từng `kiem-thu/doi-chung/*/mong-doi_*.json` (ca-01…ca-04), chạy cả `node --test` lẫn trình duyệt | Có | 3 | G2 |
| AC-03 | Tệp .docx xuất ra hợp lệ OOXML; chấp nhận mọi thay đổi cho văn bản trùng `mong-doi_van-ban-sau-chap-nhan.json`; mọi chỗ sửa nằm trong Track Changes | Mở bằng JSZip + kiểm XML; chấp nhận thay đổi bằng mã kiểm thử; mở tay bằng Word 1 tệp | Có + tay | 2 | G2 |
| AC-04 | Văn bản có dấu MẬT/TỐI MẬT/TUYỆT MẬT hoặc văn bản Đảng bị chặn trước khi tạo gói AI hay gọi Claude; `TaoGoiLenh`, `HoiTrucTiep` trả `E_CHUA_XAC_NHAN_PHAM_VI` khi chưa xác nhận | Tệp giả có dấu mật, tệp giả văn bản Đảng; `TroLyGia` đếm 0 lời gọi | Có | 4 | G3 |
| AC-05 | Đề xuất pháp lý không có nguồn hợp lệ mang "Cần xác minh"; link hợp lệ do AI dẫn được ghi "AI dẫn ngày …, chưa mở kiểm"; thuvienphapluat.vn ghi thêm "nguồn thứ cấp"; khớp thư viện thì nguồn là thư viện | Thư viện rỗng; câu trả lời AI giả có link hợp lệ, link ngoài danh sách, không link | Có | 4 (5 với thư viện có dữ liệu) | G3, G4 |
| AC-06 | Bản claude.ai: người A không đọc được phiên của người B | 2 tài khoản claude.ai thật | Tay | 5 | G4 |
| AC-07 | Bộ báo cáo tuần mẫu: mức tin cậy đúng 6/6 chỉ tiêu; đúng số trong kỳ, lũy kế | `ca-02-tong-hop` | Có | 3 (logic), 5 (giao diện) | G2, G4 |
| AC-08 | Mất kết nối `db`, AI hết hạn mức, AI từ chối, dán sai: thông báo rõ, không mất kết quả bước đã xong; xuất được kết quả đã có | `KhoDuLieuGia`, `TroLyGia` ném lỗi theo mã | Có | 4 | G3 |
| AC-09 | `cong-cu/KiemTraTenGoi.js` báo 0 vi phạm (tên, phụ thuộc tầng, API nền tảng ngoài `cong/`/`tro-ly/`, `eval`, `innerHTML`, gán `location`) | Trong `npm test` | Có | 0, mọi chặng | Mọi cổng |
| AC-10 | Mỗi mã lỗi trong 28 mã (thiết kế mục 6.3) có trạng thái giao diện (mục 4.5) và ít nhất một ca `[E_…]` gây ra nó; không hiện thông báo kỹ thuật thô (stack trace, "undefined", tên trường) | Bảng đối chiếu mã lỗi ↔ ca thử sinh tự động; xem tay các màn | Có + tay | 4–6 | G4 |
| AC-11 | Mọi thao tác chính làm được bằng kéo thả và bằng nút, bàn phím (Tab, Enter, Space, phím mũi tên) | Playwright chỉ dùng bàn phím cho luồng U1; thử tay các màn còn lại | Có + tay | 4–6 | G4 |
| AC-12 | Bản độc lập: rà soát trọn một dự thảo, 0 yêu cầu mạng ra tên miền khác, kể cả phông chữ | Playwright ghi mọi yêu cầu mạng; DevTools tab Network khi thử tay | Có + tay | 4 | G3 |
| AC-13 | Cầu nối: kết quả dán lại từ ChatGPT, Gemini, Claude đều được nhận; sai mã gói, sai định dạng bị từ chối có hướng dẫn và câu nhắc sửa | Câu trả lời mẫu (tự động); 3 AI thật (tay, người dùng) | Có + tay | 4 | G3 |
| AC-14 | Sửa đổi do AI trả mà `cu` không có ở đúng đoạn, đúng lần, hoặc mã băm đoạn không khớp: chuyển thành đề xuất kèm ghi chú, không áp vào tệp | Câu trả lời AI giả có neo sai, đoạn sai | Có | 4 | G3 |
| AC-15 | Tải lại trang khi đang Chờ AI: dán kết quả vẫn được nhận; kết quả các bước trước còn nguyên | Playwright tải lại giữa chừng | Có | 4 | G3 |
| AC-16 | "Xoá dữ liệu trên máy này" xoá hết phiên, bản gốc, cấu hình riêng trong IndexedDB | Playwright đọc IndexedDB sau khi xoá; kiểm tay bằng công cụ trình duyệt | Có + tay | 5 | G4 |
| AC-17 | Với câu trả lời AI mẫu cho ca-01, phần "Trích phép tính" được máy tính lại cho kết quả trùng `mong-doi_so-lieu-kiem.json`; số không có thật trong đoạn không được dùng để sửa | Câu trả lời mẫu dựng từ `phep-tinh.json` | Có | 4 | G3 |
| AC-18 | Dự thảo giả có dấu MẬT ở đầu trang bị chặn trước khi tạo gói AI | `ca-04-dau-mat-header` | Có | 4 | G3 |
| AC-19 | Tổng hợp không dùng AI: gán nhãn tay trên màn Xem lại nhãn theo `so-lieu.json` của ca-02 cho kết quả trùng `mong-doi_tong-hop.json` | Playwright thao tác màn Xem lại nhãn | Có | 5 | G4 |
| AC-20 | Bật "Che dữ liệu cá nhân": gói không còn số điện thoại, số định danh, thư điện tử có trong dự thảo giả; kết quả trả về được khôi phục đúng chữ gốc trước khi kiểm neo | Dự thảo giả có dữ liệu cá nhân giả | Có | 4 | G3 |
| AC-21 | Màn Nạp văn bản tạo tệp JSON đúng lược đồ `VanBanPhapLuat`; đưa vào `kho-tinh/` thì tra cứu được theo số hiệu và từ khoá | Văn bản pháp luật mẫu (bản công khai) | Có | 5 | G4 |

## Người dùng tự kiểm tra theo cổng

| Cổng | Việc (theo thứ tự) |
|---|---|
| G1 | Theo `docs/phieu-thu-nghiem-1a.md`: S1 trên Netlify, Mắt Bão; S2 với ChatGPT, Gemini, Claude; S3 với 4 kiểu người mở |
| G2 | Mở 1 tệp bản sửa của ca-01 bằng Word: Review → Accept All → văn bản đúng, không báo lỗi tệp (AC-03) |
| G3 | AC-13 với 3 AI thật; AC-12 bằng DevTools tab Network; thử AC-04 với tệp giả có dấu MẬT |
| G4 | AC-06 với 2 tài khoản claude.ai; AC-16; AC-11 trên các màn mới; AC-21 với một văn bản pháp luật công khai |
