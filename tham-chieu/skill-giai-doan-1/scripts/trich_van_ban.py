# -*- coding: utf-8 -*-
"""Trích toàn bộ nội dung dự thảo kèm SỐ THỨ TỰ ĐOẠN để rà soát và để ghi sửa đổi.

Cách dùng:
    python trich_van_ban.py du_thao.docx                # in ra màn hình
    python trich_van_ban.py du_thao.docx -o van_ban.txt --json van_ban.json

Định dạng dòng:  [12] nội dung đoạn          (đoạn thường)
                 [45|B2 H3 C4] nội dung      (đoạn trong Bảng 2, Hàng 3, Cột 4)
Đoạn trống bị bỏ qua khi in nhưng VẪN giữ số thứ tự.
File .doc phải chuyển sang .docx trước:  soffice --headless --convert-to docx file.doc
"""
import argparse
import sys

from docx import Document

from common import cac_doan, chu_cua_doan, vi_tri_bang, ghi_json


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("docx")
    ap.add_argument("-o", "--out")
    ap.add_argument("--json")
    a = ap.parse_args()

    if not a.docx.lower().endswith(".docx"):
        sys.exit("Chỉ nhận .docx. Với .doc: soffice --headless --convert-to docx <file>.")

    doc = Document(a.docx)
    rows, lines = [], []
    for i, p in enumerate(cac_doan(doc)):
        text = chu_cua_doan(p)
        vt = vi_tri_bang(p)
        rows.append({"doan": i, "bang": vt, "text": text})
        if text.strip():
            tag = f"{i}|B{vt[0]} H{vt[1]} C{vt[2]}" if vt else f"{i}"
            lines.append(f"[{tag}] {text}")

    sec = doc.sections[0]
    mm = lambda v: round(v / 36000, 1) if v is not None else None
    lines.append("")
    lines.append(
        f"# Trang: {mm(sec.page_width)}x{mm(sec.page_height)} mm; lề trên {mm(sec.top_margin)}, "
        f"dưới {mm(sec.bottom_margin)}, trái {mm(sec.left_margin)}, phải {mm(sec.right_margin)} mm; "
        f"{len(doc.tables)} bảng; {len(rows)} đoạn."
    )
    out = "\n".join(lines)
    if a.out:
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(out)
        print(f"Đã ghi {a.out} ({len(rows)} đoạn)")
    else:
        print(out)
    if a.json:
        ghi_json(rows, a.json)


if __name__ == "__main__":
    main()
