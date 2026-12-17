# Sổ theo dõi lỗi – Web "Trợ lý thẩm định dự thảo" (giai đoạn 2)

Luồng phụ trách: **4. Sửa lỗi** · Lập ngày: 08/12/2026 · Phiên bản sổ: 1.1 (luồng 1 cập nhật theo thiết kế 1.0, 08/12/2026)
Nguồn chuẩn: `docs/thiet-ke-giai-doan-2.md` bản 1.0 (mục 4.5 ngoại lệ → giao diện, 6.3 bảng 28 mã lỗi, 8.2 danh mục class, 8.4 bảng định vị). Khi sổ này lệch với thiết kế, **thiết kế thắng**; ghi nhận chỗ lệch bằng [CHUYỂN LUỒNG] gửi luồng 1.
Nơi lưu: `docs/so-loi.md` trong kho mã; mọi cập nhật trạng thái đi kèm commit. Bản trong Project knowledge chỉ là bản sao.

---

## 1. Sổ lỗi

| Mã | Ngày nhận | Mức độ | Phiên bản · môi trường | Tóm tắt | Mã lỗi hiển thị | Module (tầng / tệp) | Luồng xử lý | Trạng thái | Ca hồi quy | Commit sửa | Ngày đóng |
|---|---|---|---|---|---|---|---|---|---|---|---|
| L-001 | 09/12/2026 | Nặng | bản phát hành chưa đánh số · độc lập/Chrome, Edge | Xem lại nhãn: sau mỗi lần bấm “Gán”, ô “Gán vào chỉ tiêu” quay về chỉ tiêu đầu và “Gán vào ô” về “Trong kỳ” → số gán sau rơi nhầm chỉ tiêu (đi vòng: chọn lại trước mỗi lần gán). Phát hiện khi viết ca AC-19 | – | `giao-dien/man-hinh/ManHinhXemLaiNhan.js` | Claude Code | Chờ kiểm (chạy lại trên bản Vibe Host) | `[L-001] Xem lại nhãn: chỉ tiêu và ô đang chọn để gán giữ nguyên sau mỗi lần bấm Gán` (`kiem-thu/trinh-duyet/tong-hop-tay.spec.js`) | 8b1af32 | |
| L-002 | 09/12/2026 | Nặng | chưa đánh số · độc lập/Chrome, Edge | Sửa đổi AI có `cu` không có ở đoạn, sai lần xuất hiện, đoạn không có: bị bỏ mất (chỉ báo cảnh báo); đoạn đã đổi chữ so với lúc tạo gói vẫn được áp. AC-14 yêu cầu chuyển thành đề xuất kèm ghi chú | E_KHONG_TIM_THAY_NEO | `nghiep-vu/ai/BoTiepNhanKetQuaAI.js` | Claude Code | Chờ kiểm (bản Vibe Host) | `[L-002] [AC-14] …` (`kiem-thu/tich-hop/nhan-ket-qua-ai.test.js`) | ce437da | |
| L-003 | 09/12/2026 | Nặng | chưa đánh số · độc lập/Chrome, Edge | Nhãn nguồn AI thiếu ngày (“AI dẫn ngày …, chưa mở kiểm”), thuvienphapluat.vn không ghi “nguồn thứ cấp”, đề xuất AI nhắc văn bản có trong thư viện không lấy nguồn là thư viện (AC-05, QĐ-11) | E_THIEU_NGUON | `nghiep-vu/phap-ly/BoKiemTraNguon.js`, `dich-vu/DichVuTroLy.js` | Claude Code | Chờ kiểm (bản Vibe Host) | `[L-003] [AC-05] …` (`kiem-thu/tich-hop/nhan-ket-qua-ai.test.js`) | ce437da | |
| L-004 | 09/12/2026 | **Chặn** | chưa đánh số · độc lập/Chrome, Edge | Bật “Che dữ liệu cá nhân” nhưng số định danh (và số điện thoại) đứng ngay trước dấu chấm cuối câu hoặc dấu phẩy không bị che, lọt nguyên vào gói gửi AI (AC-20). Bản đã đưa lên Vibe Host trước ngày sửa có lỗi này | – | `nghiep-vu/ai/BoCheDuLieuCaNhan.js` | Claude Code | Chờ kiểm (bản Vibe Host) | `[L-004] …` (`kiem-thu/don-vi/che-du-lieu-ca-nhan.test.js`) | c5aae17 | |
| L-005 | 09/12/2026 | Nặng | chưa đánh số · độc lập/Chrome, Edge | Dán câu trả lời không có khối kết quả: thông báo dùng chữ “JSON”, “maGoi” (thiết kế mục 1.4 cấm thuật ngữ kỹ thuật; AC-10) | E_KET_QUA_SAI_DINH_DANG | `tro-ly/TrinhPhanTichKetQuaAI.js` | Claude Code | Chờ kiểm (bản Vibe Host) | `[L-005] …` (`kiem-thu/tich-hop/ma-loi.test.js`) | f6c903e | |
| L-006 | 10/12/2026 | Nặng | chưa đánh số · độc lập/Chrome · ChatGPT | AI trả đề xuất thiếu `van_de`, `de_xuat`, `neo` (người dùng chụp màn: “Bỏ qua de_xuat[0] (đoạn 16): thiếu van_de, de_xuat, neo” ×5). Câu lệnh `lam-sach.md` chỉ nói “ghi vào de_xuat” mà không nêu các trường | – | `loi-nhac/lam-sach.md` | Claude Code | Đã sửa: nêu đủ 6 trường và ví dụ một mục đề xuất | `[L-006] …` (`kiem-thu/tich-hop/nhan-ket-qua-ai.test.js`) | (commit fix tro-ly) | 10/12/2026 |
| L-007 | 10/12/2026 | Nặng | chưa đánh số · độc lập/Chrome | Câu trả lời có mục thiếu trường: cảnh báo dùng tên trường kỹ thuật (“de_xuat[0]”, “van_de”); “Sao chép câu nhắc sửa” bảo AI trả lời lại cả gói nhưng gói đã ở trạng thái Đã nhận nên dán vào luôn bị từ chối | E_SAI_MA_GOI | `dich-vu/DichVuTroLy.js`, `tro-ly/TrinhPhanTichKetQuaAI.js`, `tro-ly/TrinhDungLoiNhac.js`, `loi-nhac/sua-ket-qua.md` | Claude Code | Đã sửa: cảnh báo bằng lời thường (“3 mục AI trả lời thiếu nội dung…”); gói còn mục thiếu được nhận **một lần bổ sung** chỉ gồm các mục bị nêu; nhận xong khoá lại | `[L-007] …` (`kiem-thu/tich-hop/nhan-ket-qua-ai.test.js`) | (commit fix tro-ly) | 10/12/2026 |
| L-008 | 10/12/2026 | **Chặn** (trái thiết kế) | commit f4fb6f0, c87567d · độc lập (bản Vibe Host 9faa3ae) | Bản độc lập có ô nhập khoá API và gọi thẳng API Claude/ChatGPT/Gemini (QĐ-39): trái QĐ-09 (không key), QĐ-18 (văn bản chỉ rời máy qua tay cán bộ), thiết kế 3.3 (dùng gói cá nhân, không key), AC-12 (0 yêu cầu ra ngoài). Nguyên nhân: Claude Code không đối chiếu thiết kế 3.3 trước khi làm, tự thay “đăng nhập bằng tài khoản AI” bằng khoá API | – | `tro-ly/TroLyQuaApi.js`, `dich-vu/DichVuTroLy.js`, `index.html`, `giao-dien/man-hinh/ManHinhCauNoi.js` | Chủ dự án phát hiện → Claude Code | Đã sửa (QĐ-40): gỡ hẳn, CSP về `'self'`, thẻ Tự động dẫn sang bản claude.ai | `[L-008] …` (`kiem-thu/tich-hop/tu-dong-ai.test.js`, `kiem-thu/trinh-duyet/tu-dong-ai.spec.js`) | (commit fix tro-ly L-008) | 10/12/2026 |
| L-009 | 17/12/2026 | Nặng | commit 186176b · độc lập, claude.ai | Gói nhiều phần (Rà soát): dán câu trả lời phần 2…N, trang vẫn ghi “đã nhận” cho phần 1, các phần sau còn “chờ” mãi, bước không sang Đã xong. Nguyên nhân: `BoTiepNhanKetQuaAI.DanhDauDaNhan` tìm gói theo mã gói (các phần cùng mã) nên luôn trúng phần 1 | – | `nghiep-vu/ai/BoTiepNhanKetQuaAI.js`, `dich-vu/DichVuTroLy.js` | Claude Code phát hiện khi viết ca QĐ-43 | Đã sửa: đánh dấu đúng phần vừa nhận | `[L-009] …` (`kiem-thu/tich-hop/dan-nhieu-cau-tra-loi.test.js`) | (commit QĐ-43) | 17/12/2026 |
| L-010 | 17/12/2026 | Vừa | commit bf82893 · claude.ai | Thông tin đơn vị (tên cơ quan, người ký) lưu riêng từng người thay vì dùng chung `cau-hinh/don-vi` như thiết kế 7.1: người mở artifact phải tự điền lại; “Xoá dữ liệu” xoá cả cấu hình. Nguyên nhân: `KhoDuLieuClaudeAi.LayDuongDanBoSuuTap` không ánh xạ kho `cauHinh` sang `cau-hinh`; `DichVuCauHinh.LuuCauHinh` không kiểm quyền | E_KHONG_CO_QUYEN (người không phải chủ sở hữu lưu) | `cong/KhoDuLieuClaudeAi.js`, `dich-vu/DichVuCauHinh.js` | Claude Code phát hiện khi làm QĐ-46, chủ dự án duyệt sửa | Đã sửa: kho `cauHinh` → `cau-hinh` (mọi người đọc, chủ sở hữu ghi); chưa có bản chung thì đọc bản riêng kiểu cũ; “Xoá dữ liệu” chỉ xoá dữ liệu riêng; lưu, nhập cấu hình cần quyền quản trị | `[L-010] …` (`kiem-thu/tich-hop/cau-hinh-dung-chung-claude-ai.test.js`) | (commit L-010) | 17/12/2026 |

