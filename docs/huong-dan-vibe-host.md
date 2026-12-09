# Hướng dẫn: đưa bản chính thức lên Vibe Host, tên miền trolyvanban.id.vn

Dành cho người dùng, làm tay. Cập nhật 09/12/2026 (QĐ-30, QĐ-32). Vibe Host gắn được header CSP, và anh đã từng trỏ tên miền cho dự án khác trên Vibe Host. Vì vậy hướng dẫn này chỉ nêu **tệp nào, giá trị nào**.

## 1. Tạo tệp .zip (PowerShell, thư mục kho `web-tham-dinh`)

```powershell
git pull
```

```powershell
npm run dong-goi
```

Kết quả: `phat-hanh\trolyvanban-doc-lap.zip` (≈450 KB). Tệp này là trang tĩnh, `index.html` nằm ở gốc. Không tự nén lại bằng chuột phải.

## 2. Triển khai

Trong Vibe Host, chọn **Triển khai website** → **Tải file** → `trolyvanban-doc-lap.zip`. Kiểu website là trang tĩnh, biến môi trường để trống.

## 3. Header bảo mật – dán vào phần cấu hình header của Vibe Host

| Header | Giá trị |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `no-referrer` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` |
| `X-Frame-Options` | `DENY` |

Áp cho mọi đường dẫn (`/*`). Gói cũng kèm sẵn các tệp `_headers`, `.htaccess`, `web.config` có đúng những header này. Nếu Vibe Host đọc được một trong ba tệp đó thì không cần dán tay.

## 4. Tên miền

Gắn `trolyvanban.id.vn` (và `www`) vào website vừa triển khai, theo cách anh đã làm ở dự án trước. Chỉ thêm hoặc sửa bản ghi `@` và `www`, không đụng bản ghi MX, TXT.

## 5. Kiểm tra sau khi đưa lên (theo `docs/kiem-tra-truoc-phat-hanh.md`)

1. Mở `https://trolyvanban.id.vn`: thanh địa chỉ có ổ khoá. Trang hiện dòng "Thả dự thảo vào, nhận lại bản sửa và phiếu trình".
2. Nhấn F12, chọn tab **Network**, tải lại trang. Bấm dòng đầu tiên: phần **Response Headers** phải có `content-security-policy` đúng giá trị ở mục 3, đủ `frame-ancestors 'none'`.
3. Bấm lần lượt **Thử với văn bản mẫu** → **Bắt đầu rà soát** → **Xem kết quả** → **Tải về** → **Tải bản sửa**, rồi mở tệp bằng Word. Các chỗ sửa phải có theo dõi thay đổi và tô vàng.
4. Trong tab Network, mọi dòng phải thuộc `trolyvanban.id.vn`. Thấy tên miền khác là lỗi, chụp lại gửi về.

## Cập nhật phiên bản mới, quay về bản cũ

- **Bản mới:** làm lại mục 1, rồi triển khai lại website bằng tệp .zip mới. Tên miền và header giữ nguyên.
- **Quay về bản cũ:** xem mã commit trong `phien-ban.json` của bản cũ, rồi chạy `git checkout <mã>` và `npm run dong-goi`. Đưa tệp lên xong thì chạy `git switch giai-doan-2`.

## Dữ liệu

Văn bản được xử lý ngay trong trình duyệt của người dùng, không gửi lên máy chủ Vibe Host. Máy chủ chỉ phát tệp tĩnh.
