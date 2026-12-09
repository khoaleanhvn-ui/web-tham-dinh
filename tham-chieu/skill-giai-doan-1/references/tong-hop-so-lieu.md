# Chế độ tổng hợp số liệu: số trong kỳ và số lũy kế

Dùng khi dự thảo (thường là báo cáo tháng, quý, năm) còn chỗ trống hoặc cần cập nhật số liệu từ các báo cáo nguồn (báo cáo tuần, báo cáo của các bộ phận…). Đặc điểm số liệu của đơn vị: **mỗi chỉ tiêu thường có hai số – số phát sinh trong kỳ và số lũy kế** (cộng dồn từ kỳ báo cáo trước). Nguy cơ lớn nhất: cộng nhầm số lũy kế như số trong kỳ (đếm trùng), hoặc dùng số cũ chưa cập nhật.

## 1. Đầu vào bắt buộc

1. **Mẫu/dự thảo** cần điền (có chỗ trống "…", "xxx", ô bảng rỗng, hoặc còn số của kỳ trước).
2. **Các báo cáo nguồn của kỳ này**, sắp theo thứ tự thời gian (tuần 1 → tuần cuối).
3. **Báo cáo đã ban hành của kỳ trước** (mốc lũy kế). Thiếu mốc → không kiểm chéo được bằng cách 2 ở mục 4; phải hỏi người dùng có không; không có thì mức tin cậy tối đa là "Khá chắc".
4. Xác nhận với người dùng (một lần): lũy kế tính **từ đầu năm** hay **từ đầu nhiệm kỳ/đầu chương trình**; kỳ báo cáo và ngày chốt số liệu. Quy ước đã biết của đơn vị: báo cáo tháng mang tên tháng ban hành, phản ánh tháng trước; nội dung chữ liệt kê đầy đủ; số liệu lấy lũy kế mới nhất.

## 2. Phân loại chỉ tiêu (Claude quyết định khi lập bảng)

| Loại | Ví dụ | Cách tổng hợp |
|---|---|---|
| `dong_chay` – phát sinh, cộng được | hồ sơ tiếp nhận, số vụ việc, số tiền thu, số lượt tuyên truyền | Trong kỳ = cộng các kỳ con; Lũy kế = lũy kế mới nhất |
| `ton` – trạng thái tại thời điểm | số hộ nghèo hiện có, hồ sơ còn tồn, số đảng viên… | **Không cộng**; lấy số của báo cáo nguồn mới nhất |
| `ty_le` – tỷ lệ % | tỷ lệ hồ sơ đúng hạn, % thu so dự toán | **Tính lại** từ tử số / mẫu số đã tổng hợp; không cộng, không lấy trung bình các tỷ lệ |
| Nội dung chữ | văn bản đã ban hành, đã tham mưu | Liệt kê đầy đủ, bỏ trùng theo số hiệu |

## 3. Nhận diện nhãn của từng con số (`trich_so_lieu.py` gợi ý, Claude xác nhận)

- **Lũy kế**: "lũy kế/luỹ kế", "từ đầu năm (đến nay)", "tính đến ngày…", "nâng tổng số (lên)", "cộng dồn", "tổng số từ…", cột bảng "Lũy kế", "Từ đầu năm".
- **Trong kỳ**: "trong tuần/tháng/quý/kỳ", "tuần qua", "phát sinh", "mới", cột bảng "Trong kỳ", "Kỳ này", "Tuần này".
- Mẫu câu hay gặp: "tiếp nhận 120 hồ sơ (lũy kế 1.350 hồ sơ)" → 120 = kỳ, 1.350 = lũy kế; "tiếp nhận 95 hồ sơ, nâng tổng số lên 1.445" → 95 = kỳ, 1.445 = lũy kế.
- Số **không có nhãn** (vd "tiếp nhận 1.540 hồ sơ") → ghi vào `khong_ro`, để script phán đoán (mục 5). Không tự gán theo cảm tính.

## 4. Đẳng thức kiểm chéo (cốt lõi)

Với chỉ tiêu `dong_chay`, giữa hai báo cáo liên tiếp:

> **Lũy kế(kỳ n) = Lũy kế(kỳ n−1) + Trong kỳ(kỳ n)**

Script dùng đẳng thức này để:
- **Kiểm từng báo cáo nguồn** (lệch → cờ "Lệch lũy kế");
- **Suy số còn thiếu**: thiếu số trong kỳ → = chênh lệch hai lũy kế; thiếu lũy kế → = lũy kế trước + trong kỳ (ghi rõ "số suy ra");
- **Tính số kỳ này hai cách độc lập**:
  - Cách 1: cộng số trong kỳ của các báo cáo nguồn;
  - Cách 2: lũy kế mới nhất − lũy kế của báo cáo kỳ trước (mốc).
  Hai cách **khớp** → "Chắc chắn".

Cờ cảnh báo khác: lũy kế giảm; số trong kỳ âm; báo cáo nguồn có số trong kỳ và lũy kế **giống hệt** báo cáo trước (nghi chép lại, chưa cập nhật); thiếu báo cáo nguồn trong chuỗi; kỳ đầu năm (lũy kế khởi động lại – mốc = 0 nếu lũy kế tính từ đầu năm).

