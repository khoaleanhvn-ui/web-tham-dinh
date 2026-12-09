# -*- coding: utf-8 -*-
"""Tạo BẢN DỰ THẢO ĐÃ SỬA từ dự thảo gốc + ket-qua-ra-soat.json:
  - mỗi mục "sua_doi" (lỗi chắc chắn) -> sửa thẳng, có theo dõi (Track Changes) VÀ tô vàng;
  - mỗi mục "de_xuat" (pháp lý, nội dung, thể thức...) -> KHÔNG sửa chữ, gắn chú thích (comment)
    bắt đầu bằng "ĐỀ XUẤT" tại đúng chỗ;
  - cuối văn bản thêm trang "BẢNG THEO DÕI NỘI DUNG ĐÃ SỬA ĐỔI VÀ CHỜ SỬA ĐỔI".

    python ap_dung_sua_doi.py du_thao.docx ket-qua-ra-soat.json -o du_thao_ban-sua.docx
    (thêm --khong-phu-luc nếu không muốn trang theo dõi)

Xác định vị trí sửa: "doan" (số đoạn theo trich_van_ban.py) + "cu" (chuỗi gốc, khớp chính xác)
và một trong: "vi_tri" (vị trí ký tự trong đoạn GỐC – do kiem_tra_tu_dong.py cấp) hoặc
"lan" (lần xuất hiện thứ mấy của "cu" trong đoạn gốc, mặc định 1).
Chèn thêm chữ: dùng "chen_sau": "<chuỗi neo>" và "moi": "<chữ chèn>" (cu bỏ trống).
Mọi vị trí được tính trên văn bản GỐC nên thứ tự các mục không ảnh hưởng nhau.
"""
import argparse
import copy
import datetime as dt
import re
import sys

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt
from docx.text.paragraph import Paragraph
from docx.text.run import Run

from common import (cac_doan, cac_run_hien, chu_cua_doan, chu_cua_run, doc_cau_hinh, doc_json,
                    ghi_json, nguyen_to_run, vi_tri_bang)

CH = doc_cau_hinh()
TAC_GIA = CH.get("tac_gia_sua_doi", "Claude rà soát")
NGAY = dt.datetime.now().strftime("%Y-%m-%dT%H:%M:%SZ")

# thứ tự phần tử trong w:rPr (để chèn w:highlight đúng chỗ, tránh lỗi mở file trong Word)
_TRUOC_HIGHLIGHT = ["rStyle", "rFonts", "b", "bCs", "i", "iCs", "caps", "smallCaps", "strike", "dstrike",
                    "outline", "shadow", "emboss", "imprint", "noProof", "snapToGrid", "vanish", "webHidden",
                    "color", "spacing", "w", "kern", "position", "sz", "szCs"]


class IdSinh:
    def __init__(self, doc):
        mx = 0
        for el in doc.element.iter():
            v = el.get(qn("w:id"))
            if v and v.lstrip("-").isdigit():
                mx = max(mx, int(v))
        self.n = mx + 1000

    def __call__(self):
        self.n += 1
        return str(self.n)


def to_vang(r):
    rpr = r.find(qn("w:rPr"))
    if rpr is None:
        rpr = OxmlElement("w:rPr")
        r.insert(0, rpr)
    for h in rpr.findall(qn("w:highlight")):
        rpr.remove(h)
    hl = OxmlElement("w:highlight")
    hl.set(qn("w:val"), "yellow")
    truoc = {qn("w:" + t) for t in _TRUOC_HIGHLIGHT}
    idx = 0
    for k, ch in enumerate(rpr):
        if ch.tag in truoc:
            idx = k + 1
    rpr.insert(idx, hl)


def _tao_run(rpr, atoms):
    r = OxmlElement("w:r")
    if rpr is not None:
        r.append(copy.deepcopy(rpr))
    buf = []

    def xa():
        if buf:
            t = OxmlElement("w:t")
            t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
            t.text = "".join(buf)
            r.append(t)
            buf.clear()

    for kind, v in atoms:
        if kind == "t":
            buf.append(v)
            continue
        xa()
        if kind == "tab":
            r.append(OxmlElement("w:tab"))
        elif kind == "br":
            r.append(OxmlElement("w:br"))
        else:
            r.append(v)
    xa()
    return r


