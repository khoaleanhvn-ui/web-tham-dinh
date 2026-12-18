# Đề xuất: mở rộng tự căn chỉnh thể thức NĐ 30 và tích hợp OCR tiếng Việt

Ngày 18/12/2026 – kèm QĐ-49. Tài liệu này chỉ là **đề xuất**: chưa làm gì trong mã, chờ chủ dự án chọn.

## 1. Đã làm (QĐ-49): bốn nội dung bắt buộc, máy tự sửa, không dùng AI

| Nội dung | Máy nhận dạng | Máy sửa thành | Ghi trong bản sửa |
|---|---|---|---|
| Khổ giấy, lề | `w:pgSz`, `w:pgMar` của mọi phần (section) | A4 210×297 mm (giữ trang ngang); lề trên 20, dưới 20, trái 30, phải 20 mm | Thay đổi định dạng phần trang có theo dõi |
| Căn đều | Căn lề có hiệu lực của đoạn nội dung khác “Justify” | Căn đều hai lề | `w:pPrChange` – Word hiện “Formatted: Justified” |
| Lùi đầu dòng | Lùi dòng đầu ngoài khoảng 1–1,27 cm | 1 cm | “Indent: First line 1 cm” |
| Khoảng cách đoạn | Trước + sau < 6 pt, hoặc bật “không thêm khoảng cách giữa đoạn cùng kiểu” | Trước đoạn đủ để tổng ≥ 6 pt | “Space Before …” |

Trên màn Kết quả, bước 4 (Thể thức) có các mục **“✓ Căn chỉnh”**, mỗi mục là một loại kể trên. Các mục này mặc định được chấp nhận; người duyệt bấm **Bỏ** để không áp dụng loại nào. Bản sửa ghi lại thay đổi để người đọc vẫn từ chối được trong Word. Bản sạch thì áp dụng luôn.

Máy chỉ chạm **đoạn nội dung**. Các phần sau giữ nguyên:
- phần đầu văn bản (quốc hiệu, tiêu ngữ, tên cơ quan, số ký hiệu, tên loại, trích yếu);
- bảng biểu, hộp văn bản;
- các đoạn căn giữa hoặc căn phải;
- dòng in hoa;
- khối chữ ký và nơi nhận;
- đoạn đánh số tự động hoặc treo dòng (vẫn được căn đều, nhưng không thêm lùi đầu dòng).

## 2. Đề xuất áp dụng thêm: các quy định Phụ lục I còn lại mà thuật toán làm được

Xếp theo thứ tự: lợi ích cao, rủi ro thấp làm trước. Mỗi mục làm theo cách của QĐ-49: máy đo, mỗi loại thành một mục “✓ Căn chỉnh” người duyệt bỏ được, ghi theo dõi trong bản sửa.

| # | Quy định NĐ 30 | Thuật toán | Độ chắc chắn | Ghi chú |
|---|---|---|---|---|
| 1 | Phông Times New Roman, màu đen | Đặt `w:rFonts` (ascii, hAnsi, cs) cho kiểu Normal và các run phông khác; bỏ màu chữ trong đoạn nội dung | Cao | Hiện mới chỉ đề xuất (“Có phông khác Times New Roman”) |
| 2 | Cỡ chữ nội dung 13–14, thống nhất một cỡ | Lấy cỡ phổ biến nhất của đoạn nội dung (13 hoặc 14); đưa các run lệch về cỡ đó | Cao | Không áp cho bảng, chú thích, nơi nhận |
| 3 | Giãn dòng: từ dòng đơn đến 1,5 lines, hoặc Exactly ≥ 15 pt | Đưa `w:spacing/@line` về khoảng cho phép (Multiple < 1,0 → 1,0; > 1,5 → 1,5; Exactly < 15 pt → 15 pt) | Cao | |
| 4 | Số trang: chữ số Ả Rập, cỡ 13–14, căn giữa phía trên, không hiện ở trang đầu | Tạo hoặc sửa đầu trang có trường `PAGE` căn giữa và bật “trang đầu khác” (`w:titlePg`) | Cao | Đã có khung dùng cho phiếu trình (`DinhDangND30.KhungTepTrong`) |
| 5 | Quốc hiệu in hoa, đậm, cỡ 12–13; tiêu ngữ in thường, đậm, cỡ 13–14, căn giữa | Nhận dạng theo chữ (“CỘNG HOÀ XÃ HỘI…”, “Độc lập - Tự do - Hạnh phúc”), đặt đậm, cỡ, căn giữa; gạch nối có cách chữ | Cao | Đường kẻ dưới tiêu ngữ thường là hình vẽ – chỉ đề xuất, không tự vẽ |
| 6 | Tên loại in hoa, đậm, căn giữa, cỡ 13–14; trích yếu đậm, căn giữa | Dòng in hoa trùng danh mục tên loại (Phụ lục III) + đoạn ngay sau nó | Trung bình–cao | Dùng lại nhận dạng loại văn bản ở bước 1 |
| 7 | Địa danh, ngày tháng in nghiêng, cỡ 13–14 | Đoạn khớp mẫu “…, ngày … tháng … năm …” → nghiêng | Cao | Số 0 trước ngày, tháng đã sửa ở bước Làm sạch |
| 8 | Căn cứ ban hành in nghiêng | Đoạn bắt đầu “Căn cứ” nằm trước phần nội dung → nghiêng | Trung bình | Chỉ với quyết định, nghị quyết (có phần căn cứ riêng) |
| 9 | “Nơi nhận:” nghiêng, đậm, cỡ 12; danh sách cỡ 11, mỗi nơi một dòng, gạch đầu dòng, cuối dòng “;”, dòng cuối “- Lưu: VT, …” | Nhận dạng khối từ “Nơi nhận:”; định dạng cỡ, kiểu; dấu câu cuối dòng thành chỗ sửa chữ có theo dõi | Cao | |
| 10 | Chức vụ người ký và quyền hạn (TM., KT., …) in hoa đậm; họ tên đậm | Nhận dạng khối chữ ký (ô bảng bên phải hoặc đoạn căn giữa sau nội dung) | Trung bình | Nên làm sau mục 9 |
| 11 | Kết thúc nội dung bằng “./.” | Đề xuất chèn vào cuối đoạn nội dung cuối (chèn chữ có theo dõi) | Trung bình | Không phải loại văn bản nào cũng bắt buộc – nên để mức Góp ý |
| 12 | Phụ lục: “Phụ lục” + số La Mã, tên in hoa đậm, dòng “(Kèm theo …)” nghiêng | Nhận dạng đoạn bắt đầu “Phụ lục”; định dạng | Trung bình | |

