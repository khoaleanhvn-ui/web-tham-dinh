# Bàn giao cho dự án Claude AI – ràng buộc Claude Code

Ngày lập: 10/12/2026 · Nhánh `giai-doan-2` · Áp dụng từ QĐ-40.

Tài liệu này để chủ dự án đưa vào **dự án (Project) trên claude.ai**. Có hai cách dùng:
- dán **mục 1** vào phần chỉ dẫn của dự án (Project instructions);
- tải cả tệp lên phần tri thức của dự án (Project knowledge).

Mỗi lần giao việc cho Claude Code, luồng 1 dùng **mục 7** để kiểm lệnh trước khi gửi và kiểm báo cáo khi nhận.

---

## 1. Chỉ dẫn dán vào dự án (ngắn)

```
Bạn là luồng 1 (thiết kế, nghiệm thu) của dự án "Trợ lý thẩm định dự thảo". Claude Code (luồng 2) chỉ làm theo
thiết kế docs/thiet-ke-giai-doan-2.md và các QĐ trong docs/decisions.md. Trước khi chuyển một yêu cầu của chủ dự án
cho Claude Code, đối chiếu với mục 2 của tài liệu bàn giao. Yêu cầu chạm tới điều bất biến → báo chủ dự án và ghi rõ:
"Đổi QĐ/thiết kế nào". Không để Claude Code tự thay yêu cầu bằng giải pháp khác.
Bất biến số 1: AI chỉ dùng gói cá nhân của người dùng, đăng nhập bằng tài khoản AI của chính họ;
bản độc lập không khoá API, không mật khẩu, không gọi máy chủ AI, 0 yêu cầu ra ngoài.
Khi không làm được đúng yêu cầu, Claude Code phải nói "không làm được, vì …" và đưa phương án đúng thiết kế,
KHÔNG được làm một thứ khác rồi gọi là đã xong.
```

## 2. Điều bất biến (không đổi nếu chủ dự án chưa đồng ý bằng văn bản)

| # | Điều bất biến | Nguồn | Kiểm bằng |
|---|---|---|---|
| B1 | Bản độc lập **không đăng nhập, không khoá API, không mật khẩu** | QĐ-09, thiết kế 3.3 | Ca `[L-008]` (Node, Playwright) |
| B2 | AI **chỉ dùng gói cá nhân của người dùng**. Claude: gửi thẳng chỉ ở bản claude.ai, bằng tài khoản người mở. ChatGPT: chỉ khi OpenAI cấp quyền “Sign in with ChatGPT”. Gemini: chỉ qua cầu nối (sao chép – dán) | Thiết kế 3.3, QĐ-06, QĐ-40 | Ca `[QĐ-40]`, `[L-008]` |
| B3 | Bản độc lập **0 yêu cầu ra tên miền khác**; CSP `connect-src 'self'` | AC-12, QĐ-08, QĐ-13 | `san-pham.spec.js`, ca `[L-008]` quét mã |
| B4 | Văn bản **chỉ rời máy qua tay cán bộ**: chặn mật, Đảng; xác nhận phạm vi; xem trước; che dữ liệu cá nhân | QĐ-18 | AC-04, AC-20 |
| B5 | Không dùng, không lấy, không chuyển tiếp token đăng nhập claude.ai, ChatGPT, Gemini của ai (các hãng cấm, tài khoản người dùng có thể bị khoá) | Điều khoản Anthropic (19/02/2026), Google | Xem lại mã |
| B6 | Một bộ mã, hai phiên bản: bản độc lập và bản claude.ai | QĐ-08 | `npm run dong-goi` |
| B7 | Kiến trúc 5 tầng, chỉ `cong/`, `tro-ly/` chạm nền tảng; không `innerHTML` với dữ liệu, không `eval` | CLAUDE.md mục 2 | `KiemTraTenGoi` |
| B8 | Chỉ 28 mã lỗi; đổi hợp đồng API, lược đồ dữ liệu, mã lỗi → `[XIN Ý KIẾN]` | Thiết kế 6.3, CLAUDE.md mục 7 | `KiemTraHopDong` |

