# Tiến độ

Cập nhật cuối mỗi phiên (Claude Code) và sau mỗi cổng (luồng 1). Lệnh tiếp tục: "Làm tiếp theo docs/progress.md".

## Cổng

| Cổng | Sau lệnh | Nội dung nghiệm thu | Trạng thái |
|---|---|---|---|
| G1 | Lệnh 1 (chặng 0, 1A) | Kết quả phép thử S1–S3; chốt QĐ-20 trở đi | **Chờ nghiệm thu** (Lệnh 1 xong 09/12/2026) |
| G2 | Lệnh 2 (chặng 1B, 2, 3) | AC-01, 02, 03, 07, 09 | Chưa tới |
| G3 | Lệnh 3 (chặng 4) – MVP-1 | AC-04, 05, 08, 12, 13, 14, 15, 17, 18, 20 | Chưa tới |
| G4 | Lệnh 4, sau chặng 5 – MVP | AC-05, 06, 07, 10, 11, 16, 19, 21 | Chưa tới |
| – | Lệnh 4, chặng 6, 7 | Toàn bộ AC-01…21; thí điểm 2–3 cán bộ; người dùng đồng ý gộp `main` | Chưa tới |

## Đã xong

- 08/12/2026 – Luồng 1: thiết kế 1.0 (chốt QĐ-01…19, CC-1…CC-7), `CLAUDE.md`, `decisions.md`, `acceptance-criteria.md` (AC-01…21), `so-loi.md`, `kiem-tra-truoc-phat-hanh.md`, `lenh-claude-code.md` (4 lệnh), bộ đối chứng ca-01, ca-02, skill giai đoạn 1 trong `tham-chieu/`.

## Đang làm

- Lệnh 1 xong (chặng 0, 1A). Dừng, chờ cổng G1: người dùng làm `docs/phieu-thu-nghiem-1a.md`, luồng 1 đăng artifact S3 và chốt QĐ theo kết quả thử.

## Việc tiếp theo

- Sau khi luồng 1 ghi G1 "Đạt" và QĐ của G1: dán Lệnh 2 (chặng 1B, 2, 3).
- **Cho luồng 1 (G1):** người dùng báo 09/12/2026 **không dùng Netlify, có Vibe Host của Mắt Bão và tên miền `trolyvanban.id.vn`**. QĐ-08 (Netlify mặc định, Mắt Bão phương án hai) và các chỗ nhắc Netlify (thiết kế mục 1, 8.3 `netlify.toml`, 10.4, 11.2–11.3; Lệnh 4 `netlify.toml`; AC G1) cần luồng 1 sửa. Claude Code không tự đổi QĐ-08 (CLAUDE.md §7a). Phiếu thử S1 đã chuyển sang Vibe Host (hai bản: tĩnh và Node tự gắn CSP – QĐ-29); hướng dẫn đưa lên và trỏ tên miền: `docs/huong-dan-vibe-host.md`.
- Lưu ý cho Lệnh 2–3 (nêu ở báo cáo Lệnh 1): `tro-ly/` không được nhập `nghiep-vu/mo-hinh/` theo quy tắc tầng (QĐ-22) – `TroLyCauNoi.TaoGoiLenh` trả `GoiLenhAI[]` cần luồng 1 quyết định: trả dữ liệu thuần rồi `DichVuTroLy` dựng model, hay cho `tro-ly/` nhập `mo-hinh/`.

## Việc chỉ người dùng làm được

- [x] Cài Git, Node.js LTS, Claude Code trên máy test (Windows 11, RAM 8 GB).
- [x] Tạo kho GitHub riêng tư `web-tham-dinh`, nhánh `giai-doan-2`; đưa gói bàn giao vào kho.
- [ ] Gắn kho vào phiên luồng 1 để rà soát mã thật.
- [x] Dán Lệnh 1 vào Claude Code.
- [ ] Sau Lệnh 1: làm phép thử S1 (Vibe Host Mắt Bão, theo `docs/huong-dan-vibe-host.md`), S2 (ChatGPT, Gemini, Claude), S3 (4 kiểu người mở) theo `docs/phieu-thu-nghiem-1a.md`; gửi kết quả cho luồng 1.
- [ ] Sinh kết quả mong đợi cho ca-03, ca-04 bằng skill Python (hoặc nhờ luồng 1) – khi Claude Code báo ở Lệnh 2.
- [ ] Sau Lệnh 3: thử cầu nối với 3 AI thật (AC-13).
- [ ] Sau chặng 5: thử AC-06 bằng 2 tài khoản claude.ai; cung cấp văn bản pháp luật công khai đầu tiên cho thư viện.
- [ ] Đặt bản chính thức lên Vibe Host, tên miền `trolyvanban.id.vn` (cách làm chốt sau G1); chia sẻ bản claude.ai; chọn 2–3 cán bộ thí điểm.

## Nhật ký phiên

Mẫu: `- dd/mm/yyyy – <lệnh/chặng> – <module> – <kết quả> – commit <mã>`
- 09/12/2026 – Lệnh 1/chặng 0 – khởi tạo kho, thu-vien-ngoai, du-lieu, cong-cu (KiemTraTenGoi, KiemTraHopDong) – npm test đạt 21/21, 0 vi phạm – commit 1dbe991, 1076925, 5650e51, 875b59b
- 09/12/2026 – Lệnh 1/chặng 1A – S1 (trang thử CSP, máy chủ tĩnh, Playwright) – Chrome + Edge 6/6 đạt: 11/11 đường gửi bị chặn, 0 yêu cầu ra ngoài; đối chứng tắt CSP thấy 11 đường – commit 2a42441
- 09/12/2026 – Lệnh 1/chặng 1A – S2 (gói mẫu v0 ca-01 9.973 ký tự/4 phần việc, lời nhắc nháp, bộ kiểm tối thiểu) – Playwright 12/12 – commit 53b9196
- 09/12/2026 – Lệnh 1/chặng 1A – S3 (trang thử claude.ai 5 mô-đun, KHA-NANG.md; Playwright ngoài claude.ai + giả lập claude.use 4/4) – commit 242d73f
- 09/12/2026 – Lệnh 1/chặng 1A – phiếu thử `docs/phieu-thu-nghiem-1a.md`; QĐ-25…27; Playwright tổng 22/22 (Chrome, Edge); npm test 21/21 – Lệnh 1 xong, chờ G1
- 09/12/2026 – Lệnh 1/chặng 1A – người dùng không dùng Netlify: S1 thêm `web.config` (IIS), bổ sung `.htaccess` (kiểu tệp); phiếu thử S1 chỉ còn Mắt Bão; chờ luồng 1 sửa QĐ-08
- 09/12/2026 – Lệnh 1/chặng 1A – nơi đặt là Vibe Host + `trolyvanban.id.vn`: thêm `s1-tinh.zip`, `s1-node.zip` (máy chủ Node tự gắn CSP, đã thử cục bộ), `docs/huong-dan-vibe-host.md`, sửa phiếu S1; QĐ-29