Ghi chú điền:
- **Mã**: `L-001`, `L-002`… tăng dần, không dùng lại kể cả khi lỗi bị huỷ.
- **Phiên bản · môi trường**: `0.x.y · độc lập/Chrome 1xx` hoặc `0.x.y · claude.ai/Edge`, thêm AI đang chọn nếu lỗi ở bước cần AI.
- **Module**: ghi tầng và tệp đã khoanh vùng, vd `nghiep-vu/so-lieu/MayTinhSo.js`. Chưa khoanh vùng thì ghi `?`.
- **Ca hồi quy**: tên ca kiểm thử có tiền tố mã lỗi, vd `[L-007] làm tròn 2,345 → 2,35` (xem mục 5).
- **Commit sửa**: 7 ký tự đầu của mã commit; nhiều commit thì liệt kê đủ.

## 2. Mức độ

| Mức | Khi nào | Thời hạn xử lý mục tiêu |
|---|---|---|
| **Chặn** | Không hoàn thành được một chức năng MVP (U1–U5) và không có cách đi vòng; **hoặc** vi phạm an toàn dữ liệu: văn bản mật/Đảng lọt qua (AC-04, AC-18), gói AI tạo được khi chưa xác nhận phạm vi, dữ liệu cá nhân lọt khi đã bật che (AC-20), bản độc lập phát sinh yêu cầu mạng ra ngoài (AC-12), người dùng đọc được phiên của người khác (AC-06), tệp xuất ra làm sai nội dung văn bản | Dừng phát hành; sửa trước mọi việc khác |
| **Nặng** | Chức năng chạy sai nhưng có cách đi vòng; kết quả lệch bộ đối chứng (AC-02, AC-07); mất kết quả các bước đã xong (AC-08); hiện thông báo kỹ thuật thô (AC-10) | Sửa trước lần phát hành kế tiếp |
| **Nhẹ** | Sai chữ, lệch bố cục, khó dùng nhưng không sai kết quả | Gom vào đợt sửa định kỳ |

