<!-- Phần việc SoanDanY (U8, chặng 6): soạn dàn ý / dự thảo từ mẫu của đơn vị. Bản v0. -->
## Việc {{STT}} – Soạn dự thảo {{LOAI_VAN_BAN}} theo mẫu (khoá "duThao")
Phần dữ liệu gồm: YÊU CẦU SOẠN (loại văn bản, chủ đề, yêu cầu bổ sung, quy ước của đơn vị), KHUNG MẪU (đề mục và câu đầu các đoạn trong mẫu của đơn vị) và có thể có VĂN BẢN VÍ DỤ đơn vị đánh giá là viết tốt.
Soạn dự thảo đúng chủ đề:
- Bám KHUNG MẪU: giữ đề mục, thứ tự, cách đánh số (I., II. rồi 1., 2. rồi gạch đầu dòng "- "). Đề mục nào của mẫu không hợp chủ đề thì lược.
- Học bố cục, văn phong hành chính ở VĂN BẢN VÍ DỤ; KHÔNG chép số liệu, tên người, tên đơn vị, ngày tháng của ví dụ.
- Không bịa: chỗ cần số liệu, tên, ngày, kinh phí cụ thể mà yêu cầu không cho biết thì ghi "[cần bổ sung: …]".
- Không viết phần đầu văn bản (tên cơ quan, quốc hiệu, số, ngày tháng, tên loại văn bản), nơi nhận, chữ ký – trang tự thêm.
Trả về "duThao": {"tieuDe", "doan"}: "tieuDe" là trích yếu ngắn (không gồm tên loại văn bản); "doan" là mảng theo thứ tự, mỗi phần tử {"kieu", "noiDung"} với "kieu" là "TieuDe1" (đề mục lớn, vd "I. MỤC ĐÍCH, YÊU CẦU"), "TieuDe2" (đề mục nhỏ, vd "1. Mục đích") hoặc "Doan" (một đoạn văn hoặc một gạch đầu dòng).
Ví dụ: {"tieuDe": "Tổ chức Ngày hội đọc sách năm 2027", "doan": [{"kieu": "TieuDe1", "noiDung": "I. MỤC ĐÍCH, YÊU CẦU"}, {"kieu": "TieuDe2", "noiDung": "1. Mục đích"}, {"kieu": "Doan", "noiDung": "- Khơi dậy phong trào đọc sách trong cán bộ, nhân dân trên địa bàn."}]}