## 5. Phán đoán số không có nhãn

Với số v không nhãn ở báo cáo n, script thử hai giả thuyết:
- **H1 – v là số trong kỳ** → lũy kế(n) = lũy kế(n−1) + v;
- **H2 – v là lũy kế** → trong kỳ(n) = v − lũy kế(n−1).

Chọn giả thuyết khi có bằng chứng: (a) khớp với báo cáo sau (lũy kế(n+1) − trong kỳ(n+1)); (b) v < lũy kế(n−1) thì không thể là lũy kế; (c) H2 cho số trong kỳ âm thì loại. Có bằng chứng → ghi lập luận vào cột "Phán đoán", mức tối đa "Khá chắc". Không phân định được → "Nghi ngờ", nêu cả hai phương án.

## 6. Mức tin cậy và cách xử lý

| Mức | Điều kiện | Xử lý trong dự thảo |
|---|---|---|
| **Chắc chắn** | Nhãn rõ, không cờ, hai cách tính khớp | Điền thẳng (Track Changes, tô vàng); lý do ghi phép tính và nguồn |
| **Khá chắc** | Không cờ nhưng chỉ tính được một cách (thiếu mốc kỳ trước) hoặc có số phải phán đoán | Điền thẳng **và** gắn chú thích ĐỀ XUẤT "kiểm tra lại" nêu lý do |
| **Nghi ngờ** | Có cờ (lệch lũy kế, trùng kỳ trước, hai cách tính lệch, số không nhãn không phân định được) | **Không điền**; ĐỀ XUẤT kèm các phương án và số liệu từng nguồn |

`ton`: lấy báo cáo mới nhất → "Chắc chắn" nếu nhãn rõ; giống hệt mốc kỳ trước → "Khá chắc" kèm nhắc kiểm tra đã cập nhật chưa.
`ty_le`: mức tin cậy = mức thấp nhất của tử số và mẫu số.

## 7. File dữ liệu `so_lieu.json` (Claude lập, script tính)

```json
{
  "ky_bao_cao": "Tháng 11/2026 (số liệu từ 15/10 đến 14/11/2026)",
  "luy_ke_tu": "đầu năm 2026",
  "nguon": [
    {"id": "M", "file": "BC thang 10.docx", "ky": "Tháng 10/2026 (đã ban hành)", "la_moc": true},
    {"id": "T1", "file": "BC tuan 1.docx", "ky": "Tuần 1", "thu_tu": 1},
    {"id": "T2", "file": "BC tuan 2.docx", "ky": "Tuần 2", "thu_tu": 2}
  ],
  "chi_tieu": [
    {"ma": "HS", "ten": "Hồ sơ TTHC tiếp nhận", "don_vi": "hồ sơ", "loai": "dong_chay",
     "dien_vao": [{"doan": 14, "cu": "…", "lan": 1, "truong": "ky_nay"},
                  {"doan": 14, "cu": "…", "lan": 2, "truong": "luy_ke"}]},
    {"ma": "DH", "ten": "Hồ sơ giải quyết đúng hạn", "don_vi": "hồ sơ", "loai": "dong_chay"},
    {"ma": "TL", "ten": "Tỷ lệ đúng hạn", "don_vi": "%", "loai": "ty_le", "tu_so": "DH", "mau_so": "HS", "co_so": "ky_nay",
     "dien_vao": [{"doan": 15, "cu": "…%", "truong": "ky_nay", "hau_to": "%"}]}
  ],
  "gia_tri": [
    {"ma": "HS", "nguon": "M", "luy_ke": "1.230", "vi_tri": "đoạn 9"},
    {"ma": "HS", "nguon": "T1", "ky_nay": "120", "luy_ke": "1.350", "vi_tri": "đoạn 5"},
    {"ma": "HS", "nguon": "T2", "khong_ro": "1.540", "vi_tri": "đoạn 6", "ghi_chu": "câu không ghi lũy kế hay trong tuần"}
  ]
}
```

- Số viết kiểu Việt Nam dạng chuỗi ("1.350") hoặc số thường.
- `dien_vao.cu`: chuỗi trong dự thảo sẽ thay (chỗ trống "…" hoặc số cũ); `lan`: lần xuất hiện thứ mấy của chuỗi đó trong đoạn gốc; `truong`: `ky_nay` | `luy_ke`; `hau_to`/`tien_to` nếu cần.
- Lệnh: `python3 $SKILL_DIR/scripts/tong_hop_so_lieu.py so_lieu.json --gop-vao ket-qua-ra-soat.json --xlsx Bang-tong-hop-so-lieu.xlsx`
  → in bảng kết quả; thêm mục `sua_doi`/`de_xuat` (mã TH…) và khối `tong_hop_so_lieu` vào ket-qua-ra-soat.json; xuất Excel gồm sheet "Tổng hợp" và sheet "Chi tiết nguồn".