Lỗi dính tới an toàn dữ liệu luôn xếp **Chặn**, không hạ mức vì "hiếm gặp".

## 3. Trạng thái

```
Mới → Đã tái hiện → Đã khoanh vùng → Đang sửa → Chờ kiểm → Đã đóng
                                                   ↘ (kiểm không đạt) → Đang sửa
Nhánh rẽ: Không tái hiện được · Trùng (L-xxx) · Chuyển luồng 1/2/3 · Không sửa (ghi lý do)
```

- **Chờ kiểm**: đã có commit và ca hồi quy chạy đạt, chờ chạy lại trên artifact bản thử.
- **Đã đóng**: đạt trên bản thử; ghi ngày đóng. Lỗi chỉ được đóng khi có ca hồi quy, trừ lỗi giao diện thuần không tự động hoá được (ghi "kiểm tay" và bước kiểm).
- **Chuyển luồng**: ghi luồng nhận và ngày gửi khối [CHUYỂN LUỒNG]; khi luồng kia xong thì quay lại "Chờ kiểm".

## 4. Quy trình với mỗi lỗi

1. **Tiếp nhận** theo mẫu báo lỗi (mục 7); thiếu nhật ký hoặc thao tác thì hỏi lại, chưa ghi mức độ chính thức.
2. **Tái hiện** bằng dữ liệu giả (bộ đối chứng giai đoạn 1 trong `kiem-thu/doi-chung/` hoặc tệp giả tạo mới). Không dùng văn bản thật.
3. **Khoanh vùng** theo mục 6 dưới đây (đối chiếu mục 8.4 thiết kế). Xác định nguyên nhân thuộc **code** hay **thiết kế/hợp đồng API**.
4. **Sửa trong đúng module**; không sửa module khác trong cùng commit. Nguyên nhân thuộc thiết kế, lược đồ dữ liệu, hợp đồng API → dừng, gửi [CHUYỂN LUỒNG] luồng 1.
5. **Thêm ca hồi quy** vào `kiem-thu/`: ca phải **thất bại trước khi sửa** và **đạt sau khi sửa**.
6. **Báo cáo [MODULE XONG]** kèm mã lỗi, commit, ca hồi quy; cập nhật dòng trong sổ.

