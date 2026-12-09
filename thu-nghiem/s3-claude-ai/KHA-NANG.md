# S3 – Khai báo khả năng cho artifact thử (luồng 1 đăng, không phải Claude Code)

Runtime contract khi soạn trang: **0.2.109** (thiết kế mục 3.1 ghi 0.2.107 – kiểm lại khi đăng).

## Tệp cần đăng (giữ nguyên đường dẫn)

Đăng **thư mục đã đóng gói** `phat-hanh/thu-nghiem/s3-claude-ai/` (tạo bằng `node thu-nghiem/dong-goi-thu-nghiem.js`), không đăng thẳng `thu-nghiem/s3-claude-ai/` vì thiếu JSZip, phông và tệp mẫu:

| Đường dẫn trong artifact | Nội dung |
|---|---|
| `index.html` | Trang chính |
| `s3.js`, `bang-ket-qua.js`, `nang-luc.js`, `thu-db.js`, `thu-tep.js` | 5 tệp ES module (khả năng 7) |
| `kieu.css` | Kiểu |
| `thu-vien-ngoai/jszip/jszip.min.js` (+ `LICENSE.markdown`, `SHA256SUMS`) | JSZip 3.10.2, nạp bằng thẻ script |
| `thu-vien-ngoai/phong-chu/*` | Phông Be Vietnam Pro, Tinos + `phong-chu.css` |
| `du-lieu/dau-vao.docx` | Dự thảo giả ca-01 (khả năng 5, 8) |

## Khai báo khả năng (thiết kế mục 7.1, đúng như bản chính dự kiến)

Thứ tự theo hướng dẫn nền tảng: **trang mới → đăng trước, rồi khai báo** (`declare_capabilities`).

```json
{
  "db": {
    "rules": [
      { "path": "cau-hinh", "read": "view", "write": "owner" },
      { "path": "thu-vien-van-ban", "read": "view", "write": "owner" },
      { "path": "thu-vien-mau", "read": "view", "write": "owner" }
    ]
  },
  "user": {},
  "sample": {},
  "downloads": true
}
```

- Trang chỉ ghi vào `data/users/<id>/thu-nghiem-s3` và `data/users/<id>/kich-thuoc-<n>kb` (4 đoạn = tài liệu, QĐ-17); tài liệu đo kích thước bị xoá ngay sau khi đo.
- Không cần `user.scopes` (trang không hiện tên, chỉ 6 ký tự đầu của id).
- Đăng ở chế độ **bản thử**; để thử kiểu người mở B, C, D cần chia sẻ: B – mời đích danh một tài khoản ngoài tổ chức; C – bật link công khai; D – mở link công khai ở cửa sổ ẩn danh chưa đăng nhập.
