---
name: tham-dinh-du-thao-van-ban
description: Kiểm tra, rà soát, thẩm định và hoàn chỉnh dự thảo văn bản hành chính (tờ trình, báo cáo, kế hoạch, đề án, dự án, quyết định cá biệt, công văn, thông báo) của UBND phường Thanh Hoà, tỉnh Đồng Tháp - làm sạch chính tả, lặp từ, số liệu; thẩm định pháp lý theo nguồn chính thống; xuất bản sửa có Track Changes tô vàng kèm phiếu trình kết quả rà soát đúng thể thức Nghị định 30/2020/NĐ-CP. Dùng khi người dùng gửi file dự thảo và nhờ kiểm tra, rà soát, góp ý, thẩm định, hoàn chỉnh. Không dùng cho văn bản của Đảng.
---

# Thẩm định – hoàn chỉnh dự thảo văn bản hành chính (UBND phường Thanh Hoà)

Trả lời bằng tiếng Việt. `SKILL_DIR` = thư mục chứa file này; chạy script bằng `python3 $SKILL_DIR/scripts/<tên>.py` (cần python-docx).
Liên quan: soạn MỚI báo cáo/nghiên cứu → skill `nghien-cuu-bao-cao-hanh-chinh`; skill này chỉ RÀ SOÁT dự thảo đã có.

## Ranh giới sửa – điều quan trọng nhất

| Loại | Xử lý | Nằm ở đâu trong đầu ra |
|---|---|---|
| Lỗi **chắc chắn**: chính tả, lặp từ, dấu câu/khoảng trắng, quy ước dấu thanh (hoà, thuỷ), viết hoa sai Phụ lục II NĐ 30, số 0 trong ngày tháng, **phép tính sai đã kiểm bằng script**, số bằng chữ lệch số bằng số | **Sửa thẳng** (Track Changes + tô vàng) | Bản sửa + bảng theo dõi "Đã sửa" |
| **Mọi nội dung pháp lý** (căn cứ sai/hết hiệu lực, trái luật, thẩm quyền, tên cơ quan sau sắp xếp), nội dung chưa rõ, mâu thuẫn số liệu không xác định được bên đúng, thể thức trình bày, văn phong | **Không sửa chữ**; gắn chú thích bắt đầu bằng **"ĐỀ XUẤT"** | Comment + bảng theo dõi "Chờ sửa đổi" + Mục 3 phiếu trình |

Không bao giờ tự sửa: tên người (giữ theo giấy tờ), số hiệu văn bản, trích dẫn nguyên văn trong ngoặc kép, số liệu gốc không có phép tính chứng minh. Phân vân → đưa về ĐỀ XUẤT.

## Bước 0 – Tiếp nhận

1. Lấy file dự thảo (.docx). `.doc` → `soffice --headless --convert-to docx`. Chỉ có PDF → rà soát được nhưng không Track Changes được: báo người dùng, xin bản .docx; nếu không có thì chỉ lập phiếu trình.
2. Làm việc trên **bản sao** trong thư mục làm việc; không sửa file gốc.
3. `python3 $SKILL_DIR/scripts/trich_van_ban.py du_thao.docx -o van_ban.txt` → đọc TOÀN BỘ văn bản (số trong ngoặc vuông là số đoạn, dùng cho mọi bước sau).
4. `python3 $SKILL_DIR/scripts/kiem_tra_tu_dong.py du_thao.docx --json tu_dong.json` → nếu `canh_bao` có **văn bản Đảng** hoặc **dấu độ mật**: DỪNG, nói rõ lý do, không xử lý tiếp.
5. Khảo sát ngắn — MỘT lần AskUserQuestion, chỉ hỏi phần chưa biết (bỏ qua nếu người dùng đã nói, hoặc phiên không có người: tự chọn mặc định và ghi rõ ở đầu kết quả):
   - Phạm vi: **Thẩm định đầy đủ** (mặc định) / Rà nhanh (chỉ Bước 1–2, không thẩm định pháp lý).
   - Người ký phiếu trình: Trưởng phòng (đơn vị nào) / Phó Chủ tịch / Chủ tịch; họ tên (được để trống).
   - Có cần **tổng hợp số liệu** từ báo cáo khác không (mẫu còn chỗ trống, hoặc số liệu cần cập nhật)? Nếu có: gửi các báo cáo nguồn của kỳ này **và báo cáo đã ban hành của kỳ trước** (mốc lũy kế); lũy kế tính từ đầu năm hay từ mốc nào. Yêu cầu bổ sung?
