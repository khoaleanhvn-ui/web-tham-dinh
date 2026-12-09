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