Thông điệp commit: `fix(<module>): <mô tả ngắn> (L-xxx)`.

## 5. Quy ước ca hồi quy (đã chốt – thiết kế 1.0 mục 10)

- Đặt ca vào thư mục theo cấp: logic thuần → `kiem-thu/don-vi/`; hợp đồng `PhanHoi`/lược đồ → `kiem-thu/hop-dong/`; nhiều tầng hoặc xuất tệp → `kiem-thu/tich-hop/`; cần trình duyệt thật (mạng, IndexedDB, giao diện) → `kiem-thu/trinh-duyet/`. Không tạo thư mục mới.
- Tên ca bắt đầu bằng mã lỗi: `[L-012] ...` để tìm lại từ sổ.
- Dữ liệu thử của ca đặt cạnh ca, chỉ dữ liệu giả; lỗi cần tầng Cổng thì dùng bản giả trong `kiem-thu/gia/`.

## 6. Khoanh vùng nhanh: triệu chứng → nơi tìm

Bảng này mở rộng mục 8.4 thiết kế cho việc sửa lỗi. Cột "Luồng" là luồng xử lý khi cần làm lại cả module.

| Triệu chứng / mã lỗi hiển thị | Tìm trước ở | Luồng |
|---|---|---|
| E_DINH_DANG_TEP, tệp hợp lệ bị từ chối, đọc .xlsx sai | `cong/TrinhDocTep.js` | 3 |
| E_TEP_QUA_LON sai ngưỡng | `loi/CauHinhUngDung.js` (hằng giới hạn), `dich-vu/DichVuRaSoat.js` | 3 |
| E_VAN_BAN_MAT / E_VAN_BAN_DANG nhận nhầm hoặc bỏ sót | `nghiep-vu/kiem-tra/BoNhanDienVanBan.js`, `nghiep-vu/phien/BuocTiepNhan.js` | 3 · **Chặn** nếu bỏ sót |
| Đánh số đoạn lệch bản Python, mất chữ khi đọc | `van-ban/TaiLieuDocx.js`, `van-ban/DoanVanBan.js` | 3 |
| Phát hiện chính tả/lặp từ/khoảng trắng sai | Dữ liệu `du-lieu/*.json` trước; rồi `nghiep-vu/kiem-tra/QuyTac<Ten>.js`; chồng lấn → `BoKiemTraTuDong.js` | 3 |
| Sai phép tính, làm tròn, đọc số bằng chữ | `nghiep-vu/so-lieu/SoThapPhan.js`, `MayTinhSo.js`, `BoKiemTraSoLieu.js` | 3 |
| Tổng hợp lũy kế sai, mức tin cậy sai (AC-07), E_THIEU_MOC_LUY_KE | `nghiep-vu/so-lieu/BoTongHopSoLieu.js`, `BoTrichSoLieu.js` | 3 |
| Thể thức báo sai (lề, phông, khổ giấy) | `nghiep-vu/noi-dung/BoKiemTraTheThuc.js`, `van-ban/DinhDangND30.js` | 3 |
| Câu hỏi gửi AI sai ý, AI trả lời lạc đề | `loi-nhac/*.md` | 3 |
| E_KET_QUA_SAI_DINH_DANG, E_SAI_MA_GOI nhận nhầm/bỏ sót | `tro-ly/TrinhPhanTichKetQuaAI.js` | 3 |
| E_THIEU_NGUON, nhãn "AI dẫn …, chưa mở kiểm" hay "nguồn thứ cấp" sai | `nghiep-vu/phap-ly/BoKiemTraNguon.js`, `du-lieu/cau-hinh-mac-dinh.json` (`nguon_tra_cuu`) | 3 |
| Sửa đổi từ AI áp sai chỗ, không bị chuyển thành đề xuất (AC-14) | `nghiep-vu/ai/BoKiemNeo.js`, `BoTiepNhanKetQuaAI.js` | 3 · **Chặn** nếu sai nội dung |
| Dữ liệu cá nhân lọt vào gói khi đã bật che, khôi phục sai (AC-20) | `nghiep-vu/ai/BoCheDuLieuCaNhan.js`, `du-lieu/mau-du-lieu-ca-nhan.json` | 3 · **Chặn** nếu lọt |
| Tạo được gói AI khi chưa xác nhận phạm vi (E_CHUA_XAC_NHAN_PHAM_VI) | `dich-vu/DichVuTroLy.js` | 3 · **Chặn** |
| Gói lệnh chia sai, vượt giới hạn ký tự | `tro-ly/TrinhDungLoiNhac.js`, `loi/CauHinhUngDung.js` | 3 |
| E_KHONG_SAO_CHEP_DUOC | `cong/BoNhoTam.js` | 3 |
| E_TRO_LY_KHONG_KHA_DUNG, danh sách AI sai theo môi trường | `tro-ly/BoChonTroLy.js`, `cong/CongNenTang.js` (`LayMoiTruong`) | 3 |
| E_CLAUDE_TU_CHOI, E_GIOI_HAN_CLAUDE, thử lại vô hạn | `tro-ly/TroLyClaudeTrenClaudeAi.js` | 3 |
| Đề xuất pháp lý không nguồn mà không mang "Cần xác minh" (AC-05) | `nghiep-vu/phap-ly/BoKiemTraNguon.js`, `BoThamDinhPhapLy.js` | 3 · **Chặn** |
| Tệp .docx xuất ra hỏng, Word báo lỗi, sửa sai chỗ (AC-03), E_KHONG_TIM_THAY_NEO, E_CHONG_LAN | `van-ban/TrinhSuaDoiTheoDoi.js`, `TrinhChuThich.js`, `TrinhTrangTheoDoi.js` | 3 · **Chặn** nếu sai nội dung |
| Phiếu trình sai thể thức | `van-ban/TrinhTaoPhieuTrinh.js`, `DinhDangND30.js` | 3 |
| E_XUAT_TEP, E_NGUOI_DUNG_TU_CHOI_TAI | `cong/TaiXuong.js` | 3 |
| E_SAI_THU_TU_BUOC, tải lại trang không tiếp tục được bước cuối hay mất gói đang Chờ AI (AC-15) | `nghiep-vu/phien/PhienRaSoat.js`, `nghiep-vu/kho/KhoPhienRaSoat.js`, `KhoBanGoc.js` | 3 |
| E_HET_DUNG_LUONG, phiên cũ không tự dọn sau 90 ngày, "Xoá dữ liệu trên máy này" còn sót (AC-16) | `cong/KhoDuLieuTrinhDuyet.js`, `nghiep-vu/kho/KhoPhienRaSoat.js`, `dich-vu/DichVuCauHinh.js` | 3 |
| E_MAT_KET_NOI_DU_LIEU, mất dữ liệu phiên, mở phiên cũ lỗi lược đồ | `cong/KhoDuLieuClaudeAi.js` hoặc `cong/KhoDuLieuTrinhDuyet.js`; `ChuyenDoiLuocDo` trong `nghiep-vu/kho/` | 3 |
| Người A thấy phiên người B (AC-06), người dùng sửa được thư viện | `cong/KhoDuLieuClaudeAi.js` (đường dẫn `data/users/<id>/danh-sach/phien/<phienId>`, mục 7.1), khai báo quy tắc `db`, `dich-vu/DichVuThuVien.js`; trường hợp không có `user`/`db`: `cong/CongNenTang.js`, `loi/BoChuaDichVu.js` (chọn kho) | 3 · **Chặn** |
| E_DAU_VAO khi giao diện gửi đúng | `dich-vu/TrinhKiemTraHopDong.js`, `hop-dong/v1/*.schema.json` → nếu lược đồ sai: **luồng 1** | 3 / 1 |
| E_KHONG_XAC_DINH, hiện "undefined" hoặc stack trace (AC-10) | `dich-vu/DichVuCoSo.js` (`BocPhanHoi`), `loi/LoiUngDung.js`, rồi lỗi gốc trong nhật ký | 3 |
| Bản độc lập có yêu cầu mạng ra ngoài (AC-12) | `index.html` (CSP meta), `_headers` trong `phat-hanh/doc-lap/`, `thu-vien-ngoai/`, `giao-dien/kieu.css` (phông), mọi `import`, `cong/` | 3 · **Chặn** |
| Đánh số đoạn, đọc XML khác nhau giữa Node và trình duyệt | `cong/TrinhXml.js`, `van-ban/TaiLieuDocx.js` | 3 |
| Sai chữ, bố cục, màu, trạng thái giao diện không khớp mục 4.5, kéo thả/bàn phím (AC-11) | `giao-dien/man-hinh/ManHinh<Ten>.js`, `giao-dien/thanh-phan/ThanhPhan<Ten>.js`, `giao-dien/kieu.css`, `design-token.css` | 2 |
| Chữ từ dữ liệu/AI chèn được HTML | Thành phần giao diện liên quan (phải dùng `textContent`) | 2 · **Chặn** |
| Vi phạm quy ước tên (AC-09) | Tệp bị báo bởi `cong-cu/KiemTraTenGoi.js` | tại chỗ |