def tach_run(r, k):
    """Tách run tại ký tự thứ k. Trả về (trái, phải)."""
    atoms = nguyen_to_run(r)
    dem, idx = 0, len(atoms)
    for j, (kind, _) in enumerate(atoms):
        if dem == k:
            idx = j
            break
        if kind != "khac":
            dem += 1
    rpr = r.find(qn("w:rPr"))
    r1, r2 = _tao_run(rpr, atoms[:idx]), _tao_run(rpr, atoms[idx:])
    par = r.getparent()
    i = par.index(r)
    par.remove(r)
    par.insert(i, r2)
    par.insert(i, r1)
    return r1, r2


def _bang_offset(p):
    out, off = [], 0
    for r in cac_run_hien(p):
        n = len(chu_cua_run(r))
        out.append((r, off, off + n))
        off += n
    return out


def cat_tai(p, pos):
    for r, a, b in _bang_offset(p):
        if a < pos < b:
            tach_run(r, pos - a)
            return


def co_lap(p, start, end):
    cat_tai(p, start)
    cat_tai(p, end)
    return [r for r, a, b in _bang_offset(p) if a >= start and b <= end and b > a]


def thay_the(p, start, end, moi, sinh_id):
    runs = co_lap(p, start, end)
    if start == end:  # chèn
        bo = _bang_offset(p)
        truoc = next((r for r, a, b in bo if a == start and b > a), None)
        sau = None
        for r, a, b in bo:
            if b == start and b > a:
                sau = r
        mau = truoc if truoc is not None else sau
        ins = OxmlElement("w:ins")
        ins.set(qn("w:id"), sinh_id()); ins.set(qn("w:author"), TAC_GIA); ins.set(qn("w:date"), NGAY)
        nr = _tao_run(mau.find(qn("w:rPr")) if mau is not None else None, [("t", c) for c in moi])
        to_vang(nr)
        ins.append(nr)
        if sau is not None:
            sau.addnext(ins)
        elif truoc is not None:
            truoc.addprevious(ins)
        else:
            p.append(ins)
        return True
    if not runs:
        return False
    mau_rpr = runs[0].find(qn("w:rPr"))
    # nhóm các run liền nhau cùng cha
    nhom, cur = [], [runs[0]]
    for r in runs[1:]:
        if r.getparent() is cur[-1].getparent() and r.getprevious() is cur[-1]:
            cur.append(r)
        else:
            nhom.append(cur); cur = [r]
    nhom.append(cur)
    cuoi = None
    for g in nhom:
        de = OxmlElement("w:del")
        de.set(qn("w:id"), sinh_id()); de.set(qn("w:author"), TAC_GIA); de.set(qn("w:date"), NGAY)
        g[0].addprevious(de)
        for r in g:
            de.append(r)
            for t in r.findall(qn("w:t")):
                t.tag = qn("w:delText")
            for t in r.findall(qn("w:instrText")):
                t.tag = qn("w:delInstrText")
            to_vang(r)
        cuoi = de
    if moi:
        ins = OxmlElement("w:ins")
        ins.set(qn("w:id"), sinh_id()); ins.set(qn("w:author"), TAC_GIA); ins.set(qn("w:date"), NGAY)
        nr = _tao_run(mau_rpr, [("t", c) for c in moi])
        to_vang(nr)
        ins.append(nr)
        cuoi.addnext(ins)
    return True


def tim(text, cu, lan=1, vi_tri=None):
    if vi_tri is not None and text[vi_tri:vi_tri + len(cu)] == cu:
        return vi_tri
    if vi_tri is not None:
        # vị trí lệch: tìm lần xuất hiện gần vị trí nhất
        ds = [m.start() for m in re.finditer(re.escape(cu), text)]
        return min(ds, key=lambda x: abs(x - vi_tri)) if ds else None
    ds = [m.start() for m in re.finditer(re.escape(cu), text)]
    return ds[lan - 1] if len(ds) >= lan else None


