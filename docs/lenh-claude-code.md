# Lệnh giao việc cho Claude Code (Làm trọn gói – 4 lệnh, 4 cổng)

Căn cứ: `docs/thiet-ke-giai-doan-2.md` bản 1.0 mục 11; QĐ-14. Mở Claude Code trong thư mục gốc của kho (thư mục chứa `CLAUDE.md`).

| Lệnh | Chặng | Dán khi | Kết thúc bằng |
|---|---|---|---|
| 1 | 0, 1A | Ngay sau khi tạo kho | `[HOÀN THÀNH] Lệnh 1` → cổng G1 |
| 2 | 1B, 2, 3 | Luồng 1 báo cổng G1 đạt (đã ghi QĐ-20 trở đi) | `[HOÀN THÀNH] Lệnh 2` → cổng G2 |
| 3 | 4 | Luồng 1 báo cổng G2 đạt | `[HOÀN THÀNH] Lệnh 3` → cổng G3 (MVP-1) |
| 4 | 5, 6, 7 | Luồng 1 báo cổng G3 đạt | `[HOÀN THÀNH]` sau chặng 5 → cổng G4 (MVP); sau G4 gõ "Làm tiếp theo docs/progress.md" để làm chặng 6, 7 |

- Mỗi lệnh dán **một lần**, nguyên khối. Phiên bị ngắt hoặc hết ngữ cảnh: mở phiên mới, gõ `Làm tiếp theo docs/progress.md`.
- Luồng 1 có thể phát hành bản sửa của Lệnh 2–4 sau mỗi cổng; khi đó dùng bản mới nhất trong kho.
- Claude Code gửi `[XIN Ý KIẾN]`: dán nguyên khối đó sang luồng 1 trên claude.ai; luồng 1 soạn câu trả lời để dán lại.

---

## Lệnh 1 – Chặng 0 và 1A

