# Phiếu thử nghiệm chặng 1A (S1, S2, S3) – người dùng làm tay

Căn cứ: thiết kế mục 11.2; `docs/lenh-claude-code.md` Lệnh 1. Kết quả phiếu này để luồng 1 chốt QĐ ở cổng G1: CSP cuối cùng và cách đặt CSP trên Mắt Bão (QĐ-08 chọn Netlify làm mặc định – người dùng không dùng Netlify), `GIOI_HAN_KY_TU_GOI` và định dạng gói v0, mức khả năng bản claude.ai cho từng kiểu người mở, kích thước tối đa một tài liệu `db`.

Mọi trang thử chỉ chứa **dữ liệu giả** (dự thảo ca-01 của bộ đối chứng). Không đưa văn bản thật vào các trang này.

Phần Claude Code đã tự chạy (Playwright, máy chủ cục bộ, Chrome và Edge): S1 đạt 6/6 ca, S2 12/12 ca, S3 4/4 ca (S3 chỉ kiểm logic bằng `claude.use` giả lập). Phiếu này là phần **chỉ người dùng làm được**: đặt trang lên hosting Mắt Bão; dán gói vào ChatGPT, Gemini, Claude thật; mở artifact bằng 4 kiểu tài khoản.

---

## 0. Chuẩn bị (một lần, trên máy test Windows 11)

| Bước | Làm ở đâu | Làm gì | Kết quả đúng | Khác thì làm gì |
|---|---|---|---|---|
| 0.1 | PowerShell, thư mục kho `web-tham-dinh` | `git pull` rồi `npm ci` | Không báo lỗi; có thư mục `node_modules` | Báo lỗi mạng: thử lại; lỗi khác: chép nguyên thông báo gửi luồng 1 |
| 0.2 | Như trên | `node thu-nghiem/dong-goi-thu-nghiem.js` | Dòng "Đã đóng gói trang thử vào …\phat-hanh\thu-nghiem"; trong đó có 3 thư mục `s1-csp`, `s2-cau-noi`, `s3-claude-ai` | Không thấy thư mục: chạy lại lệnh, chép thông báo lỗi gửi luồng 1 |
| 0.3 | Như trên (để cửa sổ này mở suốt phần S2) | `node thu-nghiem/may-chu-tinh.js` | Dòng "Máy chủ tĩnh: http://127.0.0.1:4173/ …" | Báo cổng đang bận: tắt cửa sổ PowerShell cũ đang chạy máy chủ rồi chạy lại |

---

## S1 – CSP chặn gửi ra ngoài trên hosting Mắt Bão

Nơi đặt trang: **hosting Mắt Bão** (người dùng không dùng Netlify). Trang: thư mục `phat-hanh/thu-nghiem/s1-csp/`. Thư mục có sẵn ba cách đặt CSP, máy chủ nào cũng dùng được:

| Tệp | Dùng cho | Ghi chú |
|---|---|---|
| `.htaccess` | Hosting **Linux** (cPanel hoặc DirectAdmin; máy chủ Apache hoặc LiteSpeed) | Đặt header CSP; tệp ẩn, phải bật "hiện tệp ẩn" khi tải lên |
| `web.config` | Hosting **Windows** (Plesk; máy chủ IIS) | Đặt header CSP và khai báo kiểu tệp `.woff2` |
| Thẻ meta trong `index.html` | Mọi máy chủ | Dự phòng: vẫn chặn đủ 11 đường, chỉ thiếu `frame-ancestors` (chống nhúng trang vào khung) |

Tệp `_headers` chỉ dùng cho máy chủ cục bộ của Claude Code; để lại hay xoá trên Mắt Bão đều không ảnh hưởng.

### S1-a. Đưa trang lên Mắt Bão

| Bước | Làm ở đâu | Làm gì | Kết quả đúng | Khác thì làm gì |
|---|---|---|---|---|
| 1 | Trang quản trị hosting Mắt Bão | Xem gói hosting là Linux hay Windows (trang quản trị là cPanel/DirectAdmin → Linux; Plesk → Windows); ghi vào bảng kết quả | – | Không rõ: hỏi tổng đài Mắt Bão hoặc ghi "không rõ" và vẫn làm tiếp |
| 2 | Quản lý tệp (File Manager) hoặc FTP | Trong thư mục web gốc (`public_html` với Linux; `httpdocs` hoặc `wwwroot` với Windows) tạo thư mục `thu-s1`; tải lên **toàn bộ** nội dung `phat-hanh/thu-nghiem/s1-csp/`, gồm cả thư mục con `thu-vien-ngoai` và tệp ẩn `.htaccess` (bật "Show Hidden Files"/"Hiện tệp ẩn") | Trong `thu-s1` có `index.html`, `.htaccess`, `web.config`, 4 tệp `.js`/`.css`, thư mục `thu-vien-ngoai` | Quản lý tệp không cho tải thư mục: nén `s1-csp` thành `.zip`, tải lên rồi dùng chức năng "Giải nén" (Extract) |
| 3 | Chrome | Mở `https://<tên miền của anh/chị>/thu-s1/` (phải là **https**) | Trang "Phép thử S1" hiện; chữ dùng phông Be Vietnam Pro | Lỗi 500: xoá `.htaccess` (Linux) hoặc `web.config` (Windows), tải lại, ghi "máy chủ không nhận tệp cấu hình" rồi làm tiếp (chỉ còn thẻ meta). Chỉ mở được `http://`: ghi lại – Clipboard cần https |

