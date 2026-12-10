# Hướng dẫn: đưa bản chính thức lên Vibe Host, tên miền trolyvanban.id.vn

Dành cho người dùng, làm tay. Cập nhật 10/12/2026 (QĐ-30, QĐ-32): bổ sung từng bước trỏ tên miền mới. Thứ tự: mục 1 → 2 → 3 → 4 → 5.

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

## 4. Tên miền mới `trolyvanban.id.vn`

Giá trị bản ghi (địa chỉ IP, đích CNAME) **lấy đúng từ màn hình Vibe Host**, không chép từ dự án cũ hay trang hướng dẫn khác, vì mỗi dịch vụ, mỗi thời điểm có thể khác nhau.

1. **Vibe Host → website vừa triển khai → Tên miền → Thêm tên miền**: nhập `trolyvanban.id.vn`, rồi thêm tiếp `www.trolyvanban.id.vn`. Vibe Host hiện bảng bản ghi cần tạo; chụp lại hoặc để mở tab đó.
2. **Trang quản lý tên miền** (nơi mua `trolyvanban.id.vn`, ví dụ Mắt Bão) → **Quản lý DNS** của tên miền:

   | Tên (Host) | Loại | Giá trị | TTL |
   |---|---|---|---|
   | `@` | A (hoặc loại Vibe Host chỉ định) | IP Vibe Host đưa ở bước 1 | mặc định / 3600 |
   | `www` | CNAME | đích Vibe Host đưa ở bước 1 | mặc định / 3600 |

   - Xoá bản ghi `@` và `www` cũ do nhà đăng ký tạo sẵn (trang đỗ, chuyển hướng) nếu có, để không trùng.
   - `@` không đặt được CNAME; nếu Vibe Host chỉ đưa CNAME thì hỏi hỗ trợ Mắt Bão giá trị A cho tên miền gốc.
   - Không đụng bản ghi MX, TXT, NS.
   - Nếu tên miền không dùng máy chủ tên (nameserver) của nhà đăng ký mà của dịch vụ khác, sửa bản ghi ở dịch vụ đó.
3. Chờ DNS cập nhật: thường vài phút tới 1 giờ, tối đa 24–48 giờ. Kiểm bằng PowerShell:

   ```powershell
   Resolve-DnsName trolyvanban.id.vn -Type A
   ```

   Kết quả phải ra đúng IP ở bước 1.
4. Quay lại Vibe Host → **Xác minh** tên miền → **bật SSL** (chứng chỉ miễn phí, thường Let's Encrypt) và **bật chuyển HTTP → HTTPS**. Chọn `trolyvanban.id.vn` làm tên miền chính; `www` chuyển về đó.
5. Header ở mục 3 áp theo website nên giữ nguyên khi thêm tên miền; vẫn kiểm lại theo mục 5.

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
