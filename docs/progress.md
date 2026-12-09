# Tiến độ

Cập nhật cuối mỗi phiên (Claude Code) và sau mỗi cổng (luồng 1). Lệnh tiếp tục: "Làm tiếp theo docs/progress.md".

## Cổng

| Cổng | Sau lệnh | Nội dung nghiệm thu | Trạng thái |
|---|---|---|---|
| G1 | Lệnh 1 (chặng 0, 1A) | Kết quả phép thử S1–S3; chốt QĐ-20 trở đi | Đang làm Lệnh 1 |
| G2 | Lệnh 2 (chặng 1B, 2, 3) | AC-01, 02, 03, 07, 09 | Chưa tới |
| G3 | Lệnh 3 (chặng 4) – MVP-1 | AC-04, 05, 08, 12, 13, 14, 15, 17, 18, 20 | Chưa tới |
| G4 | Lệnh 4, sau chặng 5 – MVP | AC-05, 06, 07, 10, 11, 16, 19, 21 | Chưa tới |
| – | Lệnh 4, chặng 6, 7 | Toàn bộ AC-01…21; thí điểm 2–3 cán bộ; người dùng đồng ý gộp `main` | Chưa tới |

## Đã xong

- 08/12/2026 – Luồng 1: thiết kế 1.0 (chốt QĐ-01…19, CC-1…CC-7), `CLAUDE.md`, `decisions.md`, `acceptance-criteria.md` (AC-01…21), `so-loi.md`, `kiem-tra-truoc-phat-hanh.md`, `lenh-claude-code.md` (4 lệnh), bộ đối chứng ca-01, ca-02, skill giai đoạn 1 trong `tham-chieu/`.

## Đang làm

- Lệnh 1 – chặng 1A: trang phép thử S1, S2, S3; phiếu thử.

## Việc tiếp theo

- Lệnh 1 – chặng 1A: trang phép thử S1, S2, S3 trong `thu-nghiem/`; `docs/phieu-thu-nghiem-1a.md`.

## Việc chỉ người dùng làm được

- [ ] Cài Git, Node.js LTS, Claude Code trên máy test (Windows 11, RAM 8 GB).
- [ ] Tạo kho GitHub riêng tư `web-tham-dinh`, nhánh `giai-doan-2`; đưa gói bàn giao vào kho.
- [ ] Gắn kho vào phiên luồng 1 để rà soát mã thật.
- [ ] Dán Lệnh 1 vào Claude Code.
- [ ] Sau Lệnh 1: làm phép thử S1 (Netlify, Mắt Bão), S2 (ChatGPT, Gemini, Claude), S3 (4 kiểu người mở) theo `docs/phieu-thu-nghiem-1a.md`; gửi kết quả cho luồng 1.
- [ ] Sinh kết quả mong đợi cho ca-03, ca-04 bằng skill Python (hoặc nhờ luồng 1) – khi Claude Code báo ở Lệnh 2.
- [ ] Sau Lệnh 3: thử cầu nối với 3 AI thật (AC-13).
- [ ] Sau chặng 5: thử AC-06 bằng 2 tài khoản claude.ai; cung cấp văn bản pháp luật công khai đầu tiên cho thư viện.
- [ ] Nối kho với Netlify cho bản chính thức; chia sẻ bản claude.ai; chọn 2–3 cán bộ thí điểm.

## Nhật ký phiên

Mẫu: `- dd/mm/yyyy – <lệnh/chặng> – <module> – <kết quả> – commit <mã>`
- 09/12/2026 – Lệnh 1/chặng 0 – khởi tạo kho, thu-vien-ngoai, du-lieu, cong-cu (KiemTraTenGoi, KiemTraHopDong) – npm test đạt 21/21, 0 vi phạm – commit 1dbe991, 1076925, 5650e51, 875b59b
- 09/12/2026 – Lệnh 1/chặng 1A – S1 (trang thử CSP, máy chủ tĩnh, Playwright) – Chrome + Edge 6/6 đạt: 11/11 đường gửi bị chặn, 0 yêu cầu ra ngoài; đối chứng tắt CSP thấy 11 đường – commit 2a42441
- 09/12/2026 – Lệnh 1/chặng 1A – S2 (gói mẫu v0 ca-01 9.973 ký tự/4 phần việc, lời nhắc nháp, bộ kiểm tối thiểu) – Playwright 12/12 – commit 53b9196
