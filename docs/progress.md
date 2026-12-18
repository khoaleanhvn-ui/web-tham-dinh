# Tiến độ

Cập nhật cuối mỗi phiên (Claude Code). Lệnh tiếp tục: "Làm tiếp theo docs/progress.md".

## Cách làm hiện hành (QĐ-30)

Chủ dự án quyết định ngày 09/12/2026: bỏ phiếu thử 1A và các cổng G1–G4. Claude Code làm liền Lệnh 2–4 (chặng 1B…7), rồi triển khai lên Vibe Host (Mắt Bão), tên miền `trolyvanban.id.vn`. Người dùng vẫn duyệt bản cuối trước khi gộp `main`.

## Đã xong

- 08/12/2026 – Luồng 1: thiết kế 1.0, `CLAUDE.md`, `decisions.md`, `acceptance-criteria.md`, `so-loi.md`, `kiem-tra-truoc-phat-hanh.md`, `lenh-claude-code.md`, bộ đối chứng ca-01, ca-02, skill giai đoạn 1.
- Lệnh 1 (chặng 0, 1A): khởi tạo kho, công cụ kiểm, phép thử S1–S3.
- Chặng 1B–3: tầng `loi/`, `cong/`, `van-ban/` (đọc/sửa .docx có theo dõi, phiếu trình NĐ30, xlsx), `nghiep-vu/` (9 quy tắc kiểm, số liệu, trích/tổng hợp số liệu, phiên 7 bước, AI, pháp lý, kho). Đối chứng ca-01, ca-02 trùng 100% bản Python.
- Chặng 4–5: `tro-ly/` (cầu nối ChatGPT/Gemini/Claude/AI khác, Claude trực tiếp trên claude.ai), `dich-vu/` (7 dịch vụ, hợp đồng `hop-dong/v1`), gốc ghép `loi/UngDung.js`, kiểm thử luồng U1, U2 qua tầng dịch vụ.
- Giao diện: `index.html` (CSP thẻ meta), design token, 11 thành phần, `GiaoDienChinh`, 15 màn hình. Đã chạy thử trong trình duyệt với bản đóng gói có header CSP: văn bản mẫu → rà nhanh → kết quả (tô vàng, phím J/K/A/B) → tải bản sửa, phiếu trình; thẩm định đầy đủ → chọn trợ lý → cầu nối (xem trước, che dữ liệu cá nhân, sao chép có dự phòng, dán kết quả, câu nhắc sửa); tổng hợp số liệu (5 tệp giả ca-02 → 41 số → xem lại nhãn); thư viện; cấu hình; lịch sử.
- Chặng 6 (QĐ-33): thư viện mẫu U6 (`DichVuMau`, `ManHinhMau`), báo cáo định kỳ U7 (mẫu + báo cáo nguồn → xem lại nhãn → tổng hợp → dự thảo sạch đã điền số → rà soát; kỳ sau dùng lại chỉ tiêu), dàn ý U8 (`SoanDanY` qua cầu nối AI hoặc khung không dùng AI → .docx khung NĐ30 → rà soát), gói thẩm định U9 (.zip ở màn Tải về). Điện thoại chỉ xem kết quả. Đủ ca `[E_…]` cho 28 mã lỗi (AC-10), ca Playwright chỉ dùng bàn phím (AC-11). Đã chạy thử trong trình duyệt: thêm mẫu → báo cáo tháng từ 5 tệp giả ca-02 → dán bảng nhãn qua cầu nối → tổng hợp → dự thảo 16 đoạn → tiếp nhận; mẫu kế hoạch → gói AI (che 2 dữ liệu cá nhân) → dán dự thảo → tệp .docx → rà soát (bước Thể thức không phát hiện lỗi); khung không dùng AI; khổ 375 px.
- Kho tĩnh `kho-tinh/` (QĐ-34): thư viện văn bản và mẫu dùng chung cho mọi máy, nhãn “Thư viện chung”, chỉ đọc; công cụ `npm run kho-tinh`. Ca nghiệm thu Playwright AC-01, 04, 15, 16, 19, 21; sửa L-001 (Xem lại nhãn mất lựa chọn gán).
- Ca nghiệm thu phần AI (AC-05, 08, 14, 17, 20) trên trang sản phẩm; sửa L-002 (sửa đổi AI sai neo bị bỏ mất → chuyển thành đề xuất), L-003 (nhãn nguồn pháp lý có ngày, “nguồn thứ cấp”, khớp thư viện), **L-004 (mức Chặn: số định danh cuối câu lọt khi bật che dữ liệu cá nhân)**, L-005 (thông báo có chữ “JSON”).
- Bộ đối chứng ca-03 (hộp văn bản, `mc:AlternateContent`) và ca-04 (MẬT ở đầu trang) sinh bằng skill Python (QĐ-35); bản JS trùng 100%; đối chứng ca-01…ca-04 chạy lại trong trình duyệt bằng mã trang sản phẩm; AC-18 đạt.
- Áp dụng đề xuất vào văn bản (nút “Áp dụng vào văn bản” → chỗ sửa có theo dõi) và tải “Bản đã sửa” sạch cạnh “Bản sửa” (QĐ-38).
- Màn Nhờ AI làm lại (QĐ-39 mục 5–6, QĐ-40): thẻ **Tự động** mặc định – bản claude.ai tự gửi, tự nhận bằng tài khoản Claude của người mở (thanh tiến độ, Dừng); bản độc lập có nút **“Đăng nhập bằng Claude ↗”** mở bản claude.ai, ghi rõ ChatGPT/Gemini dùng Thủ công. Thẻ **Thủ công** 3 bước đánh số; thanh dưới gom thao tác phụ. Màn Đang xử lý có thanh tiến độ, vòng quay ở bước đang chạy, sổ ghi hiện dần. Sửa L-006, L-007; **L-008: gỡ chế độ khoá API của QĐ-39 (trái thiết kế)**.
- Đóng gói: `npm run dong-goi` → `phat-hanh/doc-lap/`, `phat-hanh/trolyvanban-doc-lap.zip`, `phat-hanh/claude-ai/` (QĐ-32). Hướng dẫn đưa lên: `docs/huong-dan-vibe-host.md`.