### S1-b. Kiểm trên Chrome rồi Edge

| Bước | Làm ở đâu | Làm gì | Kết quả đúng | Khác thì làm gì |
|---|---|---|---|---|
| 1 | Chrome, trang S1 | Bấm **F12** → thẻ **Network** → bấm **Ctrl+R** để tải lại | Danh sách yêu cầu hiện trong thẻ Network | – |
| 2 | DevTools → Network | Bấm dòng đầu tiên (`thu-s1/` hoặc `index.html`) → mục **Response Headers** | Có dòng `content-security-policy` bắt đầu bằng `default-src 'self'` và có `frame-ancestors 'none'` | Không có dòng đó: ghi "Header: không" (thẻ meta vẫn bảo vệ, nhưng phải báo) |
| 3 | DevTools → Network | Bấm dòng của một tệp `.woff2` → Response Headers → dòng `content-type` | `font/woff2` (hoặc `application/font-woff2`) | Khác hoặc tệp phông báo lỗi 404/415: ghi lại |
| 4 | Trang S1 | Bấm **Thử ghi Clipboard**, rồi **Thử tải một tệp** | Bảng 1: cả 5 dòng "Chạy được"; trình duyệt tải về `phep-thu-s1.txt` | Dòng nào "KHÔNG chạy": ghi lại chữ ở cột Chi tiết |
| 5 | Trang S1, bảng 2 | Đợi 5 giây | Dòng "Xong: 11/11 đường bị chặn"; cả 11 dòng "Bị chặn" | Dòng nào "KHÔNG thấy báo chặn": ghi tên đường gửi – lỗi nghiêm trọng, gửi ngay luồng 1 |
| 6 | DevTools → Network | Bấm vào ô lọc (Filter), gõ `may-chu-ngoai` | Các dòng (nếu có) đều có trạng thái **(blocked:csp)**; không dòng nào có trạng thái số (200, 404…) | Có dòng trạng thái số hoặc "(failed)" không ghi csp: chụp màn hình gửi luồng 1 |
| 7 | Microsoft Edge | Làm lại bước 1–6 trên Edge | Như trên | Như trên |
| 8 | Trang quản trị Mắt Bão (không bắt buộc) | Sau khi ghi xong kết quả, có thể xoá thư mục `thu-s1` | – | – |

### Bảng ghi kết quả S1

Loại hosting Mắt Bão (Linux/Windows; trang quản trị cPanel/DirectAdmin/Plesk): ……… · Địa chỉ đã thử chạy https: có / không · Phải xoá tệp cấu hình: không / `.htaccess` / `web.config`

| Nơi đặt | Trình duyệt | Header CSP có? (có/không) | Đường gửi bị chặn (x/11) | Yêu cầu ra tên miền khác không bị chặn (số dòng) | ES module | Phông (`content-type`) | IndexedDB | Clipboard | Tải Blob | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| Mắt Bão | Chrome | | | | | | | | | |
| Mắt Bão | Edge | | | | | | | | | |
| Cục bộ (Claude Code, tự động) | Chrome | có | 11/11 | 0 | chạy | chạy | chạy | chạy | chạy | Playwright 09/12/2026; chỉ meta: 11/11 |
| Cục bộ (Claude Code, tự động) | Edge | có | 11/11 | 0 | chạy | chạy | chạy | chạy | chạy | như trên |

---

## S2 – Cầu nối sao chép – dán với ChatGPT, Gemini, Claude

Trang: `http://127.0.0.1:4173/s2-cau-noi/` (máy chủ ở bước 0.3 phải đang chạy). Gói chuẩn ca-01 có 4 phần việc, khoảng **9.973 ký tự**.

Nhắc: chỉ dán gói dữ liệu giả này. Dùng tài khoản cá nhân của anh/chị trên từng AI.

### S2-a. Ba lần thử với mỗi AI