Quy tắc khoanh vùng: lần theo nhật ký từ tầng cao xuống thấp (Giao diện → Dịch vụ → Nghiệp vụ → Văn bản → Lõi & Cổng); sửa ở **tầng thấp nhất có lỗi**, không vá ở tầng trên để che lỗi tầng dưới.

## 7. Mẫu báo lỗi

```
- Mã lỗi theo dõi: L-<số>            (luồng 4 cấp khi tiếp nhận)
- Phiên bản / môi trường: bản độc lập hay bản trên claude.ai; trình duyệt; AI đang chọn
- Màn hình, bước:
- Thao tác đã làm (từng bước):
- Kết quả mong đợi:
- Kết quả thực tế (kèm mã lỗi hiển thị nếu có, vd E_KET_QUA_SAI_DINH_DANG):
- Nhật ký (nút "Sao chép nhật ký"):
- Tệp thử (chỉ dữ liệu giả):
- Mức độ: Chặn / Nặng / Nhẹ
```

Không đính kèm văn bản thật, văn bản mật, dữ liệu cá nhân. Nếu lỗi chỉ xảy ra với văn bản thật: người báo tự tạo bản giả giữ nguyên cấu trúc (bảng, số liệu, định dạng) nhưng thay nội dung.

## 8. Phiếu chi tiết từng lỗi

