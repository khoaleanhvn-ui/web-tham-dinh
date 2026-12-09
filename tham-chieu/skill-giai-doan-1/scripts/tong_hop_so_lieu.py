# -*- coding: utf-8 -*-
"""Tổng hợp số liệu "trong kỳ" và "lũy kế" từ nhiều báo cáo nguồn, kiểm chéo, phán đoán số không nhãn,
xếp mức tin cậy, sinh mục điền vào dự thảo. Quy tắc: references/tong-hop-so-lieu.md.

    python tong_hop_so_lieu.py so_lieu.json [--gop-vao ket-qua-ra-soat.json] [--xlsx Bang-tong-hop-so-lieu.xlsx]

Đẳng thức cốt lõi (chỉ tiêu dòng chảy):  Lũy kế(n) = Lũy kế(n-1) + Trong kỳ(n)
Số kỳ này tính 2 cách độc lập: (1) cộng số trong kỳ các nguồn; (2) lũy kế mới nhất - lũy kế mốc kỳ trước.
"""
import argparse
import os
from decimal import Decimal

from common import doc_cau_hinh, doc_json, doc_so_vn, ghi_json, lam_tron, viet_so_vn

CH = doc_cau_hinh()
SO_LE = int(CH.get("lam_tron_so_le", 2))
MUC = {"chac_chan": "Chắc chắn", "kha_chac": "Khá chắc", "nghi_ngo": "Nghi ngờ"}
THU_BAC = {"chac_chan": 2, "kha_chac": 1, "nghi_ngo": 0}


def so(v):
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)):
        return Decimal(str(v))
    return doc_so_vn(str(v))


def vs(x):
    return "–" if x is None else viet_so_vn(x, SO_LE)


class Dong:
    def __init__(self, nguon, gt):
        self.nguon = nguon
        self.ky = so(gt.get("ky_nay")) if gt else None
        self.lk = so(gt.get("luy_ke")) if gt else None
        self.kr = so(gt.get("khong_ro") if gt else None)
        if gt and gt.get("so") is not None and self.kr is None and self.ky is None and self.lk is None:
            self.kr = so(gt.get("so"))
        self.ky_tho, self.lk_tho = self.ky, self.lk  # giá trị ghi trực tiếp trong nguồn
        self.vi_tri = (gt or {}).get("vi_tri", "")
        self.ghi_chu = []
        self.co_mat = gt is not None

    def ten(self):
        return self.nguon.get("ky") or self.nguon["id"]


