# Đề xuất: làm lại Module tổng hợp báo cáo (không AI và có AI)

Ngày 18/12/2026. Tài liệu này chỉ là **đề xuất để chủ dự án duyệt**: chưa sửa mã. Đi kèm `docs/de-xuat-the-thuc-ocr.md` (QĐ-49: căn chỉnh thể thức, OCR) – phần OCR ở đây dùng lại phương án đã nêu ở đó.

## 1. Tóm tắt

Module tổng hợp hiện nay chỉ làm được **một phần** quy trình thực tế: tổng hợp **số liệu** (trong kỳ, lũy kế, kiểm chéo hai cách) và **điền vào chỗ trống “…” của mẫu**. Nó **chưa** làm các việc sau:

- tổng hợp **nội dung chữ** của các báo cáo, bỏ trùng;
- tự **kiểm báo cáo có thuộc kỳ** không;
- tự **gán con số vào chỉ tiêu** – hiện người dùng phải gán tay từng số, hoặc nhờ AI lập bảng;
- tạo **báo cáo tổng hợp hoàn chỉnh** khi không có mẫu – khi đó chỉ ra bảng .xlsx;
- đọc tệp **.doc, .pdf**, hay **OCR**.

Đề xuất làm theo 4 đợt. Đợt 1 không thêm thư viện nào và đã đáp ứng phần lớn phương án A với tệp .docx/.xlsx. Các đợt sau thêm đọc PDF/.doc, OCR, rồi phương án B có AI. Phần **tính số liệu giữ nguyên bộ tính hiện có** (đã trùng 100% bản Python – AC-02, AC-19). Mọi phần tự động mới chỉ **đề xuất**; người dùng vẫn xem lại được trước khi tính.

## 2. So khớp quy trình thực tế với phần mềm hiện tại

| # | Yêu cầu của quy trình thực tế | Hiện có | Khoảng trống |
|---|---|---|---|
| 1 | Đầu vào .doc, .docx, .pdf (có OCR) | .docx, .xlsx | Thiếu .doc, .pdf có lớp chữ, .pdf quét/ảnh (OCR). Thiết kế mục 1.2 và QĐ-05 hoãn PDF sang giai đoạn 3 |
| 2 | Thả các tệp rồi đánh dấu tệp nào là kỳ trước, tệp nào là mẫu | 3 khay riêng: mốc, các kỳ, mẫu | Phải biết trước tệp nào vào khay nào; không đổi vai được sau khi thả |
| 3 | Kiểm báo cáo có thuộc kỳ báo cáo không | Không có | Không đọc ngày, kỳ trong tiêu đề hay tên tệp. Thứ tự chỉ dựa vào tên tệp |
| 4 | Điền **nội dung** báo cáo vào báo cáo tổng hợp, không trùng | Không có | Chỉ điền **số** vào chỗ “…”. Quy tắc của skill gốc “Nội dung chữ: liệt kê đầy đủ, bỏ trùng theo số hiệu” (`references/tong-hop-so-lieu.md` mục 2) chưa được chuyển sang web |
| 5 | Tính chính xác số tăng/giảm trong kỳ, lũy kế | Có: trong kỳ (cộng các kỳ), lũy kế (mới nhất), kiểm chéo hai cách, phán đoán số không nhãn, mức tin cậy. Đúng 100% bản Python | (a) Phải **gán tay** từng số vào chỉ tiêu. (b) Chưa có “tăng/giảm so với kỳ trước” (chênh lệch giữa số trong kỳ này và số trong kỳ của báo cáo kỳ trước) |
| 6 | Tự tổng hợp – ra báo cáo tổng hợp | Có mẫu: điền số → dự thảo → rà soát. Không có mẫu: chỉ ra bảng .xlsx | Không có mẫu thì không ra văn bản |
| 7 | Chỉnh thể thức bằng module có sẵn | QĐ-49: tự căn chỉnh khổ A4, lề, căn đều, lùi đầu dòng, cách đoạn. Dự thảo tạo từ tổng hợp đi qua rà soát nên được áp | Phông, cỡ chữ, giãn dòng, số trang… mới là đề xuất (xem `de-xuat-the-thuc-ocr.md` mục 2) |
| 8 | Có AI: chức năng riêng, câu lệnh chính xác, kết quả tối đa | Phần việc AI `LapBangSoLieu`: AI chỉ lập bảng nhãn số liệu; máy vẫn tự tính | Chưa có phần việc AI cho **nội dung chữ** |
| 9 | Đầu ra .doc hoặc .docx đúng NĐ 30 | .docx | .doc (Word 97–2003) – xem mục 7 |

