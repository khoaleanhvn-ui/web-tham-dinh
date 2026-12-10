# CLAUDE.md – Web "Trợ lý thẩm định dự thảo" (giai đoạn 2)

Đầu mỗi phiên đọc theo thứ tự: tệp này → `docs/progress.md` → `docs/decisions.md` → phần của `docs/thiet-ke-giai-doan-2.md` liên quan tới chặng đang làm.
Trao đổi, báo cáo, chú thích mã, JSDoc bằng **tiếng Việt**.

## 1. Nguồn chuẩn và thứ tự ưu tiên

| Tài liệu | Dùng để |
|---|---|
| `docs/thiet-ke-giai-doan-2.md` (bản 1.0, chốt 08/12/2026) | Kiến trúc, hợp đồng API, mã lỗi, dữ liệu, cây thư mục, kế hoạch |
| `docs/decisions.md` | Quyết định QĐ-01…19 (đã chốt) và QĐ-20 trở đi (kết quả cổng G1, quyết định tự chọn) |
| `docs/acceptance-criteria.md` | AC-01…AC-21 – đây là bộ ca kiểm thử nghiệm thu |
| `docs/lenh-claude-code.md` | 4 lệnh theo 4 cổng; phạm vi từng lệnh |
| `docs/so-loi.md` | Quy trình sửa lỗi, mã `L-xxx`, ca hồi quy |
| `docs/kiem-tra-truoc-phat-hanh.md` | Danh sách kiểm tra trước mỗi lần phát hành |
| `tham-chieu/skill-giai-doan-1/` | Đặc tả nghiệp vụ gốc (Python). Chỉ đọc, không sửa |
| `kiem-thu/doi-chung/` | Kết quả mong đợi sinh từ skill Python – bản JavaScript phải trùng |
| `docs/giao-dien/` | Bố cục, màu, chữ, nội dung chữ mẫu – **không phải mã chạy**; không chép liên kết Google Fonts trong các tệp mẫu |

- Thiết kế và skill khác nhau về **nghiệp vụ** (quy tắc dò lỗi, làm tròn, lũy kế, mức tin cậy, đánh số đoạn) → skill đúng. Khác nhau về **kiến trúc** → thiết kế đúng.
- Tệp này mâu thuẫn với thiết kế → làm theo thiết kế và nêu ra trong báo cáo.

## 2. Kiến trúc (bắt buộc)

- JavaScript thuần, ES module, **không framework, không bước build khi phát triển**. Một class một tệp; tên tệp trùng tên class; đúng cây thư mục mục 8.3 thiết kế.
- 5 tầng, chỉ phụ thuộc xuống: `giao-dien/` → `dich-vu/` → `nghiep-vu/` → `van-ban/` → `loi/`, `cong/`, `tro-ly/`.
- Chỉ `cong/` và `tro-ly/` được chạm nền tảng bên ngoài: `claude.use`, IndexedDB, Clipboard, JSZip, `DOMParser`/`XMLSerializer` (qua `TrinhXml`), `crypto.subtle` (qua `TrinhBam`).
- **Tầng `nghiep-vu/` không gọi AI.** Nghiệp vụ chỉ sinh `YeuCauAI` và tiếp nhận `KetQuaAI` đã kiểm; `DichVuTroLy` điều phối (thiết kế mục 5.3).
- Mọi phương thức dịch vụ nhận một `YeuCau`, trả `Promise<PhanHoi<T>>`; không ném lỗi ra giao diện. Chỉ dùng 28 mã lỗi ở mục 6.3; mỗi mã có trạng thái giao diện ở mục 4.5.
- Hai phiên bản từ một bộ mã: `CongNenTang.LayMoiTruong()` nhận biết ngay bằng `window.claude.use`, **không chờ** `claude.use()`. Trên claude.ai, khi không có `user` hoặc `db` thì dùng `KhoDuLieuTrinhDuyet`.
- **AI chỉ dùng gói cá nhân của người dùng (thiết kế 3.3, QĐ-06, QĐ-09, QĐ-18, QĐ-40)**: bản độc lập không đăng nhập, không khoá API, không mật khẩu, không gọi máy chủ AI nào (`connect-src 'self'`, AC-12); gửi tự động chỉ ở bản claude.ai bằng tài khoản Claude của người mở; ChatGPT chỉ làm khi OpenAI cấp quyền và chủ dự án đồng ý; Gemini chỉ qua cầu nối. Yêu cầu nào chạm tới điều này → `[XIN Ý KIẾN]`, không tự thay bằng giải pháp khác.
- Thư viện chạy trong sản phẩm: chỉ JSZip, đóng gói trong `thu-vien-ngoai/` cùng phông chữ, kèm giấy phép và `SHA256SUMS`. Không tải gì từ CDN, Google Fonts.
- Chữ từ dữ liệu, tệp, AI gán bằng `textContent`; không `innerHTML` với dữ liệu. Không `eval`, `new Function`. Không gán `location` hay gọi `window.open` mang dữ liệu (chỉ `ManHinhCauNoi` mở trang chủ AI, không kèm dữ liệu).
- Số tiền, tỷ lệ dùng `SoThapPhan`, không dùng `Number`. Biểu thức chính quy dùng lớp ký tự Unicode tường minh `[\p{L}\p{N}_]` và cờ `u`, không dùng `\w`, `\b` cho chữ tiếng Việt. Đánh số đoạn sao y `common.py` (kể cả đoạn trong hộp văn bản, đoạn bị đếm hai lần trong `mc:AlternateContent`).
- Ngày giờ lấy từ `DongHo`, mã sinh từ `BoSinhMa` (tiêm qua `BoChuaDichVu`) để kiểm thử lặp lại được.

