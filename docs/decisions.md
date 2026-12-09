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
| QĐ-20 | 09/12/2026 | JSZip **3.10.2** (thiết kế ghi 3.10.1). Nguồn: `npm pack jszip@3.10.2` → `dist/jszip.min.js`, `LICENSE.markdown`; giấy phép kép MIT hoặc GPL-3.0, **dùng theo MIT** (QĐ-05). Đặt tại `thu-vien-ngoai/jszip/` kèm `SHA256SUMS` | 3.10.2 (09/09/2026) chỉ sửa lỗi, không đổi API: nhận diện kiểu nhị phân giữa các realm (`getTypeOf`), bổ sung kiểu `JSZip.defaults`, sửa Blob trên Node 18+ – có lợi cho chạy cùng bộ mã trong Node và trình duyệt | `thu-vien-ngoai/jszip/`; `cong/TrinhZip` (Lệnh 2) |
| QĐ-21 | 09/12/2026 | Phông: `@fontsource/be-vietnam-pro` **5.3.1** (OFL-1.1) và `@fontsource/tinos` **5.3.1** (gói ghi **OFL-1.1**, "Copyright 2026 The Tinos Project Authors"; QĐ-13 ghi Apache 2.0), lấy bằng `npm pack`. Mỗi độ đậm hai tệp theo bộ ký tự: `BeVietnamPro-{400,600,700}-{latin,vietnamese}.woff2`, `Tinos-{400,700}-{latin,vietnamese}.woff2`; thêm `phong-chu.css` khai báo `@font-face` có `unicode-range` (sao từ CSS của gói). `OFL.txt` = giấy phép Be Vietnam Pro; `LICENSE.txt` = giấy phép trong gói Tinos (nguyên văn OFL 1.1) | Fontsource tách mỗi độ đậm thành từng bộ ký tự; gộp latin + vietnamese thành một tệp cần công cụ sửa phông ngoài phạm vi. Giấy phép Tinos lấy theo tệp thật trong gói; OFL 1.1 cho phép đóng gói kèm trang | `thu-vien-ngoai/phong-chu/`; tên tệp khác cây 8.3 (`BeVietnamPro-400.woff2` → hai tệp/độ đậm); giao diện nạp `phong-chu.css` |
| QĐ-22 | 09/12/2026 | Quy tắc của `cong-cu/KiemTraTenGoi.js`: (1) bảng nhập được phép – `giao-dien` → `giao-dien, dich-vu, loi`; `dich-vu` → `dich-vu, nghiep-vu, van-ban, loi, cong, tro-ly`; `nghiep-vu` → `nghiep-vu, van-ban, loi, cong` (**không** `tro-ly`); `van-ban` → `van-ban, loi, cong`; `loi` → `loi`; `cong` → `cong, loi`; `tro-ly` → `tro-ly, cong, loi`; `du-lieu/`, `hop-dong/`, `loi-nhac/` mọi tầng nhập được; `thu-vien-ngoai/` chỉ `cong/`; gói, `node:` chỉ `cong/`, `tro-ly/`; (2) `loi/UngDung.js` là gốc ghép thành phần, được nhập mọi tầng; (3) hàm mũi tên/biểu thức hàm gán cho biến phải PascalCase như hàm; thuộc tính `get`/`set` được PascalCase hoặc camelCase; khoá đối tượng literal được camelCase, PascalCase (tên phần việc như `LamSach`), CHU_HOA (mã lỗi) hoặc tên trường giai đoạn 1; tên trường giai đoạn 1 = mọi khoá trong JSON của `tham-chieu/skill-giai-doan-1/` và `kiem-thu/doi-chung/`; (4) `cong-cu/`, `kiem-thu/gia/` chỉ kiểm tên gọi; bỏ qua `*.test.js`, `*.spec.js`, `thu-nghiem/` (không phát hành) | Thiết kế 5.1 ghi Giao diện "chỉ gọi tầng 4" và Nghiệp vụ "không gọi AI"; `UngDung` "ghép thành phần, điều hướng" nên buộc phải nhập mọi tầng | `cong-cu/KiemTraTenGoi.js`; mọi module từ Lệnh 2 |
| QĐ-23 | 09/12/2026 | `cong-cu/KiemTraHopDong.js` chấp nhận thêm từ khoá chú giải không ảnh hưởng kiểm tra: `$schema`, `$id`, `$comment`, `title`, `description`, `$defs` (nơi đặt định nghĩa cho `$ref` nội bộ); `items`, `additionalProperties` chỉ nhận một lược đồ; `pattern` phải biên dịch được với cờ `u` | `$ref` nội bộ cần chỗ đặt định nghĩa; chú giải giúp đọc lược đồ | `cong-cu/KiemTraHopDong.js`; `hop-dong/v1/` (Lệnh 2) |
| QĐ-24 | 09/12/2026 | Gói dev khoá chính xác: `@xmldom/xmldom` 0.9.12 (MIT), `@playwright/test` 1.65.2 (Apache-2.0); `engines.node` ≥ 22; CI dùng Node `lts/*`, chạy `npm ci`, `npm audit --audit-level=high`, `npm test`. `npm test` = `node --test "kiem-thu/**/*.test.js"` + `KiemTraTenGoi` + `KiemTraHopDong`; tệp Playwright đặt tên `*.spec.js` để `node --test` không chạy | Bản ổn định mới nhất trên npm ngày 09/12/2026; `node --test` với mẫu glob cần Node ≥ 22 | `package.json`, `.github/workflows/kiem-thu.yml` |
| QĐ-25 | 09/12/2026 | Trang thử chặng 1A: mã nguồn ở `thu-nghiem/s1-csp`, `s2-cau-noi`, `s3-claude-ai`; `node thu-nghiem/dong-goi-thu-nghiem.js` chép kèm phông, JSZip, dữ liệu giả vào `phat-hanh/thu-nghiem/<trang>/` (không commit) để kéo thả lên Netlify, Mắt Bão hoặc đăng artifact; `thu-nghiem/may-chu-tinh.js` (node:http, chỉ nghe 127.0.0.1) áp `_headers` kiểu Netlify của từng trang. S1 thêm `.htaccess` cùng CSP cho trường hợp Mắt Bão dùng Apache. Playwright chạy bằng Chrome, Edge đã cài (kênh `chrome`, `msedge`; chọn một bằng biến `KENH_TRINH_DUYET`), không tải trình duyệt riêng; CI không chạy Playwright | Trang thử tự đủ để đặt lên nơi thật mà không nhân bản tệp nhị phân trong kho; kiểm thử trình duyệt dùng đúng trình duyệt của máy tham chiếu | `thu-nghiem/`, `playwright.config.js`, `kiem-thu/trinh-duyet/` |
| QĐ-26 | 09/12/2026 | Đo S1 "0 yêu cầu ra ngoài" = 0 yêu cầu tới được tầng mạng (đi qua bộ chặn route của Playwright); sự kiện `request` của Chromium vẫn phát cho yêu cầu đã bị CSP chặn trong trang (lý do `csp`) nên không dùng để đếm. Có ca đối chứng tắt CSP (`bypassCSP`) chứng minh phép đo thấy đủ 11 đường. Mọi yêu cầu ra ngoài trong kiểm thử đều bị huỷ, đích là tên miền dành riêng `*.may-chu-ngoai.example` | Tránh báo sai và tránh dữ liệu (dù giả) rời máy khi chạy kiểm thử | `kiem-thu/trinh-duyet/s1.spec.js`; dùng lại cho AC-12 (Lệnh 3) |
| QĐ-27 | 09/12/2026 | Định dạng gói v0 (bản nháp, chốt ở G1): dòng đầu `[GÓI G-XXXXXXXX · phần n/N]` → quy tắc chung → các việc → khối dữ liệu giữa hai dòng mốc, mỗi đoạn `[n] chữ`, xuống dòng trong đoạn thay bằng `↵`, đoạn rỗng bỏ qua; sau các đoạn là các mục phụ `# MÁY ĐÃ SỬA`, `# PHÁT HIỆN MÁY CHƯA CHẮC CHẮN`, `# VĂN BẢN VIỆN DẪN MÁY TRÍCH` (vẫn trong khối dữ liệu) → mẫu câu trả lời chỉ có khoá của các phần việc trong gói. Gói không mang mã băm đoạn (máy giữ). Danh sách nguồn hợp lệ trong gói chỉ gồm 7 nguồn có tên miền trong `nguon_tra_cuu` (nguồn 8, 9 không có tên miền nên không kiểm được). Gói chuẩn ca-01, 4 phần việc: 9.973 ký tự | Đủ để thử S2; kết quả thử quyết định giữ hay sửa | `thu-nghiem/s2-cau-noi/`; `loi-nhac/` và `TrinhDungLoiNhac` (Lệnh 3) |
| QĐ-28 | 09/12/2026 | Trang thử S1 đặt CSP cho hosting Mắt Bão bằng cả hai tệp: `.htaccess` (Linux: Apache, LiteSpeed; thêm kiểu tệp `.woff2`, `.js`) và `web.config` (Windows: IIS; thêm kiểu tệp `.woff2`), cùng nội dung CSP với `_headers`; thẻ meta vẫn là lớp dự phòng. `_headers` chỉ còn dùng cho máy chủ cục bộ. Không đổi QĐ-08 – việc bỏ Netlify do luồng 1 quyết định ở G1 | Người dùng không dùng Netlify, chỉ có hosting Mắt Bão (chưa rõ Linux hay Windows) | `thu-nghiem/s1-csp/`, `docs/phieu-thu-nghiem-1a.md`; bản chính (Lệnh 4) có thể cần `.htaccess`/`web.config` thay `netlify.toml` |
