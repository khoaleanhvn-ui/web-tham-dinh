# Hướng dẫn: đưa bản chính thức lên Vibe Host, tên miền trolyvanban.id.vn

Dành cho người dùng, làm tay. Cập nhật 10/12/2026 (QĐ-30, QĐ-32, QĐ-36, QĐ-37): từng bước trỏ tên miền mới; Vibe Host không đặt được header. Thứ tự: mục 1 → 2 → 3 → 4 → 5.

## 1. Tạo tệp .zip (PowerShell, thư mục kho `web-tham-dinh`)

```powershell
git pull
```

```powershell
npm run dong-goi
```

Kết quả: `phat-hanh\trolyvanban-doc-lap.zip` (≈450 KB). Tệp này là trang tĩnh, `index.html` nằm ở gốc. Không tự nén lại bằng chuột phải.

## 2. Triển khai

- **Lần đầu:** Vibe Host → **Đưa website lên mạng** → **Tải tệp lên** `trolyvanban-doc-lap.zip` → Tên website `trolyvanban`, Địa chỉ `trolyvanban` (thành `trolyvanban.n1.tinhgon.xyz`) → gói **Starter** → **Đưa website lên mạng**.
- **Chuyển sang lấy từ GitHub (QĐ-37, làm một lần):** website `trolyvanban` → tab **Cấu hình** → **Nguồn triển khai** → **Đổi nguồn**:

  | Ô | Giá trị |
  |---|---|
  | Loại nguồn | **GitHub** (kết nối tài khoản GitHub, không cần mã truy cập). Nếu chọn **Git URL** thì phải tạo mã truy cập ở bước dưới |
  | Địa chỉ kho mã | `https://github.com/khoaleanhvn-ui/web-tham-dinh.git` |
  | Nhánh triển khai | `phat-hanh` (**không** để trống, không dùng `main`) |
  | Thư mục con | để trống |
  | Mã truy cập (chỉ khi Git URL) | GitHub → Settings → Developer settings → Fine-grained tokens → chỉ kho `web-tham-dinh`, quyền **Contents: Read-only**, có hạn dùng. Tự dán, không gửi mã này cho ai |

  → **Lưu nguồn mới** → **Triển khai lại**.

  Ngày 10/12/2026 kho `web-tham-dinh` đang **công khai** (xem được khi chưa đăng nhập), nên chọn **Git URL** không cần mã truy cập. Nếu chuyển kho sang riêng tư (CLAUDE.md mục 5 quy định kho riêng tư) thì dùng loại nguồn **GitHub** hoặc Git URL kèm mã truy cập.
- **Lần sau (bản mới):** trong thư mục kho chạy `npm run dong-goi` rồi `npm run day-phat-hanh`, sau đó bấm **Triển khai lại** trên Vibe Host. Triển khai lại cũng vá luôn lỗ hổng hệ điều hành mà Vibe Host báo.

## 3. Header bảo mật – không cần làm gì (QĐ-36)

Vibe Host không có chỗ đặt header và không đọc `.htaccess`, `_headers`, `web.config` trong gói (máy chủ nginx). Trang tự bảo vệ bằng:

- CSP trong thẻ meta của `index.html`: chặn mọi kết nối ra ngoài, chặn mã lạ;
- thẻ meta `no-referrer`;
- tự từ chối chạy khi bị trang khác nhúng vào khung (bù cho `frame-ancestors`).

Còn thiếu `nosniff` và `Permissions-Policy`; rủi ro thấp vì trang không dùng máy ảnh, micro, vị trí, thanh toán. Nếu sau này chuyển sang máy chủ khác, các tệp header trong gói đã có sẵn giá trị đúng thiết kế mục 9.

## 4. Tên miền mới `trolyvanban.id.vn`

Giá trị bản ghi (địa chỉ IP, đích CNAME) **lấy đúng từ màn hình Vibe Host**, không chép từ dự án cũ hay trang hướng dẫn khác, vì mỗi dịch vụ, mỗi thời điểm có thể khác nhau.

1. **Vibe Host → website `trolyvanban` → tab Cấu hình → ô Tên miền → Chỉnh sửa**: nhập `trolyvanban.id.vn`, rồi thêm tiếp `www.trolyvanban.id.vn`. Vibe Host hiện bảng bản ghi cần tạo; chụp lại hoặc để mở tab đó.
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
5. Địa chỉ tạm `trolyvanban.n1.tinhgon.xyz` vẫn chạy song song; dùng `trolyvanban.id.vn` khi gửi cho người khác.

## 5. Kiểm tra sau khi đưa lên (theo `docs/kiem-tra-truoc-phat-hanh.md`)

1. Mở `https://trolyvanban.id.vn`: thanh địa chỉ có ổ khoá. Trang hiện dòng "Thả dự thảo vào, nhận lại bản sửa và phiếu trình".
2. Mở `phien-ban.json` sau địa chỉ trang (ví dụ `https://trolyvanban.id.vn/phien-ban.json`): `maCommit` phải trùng bản vừa đóng gói.
3. Bấm lần lượt **Thử với văn bản mẫu** → **Bắt đầu rà soát** → **Xem kết quả** → **Tải về** → **Tải bản sửa**, rồi mở tệp bằng Word. Các chỗ sửa phải có theo dõi thay đổi và tô vàng.
4. Trong tab Network, mọi dòng phải thuộc `trolyvanban.id.vn`. Thấy tên miền khác là lỗi, chụp lại gửi về.

## Cập nhật phiên bản mới, quay về bản cũ

- **Bản mới:** làm "Lần sau" ở mục 2. Tên miền giữ nguyên.
- **Quay về bản cũ:** xem mã commit trong `phien-ban.json` của bản cũ, rồi chạy `git checkout <mã>` và `npm run dong-goi`. Đưa tệp lên xong thì chạy `git switch giai-doan-2`.

## Dữ liệu

Văn bản được xử lý ngay trong trình duyệt của người dùng, không gửi lên máy chủ Vibe Host. Máy chủ chỉ phát tệp tĩnh.