## Kiểm thử hiện có

- `npm test`: 91/91 ca (`tu-dong-ai.test.js`: gửi tự động bản claude.ai với `sample` giả, [L-006], [L-007], [L-008]), KiemTraTenGoi 0 vi phạm, KiemTraHopDong 0 vi phạm. `npm audit`: 0 lỗ hổng.
- `npm run kiem-thu-trinh-duyet` (Chrome + Edge): 70/70 (35 ca × 2 trình duyệt); gồm `tu-dong-ai.spec.js` (thẻ Tự động bản độc lập: nút Đăng nhập bằng Claude, không ô khoá, 0 yêu cầu ra ngoài), trang sản phẩm (AC-12), bàn phím (AC-11), nghiệm thu `nghiem-thu.spec.js` (AC-01, 04, 15, 16, 21), `tong-hop-tay.spec.js` (AC-19, [L-001]), `nghiem-thu-ai.spec.js` (AC-05, 08, 14, 17, 20), `doi-chung.spec.js` (AC-02 trong trình duyệt, AC-18).

| Nhóm AC | Tình trạng |
|---|---|
| AC-02, 03, 07 (logic), 09, 12 | Có ca tự động, đạt. AC-02 đủ ca-01…ca-04, chạy cả `node --test` lẫn trình duyệt |
| AC-01 | Playwright: dự thảo giả 330 đoạn (~30 trang) → màn tiếp nhận trong khoảng 1 giây (giới hạn 5 giây) trên máy phát triển; máy tham chiếu 8 GB RAM vẫn cần thử tay |
| AC-04 | Playwright: văn bản “TỐI MẬT”, văn bản Đảng bị chặn, không có nút đi tiếp; nút “Tạo gói lệnh” khoá tới khi xác nhận phạm vi; 0 yêu cầu ra ngoài |
| AC-15 | Playwright: tạo gói → tải lại trang → tiếp tục phiên, cùng mã gói → dán kết quả được nhận, số mục cũ còn nguyên |
| AC-16 | Playwright: “Xoá dữ liệu trên máy này” → mọi kho IndexedDB rỗng, không còn phiên dở dang |
| AC-19 | Playwright: gán nhãn tay theo `so-lieu.json` ca-02 → `tong_hop_so_lieu`, `sua_doi`, `de_xuat` trùng bản Python |
| AC-05 | Playwright: link vbpl.vn → “AI dẫn ngày …, chưa mở kiểm”, giữ mức; thuvienphapluat.vn → thêm “nguồn thứ cấp”; không link, link ngoài danh sách → “Cần xác minh”; nhãn hiện trên màn kết quả. Khớp thư viện: ca tích hợp |
| AC-08 | Playwright: dán chữ thường, dán gói khác → thông báo rõ, không thuật ngữ kỹ thuật; số mục không đổi; tải được bản sửa. Mất `db`, AI hết hạn mức, AI từ chối: ca tầng dịch vụ (`ma-loi.test.js`, `luong-dich-vu.test.js`) |
| AC-14 | Playwright: sai neo, sai lần, đoạn không có → đề xuất “chưa áp vào văn bản”; chấp nhận hết mục AI rồi tải bản sửa: chỉ chỗ sửa đúng neo được chèn. Đoạn đã đổi chữ: ca tích hợp |
| AC-17 | Playwright: phép tính ca-01 dán qua cầu nối → máy tính lại trùng `mong-doi_so-lieu-kiem.json`; sửa 15 → 13,26; phép tính bịa số chỉ thành đề xuất |
| AC-20 | Playwright: gói không còn họ tên, số điện thoại, thư điện tử, số định danh; sửa đổi, đề xuất trả về mang mã [DLn] được khôi phục chữ gốc rồi mới kiểm neo |
| AC-21 | Playwright: nạp văn bản → xuất JSON → `kho-tinh/` → `CapNhatKhoTinh` kiểm lược đồ → máy khác tra cứu theo số hiệu và từ khoá |
| AC-10 | Đủ 28 mã có ca `[E_…]` (`kiem-thu/tich-hop/ma-loi.test.js`), có ca tự kiểm bảng đối chiếu; xem tay các màn còn lại |
| AC-11 | Playwright chỉ bàn phím: luồng U1 và thêm mẫu → soạn khung (`kiem-thu/trinh-duyet/ban-phim.spec.js`); các màn khác dùng phần tử gốc (nút, ô nhập, ô chọn, details) – thử tay |
| AC-18 | ca-04 (MẬT chỉ ở đầu trang): tầng dịch vụ trả E_VAN_BAN_MAT nêu “đầu trang”; Playwright: thả tệp → màn chặn, không có nút đi tiếp, không lưu phiên |
| AC-06, 13 | Kiểm tay: 2 tài khoản claude.ai; dán kết quả từ 3 AI thật |
| AC-12 | Sau QĐ-40 bản độc lập lại 0 yêu cầu ra ngoài ở mọi thẻ (`connect-src 'self'`; ca [L-008]) |