## 3. Quy ước đặt tên (kiểm bằng `cong-cu/KiemTraTenGoi.js`)

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Class, phương thức, hàm | Tiếng Việt không dấu, viết liền, hoa chữ cái đầu mỗi từ | `PhienRaSoat`, `DoiTen()`, `TraCuu()` |
| Thuộc tính, biến, tham số, trường dữ liệu | camelCase tiếng Việt không dấu | `phienId`, `noiDungGoc` |
| Hằng | CHU_HOA_GACH_DUOI | `GIOI_HAN_TEP_MB` |
| Ngoại lệ | Tên bắt buộc của JavaScript, DOM, nền tảng (`constructor`, `toJSON`, `addEventListener`, `claude.use`…); trường của `ket-qua-ra-soat.json`, `phep_tinh.json`, `so_lieu.json` giữ nguyên giai đoạn 1 (`sua_doi`, `de_xuat`, `muc_do`…) | |

`KiemTraTenGoi.js` còn kiểm: phụ thuộc giữa tầng chỉ đi xuống; chỉ `cong/`, `tro-ly/` dùng API nền tảng; không có `eval`, `innerHTML` với biến, gán `location`.

## 4. Môi trường, lệnh, gói phụ thuộc

- Node.js bản LTS đang được hỗ trợ, Git, Chrome hoặc Edge. Máy tham chiếu AC-01: Windows 11, RAM 8 GB.
- `npm test` = `node --test` (đơn vị, hợp đồng, đối chứng) + `KiemTraTenGoi` + `KiemTraHopDong`. `npm run kiem-thu-trinh-duyet` = Playwright (AC-12, chạy lại đối chứng trong trình duyệt). `npm run dong-goi` = `DongGoiPhatHanh` tạo `phat-hanh/doc-lap/` và `phat-hanh/claude-ai/`.
- Gói dev được phép: `@xmldom/xmldom` (MIT), `@playwright/test` (Apache-2.0). Gói khác: chỉ MIT, Apache-2.0, BSD, phải ghi `docs/decisions.md` và báo cáo. Khoá phiên bản chính xác, commit `package-lock.json`, `npm audit` không có lỗ hổng mức cao. Gói dev không bao giờ có mặt trong `phat-hanh/`.
- Kiểm thử đối chứng dùng `tham-chieu/skill-giai-doan-1/cau-hinh.json` (không dùng `du-lieu/cau-hinh-mac-dinh.json`, vốn để trống thông tin cơ quan).

## 5. Git