```
LÀM TRỌN GÓI – LỆNH 1 (chặng 0 và 1A). Web "Trợ lý thẩm định dự thảo", giai đoạn 2.

0. Đọc: CLAUDE.md, docs/progress.md, docs/decisions.md, docs/thiet-ke-giai-doan-2.md (mục 3, 8.3, 9, 10, 11),
   docs/acceptance-criteria.md, kiem-thu/doi-chung/README.md, tham-chieu/skill-giai-doan-1/cau-hinh.json.
   Nhắc lại trong 5 dòng cách hiểu phạm vi Lệnh 1 rồi bắt đầu, không chờ.

1. Chặng 0 – khởi tạo kho (nhánh giai-doan-2):
   a) package.json: "type": "module"; scripts "test", "kiem-thu-trinh-duyet", "dong-goi" như CLAUDE.md mục 4;
      devDependencies khoá phiên bản chính xác: @xmldom/xmldom, @playwright/test (kiểm giấy phép bằng npm view <gói> license).
      .gitignore: node_modules/, phat-hanh/, test-results/, playwright-report/.
   b) .github/workflows/kiem-thu.yml: chạy npm ci và npm test mỗi lần đẩy mã.
   c) thu-vien-ngoai/jszip/: jszip.min.js của bản ổn định mới nhất trên npm (thiết kế ghi 3.10.1; có bản mới hơn thì đọc
      ghi chú phát hành, chọn và ghi QĐ), LICENSE.markdown, SHA256SUMS.
      thu-vien-ngoai/phong-chu/: Be Vietnam Pro 400, 600, 700 và Tinos 400, 700 dạng woff2, bộ ký tự latin + vietnamese
      (lấy từ gói npm @fontsource/be-vietnam-pro và @fontsource/tinos bằng npm pack), OFL.txt, LICENSE.txt, SHA256SUMS.
      Ghi tên, phiên bản, giấy phép, nguồn từng tệp vào docs/decisions.md (QĐ-20 trở đi).
   d) du-lieu/cau-hinh-mac-dinh.json: chép tham-chieu/skill-giai-doan-1/cau-hinh.json, để trống mọi thông tin cơ quan
      (tinh, ten_co_quan, ten_co_quan_in_hoa, co_quan_chu_quan_viet_tat, ky_hieu_co_quan, dia_danh; don_vi_truc_thuoc = []),
      giữ phần còn lại; tac_gia_sua_doi = "Trợ lý rà soát" (thiết kế mục 7.3).
   e) cong-cu/KiemTraTenGoi.js: kiểm quy ước tên (CLAUDE.md mục 3), phụ thuộc tầng chỉ đi xuống, API nền tảng chỉ trong
      cong/ và tro-ly/, cấm eval/new Function/innerHTML với biến/gán location (CLAUDE.md mục 2).
      cong-cu/KiemTraHopDong.js: lược đồ trong hop-dong/ chỉ dùng tập con JSON Schema ở thiết kế mục 6.1.
      Mỗi công cụ có ca kiểm thử chứng minh bắt được vi phạm mẫu.

2. Chặng 1A – phép thử nền tảng (thiết kế mục 11.2). Dữ liệu chỉ lấy từ kiem-thu/doi-chung (dữ liệu giả).
   a) thu-nghiem/s1-csp/: index.html có CSP đúng thiết kế mục 9 (thẻ meta) + tệp _headers cùng CSP; một module ES nạp
      phông từ thu-vien-ngoai/, ghi thử IndexedDB, ghi Clipboard, tải một Blob; một module "cố gửi ra ngoài" bằng fetch, XHR,
      WebSocket, sendBeacon, ảnh, phông, biểu mẫu, iframe, EventSource tới một tên miền khác; trang hiện bảng kết quả.
      thu-nghiem/may-chu-tinh.js: máy chủ tĩnh cục bộ bằng node:http (không gói ngoài).
      kiem-thu/trinh-duyet/s1.spec.js (Playwright): mở trang qua máy chủ cục bộ, ghi mọi yêu cầu mạng, khẳng định 0 yêu cầu
      ra tên miền khác và mọi đường gửi đều bị chặn. Chạy và ghi kết quả.
   b) thu-nghiem/s2-cau-noi/: dựng gói mẫu v0 theo thiết kế mục 6.4 từ kiem-thu/doi-chung/ca-01-to-trinh/
      mong-doi_trich-van-ban.json (phần việc LamSach, TrichPhepTinh, NoiDung, PhapLy; loi-nhac bản nháp đặt trong
      thu-nghiem/s2-cau-noi/loi-nhac/); trang hiện gói, nút sao chép, ô dán câu trả lời, bộ kiểm tối thiểu (tách khối json,
      mã gói, các khoá bắt buộc, neo `cu` có trong đoạn, tên miền nguồn theo du-lieu/cau-hinh-mac-dinh.json) và hiện kết quả
      bằng câu thường. Ghi số ký tự của gói.
   c) thu-nghiem/s3-claude-ai/: trang nhiều tệp ES module để đăng làm artifact (luồng 1 đăng, không phải Claude Code);
      kiểm và hiện bảng: window.claude.use có không; claude.use("user"), ("db"), ("sample"), ("downloads") trả gì (chờ tối đa
      10 giây mỗi khả năng); ghi/đọc một tài liệu trong data/users/<id>/; gọi sample một câu ngắn khi người dùng bấm nút;
      tải một tệp; IndexedDB của trang (try/catch); ô chọn tệp + JSZip đọc dau-vao.docx giả và đếm đoạn; ghi tài liệu db với
      kích thước tăng dần 50 KB, 100 KB, 200 KB, 400 KB, 800 KB để tìm giới hạn. Kèm thu-nghiem/s3-claude-ai/KHA-NANG.md
      ghi khai báo khả năng cần đặt (thiết kế mục 7.1).
   d) docs/phieu-thu-nghiem-1a.md: phiếu cho người dùng làm tay, từng bước có: làm ở đâu, làm gì, kết quả đúng trông thế nào,
      khác thì làm gì; bảng ghi kết quả:
      - S1: đưa thu-nghiem/s1-csp lên Netlify (kéo thả thư mục ở trang Netlify Drop hoặc site thử) và lên Mắt Bão; mở bằng
        Chrome, Edge; DevTools → Network; ghi từng đường gửi bị chặn hay không.
      - S2: với ChatGPT, Gemini, Claude, mỗi nơi 3 lần (có và không chế độ trò chuyện tạm thời): dán gói, dán câu trả lời
        vào trang S2; ghi: đúng định dạng, giữ mã gói, có link, link mở được, neo đúng, độ dài dán tối đa.
      - S3: bảng 4 kiểu người mở (chủ sở hữu; khách được mời đích danh; người khác mở link công khai; chưa đăng nhập)
        × 9 khả năng.

3. Sau mỗi module: npm test, chạy thử, cập nhật docs/progress.md, commit, đẩy mã, gửi [MODULE XONG], làm tiếp.

4. KHÔNG làm việc của Lệnh 2 trở đi (không viết loi/, cong/, van-ban/, nghiep-vu/ chính thức). Trang thử trong
   thu-nghiem/ không phát hành, không ai import từ mã chính.

5. CHỈ DỪNG và gửi [XIN Ý KIẾN] theo CLAUDE.md mục 7 (a)–(f). Chưa có kho từ xa: làm cục bộ, ghi vào progress.md.

6. Xong mục 1–2: gửi [HOÀN THÀNH] Lệnh 1 – chặng 0, 1A – chờ cổng G1 (kết quả S1 tự động, đường dẫn các trang thử,
   phiếu thử, gói phụ thuộc và giấy phép) rồi DỪNG.
```