## 3. Kết quả thử nghiệm khả thi (nguyên mẫu, không thuộc sản phẩm)

Câu hỏi cần trả lời: máy có tự gán số vào chỉ tiêu được không, nếu không dùng AI?

Nguyên mẫu dùng luật đơn giản:
- **Chủ đề** = các từ đứng trước con số trong cùng mệnh đề, đã bỏ các từ nhãn (“trong tuần”, “lũy kế”, “nâng tổng số lên”…). Con số không có chủ đề riêng thì thừa hưởng chủ đề của con số đứng trước nó.
- **Đơn vị** = từ đứng ngay sau con số (hồ sơ, tin bài, triệu đồng…).
- So chủ đề và đơn vị của từng chỗ trống “…” trong mẫu với các con số trong từng báo cáo nguồn.

Kết quả trên bộ đối chứng ca-02 (5 báo cáo giả, 6 chỉ tiêu, 41 giá trị đã gán tay trong `so-lieu.json`):
- **38/41 giá trị đúng có trong nhóm số máy tìm được** cho chỉ tiêu đó.
- 3 giá trị trượt: 2 số nằm trong **bảng** (nguyên mẫu chưa đọc bảng), 1 số lũy kế viết trong ngoặc sau một số trong kỳ cùng chỉ tiêu.

Hạn chế của kết quả này:
- Nguyên mẫu mới đo việc “có tìm thấy” số đúng. Nó chưa đo việc máy **chọn đúng duy nhất** một số khi có nhiều ứng viên.
- Dữ liệu là báo cáo giả, viết rất đều. Báo cáo thật đa dạng hơn nhiều.

Kết luận: tự gán **làm được ở mức đề xuất**, không đủ để tự điền mà không cần người xem. Vì vậy màn “Xem lại nhãn” phải giữ lại, chuyển thành màn **duyệt các gán máy đề xuất**: mục chắc thì đã chọn sẵn, mục chưa chắc thì đánh dấu để người dùng xem. Để đặt ngưỡng tin cậy cho đúng, cần thử trên **báo cáo thật đã xoá thông tin** – xem câu hỏi 6, mục 10.

## 4. Nguyên tắc giữ nguyên (không đổi khi làm lại)

- Bản độc lập không gửi văn bản ra máy nào (`connect-src 'self'`, AC-12). Không dùng dịch vụ OCR hay chuyển đổi trên mạng.
- AI chỉ dùng gói cá nhân của người dùng (thiết kế 3.3, QĐ-06, 09, 18, 40):
  - bản claude.ai gửi tự động bằng tài khoản người mở;
  - bản độc lập dùng cầu nối sao chép/dán;
  - không dùng khoá API.
- **Máy tính số, AI không tính số.** Mọi con số trong văn bản đầu ra lấy từ `BoTongHopSoLieu` (`SoThapPhan`, QĐ-19). AI viết câu có số khác số máy thì số đó bị thay bằng số máy hoặc bị đánh dấu.
- Bộ tính `BoTongHopSoLieu` và khối `tong_hop_so_lieu` không đổi, để giữ AC-02 và AC-19. Phần mới (tăng/giảm, nội dung chữ) nằm ở **khối riêng**.
- Mục do AI tạo mặc định ở trạng thái “Chờ duyệt” (QĐ-10).
- Văn bản đầu ra đi qua luồng rà soát hiện có: Làm sạch → Số liệu → Thể thức (QĐ-49) → Nội dung → Pháp lý. Như vậy dùng lại toàn bộ các module đã có, không viết module sửa thể thức thứ hai.

## 5. Phương án A – không dùng AI

### A0. Một khay nhận tệp, phân vai tự động, người dùng sửa được

Người dùng thả tất cả tệp vào một khay. Máy tự đoán vai của từng tệp:
- **Mẫu**: có từ 3 chỗ trống “…/xxx” trở lên, hoặc tiêu đề chưa có kỳ.
- **Báo cáo kỳ trước**: kỳ sớm nhất, kỳ kết thúc trước kỳ tổng hợp, hoặc có “đã ban hành”, số ký hiệu đầy đủ.
- **Báo cáo trong kỳ**: các tệp còn lại.

