# -*- coding: utf-8 -*-
"""Hàm dùng chung cho bộ script thẩm định dự thảo văn bản.

Quy ước quan trọng: mọi script đánh số đoạn văn (paragraph) theo CÙNG một cách:
duyệt tất cả phần tử <w:p> trong phần thân văn bản (kể cả đoạn trong bảng),
theo thứ tự xuất hiện, bắt đầu từ 0. Vì vậy chỉ số "doan" do trich_van_ban.py
in ra dùng được trực tiếp cho ap_dung_sua_doi.py.
"""
import json
import os
import re
from decimal import Decimal, ROUND_HALF_UP, InvalidOperation

from docx.oxml.ns import qn

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL_DIR = os.path.dirname(HERE)


def doc_cau_hinh():
    with open(os.path.join(SKILL_DIR, "cau-hinh.json"), encoding="utf-8") as f:
        return json.load(f)


def cac_doan(doc):
    """Danh sách phần tử <w:p> của phần thân, theo thứ tự (gồm cả trong bảng)."""
    return list(doc.element.body.iter(qn("w:p")))


def _trong_del(el, p):
    """True nếu phần tử nằm trong <w:del> (văn bản đã bị xoá có theo dõi)."""
    cur = el.getparent()
    while cur is not None and cur is not p:
        if cur.tag == qn("w:del") or cur.tag == qn("w:moveFrom"):
            return True
        cur = cur.getparent()
    return False


def cac_run_hien(p):
    """Các <w:r> đang hiển thị (không nằm trong <w:del>) của đoạn p, theo thứ tự."""
    out = []
    for r in p.iter(qn("w:r")):
        # chỉ lấy run thuộc chính đoạn này (không lấy đoạn lồng trong textbox)
        anc = r.getparent()
        while anc is not None and anc.tag != qn("w:p"):
            anc = anc.getparent()
        if anc is not p:
            continue
        if _trong_del(r, p):
            continue
        out.append(r)
    return out


def nguyen_to_run(r):
    """Tách nội dung run thành dãy 'nguyên tố': ('t', ký tự) | ('tab','\\t') | ('br','\\n') | ('khac', phần tử)."""
    atoms = []
    for child in r:
        tag = child.tag
        if tag == qn("w:rPr"):
            continue
        if tag == qn("w:t"):
            for ch in (child.text or ""):
                atoms.append(("t", ch))
        elif tag == qn("w:tab"):
            atoms.append(("tab", "\t"))
        elif tag in (qn("w:br"), qn("w:cr")):
            atoms.append(("br", "\n"))
        elif tag == qn("w:noBreakHyphen"):
            atoms.append(("t", "-"))
        else:
            atoms.append(("khac", child))
    return atoms


def chu_cua_run(r):
    return "".join(a[1] for a in nguyen_to_run(r) if a[0] != "khac")


def chu_cua_doan(p):
    return "".join(chu_cua_run(r) for r in cac_run_hien(p))


def vi_tri_bang(p):
    """Trả về (bảng, hàng, cột) 1-based nếu đoạn nằm trong bảng, ngược lại None."""
    cur = p.getparent()
    tc = tr = tbl = None
    while cur is not None:
        if cur.tag == qn("w:tc") and tc is None:
            tc = cur
        elif cur.tag == qn("w:tr") and tr is None:
            tr = cur
        elif cur.tag == qn("w:tbl"):
            tbl = cur
            break
        cur = cur.getparent()
    if tbl is None:
        return None
    body = p.getroottree().getroot().find(qn("w:body"))
    all_tbls = list(body.iter(qn("w:tbl")))
    b = all_tbls.index(tbl) + 1
    rows = [x for x in tbl if x.tag == qn("w:tr")]
    h = rows.index(tr) + 1 if tr in rows else 0
    cells = [x for x in tr if x.tag == qn("w:tc")] if tr is not None else []
    c = cells.index(tc) + 1 if tc in cells else 0
    return (b, h, c)


# ---------------------------------------------------------------- số liệu

SO_VN = re.compile(r"(?<![\w/])(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)(?![\w/])")


def doc_so_vn(s):
    """'1.234.567,89' -> Decimal('1234567.89'); '12,5' -> 12.5; '1.234' -> 1234.
    Trả về None nếu không đọc được."""
    s = s.strip().replace(" ", "").replace(" ", "")
    s = s.rstrip("%")
    if not s:
        return None
    try:
        if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d+)?", s):
            return Decimal(s.replace(".", "").replace(",", "."))
        if re.fullmatch(r"\d+(,\d+)?", s):
            return Decimal(s.replace(",", "."))
        if re.fullmatch(r"\d+\.\d+", s):  # kiểu Anh 12.5 (không chuẩn VN)
            return Decimal(s)
    except InvalidOperation:
        return None
    return None


def lam_tron(x, so_le=2):
    q = Decimal(1).scaleb(-so_le)
    return Decimal(x).quantize(q, rounding=ROUND_HALF_UP)


def viet_so_vn(x, so_le=2, giu_so_le=False):
    """Decimal -> chuỗi kiểu Việt Nam: 1.234.567,89. Bỏ phần thập phân ,00 trừ khi giu_so_le."""
    x = lam_tron(x, so_le)
    am = x < 0
    x = abs(x)
    nguyen, _, le = f"{x:.{so_le}f}".partition(".")
    nhom = []
    while len(nguyen) > 3:
        nhom.insert(0, nguyen[-3:])
        nguyen = nguyen[:-3]
    nhom.insert(0, nguyen)
    s = ".".join(nhom)
    if not giu_so_le:
        le = le.rstrip("0")
    if le:
        s += "," + le
    return ("-" if am else "") + s


def ghi_json(obj, path):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2, default=str)


def doc_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)