- Nhánh `giai-doan-2`. Mỗi module một commit `feat(<module>): ...`; sửa lỗi `fix(<module>): ... (L-xxx)`; tài liệu `docs(...)`.
- Kho từ xa GitHub riêng tư do người dùng tạo. Đẩy mã sau mỗi module. Không gộp vào `main` khi người dùng chưa đồng ý.
- Hoàn tác khi đi sai hướng: `git revert` các commit sau module cần quay về, không xoá lịch sử; cập nhật `docs/progress.md`.

## 6. "Xong" nghĩa là

`npm test` đạt (test cũ + tên gọi + hợp đồng) + chạy thử trang trong trình duyệt + cập nhật `docs/progress.md` + commit và đẩy mã.

## 7. Cách làm: LÀM TRỌN GÓI theo 4 lệnh và 4 cổng

- Mỗi lệnh trong `docs/lenh-claude-code.md` có phạm vi chặng cố định. **Không làm sang việc của lệnh sau.** Hết phạm vi lệnh (hoặc tới điểm dừng cổng trong lệnh) → gửi `[HOÀN THÀNH]` và dừng chờ luồng 1 nghiệm thu.
- Mỗi module một phiên; cuối phiên ghi `docs/progress.md`. Lệnh tiếp tục: "Làm tiếp theo docs/progress.md".
- Sau mỗi module: `npm test`, chạy thử, commit, gửi `[MODULE XONG]` và **làm tiếp, không chờ**.
- Tự chốt chi tiết nhỏ, ghi `docs/decisions.md` (mã QĐ-20 trở đi: ngày, nội dung, lý do, ảnh hưởng).
- **Chỉ dừng và gửi `[XIN Ý KIẾN]` khi**: (a) phải đổi QĐ-01…19 hoặc hợp đồng API, lược đồ dữ liệu, danh sách mã lỗi; (b) cần tài khoản, máy thật, thao tác của người dùng; (c) thao tác không hoàn tác được ngoài kho mã; (d) phát sinh chi phí, gói có giấy phép ngoài MIT/Apache-2.0/BSD, vướng pháp lý; (e) thiếu cả một hạng mục thiết kế lớn; (f) bộ đối chứng và bản JavaScript khác nhau mà chứng minh được bản Python sai.

## 8. Sửa lỗi

Theo `docs/so-loi.md`: mã `L-xxx`; tái hiện bằng dữ liệu giả; sửa ở tầng thấp nhất có lỗi; ca hồi quy đặt trong `kiem-thu/don-vi/`, `hop-dong/`, `tich-hop/` hoặc `trinh-duyet/`, tên bắt đầu `[L-xxx]`, phải thất bại trước khi sửa.

## 9. An toàn dữ liệu

Chỉ dùng dữ liệu giả trong `kiem-thu/`. Không đưa văn bản thật, văn bản mật, dữ liệu cá nhân thật vào kho. Không ghi nội dung văn bản hay gói lệnh vào nhật ký.

## 10. Mẫu báo cáo

```
[MODULE XONG] <module> — commit <mã>
- Đã làm (1–2 dòng):
- npm test / chạy thử: đạt hay không
- Quyết định tự chọn (QĐ-xx, nếu có):
- Tiếp theo: <module>
→ Làm tiếp, không chờ.
```
```
[XIN Ý KIẾN] <chủ đề>
- Điều kiện dừng: (a)…(f) nào
- Hiện trạng / vấn đề:
- Đề xuất:
- Lý do:
- Ảnh hưởng (module, tệp, dữ liệu, API, mã lỗi):
- Phương án khác:
→ Chờ đồng ý trước khi làm.
```
```
[HOÀN THÀNH] Lệnh <n> – chặng <…> – chờ cổng G<n>
- Module và commit
- Gói phụ thuộc: tên, phiên bản, giấy phép; gói mới; kết quả npm audit
- Tiêu chí chấp nhận của cổng: từng AC đạt/không, ca chưa tự động hoá được và cách kiểm tay
- Quyết định tự chọn (QĐ-20 trở đi)
- Giới hạn còn lại; đề xuất
- Việc người dùng tự kiểm tra (theo docs/acceptance-criteria.md, theo thứ tự)
→ Dừng, chờ luồng 1 nghiệm thu cổng.
```