Mỗi thẻ tệp có ô chọn vai (Kỳ trước · Trong kỳ · Mẫu · Bỏ qua) để người dùng sửa. Giữ dòng thời gian của QĐ-48, nhưng xếp theo **ngày đọc được trong tệp** chứ không theo tên tệp.

### A1. Đọc tệp (theo đợt)

| Định dạng | Cách đọc | Đợt |
|---|---|---|
| .docx, .xlsx | Có sẵn (`TaiLieuDocx`, `TaiLieuXlsx`) | – |
| .pdf có lớp chữ | **PDF.js** (Apache-2.0): lấy chữ kèm toạ độ, dựng lại đoạn theo dòng; bảng dựng theo cột toạ độ (độ chính xác trung bình) | 2 |
| .doc (Word 97–2003) | **cfb** của SheetJS (Apache-2.0) mở vỏ tệp, rồi tự viết phần đọc bảng mảnh chữ (piece table) theo đặc tả công khai MS-DOC. Chỉ cần chữ, không cần định dạng, vì .doc chỉ dùng làm báo cáo nguồn | 2 |
| .pdf quét, ảnh | **Tesseract.js** + `vie.traineddata` (Apache-2.0) chạy trong trình duyệt; PDF.js dựng trang thành ảnh. Theo `de-xuat-the-thuc-ocr.md` mục 3 | 3 |

Thư viện `word-extractor` (MIT) đọc được .doc nhưng viết cho Node.js (dùng `Buffer` và đường dẫn tệp). Vì vậy đề nghị chỉ dùng **cfb** cộng phần tự viết, không dùng `word-extractor`.

Mẫu báo cáo vẫn phải là .docx, vì máy cần ghi vào tệp mẫu. Mẫu .doc hoặc .pdf: máy báo người dùng “Lưu thành .docx” trong Word, hoặc dùng khung NĐ 30 (xem A5).

### A2. Nhận diện và kiểm kỳ báo cáo

**Đọc kỳ** của mỗi báo cáo:
- từ tiêu đề, trích yếu: “tuần từ 07/12/2026 đến 13/12/2026”, “tháng 11 năm 2026”, “quý IV”, “6 tháng đầu năm”;
- từ tên tệp, ví dụ `Báo cáo tuần từ 07-12-2026 đến 13-12-2026.docx`;
- từ dòng “…, ngày … tháng … năm …”.

**Kỳ tổng hợp**: người dùng nhập, hoặc máy suy từ mẫu (vd. “tháng 12 năm 2026”).

**Kết luận cho từng tệp**:
- trong kỳ;
- **ngoài kỳ** (tự chuyển sang “Bỏ qua”, có nêu lý do);
- **trùng kỳ** – hai báo cáo cùng một tuần;
- **hở kỳ** – thiếu tuần giữa chuỗi.

Mỗi kết luận hiện ngay trên thẻ tệp. Đây chỉ là cảnh báo; người dùng vẫn đổi được vai.

Hai báo cáo trùng kỳ: đề nghị dùng tệp ngày ký sau, và hỏi người dùng (không tự bỏ).

### A3. Số liệu: tự lập bảng nhãn, giữ nguyên bộ tính

1. **Chỉ tiêu**:
   - có mẫu → mỗi nhóm chỗ trống “…” là một chỉ tiêu (tên lấy từ chủ đề, loại tự đoán: “hiện có/tồn” → số tại thời điểm, “%/tỷ lệ” → tỷ lệ);
   - không có mẫu → chỉ tiêu là các **chủ đề lặp lại ở ít nhất 2 báo cáo**;
   - dùng lại chỉ tiêu kỳ trước nếu mẫu lấy từ Thư viện mẫu (`chiTieuLanTruoc` đã có).
2. **Tự gán số**: theo chủ đề, đơn vị, nhãn (trong kỳ/lũy kế – `BoTrichSoLieu` đã gợi ý), cột bảng. Mỗi gán mang một điểm tin cậy.
3. **Màn duyệt**: “Xem lại nhãn” thành danh sách gán máy đề xuất.
   - Gán chắc: đã chọn sẵn.
   - Gán chưa chắc: tô vàng, có các phương án.
   - Người dùng chỉ cần xem lại phần chưa chắc.
   - Gán tay như hiện nay vẫn làm được.
4. **Tính**: `BoTongHopSoLieu` như hiện nay.
5. **Tăng/giảm** (mới, khối riêng):
   - so với kỳ trước: số trong kỳ này trừ số trong kỳ của báo cáo kỳ trước;
   - nếu có số lũy kế cùng kỳ năm trước thì thêm “so cùng kỳ”;
   - tính bằng `SoThapPhan`, sinh câu như “tăng 12 hồ sơ (14,1%) so với tháng trước”.

