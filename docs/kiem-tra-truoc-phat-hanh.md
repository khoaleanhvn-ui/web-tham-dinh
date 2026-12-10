# Danh sách kiểm tra nhanh trước mỗi lần phát hành

Luồng soạn: **4. Sửa lỗi** · Ngày: 08/12/2026 · Phiên bản: 1.1 (luồng 1 cập nhật theo thiết kế 1.0, 08/12/2026)
Áp dụng: mỗi lần đăng tệp từ kho lên **artifact bản chính thức** và mỗi lần phát hành **bản độc lập**. Thời gian mục tiêu: ≤ 30 phút (phần A–C chạy tự động phần lớn).
Căn cứ: tiêu chí chấp nhận AC-01…AC-21 và mục 4.5, 6.3, 9, 10 của `docs/thiet-ke-giai-doan-2.md` bản 1.0. Danh sách này không thay bộ kiểm thử đầy đủ theo `docs/acceptance-criteria.md`.

Ghi kết quả từng mục: ☐ chưa · ☑ đạt · ✗ không đạt (ghi mã L- mới vào `docs/so-loi.md`).
**Một mục bắt buộc ✗ → không phát hành.**

---

## A. Sổ lỗi và mã nguồn (bắt buộc)

- ☐ A1. `docs/so-loi.md`: **không còn lỗi Chặn hoặc Nặng** ở trạng thái Mới / Đã tái hiện / Đã khoanh vùng / Đang sửa / Chờ kiểm.
- ☐ A2. Mọi lỗi "Đã đóng" kể từ lần phát hành trước đều có ca hồi quy và commit ghi trong sổ.
- ☐ A3. Toàn bộ `kiem-thu/` (đơn vị, hợp đồng, tích hợp, hồi quy) chạy đạt; không có ca bị tạm tắt mà không ghi lý do.
- ☐ A4. `cong-cu/KiemTraTenGoi.js` báo 0 vi phạm (AC-09).
- ☐ A5. Không còn mã gỡ lỗi: `console.log` thừa, cờ thử nghiệm bật, dữ liệu thử trong `thu-vien-tinh/`.
- ☐ A6. Số phiên bản SemVer đã tăng; ghi chú phát hành liệt kê các mã L- đã sửa và thay đổi người dùng thấy được.
- ☐ A7. Tệp trong `thu-vien-ngoai/` (JSZip, phông) khớp `SHA256SUMS`, đúng phiên bản đã khoá, có tệp giấy phép (QĐ-05, QĐ-13); `phat-hanh/` không chứa gói dev, `thu-nghiem/`, `kiem-thu/`.
- ☐ A8. `npm audit` không có lỗ hổng mức cao ở gói dev.

## B. Kết quả nghiệp vụ trên bộ đối chứng (bắt buộc)

- ☐ B1. Bộ đối chứng ca-01…ca-04 trùng 100% bản Python, chạy cả `npm test` lẫn `npm run kiem-thu-trinh-duyet` (AC-02).
- ☐ B2. Bộ báo cáo tuần mẫu: mức tin cậy đúng 6/6 chỉ tiêu (AC-07).
- ☐ B3. Tệp .docx xuất ra mở được trong Word, không báo sửa chữa; "Chấp nhận tất cả thay đổi" cho đúng văn bản mong đợi (AC-03). Kiểm bằng mắt ít nhất 1 tệp.
- ☐ B4. Phiếu trình xuất ra đúng thể thức Nghị định 30/2020/NĐ-CP (kiểm bằng mắt 1 tệp).

## C. An toàn dữ liệu (bắt buộc – lỗi ở đây luôn là Chặn)