---

## Lệnh 2 – Chặng 1B, 2, 3

```
LÀM TRỌN GÓI – LỆNH 2 (chặng 1B, 2, 3). Chỉ chạy khi docs/progress.md ghi cổng G1 "Đạt".

0. Đọc: CLAUDE.md, docs/progress.md, docs/decisions.md (đặc biệt QĐ-20 trở đi = kết quả G1),
   docs/thiet-ke-giai-doan-2.md (mục 3.1, 5, 6, 7, 8, 9), docs/acceptance-criteria.md, kiem-thu/doi-chung/README.md,
   toàn bộ tham-chieu/skill-giai-doan-1/scripts/*.py và references/. Nhắc lại phạm vi trong 5 dòng rồi bắt đầu.

1. Chặng 1B: loi/ (8 class), cong/ (11 class; TrinhXml dùng DOMParser trong trình duyệt, @xmldom/xmldom trong Node;
   TrinhZip nạp JSZip UMD bằng thẻ script, Node dùng createRequire; KhoDuLieuClaudeAi chỉ dùng đường dẫn mục 7.1),
   tro-ly/TroLyAI.js, tro-ly/BoChonTroLy.js, nghiep-vu/mo-hinh/ (20 model), hop-dong/v1/*.schema.json cho mọi phương thức
   mục 6.2 và mọi model, kiem-thu/gia/ (6 bản giả), index.html khung (CSP theo kết quả G1) hiện môi trường và khả năng có được.
   Khung phải chạy được qua máy chủ tĩnh cục bộ.

2. Chặng 2: van-ban/ trừ TrinhTaoPhieuTrinh và TrinhXuatXlsx. TaiLieuDocx đánh số đoạn sao y common.py (QĐ-19), đọc đầu
   trang, chân trang; giới hạn giải nén 100 MB, 2.000 phần; từ chối XML có <!DOCTYPE.
   Bổ sung bộ đối chứng: kiem-thu/doi-chung/ca-03-hop-van-ban/dau-vao.docx (dự thảo giả có hộp văn bản và mc:AlternateContent)
   và ca-04-dau-mat-header/dau-vao.docx (dự thảo giả, chữ MẬT ở đầu trang). Kết quả mong đợi phải sinh bằng script Python
   trong tham-chieu/: máy có python3 + python-docx thì tự sinh và ghi lệnh đã chạy vào kiem-thu/doi-chung/README.md;
   không có thì gửi [XIN Ý KIẾN] (điều kiện b) và làm tiếp phần khác.
   Đạt AC-01, AC-03.

3. Chặng 3: du-lieu/chinh-ta.json, tu-loi-thoi.json, danh-muc-loai-van-ban.json, mau-du-lieu-ca-nhan.json (tách từ script,
   du_lieu_kiem_tra.json và references/); nghiep-vu/kiem-tra/ (14 class), nghiep-vu/so-lieu/ (5 class: SoThapPhan trước).
   Biểu thức chính quy viết lại theo QĐ-19, mỗi biểu thức có ca kiểm thử với chữ có dấu ở sát biên.
   BoNhanDienVanBan: giữ nguyên `canh_bao` như Python (để AC-02 trùng); phát hiện ở đầu, chân trang ghi vào trường riêng.
   Kiểm thử đối chứng dùng tham-chieu/skill-giai-doan-1/cau-hinh.json. Đạt AC-02 (ca-01…ca-04) và AC-07 (logic),
   chạy cả node --test lẫn npm run kiem-thu-trinh-duyet.

4. Sau mỗi module: npm test, chạy thử, progress.md, commit, đẩy mã, [MODULE XONG], làm tiếp.
   Bản JavaScript khác bộ đối chứng: sửa bản JavaScript; chỉ khi chứng minh được bản Python sai mới gửi [XIN Ý KIẾN] (f).

5. KHÔNG làm việc của Lệnh 3 (phien/, ai/, dich-vu/, giao-dien/). CHỈ DỪNG theo CLAUDE.md mục 7.

6. Xong: [HOÀN THÀNH] Lệnh 2 – chặng 1B, 2, 3 – chờ cổng G2 rồi DỪNG.
```