## Việc tiếp theo (Claude Code)

1. Kiểm 17/12/2026: `https://trolyvanban.id.vn` chạy (HTTPS, http chuyển 308 sang https, IP 103.138.88.28), bản 5515bdc (QĐ-40, QĐ-41; đã gỡ khoá API) – người dùng triển khai lại 17/12/2026, đã kiểm. `www.trolyvanban.id.vn` chưa có bản ghi DNS.
2. `nghiep-vu/mo-hinh/` chưa tạo (QĐ-31: mô hình là đối tượng thường).

## Việc chỉ người dùng làm được

- [x] Đưa `phat-hanh/trolyvanban-doc-lap.zip` lên Vibe Host (10/12/2026, `trolyvanban.n1.tinhgon.xyz`).
- [ ] Đổi nguồn Vibe Host sang GitHub, nhánh `phat-hanh` (QĐ-37, mục 2 hướng dẫn), rồi Triển khai lại (có QĐ-36; vá lỗ hổng hệ điều hành Vibe Host báo).
- [x] Gắn `trolyvanban.id.vn` (đã chạy HTTPS, kiểm 17/12/2026).
- [x] Triển khai lại Vibe Host: đang phát 5515bdc (kiểm 17/12/2026).
- [ ] (Tuỳ chọn) Thêm bản ghi `www` (CNAME) và gắn `www.trolyvanban.id.vn` trên Vibe Host.
- [ ] Gửi chi tiết “2 lỗ hổng trong 4 gói” ở tab Bảo mật của Vibe Host (nút “Chép lời nhắn cho AI”) để xem có phải JSZip.
- [ ] Thử lại L-001 (Xem lại nhãn → chọn chỉ tiêu, bấm “Gán” nhiều lần) trên bản Vibe Host.
- [ ] Thêm văn bản pháp luật, mẫu dùng chung vào `kho-tinh/` theo QĐ-34 (mục 4) nếu muốn mọi máy cùng thấy.
- [ ] Thử cầu nối với ChatGPT, Gemini, Claude thật (AC-13).
- [x] Đăng bản claude.ai thành artifact bản thử, chỉ chủ sở hữu (10/12/2026, QĐ-41): `https://claude.ai/artifact/KcRfoi4y3tjy3TV5MXo7B3`; link đã điền vào `index.html`.
- [ ] Mở link bản claude.ai bằng tài khoản mình, thử theo `docs/ban-giao-du-an-claude.md` mục 5 bước 3; đạt thì **chia sẻ** artifact (menu Share trên claude.ai) để người khác bấm được “Đăng nhập bằng Claude ↗”.
- [ ] Bấm **Triển khai lại** trên Vibe Host để bản độc lập có link mới.
- [ ] (Tuỳ chọn) Nộp đơn “Sign in with ChatGPT” với OpenAI – xem `docs/ban-giao-du-an-claude.md` mục 6.
- [ ] Thử bản claude.ai bằng 2 tài khoản (AC-06); chia sẻ bản claude.ai.
- [x] Duyệt bản cuối, đồng ý gộp `giai-doan-2` vào `main` (chủ dự án duyệt 17/12/2026; gộp tua nhanh).

