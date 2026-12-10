# Bộ đối chứng (sinh từ skill Python giai đoạn 1 – `tham-chieu/skill-giai-doan-1/scripts/`)

Toàn bộ là dữ liệu giả. Bản JavaScript phải cho kết quả trùng (AC-02, AC-03, AC-07).

## ca-01-to-trinh (rà soát một tờ trình có cài lỗi)
| Tệp | Sinh bằng | Đối chiếu với |
|---|---|---|
| `dau-vao.docx` | – | Đầu vào |
| `mong-doi_trich-van-ban.json` | `trich_van_ban.py --json` | `TaiLieuDocx.LayDanhSachDoan()` – cùng số đoạn, cùng chữ, cùng vị trí bảng |
| `mong-doi_kiem-tra-tu-dong.json` | `kiem_tra_tu_dong.py --json` | `BoKiemTraTuDong` + `PhanTichVienDan` + `BoKiemTraTheThuc`: trùng `phat_hien`, `sua_doi_de_nghi`, `van_ban_vien_dan`, `viet_tat`, `tu_loi_thoi`, `bang_chu`, `cho_trong`, `canh_bao` |
| `mong-doi_so-lieu-bang.json` | `kiem_tra_so_lieu.py bang` | `BoKiemTraSoLieu.KiemTraBang()` |
| `phep-tinh.json` → `mong-doi_so-lieu-kiem.json` | `kiem_tra_so_lieu.py kiem` | `BoKiemTraSoLieu.KiemTraPhepTinh()` |
| `mong-doi_so-lieu-chu.json` | `kiem_tra_so_lieu.py chu` | `BoKiemTraSoLieu.KiemTraBangChu()` |
| `ket-qua-ra-soat.json` | do Claude lập ở giai đoạn 1 | Đầu vào của `TrinhSuaDoiTheoDoi` + `TrinhChuThich` |
| `mong-doi_ban-sua.docx` | `ap_dung_sua_doi.py` | Tham khảo cấu trúc XML Track Changes (không so từng byte: có ngày giờ) |
| `mong-doi_van-ban-sau-chap-nhan.json` | chấp nhận mọi thay đổi rồi trích | Văn bản sau khi chấp nhận thay đổi bản JS phải trùng (bỏ trang theo dõi) |

## ca-02-tong-hop (tổng hợp số liệu trong kỳ / lũy kế)
| Tệp | Sinh bằng | Đối chiếu với |
|---|---|---|
| `nguon/BC-thang-10.docx` (mốc) + `BC-tuan-1..4.docx` | – | Đầu vào |
| `mong-doi_trich-so-lieu.json` | `trich_so_lieu.py` | `BoTrichSoLieu.TrichTuTep()` – số, nhãn gợi ý |
| `so-lieu.json` | do Claude lập | Đầu vào của `BoTongHopSoLieu.TongHop()` |
| `mong-doi_tong-hop.json` | `tong_hop_so_lieu.py --gop-vao` | `sua_doi`, `de_xuat`, `tong_hop_so_lieu` phải trùng |
| `mong-doi_tong-hop_in-ra.txt` | bản in ra màn hình | Đọc để hiểu: HS, DH, TL "Nghi ngờ"; TB, HN "Chắc chắn"; NS "Khá chắc" |
| `mau.docx` → `mong-doi_cho-trong.json` | `kiem_tra_tu_dong.py` (mục `cho_trong`) | `QuyTacChoTrong` |

Khi bản JS và Python khác nhau: kiểm lại bản JS trước. Chỉ khi chứng minh được bản Python sai thì mới sửa kết quả mong đợi, ghi lý do vào `docs/decisions.md`.

## ca-03-hop-van-ban (hộp văn bản trong `mc:AlternateContent`)
Dự thảo giả có hai hộp văn bản (một ở đoạn thân, một trong ô bảng), mỗi hộp có cả bản Choice (`wps:txbx`) và bản Fallback (`v:textbox`) nên đoạn trong hộp bị đếm **hai lần** – đúng cách đánh số của `common.py` (QĐ-19).

## ca-04-dau-mat-header (chữ MẬT chỉ ở đầu trang)
Dự thảo giả bình thường, chữ "MẬT" nằm ở `header1.xml`, chân trang "Trang 1". Skill Python chỉ dò phần thân nên `canh_bao` **rỗng** – bản JavaScript giữ nguyên `canh_bao` như Python và ghi dấu mật ở đầu trang vào trường riêng (`BoNhanDienVanBan.NhanDienDayDu` → `viTriMat: 'đầu trang'`), chặn ở bước tiếp nhận (AC-18).

| Tệp (cả hai ca) | Sinh bằng | Đối chiếu với |
|---|---|---|
| `dau-vao.docx` | `kiem-thu/doi-chung/tao_dau_vao_ca_03_04.py` | Đầu vào |
| `mong-doi_trich-van-ban.json` | `trich_van_ban.py --json` | `TaiLieuDocx.TrichVanBan()` |
| `mong-doi_kiem-tra-tu-dong.json` | `kiem_tra_tu_dong.py --json` | `BoKiemTraTuDong` (mọi khối) |
| `mong-doi_so-lieu-bang.json` | `kiem_tra_so_lieu.py bang` | `BoKiemTraSoLieu.KiemBang()` |
| `mong-doi_so-lieu-chu.json` | `kiem_tra_so_lieu.py chu` | `BoKiemTraSoLieu.KiemBangChu()` |

Lệnh đã chạy (10/12/2026, Windows 11, Python 3.11.9, python-docx 1.1.2 trong môi trường riêng `.venv-tham-chieu/`, không đưa vào kho – QĐ-35):

```
python -m venv .venv-tham-chieu
.venv-tham-chieu/Scripts/python -m pip install python-docx==1.1.2
set PYTHONUTF8=1
.venv-tham-chieu/Scripts/python kiem-thu/doi-chung/tao_dau_vao_ca_03_04.py
# với <ca> = ca-03-hop-van-ban, ca-04-dau-mat-header; S = tham-chieu/skill-giai-doan-1/scripts
.venv-tham-chieu/Scripts/python S/trich_van_ban.py kiem-thu/doi-chung/<ca>/dau-vao.docx --json kiem-thu/doi-chung/<ca>/mong-doi_trich-van-ban.json
.venv-tham-chieu/Scripts/python S/kiem_tra_tu_dong.py kiem-thu/doi-chung/<ca>/dau-vao.docx --json kiem-thu/doi-chung/<ca>/mong-doi_kiem-tra-tu-dong.json
.venv-tham-chieu/Scripts/python S/kiem_tra_so_lieu.py bang kiem-thu/doi-chung/<ca>/dau-vao.docx --json kiem-thu/doi-chung/<ca>/mong-doi_so-lieu-bang.json
.venv-tham-chieu/Scripts/python S/kiem_tra_so_lieu.py chu kiem-thu/doi-chung/<ca>/dau-vao.docx --json kiem-thu/doi-chung/<ca>/mong-doi_so-lieu-chu.json
```

Cùng môi trường này chạy lại `trich_van_ban.py`, `kiem_tra_tu_dong.py` trên ca-01 cho kết quả trùng tệp mong đợi đã có (kiểm ngày 10/12/2026).

Chạy đối chứng: `node --test` (`kiem-thu/tich-hop/doi-chung-ca-*.test.js`) và trong trình duyệt bằng mã của trang sản phẩm (`kiem-thu/trinh-duyet/doi-chung.spec.js`, ca-01…ca-04).