Không nên tự động hoá:
- đường kẻ dưới tên cơ quan và tiêu ngữ (hình vẽ, độ dài 1/3–1/2 dòng): máy dễ làm lệch bố cục;
- bố cục hai cột của phần đầu văn bản;
- bố cục phần, chương, mục, điều.

Các nội dung này nên giữ ở mức đề xuất.

Thứ tự triển khai đề nghị:
- đợt 1: mục 1–4 (phông, cỡ, giãn dòng, số trang), chỉ mất khoảng một module;
- đợt 2: mục 5–9;
- đợt 3: mục 10–12.

## 3. Đề xuất tích hợp OCR tiếng Việt miễn phí

### 3.1 Ràng buộc của dự án

- **Bản độc lập** dùng `connect-src 'self'`: không gửi văn bản ra máy chủ nào (AC-12, thiết kế 3.3). Vì vậy dịch vụ OCR đám mây bị loại, kể cả loại miễn phí như Google Drive hay các API OCR trực tuyến. Lý do: văn bản sẽ rời máy người dùng.
- Thư viện chạy trong sản phẩm hiện **chỉ có JSZip**. Thêm thư viện mới là điều kiện (d)/(e) của CLAUDE.md, nên cần chủ dự án đồng ý.
- Thư viện phải có giấy phép MIT, Apache-2.0 hoặc BSD, được đóng gói tại chỗ trong `thu-vien-ngoai/` kèm `SHA256SUMS`, không tải từ CDN.

### 3.2 So sánh

| Phương án | Giấy phép | Chạy ở đâu | Tiếng Việt | Hợp với dự án |
|---|---|---|---|---|
| **Tesseract.js** (Tesseract 5, bản WebAssembly) + dữ liệu `vie.traineddata` | Apache-2.0 (thư viện và dữ liệu `tessdata`) | **Trong trình duyệt, không mạng** (tự phục vụ tệp lõi, worker, dữ liệu ngôn ngữ) | Có mô hình tiếng Việt chính thức. Tốt với bản in rõ, quét 300 dpi; giảm chất lượng ở bản quét mờ, nghiêng, dấu thanh nhỏ | **Phù hợp nhất** – giữ nguyên nguyên tắc “không gửi dữ liệu ra ngoài” |
| PaddleOCR (PP-OCRv5) / mô hình tinh chỉnh cho tiếng Việt, chạy qua ONNX Runtime Web | Apache-2.0 (Paddle), MIT (onnxruntime-web) | Trong trình duyệt được, nhưng nặng (WebGPU/WASM) | Mô hình chuẩn công bố không có tiếng Việt; phải dùng bản tinh chỉnh của cộng đồng (chưa kiểm chứng) | Để giai đoạn sau, khi Tesseract không đạt |
| VietOCR (Transformer) | Apache-2.0 | Python, cần máy chủ hoặc máy cài sẵn | Chính xác cao với dòng chữ tiếng Việt | Trái kiến trúc bản độc lập (không có máy chủ) |
| Google Drive / OneDrive mở ảnh thành văn bản | Miễn phí, đóng | Đám mây | Tốt | **Loại** – văn bản rời máy |
| Chụp → OCR trên điện thoại (Google Lens, Office Lens) | Miễn phí, đóng | Ứng dụng của hãng | Tốt | Chỉ nên hướng dẫn người dùng tự làm, rồi chọn tệp .docx |