### A4. Nội dung chữ: gom theo đề mục, bỏ trùng (mới)

1. **Tách cấu trúc** mỗi báo cáo thành cây đề mục: I., II. / 1., 2. / a), b) / gạch đầu dòng, theo đánh số chữ và đánh số tự động của Word. Dưới mỗi đề mục là các **ý** (đoạn, gạch đầu dòng).
2. **Khung đích**: lấy từ mẫu; không có mẫu thì lấy báo cáo kỳ trước; không có cả hai thì dùng khung NĐ 30.
3. **Khớp đề mục** nguồn với đề mục đích:
   - chuẩn hoá chữ (bỏ dấu câu, số thứ tự, viết thường);
   - so độ giống theo cụm từ;
   - đề mục không khớp đưa vào phần “Nội dung khác – cần xem lại”, không mất ý.
4. **Gom ý** theo thứ tự thời gian.
5. **Bỏ trùng** (bỏ rồi vẫn còn ghi nguồn):
   - trùng **số hiệu văn bản** (quy tắc skill gốc);
   - trùng gần đúng: độ giống từ ngữ vượt ngưỡng, giữ bản của **kỳ mới nhất**;
   - ý chỉ chứa số liệu của chỉ tiêu đã tổng hợp → thay bằng **một câu số liệu tổng hợp**, không lặp số từng tuần.
6. **Màn duyệt “Nội dung tổng hợp”**: cây đề mục, mỗi ý có nhãn nguồn (tệp, đoạn) và nút giữ/bỏ; ý bị coi là trùng hiện mờ, bấm để lấy lại.

Giới hạn cần nói rõ: không có AI thì máy **chỉ chọn và gộp các câu có sẵn, không viết lại câu**. Văn phong báo cáo tổng hợp vì vậy là văn phong của các báo cáo nguồn, gộp lại. Viết lại cho gọn và liền mạch là việc của phương án B.

### A5. Văn bản đầu ra

1. Chọn **khung**: mẫu (.docx) → báo cáo kỳ trước (.docx; cập nhật kỳ, số, thay nội dung) → khung NĐ 30 sinh mới (`TrinhTaoDuThao` đã có).
2. Ghi vào khung:
   - điền số vào chỗ trống (đã có);
   - thay số cũ của kỳ trước bằng số mới;
   - chèn các ý đã duyệt dưới đề mục tương ứng;
   - cập nhật kỳ, ngày trong tiêu đề, trích yếu.
3. Tạo **dự thảo .docx sạch**, rồi tự mở luồng rà soát (đã có). Bước Thể thức tự căn chỉnh theo QĐ-49 và đợt mở rộng trong `de-xuat-the-thuc-ocr.md` mục 2.
4. Tải về: bản sửa có theo dõi, bản sạch, phiếu trình, bảng tổng hợp .xlsx (thêm sheet “Nội dung” liệt kê ý và nguồn).

## 6. Phương án B – có dùng AI

Đây là một chức năng **độc lập**: lớp nghiệp vụ riêng sinh yêu cầu AI, lớp riêng kiểm kết quả. Phương án B **chạy sau phương án A và dựa trên kết quả của A**. AI lỗi, hết hạn mức hay trả sai thì người dùng vẫn có kết quả của A.

1. **Phần việc AI mới `TongHopBaoCao`** (gói tổng hợp riêng như `LapBangSoLieu`).

   Câu lệnh do `BoSoanYeuCauAI` sinh, có phiên bản. Gồm:
   - vai trò, kỳ tổng hợp, lũy kế tính từ;
   - khung đề mục đích;
   - toàn văn các báo cáo, mỗi đoạn có mã `[tệp#đoạn]` và mã băm;
   - **kết quả của A**: bảng số liệu đã tính (AI phải dùng nguyên văn), các ý đã gom và các cặp máy cho là trùng;
   - yêu cầu cụ thể: viết lại mỗi đề mục thành đoạn văn hành chính gọn; gộp ý trùng; giữ số hiệu, ngày văn bản; **không tự tính số**; mỗi câu phải dẫn mã đoạn nguồn;
   - lược đồ JSON bắt buộc kèm một ví dụ;
   - chia phần theo giới hạn 30.000 ký tự/phần (QĐ-43).

   Dữ liệu cá nhân được che trước khi gửi (QĐ-18).
