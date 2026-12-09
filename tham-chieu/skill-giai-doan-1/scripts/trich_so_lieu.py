# -*- coding: utf-8 -*-
"""Trích các con số trong báo cáo nguồn kèm GỢI Ý NHÃN (trong kỳ / lũy kế / không rõ) để Claude lập so_lieu.json.
Script chỉ gợi ý; Claude đọc câu gốc và quyết định.

    python trich_so_lieu.py BC_tuan_1.docx BC_tuan_2.xlsx BC_thang_10.pdf --json ung_vien.json

Hỗ trợ .docx, .xlsx, .pdf (có lớp chữ), .txt. Bảng: nhãn lấy theo tiêu đề cột ("Trong kỳ", "Lũy kế"...).
Kèm danh sách văn bản (số hiệu) xuất hiện trong các nguồn, đã bỏ trùng – dùng cho phần nội dung chữ.
"""
import argparse
import json
import os
import re
import subprocess

from docx import Document
from docx.oxml.ns import qn

from common import cac_doan, chu_cua_doan, ghi_json, vi_tri_bang

LK = re.compile(r"lũy\s*kế|luỹ\s*kế|lũy\s*kết|từ\s+đầu\s+năm|đến\s+nay|tính\s+đến|tính\s+từ|nâng\s+tổng\s+số|cộng\s+dồn|tổng\s+số\s+từ", re.I)
KY = re.compile(r"trong\s+(tuần|tháng|quý|kỳ|năm|đợt)|tuần\s+qua|tháng\s+qua|kỳ\s+này|tuần\s+này|tháng\s+này|phát\s+sinh|mới\s+(tiếp\s+nhận|phát\s+sinh)?", re.I)
NGAY = re.compile(r"\d{1,2}/\d{1,2}(/\d{2,4})?|\d{1,2}\s*-\s*\d{1,2}/\d{1,2}|ngày\s+\d{1,2}\s+tháng\s+\d{1,2}(\s+năm\s+\d{4})?|năm\s+\d{4}|(?<!trong\s)(?:tháng|tuần)\s+\d{1,2}(?![\d.,])|quý\s+[IV\d]+(?![\d.,])")
SO_HIEU = re.compile(r"\d{1,5}/(\d{4}/)?[A-ZĐ][A-ZĐ0-9]*(-[A-ZĐ0-9]+)*")
SO = re.compile(r"(?<![\w/,.])(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)(?![\w/])")
DON_VI = re.compile(r"\s*(%|hồ\s+sơ|vụ|hộ|người|lượt|tỷ\s+đồng|triệu\s+đồng|nghìn\s+đồng|đồng|văn\s+bản|cuộc|buổi|trường\s+hợp|ha|m2|km|con|cơ\s+sở|doanh\s+nghiệp|tin|bài)?", re.I)


def che(text, rx):
    return rx.sub(lambda m: " " * len(m.group()), text)


def nhan_cho(trai, trong_ngoac):
    """Nhãn theo từ khoá gần nhất bên trái (trong cùng mệnh đề)."""
    if trong_ngoac and LK.search(trong_ngoac):
        return "luy_ke"
    menh_de = re.split(r"[;.]\s|,\s(?=[^\d])", trai)[-1]
    lk = [m.end() for m in LK.finditer(menh_de)]
    ky = [m.end() for m in KY.finditer(menh_de)]
    if not lk and not ky:
        return "khong_ro"
    return "luy_ke" if (max(lk) if lk else -1) > (max(ky) if ky else -1) else "ky_nay"


def so_trong_cau(text, file, vi_tri, out):
    sach = che(che(text, SO_HIEU), NGAY)
    truoc = 0
    for m in SO.finditer(sach):
        trai = sach[truoc:m.start()]
        ngoac = ""
        k = sach.rfind("(", 0, m.start())
        if k != -1 and sach.find(")", k) > m.start():
            ngoac = sach[k:m.start()]
        dv = DON_VI.match(sach, m.end()).group(1) or ""
        nhan = nhan_cho(trai, ngoac)
        if nhan == "khong_ro" and re.match(r"[^\d;.()]{0,15}[(,]\s*(" + LK.pattern + ")", sach[m.end():m.end() + 45], re.I):
            nhan = "ky_nay"  # "120 hồ sơ (lũy kế …)" / "95 hồ sơ, nâng tổng số lên …"
        out.append(dict(file=file, vi_tri=vi_tri, so=m.group(), don_vi=dv.strip(),
                        nhan_goi_y=nhan,
                        cau=text[max(0, m.start() - 120):m.end() + 60].replace("\n", " ").strip()))
        truoc = m.end()