### 3.3 Phương án đề nghị: Tesseract.js tự phục vụ

Luồng mới “Nhận dạng chữ từ ảnh/PDF quét”:
1. Người dùng chọn ảnh (PNG, JPG) hoặc PDF quét.
2. Máy nhận dạng chữ tiếng Việt ngay trong trình duyệt.
3. Máy tạo dự thảo `.docx` theo khung NĐ 30 (dùng lại `TrinhTaoDuThao`, đã có căn chỉnh QĐ-49). Chữ có độ tin cậy thấp được **tô màu** để người dùng sửa.
4. Từ đó, rà soát như mọi dự thảo khác.

Phần việc kỹ thuật:
- **Tầng đặt mã**: `cong/TrinhNhanDangChu.js` bọc Tesseract.js, vì chỉ tầng `cong/` được chạm nền tảng (Worker, WASM). Thêm `DichVuNhanDangChu.NhanDang(YeuCau)` trả `PhanHoi`. Lỗi dùng mã sẵn có `E_DINH_DANG_TEP`, `E_TEP_QUA_LON`, nếu thiếu thì xin thêm mã.
- **Đóng gói**:
  - `tesseract.min.js`, `worker.min.js`, `tesseract-core-simd-lstm.wasm(.js)` và `vie.traineddata`, đặt trong `thu-vien-ngoai/tesseract/`;
  - đặt `workerBlobURL: false`, `corePath`, `langPath` trỏ về chính trang, nên không có kết nối ra ngoài.
- **CSP**: cần thêm `'wasm-unsafe-eval'` vào `script-src` để chạy WebAssembly. `connect-src 'self'` giữ nguyên.
- **PDF quét** cần thêm **PDF.js** (Apache-2.0) để dựng trang thành ảnh. Đây là thư viện thứ hai, có thể làm sau: đợt đầu chỉ nhận ảnh.
- **Dung lượng**: gói tăng thêm vài MB đến hơn 10 MB, tuỳ chọn dữ liệu `fast` hay `best`. Tệp chỉ tải khi người dùng mở chức năng OCR lần đầu, rồi lưu đệm.
- **Tiền xử lý ảnh** (thuật toán, không AI):
  - chuyển xám, nhị phân hoá Otsu;
  - xoay theo góc nghiêng;
  - phóng ảnh về khoảng 300 dpi.

  Các bước này tăng đáng kể độ chính xác với dấu thanh tiếng Việt.
- **Hậu xử lý**: chạy luôn các quy tắc Làm sạch hiện có (chính tả, dấu thanh kiểu cũ hoà/thuỷ, khoảng trắng) lên chữ OCR. Các lỗi OCR hay gặp (`đ`↔`d`, `ư`↔`u`, dấu nặng mất) có thể thêm bảng sửa riêng.
- **Bản claude.ai**: dùng cùng mã. Các tệp `.wasm` và `.traineddata` tải lên làm tài sản artifact, như phông chữ ở QĐ-44.

### 3.4 Cần chủ dự án quyết định

Điều kiện (d)/(e) trong CLAUDE.md.

1. Có đồng ý thêm thư viện chạy trong sản phẩm **Tesseract.js (Apache-2.0)** cùng dữ liệu `vie.traineddata` (Apache-2.0) không? Nếu đồng ý, sẽ phá lệ “chỉ JSZip”.
2. Có đồng ý thêm `'wasm-unsafe-eval'` vào CSP không? AC-12 không đổi vì vẫn không kết nối ra ngoài.
3. Đợt đầu chỉ nhận ảnh, hay làm luôn PDF quét (thêm PDF.js, Apache-2.0)?
4. Chọn dữ liệu `fast` (nhẹ, nhanh) hay `best` (nặng hơn, chính xác hơn)? Đề nghị: `best`, vì văn bản hành chính cần đúng dấu.

## Nguồn tham khảo

- Nghị định 30/2020/NĐ-CP, Phụ lục I (bản đăng VCCI): https://vanban.vcci.com.vn/hm_content/uploads/van-ban/ND_30-2020-ND-CP_Phu_luc.pdf
- Hướng dẫn giãn dòng theo NĐ 30 (LuatVietnam): https://luatvietnam.vn/hanh-chinh/gian-dong-theo-nghi-dinh-30-570-94148-article.html
- Căn lề chuẩn theo NĐ 30 (LuatVietnam): https://luatvietnam.vn/hanh-chinh/cach-can-le-chuan-570-32475-article.html
- Tesseract.js – câu hỏi thường gặp (dữ liệu ngôn ngữ, chạy không mạng): https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/docs/faq.md
- Kho dữ liệu ngôn ngữ của Tesseract.js: https://github.com/naptha/tessdata
- Khảo sát nhận dạng văn bản tiếng Việt (2025): https://arxiv.org/html/2506.05061v1
- PP-OCRv5 (Hugging Face): https://huggingface.co/blog/baidu/ppocrv5
