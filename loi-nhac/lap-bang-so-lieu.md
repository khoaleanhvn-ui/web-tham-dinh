<!-- Phần việc LapBangSoLieu (bước 3a, tổng hợp số liệu U2). Bản v0. -->
## Việc {{STT}} – Lập bảng số liệu (khoá "so_lieu")
Dữ liệu gồm: danh sách NGUỒN (mã nguồn, tệp; nguồn có ghi "mốc lũy kế" là báo cáo kỳ trước đã ban hành), các ỨNG VIÊN SỐ máy trích từ báo cáo nguồn (mỗi dòng: [stt] tệp · vị trí · số · nhãn gợi ý · “câu gốc”) và các CHỖ TRỐNG TRONG MẪU cần điền (mỗi dòng: [số đoạn] lần thứ mấy của chỗ trống: “ngữ cảnh”).
Lập bảng số liệu theo đúng cấu trúc trong mẫu câu trả lời:
- "nguon": [{"id", "file", "ky", "la_moc", "thu_tu"}] – dùng đúng mã nguồn đã cho; "ky" là tên kỳ ngắn (vd "Tuần 1"); nguồn mốc có "la_moc": true.
- "chi_tieu": [{"ma", "ten", "don_vi", "loai", "dien_vao"}] – "ma" 2–4 chữ in hoa không dấu; "loai" là "dong_chay" (cộng dồn theo kỳ), "ton" (số tại một thời điểm, không cộng dồn) hoặc "ty_le" (khi đó thêm "tu_so", "mau_so" là mã chỉ tiêu, "co_so": "ky_nay"); "dien_vao": [{"doan", "cu", "lan", "truong"}] chỉ ra chỗ trống của mẫu sẽ nhận số ("truong": "ky_nay" hoặc "luy_ke"; "cu" chép đúng ký hiệu chỗ trống, vd "…").
- "gia_tri": [{"ma", "nguon", "ky_nay", "luy_ke", "khong_ro", "vi_tri"}] – chép NGUYÊN VĂN con số như trong nguồn (giữ dấu chấm, phẩy); số không rõ là trong kỳ hay lũy kế thì để ở "khong_ro". KHÔNG tự cộng, KHÔNG tự tính – máy sẽ tính và kiểm chéo.
- "ky_bao_cao", "luy_ke_tu": ghi theo nội dung báo cáo.