def mo_ta_vi_tri(p, i, text):
    vt = vi_tri_bang(p)
    dau = " ".join(text.split()[:8])
    if vt:
        return f"Bảng {vt[0]}, hàng {vt[1]}, cột {vt[2]}"
    return f"Đoạn {i}: “{dau}…”"


def dat_font(run, size=12, bold=False, italic=False):
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    rpr = run._r.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    for k in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rf.set(qn(k), "Times New Roman")


def ke_bang(tbl):
    tblPr = tbl._tbl.tblPr
    b = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{side}")
        e.set(qn("w:val"), "single"); e.set(qn("w:sz"), "4"); e.set(qn("w:space"), "0"); e.set(qn("w:color"), "000000")
        b.append(e)
    _chen_dung_cho(tblPr, b, ["shd", "tblLayout", "tblCellMar", "tblLook", "tblCaption", "tblDescription"])


def _chen_dung_cho(cha, el, sau_cac):
    """Chèn el vào trước phần tử đầu tiên thuộc nhóm 'sau_cac' (giữ đúng thứ tự schema OOXML)."""
    for old in cha.findall(el.tag):
        cha.remove(old)
    sau = {qn("w:" + t) for t in sau_cac}
    for k, ch in enumerate(cha):
        if ch.tag in sau:
            cha.insert(k, el)
            return
    cha.append(el)


def dat_do_rong(tbl, ds_cm):
    """Cố định độ rộng cột (python-docx mặc định chia đều, Word/LibreOffice bỏ qua cell.width nếu không có gridCol)."""
    tbl.autofit = False
    tblPr = tbl._tbl.tblPr
    for x in tblPr.findall(qn("w:tblW")):
        tblPr.remove(x)
    tw = OxmlElement("w:tblW")
    tw.set(qn("w:w"), str(int(sum(ds_cm) * 567))); tw.set(qn("w:type"), "dxa")
    _chen_dung_cho(tblPr, tw, ["jc", "tblCellSpacing", "tblInd", "tblBorders", "shd", "tblLayout", "tblCellMar",
                               "tblLook", "tblCaption", "tblDescription"])
    lay = OxmlElement("w:tblLayout"); lay.set(qn("w:type"), "fixed")
    _chen_dung_cho(tblPr, lay, ["tblCellMar", "tblLook", "tblCaption", "tblDescription"])
    grid = tbl._tbl.tblGrid
    for k, gc in enumerate(grid.findall(qn("w:gridCol"))):
        if k < len(ds_cm):
            gc.set(qn("w:w"), str(int(ds_cm[k] * 567)))
    for row in tbl.rows:
        for k, cell in enumerate(row.cells):
            if k < len(ds_cm):
                cell.width = Cm(ds_cm[k])


def o(cell, text, size=11, bold=False, italic=False, giua=False, vang=False):
    cell.text = ""
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    if giua:
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(text or "")
    dat_font(r, size, bold, italic)
    if vang:
        to_vang(r._r)