6. Tạo task list (TaskCreate) theo các bước dưới.

## Bước 1 – Làm sạch dữ liệu

- Xem `tu_dong.json`: `sua_doi_de_nghi` là các lỗi chắc chắn, đã loại chồng lấn → đưa thẳng vào `sua_doi`. Mục `phat_hien` có `chac_chan: false` (lặp từ nghi từ láy, nghi tên người, ngày không tồn tại…) → tự đánh giá: chắc chắn thì đưa vào `sua_doi`, không thì `de_xuat`.
- Tự đọc kỹ toàn văn để bắt lỗi script không bắt được: sai chính tả khác, thiếu/thừa chữ, lặp ý, câu cụt, dùng sai từ (dành/giành, sát/xát…), viết hoa (xem `references/the-thuc-nd30.md` mục 3).
- Ghi mỗi lỗi: `doan`, `cu` (chuỗi đúng như trong đoạn gốc), `moi`, và `vi_tri` (nếu có) hoặc `lan` (lần xuất hiện thứ mấy trong đoạn gốc). Chèn thêm chữ: `chen_sau` + `moi`.

## Bước 1b – Tổng hợp số liệu (chỉ khi có yêu cầu tổng hợp hoặc mẫu còn chỗ trống)

Đọc `references/tong-hop-so-lieu.md` trước. Cốt lõi: số liệu nguồn thường có cả **số trong kỳ** và **số lũy kế**; không bao giờ cộng số lũy kế như số trong kỳ.
1. Chỗ cần điền: mục `cho_trong` trong `tu_dong.json` (dấu …, xxx, [ ], ô bảng trống); ngoài ra số cũ của kỳ trước còn sót trong mẫu (Claude tự nhận ra khi đọc).
2. `python3 $SKILL_DIR/scripts/trich_so_lieu.py <các báo cáo nguồn và báo cáo kỳ trước> --json ung_vien.json` → mọi con số kèm gợi ý nhãn `ky_nay` / `luy_ke` / `khong_ro` và câu gốc; kèm danh sách văn bản (số hiệu) đã bỏ trùng cho phần nội dung chữ. `.doc`/`.xls` → chuyển sang `.docx`/`.xlsx` trước.
3. Claude đọc câu gốc, lập `so_lieu.json` (mẫu trong file tham chiếu): khai báo nguồn (đánh dấu `la_moc` cho báo cáo kỳ trước), chỉ tiêu (`dong_chay` / `ton` / `ty_le`), giá trị từng nguồn, vị trí điền (`dien_vao`). Số không rõ nhãn ghi vào `khong_ro` – **không tự gán**.
4. `python3 $SKILL_DIR/scripts/tong_hop_so_lieu.py so_lieu.json --gop-vao ket-qua-ra-soat.json --xlsx Bang-tong-hop-so-lieu.xlsx`
   → kiểm đẳng thức Lũy kế(n) = Lũy kế(n−1) + Trong kỳ(n); suy số thiếu; phán đoán số không nhãn; tính số kỳ này hai cách (cộng số trong kỳ / chênh lệch lũy kế với mốc); xếp mức **Chắc chắn** (điền thẳng), **Khá chắc** (điền + chú thích kiểm tra), **Nghi ngờ** (không điền, ĐỀ XUẤT). Mục điền có mã `TH…`, tự gộp vào ket-qua-ra-soat.json.
5. Đọc kỹ bảng in ra: cảnh báo "lệch lũy kế", "giống hệt kỳ trước – nghi chưa cập nhật", "hai cách tính lệch" phải được nêu trong chat khi bàn giao. Nội dung chữ (văn bản đã ban hành, tham mưu): Claude liệt kê đầy đủ, bỏ trùng theo số hiệu, đưa vào `sua_doi` (chèn) hoặc `de_xuat`.
6. Gửi kèm `Bang-tong-hop-so-lieu.xlsx` khi bàn giao.

## Bước 2 – Số liệu (máy tính, không tính nhẩm)