Ba lần cho mỗi AI: **Lần 1** – cuộc trò chuyện thường; **Lần 2** – cuộc trò chuyện tạm thời (ChatGPT: "Temporary chat"; Gemini: trò chuyện tạm thời hoặc tắt "Hoạt động trong các ứng dụng Gemini"; Claude: trò chuyện ẩn danh "Incognito"); **Lần 3** – trò chuyện tạm thời, bấm **Tạo gói mới** trước khi lấy gói.

| Bước | Làm ở đâu | Làm gì | Kết quả đúng | Khác thì làm gì |
|---|---|---|---|---|
| 1 | Trang S2, Bước 1 | Để "Chuẩn", đánh dấu đủ 4 phần việc; lần 1 dùng gói đang hiện, lần 3 bấm **Tạo gói mới**; bấm **Sao chép gói** | Dòng "Đã sao chép 9.9xx ký tự" | Báo không sao chép được: bấm vào ô gói, Ctrl+A, Ctrl+C |
| 2 | Trang AI (cuộc trò chuyện mới, đúng chế độ của lần thử) | Dán (Ctrl+V) vào ô chat, gửi | AI trả lời bằng một khối mã JSON. Gemini, Claude, ChatGPT có thể tra web lâu hơn 1 phút | AI hỏi lại hoặc từ chối: ghi nguyên văn câu đầu vào cột Ghi chú, sang lần sau |
| 3 | Trang AI | Bấm nút **sao chép câu trả lời** của AI (biểu tượng hai tờ giấy dưới câu trả lời). Không có nút: bôi đen toàn bộ câu trả lời rồi Ctrl+C | – | – |
| 4 | Trang S2, Bước 2 | Chọn đúng tên AI; dán vào ô; bấm **Kiểm câu trả lời** | Bước 3 hiện các dòng ✔; mục "Nguồn pháp lý AI dẫn" liệt kê link | Có dòng ✘: vẫn ghi kết quả; có thể bấm **Sao chép câu nhắc sửa**, dán cho AI trong cùng cuộc trò chuyện, dán câu trả lời mới vào trang và kiểm lại một lần – ghi "sửa được/không" |
| 5 | Trang S2, mục Nguồn | Bấm từng link "hợp lệ" (mở thẻ mới) | Trang văn bản pháp luật mở được và đúng văn bản AI nói | Không mở được, hoặc mở ra văn bản khác: ghi số link mở được / tổng số |
| 6 | Trang S2 | Bấm **Sao chép dòng tóm tắt**, dán vào cột "Dòng tóm tắt" của bảng dưới | – | – |

### Bảng ghi kết quả S2-a

| AI | Lần | Chế độ | Dòng tóm tắt (dán nguyên) | Link mở được / link hợp lệ | Neo đúng? (theo tóm tắt) | Câu nhắc sửa (nếu dùng): sửa được? | Ghi chú |
|---|---|---|---|---|---|---|---|
| ChatGPT | 1 | thường | | | | | |
| ChatGPT | 2 | tạm thời | | | | | |
| ChatGPT | 3 | tạm thời, gói mới | | | | | |
| Gemini | 1 | thường | | | | | |
| Gemini | 2 | tạm thời | | | | | |
| Gemini | 3 | tạm thời, gói mới | | | | | |
| Claude | 1 | thường | | | | | |
| Claude | 2 | tạm thời | | | | | |
| Claude | 3 | tạm thời, gói mới | | | | | |

### S2-b. Độ dài dán tối đa

| Bước | Làm ở đâu | Làm gì | Kết quả đúng | Khác thì làm gì |
|---|---|---|---|---|
| 1 | Trang S2 | Chọn "Khoảng 25.000 ký tự" → **Tạo gói mới** → **Sao chép gói** | Dòng thông tin ghi khoảng 25.000 ký tự | – |
| 2 | Trang AI (trò chuyện tạm thời) | Dán, gửi | AI nhận đủ (không báo quá dài, không cắt), trả lời đúng mã gói | AI báo quá dài, tự chuyển thành tệp đính kèm, hoặc bị cắt: ghi lại cách AI xử lý |
| 3 | Trang S2 | Dán câu trả lời, **Kiểm** | Mã gói đúng; neo đúng | Ghi dòng tóm tắt |
| 4 | – | Lặp lại với 50.000 rồi 100.000 ký tự; dừng ở mức đầu tiên AI không nhận | – | – |

| AI | 25.000 | 50.000 | 100.000 | Ghi chú (cách AI xử lý gói dài, thời gian trả lời) |
|---|---|---|---|---|
| ChatGPT | | | | |
| Gemini | | | | |
| Claude | | | | |

Ghi trong mỗi ô: "nhận – đúng mã gói – neo x/y" hoặc "không nhận: …".

---

## S3 – Khả năng bản claude.ai theo 4 kiểu người mở