Mỗi lỗi có một mục dưới đây (mới nhất ở trên):

```
### L-xxx – <tóm tắt>
- Báo lỗi: <dán nguyên mẫu báo lỗi>
- Tái hiện: được / không – tệp thử, các bước
- Khoanh vùng: <tầng / tệp / phương thức>
- Nguyên nhân: code | thiết kế/hợp đồng (→ [CHUYỂN LUỒNG] ngày …)
- Cách sửa: <1–3 dòng>
- Ca hồi quy: <đường dẫn + tên ca>
- Commit: <mã>
- Kiểm trên bản thử: đạt / không – ngày
```

_(chưa có)_

## 9. Chuyển luồng đã gửi

| Ngày | Gửi tới | Nội dung | Kết quả |
|---|---|---|---|
| 08/12/2026 | Luồng 1 | Các điểm thiết kế cần chốt phát hiện khi lập sổ (mục 5 sổ này, danh mục mã lỗi thiếu trạng thái giao diện, nhật ký luôn truy cập được, bản độc lập mở trực tiếp file, …) | Đã xử lý trong thiết kế 1.0 (08/12/2026): mục 5 chốt; 28 mã lỗi đủ trạng thái (mục 4.5); "Sao chép nhật ký" luôn ở chân trang; mở trực tiếp tệp không làm (CC-3) |