- ☐ C1. Tệp giả có dấu MẬT (ở thân và ở đầu trang) và tệp giả văn bản Đảng bị chặn **trước** khi tạo gói lệnh hoặc gọi Claude; chưa xác nhận phạm vi thì không tạo được gói (AC-04, AC-18).
- ☐ C2. Thư viện rỗng: đề xuất pháp lý không có link hợp lệ mang "Cần xác minh"; link hợp lệ do AI dẫn có nhãn "AI dẫn …, chưa mở kiểm" trong phiếu trình và chú thích Word (AC-05).
- ☐ C3. **Bản độc lập**: rà soát trọn 1 dự thảo, tab Network của DevTools ghi nhận 0 yêu cầu ra tên miền khác (AC-12); CSP đúng thiết kế mục 9 có trong `index.html` (meta) và `_headers` của `phat-hanh/doc-lap/`; `index.html` của gói độc lập có `<meta name="ban-phat-hanh" content="doc-lap">` (tự chặn nhúng khung, QĐ-36 – Vibe Host không đặt được header).
- ☐ C4. **Bản claude.ai**: tài khoản A không thấy phiên của tài khoản B, cả khi phiên lưu ở `db` lẫn khi lưu trong trình duyệt (AC-06) – chạy khi có thay đổi ở `cong/`, `nghiep-vu/kho/` hoặc quy tắc `db`; các lần khác kiểm mẫu nhanh.
- ☐ C5. Tài khoản không phải chủ sở hữu không thấy nút sửa thư viện, mẫu, cấu hình mặc định.
- ☐ C6. Dán chuỗi `<img src=x onerror=alert(1)>` vào ô dán kết quả AI và vào một đoạn dự thảo giả: hiển thị nguyên chữ, không chạy mã.
- ☐ C7. Nhật ký xuất ra ("Sao chép nhật ký") không chứa nội dung văn bản, không chứa gói lệnh.
- ☐ C8. Bật "Che dữ liệu cá nhân" với dự thảo giả có số điện thoại, số định danh: gói không còn các số đó; kết quả trả về khôi phục đúng (AC-20).
- ☐ C9. "Xoá dữ liệu trên máy này" xoá hết phiên, bản gốc, cấu hình riêng (AC-16).

## D. Chạy thử luồng chính (bắt buộc, trên bản sắp phát hành)

- ☐ D1. Bản độc lập, Chrome: thả 1 dự thảo giả → chạy đủ 7 bước qua cầu nối sao chép – dán → tải bản sửa + phiếu trình.
- ☐ D2. Bản claude.ai: như D1 với Claude trực tiếp (khi có `sample`); mở bằng tài khoản không được mời: trang vẫn chạy, lưu trong trình duyệt, dùng cầu nối.
- ☐ D3. Cầu nối: dán kết quả đúng được nhận; dán sai mã gói → E_SAI_MA_GOI; dán chữ không có JSON → E_KET_QUA_SAI_DINH_DANG kèm nút "Sao chép câu nhắc sửa" (AC-13). Kiểm đủ ChatGPT, Gemini, Claude khi có thay đổi ở `tro-ly/` hoặc `loi-nhac/`; các lần khác kiểm 1 AI.
- ☐ D4. Tải lại trang giữa bước 5 → trang đề nghị tiếp tục phiên, kết quả bước 1–4 còn nguyên.
- ☐ D5. Dự thảo giả ~30 trang: danh sách đoạn hiện trong ≤ 5 giây (AC-01).
- ☐ D6. Thử 3 lỗi đầu vào: tệp .doc, tệp PDF, tệp > 10 MB → đúng trạng thái giao diện mục 4.5, không có thông báo kỹ thuật thô (AC-10).
- ☐ D7. Một thao tác chính làm được chỉ bằng bàn phím (Tab, Enter, Space) (AC-11).

## E. Kiểm theo vùng thay đổi (chỉ khi lần phát hành có đụng tới)

| Đụng tới | Kiểm thêm |
|---|---|
| `van-ban/` | B3 với **toàn bộ** bộ đối chứng, không chỉ 1 tệp |
| `nghiep-vu/so-lieu/` | B1, B2 đầy đủ; thử số kiểu Việt Nam (1.234,5), số bằng chữ |
| `nghiep-vu/kho/`, `hop-dong/`, trường `phienBanLuocDo` | Mở 1 phiên lưu từ bản trước → đọc được, xuất lại được |
| `cong/`, `index.html` | C3, C4 đầy đủ; thử trên Edge ngoài Chrome |
| `tro-ly/`, `loi-nhac/`, `nghiep-vu/ai/` | D3 với cả 3 AI; gói quá dài tự chia 1/N…N/N; AC-14, AC-15, AC-17, AC-20 |
| `nghiep-vu/phap-ly/`, `du-lieu/cau-hinh-mac-dinh.json` | C2 đầy đủ; link thuvienphapluat.vn có nhãn "nguồn thứ cấp" |
| `giao-dien/` | Xem trên điện thoại (chỉ xem kết quả); D7 với mọi màn hình đã sửa |
| `du-lieu/*.json` | JSON hợp lệ; B1 không đổi ngoài các mục cố ý thêm |

## F. Sau khi phát hành

- ☐ F1. Mở link bản chính thức bằng một tài khoản **không phải chủ sở hữu**: trang chạy, gọi Claude được, tải tệp được.
- ☐ F2. Giữ lại tệp của bản trước (thẻ git) để quay lui nếu phát hiện lỗi Chặn.
- ☐ F3. Cập nhật `docs/so-loi.md`: các lỗi đã sửa ghi phiên bản phát hành; cập nhật `docs/progress.md` (luồng 1).

---

Người kiểm: ……… · Phiên bản: ……… · Ngày: ……… · Kết luận: Phát hành / Không phát hành (lý do: ………)