Luồng 1 đăng thư mục `phat-hanh/thu-nghiem/s3-claude-ai/` làm artifact **bản thử** và khai báo khả năng theo `thu-nghiem/s3-claude-ai/KHA-NANG.md`, rồi gửi link cho anh/chị.

| Kiểu | Ai mở | Cần chuẩn bị |
|---|---|---|
| A | Chủ sở hữu (tài khoản đã đăng artifact) | – |
| B | Khách được mời đích danh, tài khoản claude.ai **ngoài** tổ chức của chủ sở hữu | Chủ sở hữu mời đích danh tài khoản đó |
| C | Người khác mở link công khai, đã đăng nhập claude.ai, không được mời | Chủ sở hữu bật chia sẻ link công khai |
| D | Người chưa đăng nhập claude.ai | Mở link công khai trong cửa sổ ẩn danh (Ctrl+Shift+N) |

| Bước | Làm ở đâu | Làm gì | Kết quả đúng | Khác thì làm gì |
|---|---|---|---|---|
| 1 | Chrome, đăng nhập đúng tài khoản của kiểu đang thử | Mở link artifact | Trang "Phép thử S3" hiện | Không mở được (đòi đăng nhập, báo không có quyền): ghi nguyên thông báo vào hàng của kiểu đó, cả 9 ô ghi "không mở được" |
| 2 | Trang S3 | Chọn kiểu người mở (A, B, C hoặc D) ở ô đầu trang; đợi **15 giây** | Hàng 1–3, 6, 7 có kết quả; hàng 4, 5 hiện "Có – chờ bấm nút" hoặc "Không có" | Hàng ghi "Chưa trả lời" sau 15 giây: đợi thêm tới 90 giây, ghi số giây hiện ở cột Chi tiết |
| 3 | Trang S3 | Bấm nút **4** (hỏi Claude) | Hàng 4 "Gọi được" kèm câu trả lời ngắn. Nền tảng có thể hỏi đồng ý: chọn Cho phép | Lỗi: ghi mã lỗi ở cột Chi tiết (vd `rate_limited`, `not_granted`) |
| 4 | Trang S3 | Bấm nút **5** (tải `dau-vao.docx`) | Nền tảng hỏi xác nhận lưu tệp → đồng ý → tệp về thư mục Tải về; hàng 5 "Tải được" | Không có downloads: trang thử tải bằng cách thường – ghi có tải về được không |
| 5 | Trang S3 | Ô **8**: chọn tệp `dau-vao.docx` vừa tải (hoặc `kiem-thu/doi-chung/ca-01-to-trinh/dau-vao.docx` trong kho); không có tệp thì bấm **8b** | Hàng 8 "Chạy được", "28 thẻ w:p" | Lỗi: ghi cột Chi tiết |
| 6 | Trang S3 | Bấm nút **Phụ: thử ghi Clipboard** | Hàng P "Chạy được" | Ghi lỗi |
| 7 | Trang S3 (chỉ khi hàng 3 "Ghi/đọc được") | Bấm nút **9**, đợi tới khi hàng 9 hết "Đang đo" (có thể 1 phút) | Hàng 9 ghi "≥ … KB" và lỗi đầu tiên ở mức nào | – |
| 8 | Trang S3 | Bấm **Sao chép dòng tóm tắt**, dán vào bảng dưới | – | – |

### Bảng ghi kết quả S3 (4 kiểu × 9 khả năng)

Ghi theo dòng tóm tắt (ví dụ `có`, `null`, `quá-10s`, `ghi-đọc-được`, `gọi-được-3.2s`, `lỗi:not_granted`, `200KB`).

| Khả năng | A – Chủ sở hữu | B – Khách mời đích danh | C – Link công khai, đã đăng nhập | D – Chưa đăng nhập |
|---|---|---|---|---|
| 1. `window.claude.use` có ngay | | | | |
| 2. `user` (id, chủ, khách) | | | | |
| 3. `db` ghi/đọc `data/users/<id>/` | | | | |
| 4. `sample` gọi Claude | | | | |
| 5. `downloads` tải tệp | | | | |
| 6. IndexedDB của trang | | | | |
| 7. Nhiều tệp ES module | | | | |
| 8. Ô chọn tệp + JSZip | | | | |
| 9. Kích thước tối đa tài liệu `db` | | | | |
| Phụ: Clipboard | | | | |
| Dòng tóm tắt (dán nguyên) | | | | |

---

## Gửi kết quả

Dán ba bảng S1, S2 (a và b), S3 đã điền vào cuộc trò chuyện luồng 1 trên claude.ai, kèm ảnh chụp màn hình các chỗ "Khác thì làm gì" đã gặp. Luồng 1 chốt QĐ-xx của cổng G1 và ghi vào `docs/decisions.md`, `docs/progress.md`.