def tu_docx(path, out, vb):
    doc = Document(path)
    name = os.path.basename(path)
    # bảng: nhãn theo cột
    da_bang = set()
    for bi, tbl in enumerate(doc.tables, 1):
        rows = tbl.rows
        if not rows:
            continue
        hdr = [c.text for c in rows[0].cells]
        if len(rows) > 1 and not any(SO.search(c.text) for c in rows[1].cells[1:]):
            hdr = [a + " " + b.text for a, b in zip(hdr, rows[1].cells)]
        nhan_cot = ["luy_ke" if LK.search(h) else "ky_nay" if KY.search(h) else "khong_ro" for h in hdr]
        for hi, row in enumerate(rows, 1):
            nhan_dong = row.cells[0].text.strip() if row.cells else ""
            if len(row.cells) > 1 and not re.fullmatch(r"\d+", nhan_dong):
                pass
            else:
                nhan_dong = row.cells[1].text.strip() if len(row.cells) > 1 else nhan_dong
            for ci, cell in enumerate(row.cells):
                t = cell.text.strip().replace(" ", "")
                if hi == 1 or ci == 0 or not re.fullmatch(r"[\d\.,]+%?", t):
                    continue
                out.append(dict(file=name, vi_tri=f"Bảng {bi}, hàng {hi}, cột {ci + 1}", so=t, don_vi="",
                                nhan_goi_y=nhan_cot[ci] if ci < len(nhan_cot) else "khong_ro",
                                cau=f"[{nhan_dong}] cột “{hdr[ci].strip() if ci < len(hdr) else ''}”"))
        for p in tbl._tbl.iter(qn("w:p")):
            da_bang.add(id(p))
    for i, p in enumerate(cac_doan(doc)):
        if vi_tri_bang(p):
            continue
        text = chu_cua_doan(p)
        if text.strip():
            so_trong_cau(text, name, f"đoạn {i}", out)
            vb_trong(text, name, f"đoạn {i}", vb)


def tu_xlsx(path, out, vb):
    from openpyxl import load_workbook
    wb = load_workbook(path, data_only=True)
    name = os.path.basename(path)
    for ws in wb.worksheets:
        rows = [[("" if v is None else str(v)) for v in r] for r in ws.iter_rows(values_only=True)]
        hdr_i = next((k for k, r in enumerate(rows) if sum(1 for v in r if v and not re.fullmatch(r"[\d\.,]+", v)) >= 2), 0)
        hdr = rows[hdr_i] if rows else []
        nhan_cot = ["luy_ke" if LK.search(h) else "ky_nay" if KY.search(h) else "khong_ro" for h in hdr]
        for ri in range(hdr_i + 1, len(rows)):
            r = rows[ri]
            nhan_dong = next((v for v in r if v and not re.fullmatch(r"[\d\.,]+", v)), "")
            for ci, v in enumerate(r):
                if re.fullmatch(r"-?\d+(\.\d+)?", v):  # số thực từ Excel
                    so = v
                elif re.fullmatch(r"[\d\.,]+%?", v):
                    so = v
                else:
                    if v:
                        vb_trong(v, name, f"{ws.title}!{ri + 1}", vb)
                    continue
                out.append(dict(file=name, vi_tri=f"{ws.title}!R{ri + 1}C{ci + 1}", so=so, don_vi="",
                                nhan_goi_y=nhan_cot[ci] if ci < len(nhan_cot) else "khong_ro",
                                cau=f"[{nhan_dong}] cột “{hdr[ci] if ci < len(hdr) else ''}”"))


def tu_text(path, out, vb):
    name = os.path.basename(path)
    if path.lower().endswith(".pdf"):
        text = subprocess.run(["pdftotext", "-layout", path, "-"], capture_output=True, text=True).stdout
    else:
        text = open(path, encoding="utf-8", errors="ignore").read()
    for k, line in enumerate(text.splitlines(), 1):
        if line.strip():
            so_trong_cau(line, name, f"dòng {k}", out)
            vb_trong(line, name, f"dòng {k}", vb)


def vb_trong(text, file, vi_tri, vb):
    for m in SO_HIEU.finditer(text):
        key = m.group()
        if key not in vb:
            vb[key] = dict(so_hieu=key, nguon=[], ngu_canh=text[max(0, m.start() - 60):m.end() + 140].strip())
        vb[key]["nguon"].append(f"{file} ({vi_tri})")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="+")
    ap.add_argument("--json")
    a = ap.parse_args()
    out, vb = [], {}
    for f in a.files:
        ext = f.lower().rsplit(".", 1)[-1]
        if ext == "docx":
            tu_docx(f, out, vb)
        elif ext in ("xlsx", "xlsm"):
            tu_xlsx(f, out, vb)
        elif ext in ("pdf", "txt", "md"):
            tu_text(f, out, vb)
        else:
            print(f"Bỏ qua {f}: định dạng chưa hỗ trợ (.doc/.xls → chuyển sang .docx/.xlsx bằng soffice)")
    kq = dict(so_lieu=out, van_ban=list(vb.values()))
    if a.json:
        ghi_json(kq, a.json)
    cur = None
    for x in out:
        if x["file"] != cur:
            cur = x["file"]
            print(f"\n### {cur}")
        print(f"  {x['vi_tri']:<22} {x['so']:>12} {x['don_vi']:<10} [{x['nhan_goi_y']}]  …{x['cau'][-110:]}")
    print(f"\n{len(out)} con số; {sum(1 for x in out if x['nhan_goi_y'] == 'khong_ro')} chưa rõ nhãn; {len(vb)} văn bản (đã bỏ trùng).")


if __name__ == "__main__":
    main()
