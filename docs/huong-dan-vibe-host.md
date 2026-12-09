# Hướng dẫn: đưa trang thử S1 lên Vibe Host và trỏ tên miền trolyvanban.id.vn

Dành cho người dùng, làm tay. Viết ngày 09/12/2026, dựa trên tài liệu công khai của Mắt Bão: [hướng dẫn Vibe Host v2](https://wiki.matbao.net/huong-dan-su-dung-trien-khai-website-nhanh-de-dang-nen-tang-deploy-website-tu-dong-tren-nen-tang-vibe-host-v2/), [trang sản phẩm Vibe Host](https://www.matbao.net/hosting/vibe-hosting). Claude Code không đăng nhập được tài khoản Mắt Bão nên **tên nút, tên menu có thể lệch đôi chút** so với màn hình thật. Gặp chỗ không khớp, chụp màn hình gửi lại để sửa hướng dẫn.

## Điều cần biết trước

- **Vibe Host không phải hosting kiểu cũ** (cPanel, Plesk). Anh/chị tải lên **một tệp .zip**, Vibe Host tự giải nén, tự nhận loại trang, chạy trong một "hộp" riêng và cho ngay một **địa chỉ tạm** dạng `https://<tên-bạn-đặt>.<miền của Vibe Host>`. Không cần FTP, không có thư mục `public_html`.
- Tài liệu Mắt Bão **không nói** Vibe Host có cho đặt header bảo mật (CSP) cho trang tĩnh hay không. Vì vậy có **hai tệp .zip** để thử:

| Tệp | Là gì | Header CSP |
|---|---|---|
| `s1-tinh.zip` | Trang thuần tĩnh (chỉ HTML, JS, CSS, phông) | Không chắc có; trang vẫn có CSP trong thẻ meta |
| `s1-node.zip` | Cùng trang đó + một máy chủ Node nhỏ (`may-chu.js`) tự gắn header CSP | Có (đã thử trên máy: trả đúng header) |

  Gói Starter chạy được 2 website cùng lúc, đủ để đưa cả hai lên.
- **Thứ tự khuyên làm**: (1) đưa trang lên, thử bằng địa chỉ tạm; (2) xong mới trỏ tên miền. Phép thử S1 làm được ngay trên địa chỉ tạm, không cần chờ tên miền.
- **Tên miền dùng cho phép thử**: một **tên miền con** `thu-s1.trolyvanban.id.vn`. Để trống tên miền chính `trolyvanban.id.vn` cho bản chính thức sau này (Lệnh 4).
- Chỉ dữ liệu giả, không có văn bản thật trong các tệp này.

---

## Phần A. Tạo hai tệp .zip (trên máy test)

| Bước | Làm ở đâu | Làm gì | Kết quả đúng | Khác thì làm gì |
|---|---|---|---|---|
| A1 | PowerShell, thư mục kho `web-tham-dinh` | Gõ `git pull` rồi Enter | Báo "Already up to date" hoặc danh sách tệp mới | Lỗi: chép nguyên thông báo gửi lại |
| A2 | Như trên | Gõ `node thu-nghiem/dong-goi-thu-nghiem.js` rồi Enter | Hai dòng: "Đã đóng gói trang thử vào …" và "Tệp nén cho Vibe Host: …\phat-hanh\thu-nghiem\vibe-host" | Lỗi: chép nguyên thông báo gửi lại |
| A3 | File Explorer | Mở thư mục `C:\Users\User\DuAn\web-tham-dinh\phat-hanh\thu-nghiem\vibe-host` | Có `s1-tinh.zip` và `s1-node.zip` (mỗi tệp khoảng 170 KB) | – |

Không tự nén lại thư mục bằng chuột phải: tệp .zip tạo ở A2 để sẵn `index.html` ở gốc, đúng như Vibe Host cần.

---

## Phần B. Đưa trang lên Vibe Host

| Bước | Làm ở đâu | Làm gì | Kết quả đúng | Khác thì làm gì |
|---|---|---|---|---|
| B1 | Chrome | Vào trang quản lý dịch vụ Mắt Bão (`https://id.matbao.net`), đăng nhập; trong danh sách dịch vụ chọn **Vibe Host** → nút vào trang quản trị (hoặc đăng nhập Vibe Host trực tiếp bằng tài khoản Mắt Bão / SSO) | Thấy menu bên trái: **Trang chủ, Triển khai website, Triển khai từ mẫu, Tạo database, Sao lưu, Kết nối AI Agent** | Không tìm thấy lối vào: mở email kích hoạt dịch vụ Vibe Host của Mắt Bão, bấm đường dẫn trong đó |
| B2 | Vibe Host | Bấm **Triển khai website** → chọn nguồn **Tải file** → chọn `s1-node.zip` (ở thư mục A3) | Tệp được nhận (giới hạn 50 MB, tệp này ~170 KB) | – |
| B3 | Vibe Host, bước **Cấu hình** | **Tên website**: `thu-s1-node`. **Subdomain**: `thu-s1-node-<chữ tuỳ ý>` (3–63 ký tự, chỉ chữ thường, số, gạch ngang). **Tài nguyên**: để **Starter (AI đề xuất)**. **Biến môi trường**: để trống | – | Subdomain báo đã có người dùng: thêm vài chữ số vào cuối |
| B4 | Vibe Host | Bấm nút triển khai, chờ thanh tiến trình chạy xong (thường 1–3 phút) | Báo thành công và hiện **địa chỉ tạm** `https://…` | Báo lỗi: chụp màn hình phần nhật ký (log) gửi lại. Nếu có ô hỏi **cổng (port)**: nhập `3000`; ô **lệnh chạy (start command)**: `npm start` |
| B5 | Chrome | Bấm địa chỉ tạm | Trang "Phép thử S1" hiện, bảng 2 sau 5 giây ghi "Xong: 11/11 đường bị chặn" | Trang lỗi 502/503: đợi 1 phút rồi tải lại; vẫn lỗi thì chụp màn hình gửi lại |
| B6 | Vibe Host | Lặp lại B2–B5 với `s1-tinh.zip`, Tên website `thu-s1-tinh` | Như trên | Vibe Host không nhận ra loại trang (vì không có `package.json`): ghi "tĩnh: không triển khai được", bỏ qua |
| B7 | Giấy/sổ | Ghi lại hai địa chỉ tạm | – | – |

Làm tiếp ngay **S1** trong `docs/phieu-thu-nghiem-1a.md` bằng hai địa chỉ tạm này (không cần chờ phần C).

---

## Phần C. Trỏ tên miền con thu-s1.trolyvanban.id.vn

Ý tưởng: ở Vibe Host khai báo tên miền con; ở trang quản lý tên miền Mắt Bão thêm **một bản ghi CNAME** trỏ tên miền con đó về địa chỉ tạm của Vibe Host. Gắn vào website nào có **header CSP** ở phép thử S1 (dự kiến `thu-s1-node`).

| Bước | Làm ở đâu | Làm gì | Kết quả đúng | Khác thì làm gì |
|---|---|---|---|---|
| C1 | Vibe Host → danh sách website → bấm `thu-s1-node` | Vào **Cấu hình** → mục **Tên miền** (có nơi ghi tab **Domains**) → nhập `thu-s1.trolyvanban.id.vn` → lưu | Vibe Host hiện hướng dẫn bản ghi DNS cần tạo (loại bản ghi, tên, giá trị) | Vibe Host ghi giá trị khác bảng ở C3: **làm theo Vibe Host**, ghi lại để báo |
| C2 | Tab mới, `https://id.matbao.net` | Đăng nhập → **Tên miền** → bấm `trolyvanban.id.vn` → **Quản lý DNS** (hoặc "Cấu hình DNS", "Bản ghi DNS") | Thấy bảng các bản ghi đang có của tên miền | Mắt Bão có 2 kiểu giao diện DNS; tên nút có thể khác. Không thấy mục DNS: kiểm tra mục **Nameserver/DNS server** – nếu không phải máy chủ tên của Mắt Bão thì bản ghi phải tạo ở nơi đang giữ DNS, gửi lại ảnh chụp |
| C3 | Trang Quản lý DNS | Bấm **Thêm bản ghi** và điền: **Loại** `CNAME` · **Tên/Host** `thu-s1` (chỉ phần này, không gõ cả tên miền) · **Giá trị/Trỏ tới** địa chỉ tạm của `thu-s1-node` **bỏ `https://` và dấu `/` cuối** (ví dụ `thu-s1-node-abc.<miền Vibe Host>`) · **TTL** để mặc định → Lưu | Bản ghi mới nằm trong danh sách | Báo trùng tên: đã có bản ghi `thu-s1` cũ → sửa bản ghi đó thay vì thêm. **Không xoá hay sửa** các bản ghi khác (MX, TXT của email…) |
| C4 | Chờ | Đợi 15–30 phút (có khi tới vài giờ) | – | – |
| C5 | Vibe Host, mục **Tên miền** | Bấm **Kiểm tra kết nối DNS** | Báo kết nối thành công; Vibe Host tự cấp chứng chỉ **SSL (Let's Encrypt)** miễn phí | Chưa nhận: đợi thêm 30 phút rồi bấm lại; quá 24 giờ thì chụp màn hình C3 và C5 gửi lại |
| C6 | Chrome | Mở `https://thu-s1.trolyvanban.id.vn` | Trang "Phép thử S1" hiện, có ổ khoá ở thanh địa chỉ | Báo "Không bảo mật"/lỗi chứng chỉ: đợi thêm 15 phút (SSL đang được cấp) |
| C7 | Phiếu thử | Làm lại S1 bước kiểm trên Chrome, Edge với địa chỉ `https://thu-s1.trolyvanban.id.vn`, ghi dòng "Tên miền riêng" | – | – |

### Tham khảo: trỏ tên miền chính (chưa làm bây giờ)

Bản chính thức (Lệnh 4) sẽ dùng `trolyvanban.id.vn`. Theo hướng dẫn Vibe Host: bản ghi **A**, Tên `@`, Giá trị = **địa chỉ IP Vibe Host hiện ở mục Tên miền**; thêm bản ghi **CNAME**, Tên `www`, Giá trị = địa chỉ tạm của website. Chỉ làm khi luồng 1 đã chốt nơi đặt bản chính.

---

## Dọn sau khi thử

Sau khi luồng 1 nghiệm thu G1: trong Vibe Host có thể **Xóa website** `thu-s1-tinh`, `thu-s1-node` để giải phóng chỗ, và xoá bản ghi CNAME `thu-s1` ở trang Quản lý DNS.