def dong_bang_theo_doi(kq, mo_ta):
    """Các dòng của bảng theo dõi (dùng chung với tao_phieu_trinh.py)."""
    gop = set(CH.get("gop_nhom_nho", []))
    rows, nho = [], {}
    for s in kq.get("sua_doi", []):
        if s.get("nhom") in gop:
            nho.setdefault(s["nhom"], []).append(s)
            continue
        rows.append([s.get("vi_tri_mo_ta") or mo_ta.get(("s", s.get("id")), ""),
                     s.get("cu") or (f"(chèn sau “{s['chen_sau']}”)" if s.get("chen_sau") else "(ô trống)"), s.get("moi") or "(xoá)",
                     " – ".join(x for x in (s.get("nhom"), s.get("ly_do"), s.get("can_cu")) if x), "Đã sửa"])
    for nhom, ds in nho.items():
        vd = "; ".join(f"“{x['cu']}” → “{x['moi']}”" for x in ds[:4]) + (" …" if len(ds) > 4 else "")
        rows.append([f"{len(ds)} chỗ trong văn bản", f"{nhom}", vd, ds[0].get("ly_do", ""), "Đã sửa"])
    for d in kq.get("de_xuat", []):
        rows.append([d.get("vi_tri_mo_ta") or mo_ta.get(("d", d.get("id")), "Toàn văn bản"),
                     d.get("noi_dung_goc") or d.get("neo") or "",
                     "ĐỀ XUẤT: " + (d.get("de_xuat") or ""),
                     " – ".join(x for x in (d.get("van_de"), ("Căn cứ: " + d["can_cu"]) if d.get("can_cu") else None,
                                            ("Nguồn: " + d["nguon"]) if d.get("nguon") else None) if x),
                     f"Chờ sửa đổi ({d.get('muc_do', 'Đề xuất')})"])
    return rows