- `python3 $SKILL_DIR/scripts/kiem_tra_so_lieu.py bang du_thao.docx` – dòng Tổng/Cộng của mọi bảng. Bảng có dòng nhóm/tiểu mục → tự xem lại cấu trúc trước khi kết luận.
- Liệt kê MỌI con số được tính ra trong lời văn (tổng, hiệu, %, tăng/giảm so cùng kỳ, % hoàn thành kế hoạch, bình quân, lũy kế) vào `phep_tinh.json` rồi chạy chế độ `kiem` (cú pháp trong đầu file script; số kiểu Việt Nam bọc `vn('1.234,5')`).
- `bang_chu` trong `tu_dong.json` đã đối chiếu số bằng chữ.
- Làm tròn **2 chữ số thập phân** (cau-hinh.json), viết kiểu Việt Nam (1.234,56).
- Sai mà mọi thành phần nằm trong dự thảo → sửa thẳng **kết quả phép tính** (không sửa thành phần), `ly_do` ghi rõ phép tính. Hai chỗ mâu thuẫn không biết bên nào đúng, hoặc lệch so với file số liệu gốc → ĐỀ XUẤT.
- Dự thảo đã có số liệu, người dùng gửi kèm báo cáo nguồn → dùng Bước 1b để tính lại rồi so với số đang ghi: khớp → không làm gì; lệch → ĐỀ XUẤT (đưa số trong dự thảo vào `dien_vao.cu` chỉ khi kết quả "Chắc chắn" và người dùng muốn cập nhật).
- Không có nguồn để đối chiếu → phiếu trình tự ghi "số liệu mới được kiểm tra tính thống nhất nội bộ, chưa đối chiếu nguồn". Có tổng hợp/đối chiếu → khối `van_ban.doi_chieu_nguon = true` (script Bước 1b tự đặt).

## Bước 3 – Thể thức (Nghị định 30/2020/NĐ-CP)

Theo `references/the-thuc-nd30.md`. `tu_dong.json → the_thuc` đã đo khổ giấy, lề, phông, cỡ chữ. Lỗi chữ (số 0 ngày tháng, dấu ; . cuối căn cứ, viết hoa) → sửa thẳng; lỗi định dạng (đậm, nghiêng, cỡ, căn lề, đường kẻ) → ĐỀ XUẤT nhóm "Thể thức", gộp thành ít mục, ghi rõ cần chỉnh gì. Viết tắt chưa giải nghĩa (`viet_tat`, bỏ qua mục `thong_dung`) → Góp ý.

## Bước 4 – Cấu trúc nội dung theo loại văn bản

Theo `references/loai-van-ban.md`: thiếu phần bắt buộc, kiến nghị không rõ, nhiệm vụ thiếu chủ trì/thời hạn, kinh phí thiếu nguồn/định mức, điều thi hành không khớp nơi nhận, mốc thời gian bất hợp lý… → ĐỀ XUẤT ("Nội dung", mức độ "Chưa rõ" hoặc "Góp ý").

## Bước 5 – Thẩm định pháp lý (bỏ qua nếu "Rà nhanh")

Làm theo `references/nguon-phap-ly.md` và `references/sap-xep-bo-may-2025.md`:
1. Với từng văn bản trong `van_ban_vien_dan` (và văn bản Claude tự nhận ra): xác minh số hiệu, ngày, cơ quan, trích yếu, **hiệu lực**, thứ tự căn cứ. Tra theo **thứ tự nguồn**: chinhphu.vn → phapluat.gov.vn → vbpl.vn → congbao.chinhphu.vn → thuvienphapluat.vn → công báo/cổng TTĐT tỉnh Đồng Tháp → cổng xã, phường, nguồn khác → **thư mục nội bộ (thấp nhất)**.
2. Rà các chỗ nội dung phụ thuộc quy định (thẩm quyền, thời hạn, đối tượng, mức chi, thủ tục) – đối chiếu văn bản hiện hành.
3. Rà `tu_loi_thoi` (tên cơ quan, địa danh trước sắp xếp 2025).
4. Mỗi phát hiện → một mục `de_xuat` có `can_cu` (điều, khoản cụ thể) và `nguon` (đường dẫn đã mở + ngày tra cứu). Không mở được nguồn → "Cần xác minh". **Không viết căn cứ từ trí nhớ.**
5. Đề án lớn cần nghiên cứu chính sách rộng → gợi ý người dùng dùng /deep-research cho phần đó.

## Bước 6 – Xuất kết quả