def tong_hop_dong_chay(ct, moc, dongs, ket_qua):
    canh_bao, phan_doan, mo_ho = [], [], []
    moc_lk = moc.lk if moc else None
    if moc_lk is None and ct.get("moc_bang_0"):
        moc_lk = Decimal(0)
    if moc is None or (moc.lk is None and not ct.get("moc_bang_0")):
        canh_bao.append("Không có lũy kế của báo cáo kỳ trước (mốc) – chỉ tính được một cách")
    for d in dongs:
        if not d.co_mat:
            canh_bao.append(f"Không có số liệu ở {d.ten()}")

    # A+B. đi lần lượt từng báo cáo: phán đoán số không nhãn, kiểm đẳng thức, suy số thiếu
    for i, d in enumerate(dongs):
        prev_lk = moc_lk if i == 0 else dongs[i - 1].lk
        if d.kr is not None and d.ky is None and d.lk is None:
            v = d.kr
            sau = dongs[i + 1] if i + 1 < len(dongs) else None
            lk_suy_tu_sau = (sau.lk_tho - sau.ky_tho) if sau and sau.lk_tho is not None and sau.ky_tho is not None else None
            ly_do, chon = "", None
            if lk_suy_tu_sau is not None and v == lk_suy_tu_sau:
                chon, ly_do = "lk", f"bằng lũy kế suy từ kỳ sau ({vs(sau.lk_tho)} − {vs(sau.ky_tho)})"
            elif lk_suy_tu_sau is not None and prev_lk is not None and prev_lk + v == lk_suy_tu_sau:
                chon, ly_do = "ky", f"lũy kế trước {vs(prev_lk)} + {vs(v)} = lũy kế suy từ kỳ sau {vs(lk_suy_tu_sau)}"
            elif prev_lk is not None and v < prev_lk:
                chon, ly_do = "ky", f"nhỏ hơn lũy kế kỳ trước ({vs(prev_lk)}) nên không thể là lũy kế"
            if chon == "lk":
                d.lk = v
            elif chon == "ky":
                d.ky = v
            if chon:
                phan_doan.append(f"{d.ten()}: số {vs(v)} không ghi nhãn → xác định là "
                                 f"{'LŨY KẾ' if chon == 'lk' else 'SỐ TRONG KỲ'} vì {ly_do}")
            else:
                ph1 = f"nếu là số trong kỳ thì lũy kế = {vs(prev_lk + v)}" if prev_lk is not None else "nếu là số trong kỳ"
                ph2 = f"nếu là lũy kế thì số trong kỳ = {vs(v - prev_lk)}" if prev_lk is not None else "nếu là lũy kế"
                mo_ho.append(f"{d.ten()}: số {vs(v)} không ghi nhãn, không phân định được ({ph1}; {ph2})")
        if d.ky is not None and d.lk is not None and prev_lk is not None and prev_lk + d.ky != d.lk:
            canh_bao.append(f"Lệch lũy kế ở {d.ten()}: {vs(prev_lk)} + {vs(d.ky)} = {vs(prev_lk + d.ky)} ≠ {vs(d.lk)} (ghi trong nguồn)")
        if d.ky is None and d.lk is not None and prev_lk is not None:
            d.ky = d.lk - prev_lk
            d.ghi_chu.append(f"số trong kỳ suy ra = {vs(d.lk)} − {vs(prev_lk)}")
        if d.lk is None and d.ky is not None and prev_lk is not None:
            d.lk = prev_lk + d.ky
            d.ghi_chu.append(f"lũy kế suy ra = {vs(prev_lk)} + {vs(d.ky)}")
        if d.lk is not None and prev_lk is not None and d.lk < prev_lk:
            canh_bao.append(f"Lũy kế giảm ở {d.ten()} ({vs(prev_lk)} → {vs(d.lk)})")
        if d.ky is not None and d.ky < 0:
            canh_bao.append(f"Số trong kỳ âm ở {d.ten()} ({vs(d.ky)})")
        if i > 0:
            t = dongs[i - 1]
            if d.ky_tho is not None and d.ky_tho == t.ky_tho and d.lk_tho is not None and d.lk_tho == t.lk_tho:
                canh_bao.append(f"{d.ten()} có số trong kỳ và lũy kế giống hệt {t.ten()} – nghi chép lại, chưa cập nhật")

    # C. hai cách tính
    c1 = sum((d.ky for d in dongs), Decimal(0)) if dongs and all(d.ky is not None for d in dongs) else None
    lk_cuoi = dongs[-1].lk if dongs else None
    c2 = (lk_cuoi - moc_lk) if lk_cuoi is not None and moc_lk is not None else None
    ky_nay = c1 if c1 is not None else c2
    luy_ke = lk_cuoi if lk_cuoi is not None else (moc_lk + c1 if moc_lk is not None and c1 is not None else None)
    doc_lap = all(d.ky_tho is not None for d in dongs) and dongs and dongs[-1].lk_tho is not None and \
        (moc is not None and moc.lk_tho is not None or ct.get("moc_bang_0"))
    if c1 is not None and c2 is not None and c1 != c2:
        canh_bao.append(f"Hai cách tính lệch nhau: cộng số trong kỳ = {vs(c1)}; chênh lệch lũy kế = {vs(c2)}")
    if mo_ho and c1 is None and c2 is not None and not [c for c in canh_bao if not c.startswith("Không có lũy kế")]:
        phan_doan.extend(mo_ho)
        phan_doan.append("Số trong kỳ lấy theo chênh lệch lũy kế (cách 2) nên không phụ thuộc số chưa rõ nhãn")
        mo_ho = []
    canh_bao.extend(mo_ho)
    if ky_nay is None or luy_ke is None:
        muc = "nghi_ngo"
        canh_bao.append("Không đủ dữ liệu để tính " + ("số trong kỳ" if ky_nay is None else "lũy kế"))
    elif canh_bao and any(not c.startswith("Không có lũy kế của báo cáo kỳ trước") for c in canh_bao):
        muc = "nghi_ngo"
    elif doc_lap and c1 == c2 and not phan_doan:
        muc = "chac_chan"
    else:
        muc = "kha_chac"
    if muc == "kha_chac" and not phan_doan:
        suy = [f"{d.ten()}: {'; '.join(d.ghi_chu)}" for d in dongs if d.ghi_chu]
        if suy:
            phan_doan.append("Có số suy ra từ đẳng thức lũy kế (" + "; ".join(suy) + "), hai cách tính chưa độc lập hoàn toàn")
        elif c2 is None:
            phan_doan.append("Thiếu lũy kế mốc kỳ trước nên chỉ tính được một cách")
    cach = []
    if c1 is not None:
        cach.append("Cách 1: " + " + ".join(vs(d.ky) for d in dongs) + f" = {vs(c1)}")
    if c2 is not None:
        cach.append(f"Cách 2: {vs(lk_cuoi)} − {vs(moc_lk)} (lũy kế mốc) = {vs(c2)}")
    return dict(ky_nay=ky_nay, luy_ke=luy_ke, cach_tinh="; ".join(cach), muc=muc,
                canh_bao=canh_bao, phan_doan=phan_doan)