---

## Lệnh 3 – Chặng 4 (MVP-1: U1 chạy trọn qua cầu nối)

```
LÀM TRỌN GÓI – LỆNH 3 (chặng 4). Chỉ chạy khi docs/progress.md ghi cổng G2 "Đạt".

0. Đọc: CLAUDE.md, docs/progress.md, docs/decisions.md, docs/thiet-ke-giai-doan-2.md (mục 4, 5, 6, 9, 11.1 dòng chặng 4),
   docs/acceptance-criteria.md, docs/giao-dien/ (bố cục, màu, chữ; phông dùng bản trong thu-vien-ngoai/),
   tham-chieu/skill-giai-doan-1/SKILL.md và references/loai-van-ban.md, nguon-phap-ly.md, the-thuc-nd30.md.
   Nhắc lại phạm vi trong 5 dòng rồi bắt đầu.

1. Nghiệp vụ: nghiep-vu/phien/ (PhienRaSoat với máy trạng thái mục 5.4, các Buoc…; chưa làm PhienTongHop),
   nghiep-vu/ai/ (4 class), noi-dung/BoKiemTraNoiDung, phap-ly/BoThamDinhPhapLy và BoKiemTraNguon (QĐ-11: 9 nguồn trong
   cấu hình; link hợp lệ → nguon ghi "<link> (AI dẫn ngày dd/mm/yyyy, chưa mở kiểm)", thuvienphapluat.vn thêm "nguồn thứ cấp";
   không hợp lệ → "Cần xác minh"), kho/KhoPhienRaSoat, KhoBanGoc, KhoThuVienVanBan (chỉ đọc kho-tinh/), KhoCauHinh
   (mặc định + thông tin đơn vị), ChuyenDoiLuocDo.

2. Trợ lý: tro-ly/TroLyCauNoi, TrinhDungLoiNhac (chia gói theo mục 5.3, GIOI_HAN_KY_TU_GOI theo QĐ của G1),
   TrinhPhanTichKetQuaAI; loi-nhac/*.md (lam-sach, trich-phep-tinh, kiem-tra-noi-dung, tham-dinh-phap-ly, sua-ket-qua)
   viết lại từ bản nháp S2 theo kết quả G1.

3. Dịch vụ: DichVuCoSo, TrinhKiemTraHopDong, DichVuRaSoat, DichVuTroLy, DichVuNguoiDung, DichVuCauHinh (LayCauHinh,
   LuuCauHinh). Văn bản: TrinhTaoPhieuTrinh (để trống phần cơ quan khi chưa điền → E_DAU_VAO, mở hộp Thông tin đơn vị).

4. Giao diện: ManHinhTrangChu (nút "Thử với văn bản mẫu" mở dự thảo giả ca-01), ManHinhTiepNhan (hộp Thông tin đơn vị),
   ManHinhChanVanBan, ManHinhChonTroLy, ManHinhCauNoi (xem trước nội dung gửi đi, che dữ liệu cá nhân, xác nhận phạm vi,
   tiến độ gói), ManHinhDangXuLy, ManHinhKetQua (bộ lọc, thao tác hàng loạt, nhãn Máy/AI, phím tắt), ManHinhTaiVe;
   các thanh-phan/ cần dùng; mọi trạng thái lỗi mục 4.5 thuộc các màn này; khả năng truy cập mục 4.6.

5. Kiểm thử: AC-04, 05, 08, 12, 13 (phần tự động với câu trả lời mẫu của ChatGPT, Gemini, Claude dựng từ kết quả S2),
   14, 15, 17, 18, 20; ca [E_…] cho mọi mã lỗi phát sinh ở chặng này.

6. Sau mỗi module: npm test, chạy thử, progress.md, commit, đẩy mã, [MODULE XONG], làm tiếp.

7. KHÔNG làm việc của Lệnh 4 (tổng hợp số liệu, thư viện có ghi, lịch sử, bản claude.ai, mẫu, soạn thảo).
   CHỈ DỪNG theo CLAUDE.md mục 7.

8. Xong: [HOÀN THÀNH] Lệnh 3 – chặng 4 – MVP-1 – chờ cổng G3, kèm hướng dẫn người dùng thử cầu nối với 3 AI thật, rồi DỪNG.
```