## Nhật ký phiên

Mẫu: `- dd/mm/yyyy – <lệnh/chặng> – <module> – <kết quả> – commit <mã>`
- 09/12/2026 – Lệnh 1/chặng 0 – khởi tạo kho, thu-vien-ngoai, du-lieu, cong-cu (KiemTraTenGoi, KiemTraHopDong) – npm test đạt 21/21, 0 vi phạm – commit 1dbe991, 1076925, 5650e51, 875b59b
- 09/12/2026 – Lệnh 1/chặng 1A – S1, S2, S3, phiếu thử, QĐ-25…29 – Playwright 22/22 – commit 2a42441, 53b9196, 242d73f, 6d7e5fa, 7f7e749, f71c207
- 09/12/2026 – QĐ-30: bỏ phiếu thử và cổng, làm trọn gói – commit 2434f39
- 09/12/2026 – chặng 1B – loi, cong, TaiLieuDocx, SoThapPhan, 9 quy tắc kiểm, BoKiemTraSoLieu; đối chứng ca-01 – commit 3155d5f
- 09/12/2026 – chặng 2 – van-ban (sửa có theo dõi, chú thích, phiếu trình, xlsx); đối chứng bản sửa ca-01 – commit ebfe9b5
- 09/12/2026 – chặng 3 – so-lieu (trích, tổng hợp lũy kế); đối chứng ca-02 trùng 100% – commit cea363d, b1e50aa
- 09/12/2026 – chặng 4–5 – nghiep-vu (phiên, AI, kho, pháp lý), tro-ly, dich-vu, hop-dong v1; QĐ-31 – commit 07939f2
- 09/12/2026 – chặng 4–5 – UngDung, kiểm thử luồng U1/U2 – npm test 44/44 – commit 35d6e08
- 09/12/2026 – giao diện – index.html, CSS, 11 thành phần, 15 màn; chạy thử trình duyệt các luồng – commit 39bcf73
- 09/12/2026 – chặng 7 – DongGoiPhatHanh, ca Playwright trang sản phẩm (AC-12); QĐ-32; hướng dẫn Vibe Host – Playwright Chrome 12/12, npm test 44/44 – commit f91b065 và commit kèm tệp này
- 09/12/2026 – chặng 6 – DichVuMau, DichVuSoanThao, BoSoanThao, TrinhTaoDuThao, TrinhDienMau, phần việc AI SoanDanY – npm test 49/49 – commit 195a87f
- 09/12/2026 – chặng 6 – ManHinhMau, ManHinhSoanThao, cầu nối cho phiên soạn thảo, điện thoại chỉ xem; ca [E_…] đủ 28 mã (AC-10), Playwright bàn phím (AC-11); QĐ-33 – npm test 65/65, Playwright 28/28 – các commit sau 195a87f
- 09/12/2026 – kho tĩnh (QĐ-34), ca nghiệm thu AC-01, 04, 15, 16, 19, 21, sửa L-001 – npm test 67/67, Playwright 42/42 (lặp 2 lần 84/84) – commit 2861632, 8b1af32, 8f5f05a
- 09/12/2026 – ca nghiệm thu AC-05, 08, 14, 17, 20; sửa L-002, L-003, L-004 (Chặn), L-005; ổn định ca bàn phím trên Edge – npm test 73/73, Playwright 52/52 (lặp 3 lần 156/156) – commit ce437da, c5aae17, f6c903e, 23531e7
- 10/12/2026 – chặng 7 – đóng gói lại từ b90497f (phien-ban.json đúng mã commit); bổ sung từng bước trỏ tên miền mới vào huong-dan-vibe-host.md – không đổi mã
- 10/12/2026 – bộ đối chứng ca-03, ca-04 (python-docx, QĐ-35), đối chứng trong trình duyệt, AC-18 – npm test 81/81, Playwright 62/62 (lặp 2 lần 124/124) – commit kèm tệp này
- 10/12/2026 – chặng 7 – Vibe Host không đặt được header: bản độc lập tự chặn nhúng khung (QĐ-36), hướng dẫn Vibe Host theo màn hình thật – npm test 83/83, Playwright 64/64 – commit kèm tệp này
- 10/12/2026 – chặng 7 – nhánh `phat-hanh` cho Vibe Host triển khai từ GitHub, `npm run day-phat-hanh` (QĐ-37); mở PR giai-doan-2 → main – npm test 83/83 – commit kèm tệp này
- 10/12/2026 – QĐ-38 – áp dụng đề xuất thành chỗ sửa, bản đã sửa sạch (`BanSach`), ca tích hợp + Playwright; hàm mở hộp chọn tệp trong ca bàn phím thử tối đa 3 lần – npm test 85/85, Playwright 66/66 – commit kèm tệp này
- 10/12/2026 – QĐ-39 – thẻ Tự động (khoá API riêng, 3 nhà cung cấp), thẻ Thủ công, hoạt cảnh tiến độ; L-006, L-007 – npm test 90/90, Playwright 70/70 – commit kèm tệp này
- 10/12/2026 – QĐ-40 – chủ dự án chỉ ra QĐ-39 sai yêu cầu (khoá API); gỡ hẳn, CSP về `'self'`, thẻ Tự động: Đăng nhập bằng Claude → bản claude.ai; L-008; tài liệu bàn giao `docs/ban-giao-du-an-claude.md` – npm test 91/91, Playwright 70/70 – commit kèm tệp này
- 10/12/2026 – QĐ-41 – đăng bản thử claude.ai (151 tệp, khai báo db/user/sample/downloads), điền link vào `index.html`, ca Playwright tự đặt meta – npm test 91/91, Playwright 70/70 – commit kèm tệp này
- 17/12/2026 – chặng 7 – kiểm Vibe Host: tên miền chạy, bản đang phát c87567d (L-008); đóng gói 5515bdc, đẩy nhánh phat-hanh; luồng rà nhanh văn bản mẫu trên trang thật đạt, mọi yêu cầu cùng tên miền, không lỗi console – npm test 91/91
- 17/12/2026 – chặng 7 – kiểm sau triển khai lại: trolyvanban.id.vn và địa chỉ tạm đều phát 5515bdc, `connect-src 'self'`, có dấu ban-phat-hanh, TroLyQuaApi.js 404; rà nhanh văn bản mẫu đạt, 151 yêu cầu cùng tên miền, không lỗi console – không đổi mã
- 17/12/2026 – chủ dự án duyệt bản cuối; gộp tua nhanh `giai-doan-2` vào `main` – npm test 91/91, npm audit 0 lỗ hổng
- 17/12/2026 – QĐ-42 – biểu tượng (BieuTuong, 27 hình) và hiệu ứng nút, thẻ việc, khay, liên kết đầu trang, màn Nhờ AI; chạy thử trang chủ, màn Nhờ AI (hai thẻ, sao chép gói) – npm test 91/91, Playwright đạt – commit kèm tệp này. Chờ ý kiến chủ dự án: gửi một lần cả 5 phần, truyền gói qua link nút Mở AI (chạm thiết kế mục 9, QĐ-10, QĐ-18)
- 17/12/2026 – QĐ-43 (chủ dự án chọn đề xuất 1 + 2) – nút “Sao chép và mở ChatGPT/Gemini/Claude” (chép gói rồi mở trang chủ AI, không kèm dữ liệu); mỗi phần gói 30.000 ký tự (trước 12.000); dán chung nhiều câu trả lời một lần, phần lỗi được nêu tên kèm nút sao chép câu nhắc sửa. Sửa kèm **L-009** (gói nhiều phần: dán phần 2…N vẫn ghi nhận phần 1, các phần sau chờ mãi – bản đang chạy trên Vibe Host có lỗi này). Ca mới: `kiem-thu/tich-hop/dan-nhieu-cau-tra-loi.test.js`, `[QĐ-43]` trong `nghiem-thu-ai.spec.js`. Người dùng cần bấm Triển khai lại trên Vibe Host sau khi nhánh `phat-hanh` được đẩy
- 17/12/2026 – cập nhật bản thử claude.ai (artifact QĐ-41) lên `449f200` theo lệnh chủ dự án: đăng 11 tệp đổi (QĐ-42, QĐ-43, L-009, thêm `BieuTuong.js`, `phien-ban.json`), các tệp khác trùng mã băm nên giữ; `index.html` của artifact giữ nguyên (chỉ khác thẻ meta liên kết, bản claude.ai không dùng). Đổi nút “Sao chép và mở …” sang liên kết thường (khung artifact chặn `window.open`) – npm test 96/96, Playwright ca QĐ-43 đạt Chrome, Edge. Chưa mở thử được artifact (trình duyệt của Claude Code không đăng nhập claude.ai) – chủ dự án tự mở kiểm
- 17/12/2026 – QĐ-44 – bù bản thử claude.ai: phông chữ (10 tệp tải lên làm tài sản artifact, `phong-chu.css` bản claude.ai trỏ `/_blob/…`), “Thử với văn bản mẫu” chạy được (bản `to-trinh-thu.docx.json`); artifact cập nhật lên `c0c63cd`, thêm quyền `assets` – npm test 99/99, Playwright 74/74 (ca `[QĐ-44]` giả máy chủ không phục vụ .docx, .woff2). Chưa mở thử được artifact thật (trình duyệt Claude Code không đăng nhập claude.ai) – chủ dự án tự kiểm phông và nút văn bản mẫu
- 17/12/2026 – QĐ-45, QĐ-46 – làm mới giao diện (đầu trang màu mực, nền giấy hoa văn CSS, trang chủ bỏ dải 7 bước thay bằng quy trình 4 bước) và màn “Tuỳ chỉnh giao diện” cho người quản trị (chữ, 4 màu có kiểm tương phản, phông, cỡ chữ, căn lề, hình nền; lưu IndexedDB `giaoDien` / claude.ai `cau-hinh/giao-dien`; xuất `kho-tinh/giao-dien/tuy-chinh.json` cho mọi người). `npm test` 107/107, Playwright 76/76 (Chrome, Edge); chạy thử bản đóng gói: chọn bảng màu, đổi tên, lưu, nạp lại giữ nguyên, về mặc định.
- 17/12/2026 – L-010 – bản claude.ai: thông tin đơn vị nay dùng chung `cau-hinh/don-vi` (chủ sở hữu ghi, mọi người đọc; đọc được bản riêng kiểu cũ; “Xoá dữ liệu” không đụng cấu hình chung); `LuuCauHinh`, `NhapCauHinh` cần quyền quản trị. `npm test` 109/109.
- 17/12/2026 – QĐ-47 – dùng đủ chức năng trên điện thoại: bỏ ẩn màn `ChiMayTinh`, bố cục ≤ 600 px; ca mới `dien-thoai.spec.js`. `npm test` 109/109, Playwright 82/82 (Chrome, Edge).
- 18/12/2026 – QĐ-48 – làm lại luồng Tổng hợp số liệu 3 bước (dòng thời gian thẻ kỳ, bảng “Trước khi trích”, thanh gán dính, thẻ kết quả có chuỗi lũy kế) và cột duyệt màn Kết quả (tiến độ, lọc nhanh, lọc chi tiết thu gọn); ca mới `tong-hop-buoc.spec.js`. `npm test` 109/109, Playwright 86/86 (Chrome, Edge); chạy thử bản đóng gói với 5 báo cáo giả ca-02, chụp màn ở khổ 1366 px. Chủ dự án đồng ý: đóng gói f875d2c, đẩy nhánh `phat-hanh` (commit fc1fae4); chờ người dùng bấm Triển khai lại trên Vibe Host
- 18/12/2026 – QĐ-49 – rà soát dự thảo: tự căn chỉnh thể thức NĐ 30 không dùng AI (khổ A4, lề 20/20/30/20 mm, căn đều, lùi đầu dòng 1 cm, cách đoạn ≥ 6 pt), mỗi loại một mục “✓ Căn chỉnh” ở bước Thể thức; bản sửa ghi thay đổi định dạng có theo dõi (Word hiện “Formatted: …”), bản sạch áp luôn. Ca mới `can-chinh-the-thuc.test.js`. Mở bản sửa, bản sạch bằng Word (khổ Letter → A4, lề đúng, đoạn Justified, First line 1 cm). Đề xuất 12 quy định NĐ 30 tự sửa được thêm và OCR (Tesseract.js tự phục vụ) ở `docs/de-xuat-the-thuc-ocr.md` – chờ chủ dự án chọn.