1. Hoàn chỉnh `ket-qua-ra-soat.json` (nên tạo từ Bước 1 và bổ sung dần; **giữ nguyên các mục mã `TH…`** do Bước 1b ghi – chạy lại `tong_hop_so_lieu.py` sẽ tự thay chúng) theo mẫu `references/ket-qua-ra-soat.mau.json` (khối `van_ban`, `phieu_trinh`, `sua_doi`, `de_xuat`, `tom_tat`). Đặt `id` duy nhất; `vi_tri_mo_ta` (vd "Mục II.1, đoạn 2") nếu muốn mô tả vị trí dễ hiểu hơn mặc định.
2. Bản dự thảo đã sửa:
   `python3 $SKILL_DIR/scripts/ap_dung_sua_doi.py du_thao.docx ket-qua-ra-soat.json -o <ten>_ban-sua.docx`
   → sửa có theo dõi (tác giả "Claude rà soát") + tô vàng; chú thích "ĐỀ XUẤT"; trang cuối "BẢNG THEO DÕI NỘI DUNG ĐÃ SỬA ĐỔI VÀ CHỜ SỬA ĐỔI" (ghi rõ xoá trước khi trình ký). Script báo "CẦN XỬ LÝ" → sửa `cu`/`lan`/`doan` rồi chạy lại cho tới khi hết.
3. Phiếu trình:
   `python3 $SKILL_DIR/scripts/tao_phieu_trinh.py ket-qua-ra-soat.json -o Phieu-trinh-ra-soat_<ten>.docx --nhat-ky <ten>_ban-sua_nhat-ky.json`
   → phiếu trình theo thể thức NĐ 30, người ký theo `phieu_trinh` (tên được để trống), Phụ lục bảng theo dõi.
4. Tên file chỉ dùng chữ, số, `_ - .`.

## Bước 7 – Kiểm tra trước khi giao

- `python3 /mnt/skills/public/docx/scripts/office/validate.py <file>` cho cả hai file (nếu có validator); với bản sửa có thể chạy thêm `--khong-phu-luc` ra file tạm rồi validate `--original du_thao.docx --author "Claude rà soát"` để chắc mọi thay đổi đều được theo dõi.
- Chấp nhận thử mọi thay đổi (`/mnt/skills/public/docx/scripts/accept_changes.py`) → `trich_van_ban.py` → đọc lại các đoạn đã sửa: đúng chữ, không mất chữ.
- Chuyển phiếu trình sang PDF (`soffice --headless --convert-to pdf`) và xem ảnh trang đầu: phần đầu, tên loại, chữ ký, phụ lục.
- Mỗi đề xuất pháp lý có căn cứ + nguồn; số đếm trong phiếu trình khớp số mục.
- Văn bản quan trọng (đề án, tờ trình xin kinh phí lớn): nhờ một agent riêng chưa thấy quá trình làm kiểm tra độc lập các đề xuất pháp lý.

## Bước 8 – Bàn giao

- Gửi bằng SendUserFile: `<ten>_ban-sua.docx`, `Phieu-trinh-ra-soat_<ten>.docx` (và `Bang-tong-hop-so-lieu.xlsx` nếu có Bước 1b).
- Trong chat (ngắn): số lỗi đã sửa theo nhóm; số đề xuất theo mức độ; 2–3 vấn đề pháp lý quan trọng nhất; việc người dùng cần làm: duyệt từng thay đổi (Review → Accept/Reject), xử lý các chú thích ĐỀ XUẤT, **xoá trang bảng theo dõi trước khi trình ký**, điền số, ngày, tên người ký phiếu trình.

## Khi người dùng yêu cầu sửa tiếp

Sửa trên chính file đã giao, giữ thể thức; phần sửa của lần này tô vàng (bỏ tô vàng lần trước nếu người dùng không muốn giữ); đặt hậu tố `_sua1`, `_sua2`…; liệt kê ngắn thay đổi trong chat.

## Cấu hình đơn vị

`cau-hinh.json`: tên cơ quan, địa danh, các phòng chuyên môn (cần người dùng xác nhận tên), mẫu người ký, quy ước dấu thanh (`cu` = hoà, thuỷ), làm tròn, viết tắt thông dụng, thứ tự nguồn. Đường dẫn thư mục văn bản nội bộ: hỏi người dùng nếu trống.
Định dạng `ket-qua-ra-soat.json` là giao diện chung – giai đoạn 2 (công cụ web) sẽ dùng lại nguyên khối này.