---

## Lệnh 4 – Chặng 5 (MVP), 6, 7

```
LÀM TRỌN GÓI – LỆNH 4 (chặng 5, 6, 7). Chỉ chạy khi docs/progress.md ghi cổng G3 "Đạt".

0. Đọc: CLAUDE.md, docs/progress.md, docs/decisions.md, docs/thiet-ke-giai-doan-2.md (mục 4.2, 6.2, 7, 10, 11.1 dòng chặng
   5, 6, 7), docs/acceptance-criteria.md, docs/kiem-tra-truoc-phat-hanh.md,
   tham-chieu/skill-giai-doan-1/references/tong-hop-so-lieu.md. Nhắc lại phạm vi trong 5 dòng rồi bắt đầu.

1. Chặng 5 – MVP:
   - U2: PhienTongHop, DichVuTongHop, ManHinhTongHop, ManHinhXemLaiNhan, TrinhXuatXlsx, phần việc LapBangSoLieu
     (loi-nhac/lap-bang-so-lieu.md); làm được cả khi không dùng AI (AC-19).
   - U3: DichVuThuVien, BoNapVanBan, KhoThuVienVanBan phần ghi, ManHinhThuVien, ManHinhNapVanBan (bật bằng ?quan-tri=1),
     kho-tinh/van-ban/chi-muc.json (rỗng) (AC-21).
   - U4: DichVuCauHinh phần còn lại (xuất/nhập, dung lượng, XoaDuLieuTrenMay), ManHinhCauHinh (AC-16).
   - U5: ManHinhLichSu, MoLaiPhien, XuatPhien, NhapPhien; dọn phiên quá 90 ngày.
   - ManHinhGioiThieu.
   - Bản claude.ai theo mức khả năng chốt ở G1: KhoDuLieuClaudeAi khi có user + db, ngược lại KhoDuLieuTrinhDuyet;
     TroLyClaudeTrenClaudeAi (thử lại tối đa 2 lần khi rate_limited); CongCuTraCuuThuVien.
   - cong-cu/DongGoiPhatHanh.js: tạo phat-hanh/doc-lap/ (kèm _headers, không có gói dev, không có thu-nghiem/, kiem-thu/)
     và phat-hanh/claude-ai/ (kèm KHA-NANG.md ghi khai báo khả năng); netlify.toml (thư mục phát hành phat-hanh/doc-lap,
     lệnh dựng npm run dong-goi).
   - Xong chặng 5: [HOÀN THÀNH] Lệnh 4 – chặng 5 – MVP – chờ cổng G4 (AC-05, 06, 07, 10, 11, 16, 19, 21) rồi DỪNG.
     Luồng 1 đăng phat-hanh/claude-ai/ làm artifact bản thử để người dùng thử AC-06.

2. Chặng 6 (sau khi G4 đạt, người dùng gõ "Làm tiếp theo docs/progress.md"): U6–U9 (DichVuMau, DichVuSoanThao, KhoMauVanBan,
   BoSoanThao, ManHinhMau, ManHinhSoanThao, xuất gói thẩm định); giao diện điện thoại (chỉ xem kết quả); rà đủ 28 mã lỗi
   (AC-10) và bàn phím (AC-11) trên mọi màn.

3. Chặng 7: viết đủ test theo docs/acceptance-criteria.md, chạy, sửa; chạy docs/kiem-tra-truoc-phat-hanh.md phần tự động;
   cập nhật SemVer 1.0.0 và ghi chú phát hành.

4. Sau mỗi module: npm test, chạy thử, progress.md, commit, đẩy mã, [MODULE XONG], làm tiếp.
   CHỈ DỪNG theo CLAUDE.md mục 7. Không gộp vào main.

5. Xong chặng 7: [HOÀN THÀNH] Lệnh 4 – giai đoạn 2 – kèm danh sách người dùng tự kiểm tra (acceptance-criteria.md)
   và việc thí điểm 2–3 cán bộ; chờ người dùng đồng ý gộp main.
```