2. **Máy kiểm sau AI** (tầng nghiệp vụ, không gọi AI):
   - mỗi câu phải dẫn mã đoạn nguồn có thật;
   - mọi con số trong câu phải có trong bảng số liệu của máy hoặc trong đoạn nguồn được dẫn. Số lạ → thay bằng số máy, hoặc đánh dấu “Nghi ngờ” (cùng cách với `BoKiemNeo`, AC-14, AC-17);
   - câu không có nguồn → không đưa vào văn bản, chỉ thành đề xuất;
   - mọi đoạn AI viết mặc định “Chờ duyệt”; màn duyệt cho xem câu AI cạnh các ý nguồn.
3. **Chỉnh thể thức** vẫn do máy làm (QĐ-49). AI chỉ góp ý văn phong qua phần việc Nội dung có sẵn của luồng rà soát.
4. **Kênh gửi** không đổi:
   - bản claude.ai gửi tự động bằng tài khoản người mở;
   - bản độc lập dùng cầu nối “Sao chép và mở ChatGPT/Gemini/Claude”, rồi dán câu trả lời lại.
5. **Bảo đảm chất lượng câu lệnh**:
   - ca kiểm thử với câu trả lời giả: đúng, bịa số, thiếu nguồn, sai lược đồ;
   - chạy thử với 3 AI thật như AC-13 (người dùng làm).

## 7. Yêu cầu chung: đầu vào, đầu ra

| Hạng mục | Đề xuất | Ghi chú |
|---|---|---|
| Vào .docx, .xlsx | Có | |
| Vào .pdf có lớp chữ | Đợt 2 (PDF.js) | Bảng trong PDF dựng lại được ở mức trung bình |
| Vào .doc | Đợt 2 (cfb + tự viết) | Chỉ lấy chữ; mẫu vẫn cần .docx |
| Vào .pdf quét, ảnh (OCR) | Đợt 3 (Tesseract.js) | Độ chính xác phụ thuộc chất lượng quét; chữ tin cậy thấp được tô để sửa |
| Ra .docx đúng NĐ 30 | Có, qua luồng rà soát và căn chỉnh thể thức | |
| Ra .doc | **Đề nghị không làm** | .doc là định dạng nhị phân cũ; không có thư viện JavaScript MIT/Apache tạo .doc tin cậy. Tự viết thì rất lớn, dễ hỏng tệp. Word 2007 trở lên và LibreOffice mở .docx; cần .doc thì “Lưu thành” trong Word. Nếu chủ dự án bắt buộc .doc, cần một máy chủ chuyển đổi, trái nguyên tắc bản độc lập |

## 8. Ảnh hưởng tới các chức năng khác: cải tiến hay cải lùi

| Chức năng, chỉ số | Ảnh hưởng | Đánh giá |
|---|---|---|
| Rà soát dự thảo (U1), Soạn từ mẫu, Thư viện | Không đổi mã | Không đổi |
| Tổng hợp số liệu – bộ tính, AC-02, AC-19 | Không đổi bộ tính; gán tay vẫn còn | Không đổi; ca đối chứng chạy như cũ |
| Tổng hợp – thao tác người dùng | Từ gán tay từng số → duyệt gán máy đề xuất; thêm nội dung chữ, kiểm kỳ, ra văn bản khi không có mẫu | **Cải tiến** |
| Màn Tổng hợp (QĐ-48 vừa làm) | Ba khay → một khay có ô chọn vai; dòng thời gian giữ, xếp theo ngày trong tệp | Cải tiến; thay đổi giao diện vừa phát hành |
| Hợp đồng API, lược đồ dữ liệu | Thêm: phân vai, kỳ đọc được, gán đề xuất, nội dung tổng hợp, tăng/giảm (lược đồ `phienTongHop` lên bản mới, có chuyển đổi); thêm phần việc AI `TongHopBaoCao` | Cần duyệt – điều kiện (a) |
| Mã lỗi | Dùng mã có sẵn: `E_DINH_DANG_TEP` (định dạng chưa đọc được), `E_DAU_VAO` (ngoài kỳ, trùng kỳ là cảnh báo). Dự kiến không thêm mã | Không đổi |
| QĐ-05 “chỉ JSZip” | Đợt 2 thêm PDF.js, cfb; đợt 3 thêm Tesseract.js – đều Apache-2.0, đóng gói tại chỗ, có `SHA256SUMS` | Phá lệ QĐ-05 – cần duyệt |
| Bảo mật (CSP) | Đợt 3 (OCR) cần `'wasm-unsafe-eval'` trong `script-src`. PDF.js chạy với `isEvalSupported: false` (cần kiểm khi làm). `connect-src 'self'` giữ nguyên | **Cải lùi nhỏ** về CSP ở đợt 3; không có kết nối ra ngoài |
| Dung lượng, tốc độ mở trang | Gói hiện ~0,5 MB. Thêm khoảng 1–2 MB (PDF.js, cfb); OCR thêm khoảng 10 MB trở lên, chỉ tải khi dùng OCR lần đầu | Cải lùi nếu tải hết khi mở trang → đề nghị **chỉ tải khi cần** |
| Bản claude.ai | Phải đăng thêm tệp thư viện làm tài sản artifact (như phông chữ ở QĐ-44) | Thêm việc khi phát hành |
| Điện thoại (QĐ-47) | Màn mới phải đạt ca `dien-thoai.spec.js`. OCR trên điện thoại chậm | Giữ; nêu giới hạn OCR |