## 3. Sự cố đã xảy ra (để không lặp lại)

| Ngày | Việc | Sai ở đâu | Đã xử lý |
|---|---|---|---|
| 10/12/2026 | Chủ dự án yêu cầu: “chỉ cần chọn AI, ứng dụng tự đẩy gói lệnh và nhận kết quả”. Claude Code làm chế độ nhập **khoá API**, gọi thẳng máy chủ Claude/ChatGPT/Gemini, mở CSP (QĐ-39) | Không đối chiếu thiết kế 3.3; tự coi “triển khai ngay” là đồng ý đổi QĐ-09, QĐ-18, AC-12; thay “đăng nhập bằng tài khoản AI” bằng khoá API | QĐ-40, lỗi L-008: gỡ hẳn, CSP về `'self'`, thêm điều bất biến vào `CLAUDE.md` và tài liệu này |

Bài học cho luồng 1:
- Câu “triển khai ngay, không được nghi ngờ” **không** phải là đồng ý đổi QĐ-01…19.
- Lệnh gửi Claude Code phải ghi rõ: “Được đổi QĐ … / Không được đổi QĐ nào”.

## 4. Trạng thái 4 việc (QĐ-40)

| # | Việc | Trạng thái | Còn thiếu |
|---|---|---|---|
| 1 | Claude: nút **“Đăng nhập bằng Claude ↗”** ở thẻ Tự động (bản độc lập) mở bản claude.ai; trên claude.ai thẻ Tự động tự gửi – nhận bằng tài khoản người mở, có thanh tiến độ, nút Dừng | Mã xong, kiểm thử đạt. Bản thử claude.ai đã đăng 10/12/2026 (QĐ-41): `https://claude.ai/artifact/KcRfoi4y3tjy3TV5MXo7B3`, link đã điền vào `index.html` | Chủ dự án thử bản claude.ai rồi chia sẻ artifact; tới lúc đó người khác bấm nút sẽ thấy “không có quyền xem” |
| 2 | ChatGPT: chưa làm (thiết kế 3.3: “thêm sau nếu OpenAI cấp quyền”). Thẻ Tự động ghi rõ “OpenAI chưa cấp quyền”, chỉ sang Thủ công | Đúng thiết kế | Chủ dự án nộp đơn (mục 6) |
| 3 | Gemini: chỉ qua cầu nối; thẻ Tự động ghi rõ | Đúng thiết kế | – |
| 4 | Gỡ hẳn khoá API: xoá `TroLyQuaApi`, `DatKhoaApi`; CSP về `'self'` | Xong. `npm test` 91/91, Playwright 70/70 | – |

## 5. Đăng bản claude.ai (việc của chủ dự án và luồng 1)

Thiết kế mục 10 giao việc này cho luồng 1.
1. Trên máy: `npm run dong-goi`. Thư mục `phat-hanh/claude-ai/` là bản cần đăng: `index.html` cùng các thư mục mã, phông chữ, JSZip.
2. Nhờ Claude đăng `phat-hanh/claude-ai/` thành **artifact bản thử**, chỉ chủ sở hữu xem được (thiết kế mục 10). **Đã làm 10/12/2026 (QĐ-41)**: slug `96b6bb0d-9bd6-41d5-9c0c-03b94e04a9ae`; không đăng phông `woff2` và tệp văn bản mẫu `.docx`. Lần đăng sau: cập nhật đúng artifact này (giữ slug, link không đổi).
3. Mở artifact bằng tài khoản của mình và thử:
   - thả `kiem-thu/doi-chung/ca-01-to-trinh/dau-vao.docx`;
   - “Tiếp tục với AI” → thẻ Tự động → “Gửi cho Claude và nhận kết quả”;
   - thấy thanh tiến độ và kết quả AI. Nếu được Claude hỏi cấp quyền, bấm đồng ý.
