# -*- coding: utf-8 -*-
"""Tra cứu THƯ MỤC VĂN BẢN NỘI BỘ (nguồn ưu tiên thấp nhất – chỉ dùng khi nguồn trực tuyến không có,
hoặc với văn bản cá biệt/chỉ đạo của tỉnh, phường không đăng trực tuyến).

1) Lọc tên tệp TRƯỚC khi lấy tệp về (tiết kiệm, vì thư mục có thể rất lớn):
     python tra_cuu_noi_bo.py loc-ten danh_sach.json --tim "30/2020/NĐ-CP" --tim "định mức chi"
   danh_sach.json = kết quả device_list_dir (recursive) lưu lại, hoặc tệp .txt mỗi dòng một đường dẫn.

2) Lập chỉ mục nội dung các tệp đã lấy về (docx, pdf có lớp chữ, txt):
     python tra_cuu_noi_bo.py lap-chi-muc /mnt/user-data/uploads/<thu-muc> --out chi_muc.json

3) Tìm trong chỉ mục theo số hiệu hoặc từ khoá (không phân biệt dấu, hoa thường):
     python tra_cuu_noi_bo.py tim chi_muc.json --tim "64/2025/QH15" --tim "thẩm quyền"
"""
import argparse
import json
import os
import re
import subprocess
import unicodedata

from docx import Document

SH = re.compile(r"(?<![\d/])\d{1,5}/(?:\d{4}/)?[A-ZĐ][A-ZĐ0-9]*(?:-[A-ZĐ0-9]+)*")


def bo_dau(s):
    s = unicodedata.normalize("NFD", s.lower().replace("đ", "d").replace("Đ", "d"))
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def chuan(s):
    return re.sub(r"[^a-z0-9]+", " ", bo_dau(s)).strip()


def chuan_so_hieu(s):
    return re.sub(r"[^a-z0-9]", "", bo_dau(s))


def doc_tep(path):
    ext = path.lower().rsplit(".", 1)[-1]
    try:
        if ext == "docx":
            d = Document(path)
            parts = [p.text for p in d.paragraphs]
            for t in d.tables:
                for row in t.rows:
                    parts.append(" | ".join(c.text for c in row.cells))
            return "\n".join(parts)
        if ext == "pdf":
            return subprocess.run(["pdftotext", "-layout", path, "-"], capture_output=True, text=True, timeout=120).stdout
        if ext in ("xlsx", "xlsm"):
            from openpyxl import load_workbook
            wb = load_workbook(path, data_only=True, read_only=True)
            return "\n".join(" | ".join("" if v is None else str(v) for v in r)
                             for ws in wb.worksheets for r in ws.iter_rows(values_only=True))
        if ext in ("txt", "md"):
            return open(path, encoding="utf-8", errors="ignore").read()
    except Exception as e:  # noqa
        return f"__LOI__ {e}"
    return None


def lap_chi_muc(thu_muc, out):
    ds = []
    for goc, _, tep in os.walk(thu_muc):
        for t in tep:
            p = os.path.join(goc, t)
            text = doc_tep(p)
            if text is None:
                ds.append({"tep": p, "ghi_chu": "định dạng chưa hỗ trợ (.doc cần chuyển sang .docx)"})
                continue
            dau = text[:4000]
            m = SH.search(dau)
            ngay = re.search(r"ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})", dau)
            ds.append({"tep": p, "so_hieu": m.group() if m else None,
                       "ngay": "/".join(ngay.groups()) if ngay else None,
                       "it_chu": len(text.strip()) < 200, "noi_dung": text[:300000]})
    json.dump(ds, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    it = sum(1 for d in ds if d.get("it_chu"))
    print(f"Đã lập chỉ mục {len(ds)} tệp -> {out}" + (f"; {it} tệp gần như không có chữ (PDF scan – cần OCR hoặc đọc ảnh)" if it else ""))


def tim(chi_muc, cum_tim):
    ds = json.load(open(chi_muc, encoding="utf-8"))
    for q in cum_tim:
        print(f"\n=== {q}")
        la_sh = bool(SH.fullmatch(q.strip()))
        kq = 0
        for d in ds:
            nd = d.get("noi_dung") or ""
            if la_sh:
                hit = chuan_so_hieu(q) in chuan_so_hieu(nd) or chuan_so_hieu(q) in chuan_so_hieu(os.path.basename(d["tep"]))
                vi_tri = [m.start() for m in re.finditer(re.escape(q), nd)][:3]
            else:
                n = bo_dau(nd)
                vi_tri = [m.start() for m in re.finditer(re.escape(bo_dau(q)), n)][:3]
                hit = bool(vi_tri)
            if hit:
                kq += 1
                print(f"- {d['tep']}  (số hiệu đầu văn bản: {d.get('so_hieu')}, ngày: {d.get('ngay')})")
                for v in vi_tri:
                    print("    …" + nd[max(0, v - 150):v + 250].replace("\n", " ") + "…")
        if not kq:
            print("  (không thấy)")


def loc_ten(danh_sach, cum_tim):
    raw = open(danh_sach, encoding="utf-8").read()
    try:
        js = json.loads(raw)
        ents = js.get("entries", js) if isinstance(js, dict) else js
        ten = [e["name"] if isinstance(e, dict) else str(e) for e in ents
               if not isinstance(e, dict) or e.get("type", "file") == "file"]
    except json.JSONDecodeError:
        ten = [x.strip() for x in raw.splitlines() if x.strip()]
    for q in cum_tim:
        cq, sq = chuan(q), chuan_so_hieu(q)
        tu = cq.split()
        diem = []
        for t in ten:
            ct = chuan(t)
            s = 0
            if sq and sq in chuan_so_hieu(t):
                s += 10
            s += sum(1 for w in tu if w in ct.split())
            if s:
                diem.append((s, t))
        diem.sort(reverse=True)
        print(f"\n=== {q}")
        for s, t in diem[:15]:
            print(f"  [{s}] {t}")
        if not diem:
            print("  (không thấy theo tên tệp – thử từ khoá khác hoặc lập chỉ mục nội dung)")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="lenh", required=True)
    a1 = sub.add_parser("loc-ten"); a1.add_argument("danh_sach"); a1.add_argument("--tim", action="append", required=True)
    a2 = sub.add_parser("lap-chi-muc"); a2.add_argument("thu_muc"); a2.add_argument("--out", default="chi_muc.json")
    a3 = sub.add_parser("tim"); a3.add_argument("chi_muc"); a3.add_argument("--tim", action="append", required=True)
    a = ap.parse_args()
    if a.lenh == "loc-ten":
        loc_ten(a.danh_sach, a.tim)
    elif a.lenh == "lap-chi-muc":
        lap_chi_muc(a.thu_muc, a.out)
    else:
        tim(a.chi_muc, a.tim)


if __name__ == "__main__":
    main()