## 9. Kế hoạch chia đợt

| Đợt | Nội dung | Thư viện mới | Cần duyệt |
|---|---|---|---|
| 1 | A0 một khay và phân vai; A2 kiểm kỳ; A3 tự gán số (kèm đọc bảng) và tăng/giảm; A4 tổng hợp nội dung chữ và màn duyệt; A5 văn bản đầu ra cả khi không có mẫu. Bộ dữ liệu thử giả mới: ca-05 (có ý trùng, ngoài kỳ, hở kỳ, không có mẫu) | Không | Hợp đồng API, lược đồ |
| 2 | Đọc .pdf có lớp chữ (PDF.js), .doc (cfb) | PDF.js, cfb | QĐ-05 |
| 3 | OCR ảnh, .pdf quét (Tesseract.js) | Tesseract.js, `vie.traineddata` | QĐ-05, CSP |
| 4 | Phương án B: phần việc `TongHopBaoCao`, máy kiểm sau AI, màn duyệt câu AI | Không | Hợp đồng gói AI |

Mỗi đợt làm theo quy trình của dự án:
- mỗi module một commit;
- `npm test` và Playwright đều đạt;
- bộ đối chứng không đổi;
- ghi `docs/decisions.md`, `docs/progress.md`;
- chủ dự án duyệt trước khi đẩy `phat-hanh`.

## 10. Cần chủ dự án quyết định

1. **Phạm vi**: có đồng ý làm theo 4 đợt, bắt đầu từ đợt 1 (không thư viện mới) không?
2. **Hợp đồng, lược đồ** – điều kiện (a): có đồng ý thêm các trường và phương thức ở mục 8 không?
3. **Thư viện** – điều kiện (d): có đồng ý PDF.js, cfb (đợt 2) và Tesseract.js (đợt 3), đều Apache-2.0, phá lệ QĐ-05 không?
4. **Đầu ra .doc**: có đồng ý chỉ xuất .docx (lý do ở mục 7) không?
5. **Khi không có mẫu**: có đồng ý dùng báo cáo kỳ trước làm khung (cập nhật kỳ, số, thay nội dung), nếu không có thì dùng khung NĐ 30 không?
6. **Dữ liệu thật để hiệu chỉnh**: có thể cung cấp 1–2 bộ báo cáo thật (một tháng gồm các báo cáo tuần và báo cáo tháng trước) **đã xoá họ tên, số điện thoại**, chỉ dùng trên máy để đặt ngưỡng tự gán và bỏ trùng, **không đưa vào kho mã**, không?

## Nguồn tham khảo

- Đặc tả nghiệp vụ gốc: `tham-chieu/skill-giai-doan-1/references/tong-hop-so-lieu.md`, `SKILL.md` bước 1b
- Đề xuất thể thức và OCR: `docs/de-xuat-the-thuc-ocr.md`
- PDF.js (Mozilla, Apache-2.0): https://github.com/mozilla/pdf.js
- cfb – Compound File Binary (SheetJS, Apache-2.0): https://git.sheetjs.com/sheetjs/js-cfb
- word-extractor (MIT, Node.js): https://github.com/morungos/node-word-extractor
- Tesseract.js và dữ liệu tiếng Việt: xem nguồn trong `docs/de-xuat-the-thuc-ocr.md`