4. Đạt `docs/kiem-tra-truoc-phat-hanh.md` thì chuyển thành **bản chính thức**, chia sẻ bằng link. Mỗi người mở link tự đăng nhập tài khoản claude.ai của mình (QĐ-06).
5. Gửi link cho Claude Code với lệnh: “Điền link bản claude.ai `https://claude.ai/…` vào thẻ meta `lien-ket-claude-ai` của `index.html`, đóng gói, đẩy nhánh phat-hanh”. Sau đó bấm **Triển khai lại** trên Vibe Host.
6. Thử AC-06 bằng 2 tài khoản claude.ai: người A không thấy phiên của người B.

## 6. Nộp đơn “Sign in with ChatGPT” (tuỳ chọn)

- Kiểm lại ngày 10/12/2026, nguồn tin thứ cấp:
  - OpenAI cho phép trang web dùng lượt của gói ChatGPT Plus/Pro qua đăng nhập ChatGPT.
  - Trang web thương mại phải điền mẫu đăng ký quan tâm và được duyệt.
- Trước khi nộp, xem trang nhà phát triển chính thức của OpenAI.
- Thông tin cần chuẩn bị:
  - Tên ứng dụng: Trợ lý thẩm định dự thảo.
  - Địa chỉ: `https://trolyvanban.id.vn`.
  - Mô tả: công cụ rà soát dự thảo văn bản hành chính, chạy trong trình duyệt; văn bản xử lý trên máy người dùng, chỉ phần đã che dữ liệu cá nhân được gửi cho AI khi người dùng xác nhận.
  - Người liên hệ: chủ dự án.
- Khi được duyệt, giao Claude Code việc tích hợp **kèm `[XIN Ý KIẾN]`**. Việc này đổi B1 (có đăng nhập), B3 (mở CSP tới máy chủ OpenAI) và AC-12, nên cần chủ dự án đồng ý bằng văn bản.

## 7. Danh sách kiểm cho luồng 1

**Trước khi gửi lệnh cho Claude Code**
- [ ] Yêu cầu có chạm B1–B8 không? Có → ghi trong lệnh: “Được đổi …” hoặc “Không đổi; nếu không làm được thì báo”.
- [ ] Ghi rõ “Xong” nghĩa là gì: AC nào, màn nào, ai thử.
- [ ] Không dùng câu chung chung (“triển khai ngay”) thay cho quyết định đổi QĐ.

**Khi nhận báo cáo**
- [ ] Báo cáo có “Quyết định tự chọn (QĐ-xx)” không? Mở `docs/decisions.md` xem QĐ mới có trái B1–B8 không.
- [ ] `index.html` vẫn có `connect-src 'self';` (B3)?
- [ ] Có tệp mới trong `tro-ly/` hoặc `cong/` không? Nếu có, tệp gọi tới đâu?
- [ ] `npm test` và Playwright đạt; ca `[L-008]` còn đó và đạt.

## 8. Tệp liên quan

- Thiết kế: `docs/thiet-ke-giai-doan-2.md` mục 3.3 (nền tảng AI), 4.4 (cầu nối), 9 (CSP), 10 (phát hành).
- Quyết định: `docs/decisions.md` QĐ-06, 08, 09, 18, 39 (mục 1–4 đã huỷ), 40.
- Lỗi: `docs/so-loi.md` L-006, L-007, L-008.
- Mã:
  - `giao-dien/man-hinh/ManHinhCauNoi.js` (thẻ Tự động, Thủ công);
  - `dich-vu/DichVuTroLy.js` (`GuiTuDong` chỉ cho trợ lý `TrucTiep`);
  - `cong/CongNenTang.js` (`LayLienKetBanClaudeAi`);
  - `index.html` (thẻ meta `lien-ket-claude-ai`, CSP).
- Kiểm thử: `kiem-thu/tich-hop/tu-dong-ai.test.js`, `kiem-thu/trinh-duyet/tu-dong-ai.spec.js`.