def them_trang_theo_doi(doc, rows):
    p = doc.add_paragraph()
    p.add_run().add_break(WD_BREAK.PAGE)
    for text, size, bold, italic in (
            ("BẢNG THEO DÕI NỘI DUNG ĐÃ SỬA ĐỔI VÀ CHỜ SỬA ĐỔI", 14, True, False),
            ("(Trang phục vụ rà soát, không thuộc nội dung văn bản – xoá trang này trước khi trình ký, ban hành)", 12, False, True)):
        q = doc.add_paragraph()
        q.alignment = WD_ALIGN_PARAGRAPH.CENTER
        q.paragraph_format.space_after = Pt(6)
        dat_font(q.add_run(text), size, bold, italic)
    tbl = doc.add_table(rows=1, cols=6)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    ke_bang(tbl)
    for c, h in enumerate(["STT", "Vị trí", "Nội dung gốc", "Nội dung đã sửa / đề xuất", "Lý do – căn cứ", "Tình trạng"]):
        o(tbl.rows[0].cells[c], h, 11, True, giua=True)
    for k, r in enumerate(rows, 1):
        cells = tbl.add_row().cells
        o(cells[0], str(k), giua=True)
        for c in range(5):
            o(cells[c + 1], r[c], vang=(c == 2 and r[4] == "Đã sửa"))
    dat_do_rong(tbl, [1.2, 2.7, 3.3, 3.6, 3.6, 2.1])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("docx")
    ap.add_argument("ket_qua")
    ap.add_argument("-o", "--out", required=True)
    ap.add_argument("--khong-phu-luc", action="store_true")
    a = ap.parse_args()

    doc = Document(a.docx)
    kq = doc_json(a.ket_qua)
    ps = cac_doan(doc)
    goc = [chu_cua_doan(p) for p in ps]
    sinh_id = IdSinh(doc)
    loi, mo_ta = [], {}

    # 1) Chú thích ĐỀ XUẤT (không đổi chữ) – làm trước, theo vị trí trên văn bản gốc
    so_comment = 0
    for d in kq.get("de_xuat", []):
        i = d.get("doan")
        if i is None:
            continue
        if not (0 <= i < len(ps)):
            loi.append(f"{d.get('id')}: đoạn {i} không tồn tại"); continue
        p, text = ps[i], goc[i]
        mo_ta[("d", d.get("id"))] = mo_ta_vi_tri(p, i, text)
        neo = d.get("neo") or ""
        if neo:
            s = tim(text, neo, int(d.get("lan", 1)), d.get("vi_tri"))
            if s is None:
                loi.append(f"{d.get('id')}: không thấy neo “{neo}” ở đoạn {i} → gắn vào cả đoạn")
                s, e = 0, len(text)
            else:
                e = s + len(neo)
        else:
            s, e = 0, len(text)
        runs = co_lap(p, s, e)
        if not runs and not text.strip():  # ô bảng trống: tạo run rỗng làm chỗ neo chú thích
            r0 = OxmlElement("w:r")
            p.append(r0)
            runs = [r0]
        if not runs:
            loi.append(f"{d.get('id')}: đoạn {i} rỗng, không gắn được chú thích"); continue
        para = Paragraph(p, doc._body)
        r1, r2 = Run(runs[0], para), Run(runs[-1], para)
        noi_dung = [f"ĐỀ XUẤT {d.get('id', '')} – {d.get('nhom', '')} – {d.get('muc_do', '')}".strip(" –"),
                    d.get("van_de", ""),
                    ("Đề xuất sửa: " + d["de_xuat"]) if d.get("de_xuat") else "",
                    ("Căn cứ: " + d["can_cu"]) if d.get("can_cu") else "",
                    ("Nguồn: " + d["nguon"]) if d.get("nguon") else ""]
        doc.add_comment([r1, r2], text="\n".join(x for x in noi_dung if x), author=TAC_GIA, initials="CL")
        so_comment += 1

    # 2) Sửa trực tiếp có theo dõi – tính vị trí trên văn bản gốc, áp dụng từ phải sang trái
    theo_doan = {}
    for s in kq.get("sua_doi", []):
        i = s.get("doan")
        if i is None or not (0 <= i < len(ps)):
            loi.append(f"{s.get('id')}: đoạn {i} không tồn tại"); continue
        text = goc[i]
        mo_ta[("s", s.get("id"))] = mo_ta_vi_tri(ps[i], i, text)
        if s.get("chen_sau"):
            k = tim(text, s["chen_sau"], int(s.get("lan", 1)))
            if k is None:
                loi.append(f"{s.get('id')}: không thấy “{s['chen_sau']}” ở đoạn {i}"); continue
            st = en = k + len(s["chen_sau"])
        else:
            cu = s.get("cu") or ""
            if not cu and not text.strip():  # ô bảng / đoạn trống: chèn vào đầu
                st = 0
            else:
                st = tim(text, cu, int(s.get("lan", 1)), s.get("vi_tri")) if cu else None
            if st is None:
                loi.append(f"{s.get('id')}: không thấy “{cu}” ở đoạn {i}"); continue
            en = st + len(cu)
        theo_doan.setdefault(i, []).append((st, en, s))
    so_sua = 0
    for i, ds in theo_doan.items():
        ds.sort(key=lambda x: (x[0], x[1]))
        for (a1, b1, s1), (a2, b2, s2) in zip(ds, ds[1:]):
            if a2 < b1:
                loi.append(f"{s2.get('id')} chồng lấn {s1.get('id')} ở đoạn {i} → bỏ {s2.get('id')}")
                s2["_bo"] = True
        for st, en, s in sorted(ds, key=lambda x: -x[0]):
            if s.get("_bo"):
                continue
            if thay_the(ps[i], st, en, s.get("moi") or "", sinh_id):
                so_sua += 1
            else:
                loi.append(f"{s.get('id')}: không áp dụng được ở đoạn {i}")

    # 3) Trang theo dõi
    if not a.khong_phu_luc:
        them_trang_theo_doi(doc, dong_bang_theo_doi(kq, mo_ta))

    z = doc.settings.element.find(qn("w:zoom"))
    if z is not None and z.get(qn("w:percent")) is None:
        z.set(qn("w:percent"), "100")
    doc.save(a.out)
    ghi_json({"mo_ta_vi_tri": {f"{k[0]}:{k[1]}": v for k, v in mo_ta.items()}, "loi": loi},
             a.out.rsplit(".", 1)[0] + "_nhat-ky.json")
    print(f"Đã sửa {so_sua}/{len(kq.get('sua_doi', []))} mục; gắn {so_comment} chú thích đề xuất; ghi {a.out}")
    if loi:
        print("CẦN XỬ LÝ:\n- " + "\n- ".join(loi))
        sys.exit(2)


if __name__ == "__main__":
    main()