def tong_hop_ton(ct, moc, dongs):
    canh_bao = []
    co = [d for d in dongs if d.co_mat and any(x is not None for x in (d.ky, d.lk, d.kr))]
    if not co:
        return dict(ky_nay=None, luy_ke=None, cach_tinh="", muc="nghi_ngo",
                    canh_bao=["Không có số liệu trong các nguồn kỳ này"], phan_doan=[])
    d = co[-1]
    v = next(x for x in (d.lk, d.ky, d.kr) if x is not None)
    muc = "chac_chan"
    if moc is not None:
        vm = next((x for x in (moc.lk, moc.ky, moc.kr) if x is not None), None)
        if vm is not None and vm == v:
            muc = "kha_chac"
            canh_bao.append(f"Bằng đúng số kỳ trước ({vs(vm)}) – kiểm tra đã cập nhật chưa")
    return dict(ky_nay=v, luy_ke=v, cach_tinh=f"Lấy số tại thời điểm mới nhất: {d.ten()} = {vs(v)} (chỉ tiêu trạng thái, không cộng dồn)",
                muc=muc, canh_bao=[c for c in canh_bao], phan_doan=[], canh_bao_nhe=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("so_lieu")
    ap.add_argument("--gop-vao")
    ap.add_argument("--xlsx")
    a = ap.parse_args()
    dl = doc_json(a.so_lieu)
    nguon = {n["id"]: n for n in dl["nguon"]}
    moc_n = next((n for n in dl["nguon"] if n.get("la_moc")), None)
    hien = sorted([n for n in dl["nguon"] if not n.get("la_moc")], key=lambda n: n.get("thu_tu", 0))
    gt = {}
    for g in dl["gia_tri"]:
        gt[(g["ma"], g["nguon"])] = g

    kq, chi_tiet = {}, []
    for ct in dl["chi_tieu"]:
        if ct.get("loai") == "ty_le":
            continue
        moc = Dong(moc_n, gt.get((ct["ma"], moc_n["id"]))) if moc_n and (ct["ma"], moc_n["id"]) in gt else None
        dongs = [Dong(n, gt.get((ct["ma"], n["id"]))) for n in hien]
        r = tong_hop_ton(ct, moc, dongs) if ct.get("loai") == "ton" else tong_hop_dong_chay(ct, moc, dongs, kq)
        kq[ct["ma"]] = r
        for d in ([moc] if moc else []) + dongs:
            chi_tiet.append([ct["ma"], ct["ten"], d.ten() + (" – MỐC" if d is moc else "") + f" ({d.nguon.get('file', '')})", d.vi_tri,
                             vs(d.ky_tho), vs(d.lk_tho), vs(d.kr), vs(d.ky), vs(d.lk), "; ".join(d.ghi_chu)])
    for ct in dl["chi_tieu"]:
        if ct.get("loai") != "ty_le":
            continue
        co_so = ct.get("co_so", "ky_nay")
        tu, mau = kq.get(ct["tu_so"]), kq.get(ct["mau_so"])
        if not tu or not mau or tu[co_so] is None or not mau[co_so]:
            kq[ct["ma"]] = dict(ky_nay=None, luy_ke=None, cach_tinh="", muc="nghi_ngo",
                                canh_bao=["Thiếu tử số hoặc mẫu số"], phan_doan=[])
            continue
        v = lam_tron(tu[co_so] / mau[co_so] * 100, SO_LE)
        muc = min((tu["muc"], mau["muc"]), key=lambda m: THU_BAC[m])
        kq[ct["ma"]] = dict(ky_nay=v, luy_ke=v, cach_tinh=f"{vs(tu[co_so])} / {vs(mau[co_so])} × 100 = {vs(v)}%",
                            muc=muc, canh_bao=["Tử số hoặc mẫu số chưa chắc chắn"] if muc != "chac_chan" else [],
                            phan_doan=[])

    # ---- in kết quả
    print(f"KỲ BÁO CÁO: {dl.get('ky_bao_cao', '')}   (lũy kế tính từ: {dl.get('luy_ke_tu', '?')})")
    for ct in dl["chi_tieu"]:
        r = kq[ct["ma"]]
        print(f"\n[{ct['ma']}] {ct['ten']} ({ct.get('don_vi', '')}) – {MUC[r['muc']].upper()}")
        print(f"   Trong kỳ: {vs(r['ky_nay'])}   Lũy kế: {vs(r['luy_ke'])}")
        if r["cach_tinh"]:
            print("   " + r["cach_tinh"])
        for x in r["phan_doan"]:
            print("   Phán đoán: " + x)
        for x in r["canh_bao"]:
            print("   ⚠ " + x)

    # ---- sinh mục điền vào dự thảo (mỗi chỉ tiêu tối đa MỘT chú thích đề xuất)
    sua, dx, n = [], [], 0
    ten_nguon = "; ".join(f"{x.get('ky') or x['id']} ({x.get('file', '')})" for x in ([moc_n] if moc_n else []) + hien)
    for ct in dl["chi_tieu"]:
        r = kq[ct["ma"]]
        da_dien = []
        for dv in ct.get("dien_vao", []):
            n += 1
            val = r.get(dv.get("truong", "ky_nay"))
            ten_truong = "trong kỳ" if dv.get("truong", "ky_nay") == "ky_nay" else "lũy kế"
            if ct.get("loai") in ("ton", "ty_le"):
                ten_truong = "giá trị"
            chu = None if val is None else f"{dv.get('tien_to', '')}{viet_so_vn(val, SO_LE)}{dv.get('hau_to', '')}"
            if r["muc"] != "nghi_ngo" and chu is not None:
                sua.append(dict(id=f"TH{n}", doan=dv["doan"], cu=dv["cu"], lan=dv.get("lan", 1), moi=chu,
                                nhom="Tổng hợp số liệu",
                                ly_do=f"{ct['ten']} ({ten_truong}) – {MUC[r['muc']]}; cách tính tại mục Số liệu tổng hợp của phiếu trình"))
                da_dien.append(f"{ten_truong} {chu}")
        if r["muc"] != "chac_chan" and ct.get("dien_vao"):
            dv = ct["dien_vao"][0]
            dx.append(dict(id=f"TH-D{ct['ma']}", doan=dv["doan"], neo=dv["cu"], lan=dv.get("lan", 1),
                           nhom="Số liệu", muc_do="Cần xác minh" if r["muc"] == "kha_chac" else "Chưa rõ",
                           van_de=(f"{ct['ten']}: đã điền {', '.join(da_dien)} nhưng cần kiểm tra – " if da_dien else
                                   f"{ct['ten']}: CHƯA ĐIỀN – ") + "; ".join(r["canh_bao"] + r["phan_doan"]),
                           de_xuat="Xác minh với bộ phận cung cấp số liệu rồi " + ("xác nhận." if da_dien else "điền.") +
                                   " Cách tính đối chiếu: mục Số liệu tổng hợp, Bảng tổng hợp số liệu (Excel).",
                           noi_dung_goc=dv["cu"] or "(ô trống)"))
    tom = [dict(ma=ct["ma"], ten=ct["ten"], don_vi=ct.get("don_vi", ""), ky_nay=vs(kq[ct["ma"]]["ky_nay"]),
                luy_ke=vs(kq[ct["ma"]]["luy_ke"]) if ct.get("loai") == "dong_chay" else "",
                cach_tinh=kq[ct["ma"]]["cach_tinh"], muc=MUC[kq[ct["ma"]]["muc"]],
                canh_bao="; ".join(kq[ct["ma"]]["canh_bao"] + kq[ct["ma"]]["phan_doan"])) for ct in dl["chi_tieu"]]
    print(f"\n==> {len(sua)} chỗ được điền; {len(dx)} chú thích ĐỀ XUẤT về số liệu.")

    if a.gop_vao:
        kqrs = doc_json(a.gop_vao) if os.path.exists(a.gop_vao) else {"van_ban": {}, "sua_doi": [], "de_xuat": []}
        kqrs["sua_doi"] = [x for x in kqrs.get("sua_doi", []) if not str(x.get("id", "")).startswith("TH")] + sua
        kqrs["de_xuat"] = [x for x in kqrs.get("de_xuat", []) if not str(x.get("id", "")).startswith("TH")] + dx
        kqrs["tong_hop_so_lieu"] = dict(ky_bao_cao=dl.get("ky_bao_cao", ""), luy_ke_tu=dl.get("luy_ke_tu", ""),
                                        nguon=ten_nguon, chi_tieu=tom)
        kqrs.setdefault("van_ban", {})["doi_chieu_nguon"] = True
        ghi_json(kqrs, a.gop_vao)
        print(f"Đã gộp vào {a.gop_vao}")

    if a.xlsx:
        from openpyxl import Workbook
        from openpyxl.styles import Alignment, Font, PatternFill
        wb = Workbook()
        ws = wb.active
        ws.title = "Tổng hợp"
        ws.append([f"BẢNG TỔNG HỢP SỐ LIỆU – {dl.get('ky_bao_cao', '')}"])
        ws.append([f"Lũy kế tính từ: {dl.get('luy_ke_tu', '')}. Nguồn: {ten_nguon}"])
        ws.append([])
        ws.append(["Mã", "Chỉ tiêu", "Đơn vị", "Trong kỳ", "Lũy kế", "Cách tính / đối chiếu", "Mức tin cậy", "Cảnh báo / phán đoán"])
        mau = {"Chắc chắn": "C6EFCE", "Khá chắc": "FFEB9C", "Nghi ngờ": "FFC7CE"}
        for t in tom:
            ws.append([t["ma"], t["ten"], t["don_vi"], t["ky_nay"], t["luy_ke"], t["cach_tinh"], t["muc"], t["canh_bao"]])
            ws.cell(ws.max_row, 7).fill = PatternFill("solid", fgColor=mau[t["muc"]])
        ws2 = wb.create_sheet("Chi tiết nguồn")
        ws2.append(["Mã", "Chỉ tiêu", "Nguồn / kỳ", "Vị trí", "Trong kỳ (ghi)", "Lũy kế (ghi)", "Không nhãn",
                    "Trong kỳ (dùng)", "Lũy kế (dùng)", "Ghi chú suy luận"])
        for r in chi_tiet:
            ws2.append(r)
        for w in (ws, ws2):
            for c in w[4 if w is ws else 1]:
                c.font = Font(bold=True)
            for col, wd in zip("ABCDEFGHIJ", (8, 34, 10, 14, 14, 60, 13, 70, 14, 40)):
                w.column_dimensions[col].width = wd
            for row in w.iter_rows():
                for c in row:
                    c.alignment = Alignment(wrap_text=True, vertical="top")
        ws["A1"].font = Font(bold=True, size=13)
        wb.save(a.xlsx)
        print(f"Đã xuất {a.xlsx}")


if __name__ == "__main__":
    main()
