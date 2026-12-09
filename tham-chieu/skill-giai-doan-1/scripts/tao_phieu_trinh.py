# -*- coding: utf-8 -*-
"""Lập PHIẾU TRÌNH kết quả rà soát dự thảo, trình bày theo thể thức Nghị định 30/2020/NĐ-CP,
kèm Phụ lục bảng theo dõi nội dung đã sửa đổi và chờ sửa đổi.

    python tao_phieu_trinh.py ket-qua-ra-soat.json -o Phieu-trinh-ra-soat_TTr-xxx.docx \
        [--nhat-ky du_thao_ban-sua_nhat-ky.json]

Khối "phieu_trinh" trong ket-qua-ra-soat.json (mọi trường đều tuỳ chọn):
  loai_nguoi_ky : truong_phong | pho_chu_tich | chu_tich   (mặc định theo cau-hinh.json)
  don_vi        : tên đơn vị trình in hoa (vd "VĂN PHÒNG HĐND VÀ UBND") – chỉ dùng khi truong_phong
  viet_tat_don_vi, chuc_vu, quyen_han, ho_ten ("" = để trống tên), kinh_gui,
  ngay ("auto" = hôm nay | "trong" = để trống ngày tháng | "05/3/2026"), so (để trống),
  y_kien_lanh_dao (true/false), mo_dau, de_nghi (đoạn văn), noi_nhan (danh sách)
"""
import argparse
import datetime as dt
import os

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, Mm

from common import doc_cau_hinh, doc_json
from ap_dung_sua_doi import _chen_dung_cho, dat_do_rong, dat_font, dong_bang_theo_doi, ke_bang, o, to_vang

CH = doc_cau_hinh()
CO = CH.get("co_chu_noi_dung", 14)


def para(container, text="", size=CO, bold=False, italic=False, align=None, indent=False,
         before=0, after=6, vang=False):
    p = container.add_paragraph()
    pf = p.paragraph_format
    pf.space_before, pf.space_after = Pt(before), Pt(after)
    pf.line_spacing_rule = WD_LINE_SPACING.MULTIPLE
    pf.line_spacing = 1.15
    if align == "c":
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    elif align == "r":
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    elif align == "j":
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    if indent:
        pf.first_line_indent = Cm(1.27)
    if text:
        r = p.add_run(text)
        dat_font(r, size, bold, italic)
        if vang:
            to_vang(r._r)
    return p


def them_chu(p, text, size=CO, bold=False, italic=False, vang=False):
    r = p.add_run(text)
    dat_font(r, size, bold, italic)
    if vang:
        to_vang(r._r)
    return r


def duong_ke(cell_or_doc, dai_cm, rong_cm):
    """Đường kẻ ngang nét liền, căn giữa, dài dai_cm trong vùng rộng rong_cm."""
    p = cell_or_doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = pf.space_after = Pt(0)
    le = max((rong_cm - dai_cm) / 2, 0)
    pf.left_indent, pf.right_indent = Cm(le), Cm(le)
    pPr = p._p.get_or_add_pPr()
    bdr = OxmlElement("w:pBdr")
    b = OxmlElement("w:bottom")
    b.set(qn("w:val"), "single"); b.set(qn("w:sz"), "6"); b.set(qn("w:space"), "1"); b.set(qn("w:color"), "000000")
    bdr.append(b)
    _chen_dung_cho(pPr, bdr, ["shd", "tabs", "suppressAutoHyphens", "kinsoku", "wordWrap", "overflowPunct",
                              "topLinePunct", "autoSpaceDE", "autoSpaceDN", "bidi", "adjustRightInd", "snapToGrid",
                              "spacing", "ind", "contextualSpacing", "mirrorIndents", "suppressOverlap", "jc",
                              "textDirection", "textAlignment", "textboxTightWrap", "outlineLvl", "divId",
                              "cnfStyle", "rPr", "sectPr", "pPrChange"])
    r = p.add_run("")
    dat_font(r, 2)
    return p


def bo_vien(tbl):
    tblPr = tbl._tbl.tblPr
    b = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{side}")
        e.set(qn("w:val"), "nil")
        b.append(e)
    _chen_dung_cho(tblPr, b, ["shd", "tblLayout", "tblCellMar", "tblLook", "tblCaption", "tblDescription"])


def o_rong(cell):
    cell.text = ""
    return cell


def so_trang(section):
    section.different_first_page_header_footer = True
    p = section.header.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run()
    dat_font(r, 13)
    for kind, txt in (("begin", None), (None, " PAGE "), ("end", None)):
        if kind:
            fc = OxmlElement("w:fldChar"); fc.set(qn("w:fldCharType"), kind); r._r.append(fc)
        else:
            it = OxmlElement("w:instrText"); it.set(qn("xml:space"), "preserve"); it.text = txt; r._r.append(it)


def ngay_thang(gia_tri):
    if gia_tri == "trong":
        return f"{CH['dia_danh']}, ngày      tháng      năm {dt.date.today().year}"
    if gia_tri and gia_tri != "auto":
        d, m, y = [int(x) for x in gia_tri.split("/")]
    else:
        t = dt.date.today()
        d, m, y = t.day, t.month, t.year
    thang = f"{m:02d}" if m < 3 else str(m)  # NĐ 30: ngày < 10 và tháng 1, 2 thêm số 0
    return f"{CH['dia_danh']}, ngày {d:02d} tháng {thang} năm {y}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ket_qua")
    ap.add_argument("-o", "--out", required=True)
    ap.add_argument("--nhat-ky")
    a = ap.parse_args()
    kq = doc_json(a.ket_qua)
    vb = kq.get("van_ban", {})
    pt = kq.get("phieu_trinh", {})
    loai_ky = pt.get("loai_nguoi_ky") or CH["nguoi_ky_mac_dinh"]
    mau_ky = CH["nguoi_ky"][loai_ky]
    don_vi = None
    if loai_ky == "truong_phong":
        ten = pt.get("don_vi") or CH["don_vi_truc_thuoc"][0]["in_hoa"]
        don_vi = next((d for d in CH["don_vi_truc_thuoc"] if d["in_hoa"] == ten),
                      {"in_hoa": ten, "viet_tat": pt.get("viet_tat_don_vi", ""), "chuc_vu_truong": "TRƯỞNG PHÒNG"})
    chuc_vu = pt.get("chuc_vu") or (don_vi["chuc_vu_truong"] if don_vi else mau_ky["chuc_vu"])
    quyen_han = pt.get("quyen_han", mau_ky["quyen_han"])
    kinh_gui = pt.get("kinh_gui") or mau_ky["kinh_gui"]
    vt_dv = (pt.get("viet_tat_don_vi") or (don_vi or {}).get("viet_tat") or CH["ky_hieu_co_quan"])
    ky_hieu = f"{CH['ky_hieu_phieu_trinh']}-{vt_dv}"
    y_kien = pt.get("y_kien_lanh_dao", mau_ky["y_kien_lanh_dao"])

    doc = Document()
    st = doc.styles["Normal"]
    st.font.name = "Times New Roman"; st.font.size = Pt(CO)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Mm(210), Mm(297)
    sec.top_margin, sec.bottom_margin = Mm(20), Mm(20)
    sec.left_margin, sec.right_margin = Mm(30), Mm(15)
    so_trang(sec)
    doc.paragraphs[0]._p.getparent().remove(doc.paragraphs[0]._p) if doc.paragraphs else None

    # ---------------- phần đầu: tên cơ quan | quốc hiệu, tiêu ngữ
    W_TRAI, W_PHAI = 7.0, 9.5
    hd = doc.add_table(rows=1, cols=2)
    bo_vien(hd)
    hd.alignment = WD_TABLE_ALIGNMENT.CENTER
    dat_do_rong(hd, [W_TRAI, W_PHAI])
    tr, ph = hd.rows[0].cells
    o_rong(tr); o_rong(ph)
    p0 = tr.paragraphs[0]; p0.alignment = WD_ALIGN_PARAGRAPH.CENTER; p0.paragraph_format.space_after = Pt(0)
    if don_vi:
        them_chu(p0, CH["co_quan_chu_quan_viet_tat"], 12)
        q = tr.add_paragraph(); q.alignment = WD_ALIGN_PARAGRAPH.CENTER; q.paragraph_format.space_after = Pt(0)
        them_chu(q, don_vi["in_hoa"], 12, bold=True)
    else:
        them_chu(p0, CH["ten_co_quan_in_hoa"][0], 13, bold=True)
        q = tr.add_paragraph(); q.alignment = WD_ALIGN_PARAGRAPH.CENTER; q.paragraph_format.space_after = Pt(0)
        them_chu(q, CH["ten_co_quan_in_hoa"][1], 13, bold=True)
    duong_ke(tr, 2.2, W_TRAI)
    q = tr.add_paragraph(); q.alignment = WD_ALIGN_PARAGRAPH.CENTER; q.paragraph_format.space_before = Pt(6)
    them_chu(q, f"Số: {pt.get('so') or '      '}/{ky_hieu}", 13)

    p1 = ph.paragraphs[0]; p1.alignment = WD_ALIGN_PARAGRAPH.CENTER; p1.paragraph_format.space_after = Pt(0)
    them_chu(p1, "CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM" if CH.get("quy_uoc_dau_thanh") == "cu"
             else "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", 12, bold=True)
    q = ph.add_paragraph(); q.alignment = WD_ALIGN_PARAGRAPH.CENTER; q.paragraph_format.space_after = Pt(0)
    them_chu(q, "Độc lập - Tự do - Hạnh phúc", 13, bold=True)
    duong_ke(ph, 6.0, W_PHAI)
    q = ph.add_paragraph(); q.alignment = WD_ALIGN_PARAGRAPH.CENTER; q.paragraph_format.space_before = Pt(6)
    them_chu(q, ngay_thang(pt.get("ngay", "auto")), 14, italic=True)

    # ---------------- tên loại, trích yếu, kính gửi
    para(doc, "PHIẾU TRÌNH", 14, True, align="c", before=18, after=0)
    loai = vb.get("loai", "văn bản")
    trich = vb.get("trich_yeu", "")
    para(doc, f"Về việc rà soát dự thảo {loai.lower()}{(' ' + trich) if trich else ''}", 14, True, align="c", after=0)
    duong_ke(doc, 4.0, 16.5)
    p = para(doc, "", align="c", before=12, after=12)
    them_chu(p, "Kính gửi: ")
    them_chu(p, kinh_gui, vang=kinh_gui.startswith("["))

    sua, dx = kq.get("sua_doi", []), kq.get("de_xuat", [])
    ten_dv_trinh = (don_vi.get("ten") or don_vi["in_hoa"].capitalize()) if don_vi else CH["ten_co_quan"]
    mo_dau = pt.get("mo_dau") or (
        f"Thực hiện nhiệm vụ được giao, {ten_dv_trinh} "
        f"đã rà soát dự thảo {loai.lower()}{(' ' + trich) if trich else ''}"
        f"{(' do ' + vb['co_quan_soan_thao'] + ' soạn thảo') if vb.get('co_quan_soan_thao') else ''}; "
        f"kết quả như sau:")
    para(doc, mo_dau, align="j", indent=True)

    para(doc, "1. Thông tin dự thảo", bold=True, align="j", indent=True)
    for nhan, k in (("Loại văn bản", "loai"), ("Số, ký hiệu (nếu có)", "so_ky_hieu"), ("Trích yếu", "trich_yeu"),
                    ("Cơ quan, đơn vị soạn thảo", "co_quan_soan_thao"), ("Người ký dự kiến", "nguoi_ky_du_kien"),
                    ("Tệp tiếp nhận", "ten_file"), ("Phạm vi rà soát", "che_do")):
        if vb.get(k):
            para(doc, f"- {nhan}: {vb[k]}.", align="j", indent=True)

    para(doc, "2. Tổng hợp kết quả rà soát", bold=True, align="j", indent=True)
    from collections import Counter
    dien = [s for s in sua if s.get("nhom") == "Tổng hợp số liệu"]
    sua_loi = [s for s in sua if s.get("nhom") != "Tổng hợp số liệu"]
    dem_s = Counter(s.get("nhom", "Khác") for s in sua_loi)
    dem_d = Counter(d.get("muc_do", "Đề xuất") for d in dx)
    para(doc, f"a) Đã sửa trực tiếp trong dự thảo (có theo dõi thay đổi, tô vàng): {len(sua_loi)} lỗi"
              + (": " + "; ".join(f"{k.lower()} {v}" for k, v in dem_s.most_common()) if sua_loi else "")
              + (f"; đã điền {len(dien)} số liệu tổng hợp" if dien else "") + ".",
         align="j", indent=True)
    para(doc, f"b) Nội dung đề xuất, chờ sửa đổi (chưa sửa vào dự thảo, đã gắn chú thích “ĐỀ XUẤT”): {len(dx)} nội dung"
              + (": " + "; ".join(f"{k.lower()} {v}" for k, v in dem_d.most_common()) if dx else "") + ".",
         align="j", indent=True)
    if kq.get("tom_tat"):
        para(doc, kq["tom_tat"], align="j", indent=True)
    if not vb.get("doi_chieu_nguon"):
        para(doc, "c) Số liệu trong dự thảo mới được kiểm tra tính thống nhất nội bộ (tổng, tỷ lệ, khớp giữa lời văn "
                  "và bảng biểu); chưa được đối chiếu với báo cáo, số liệu nguồn.", italic=True, align="j", indent=True)
    th = kq.get("tong_hop_so_lieu")
    if th:
        para(doc, f"c) Số liệu tổng hợp kỳ {th.get('ky_bao_cao', '')} (lũy kế tính từ {th.get('luy_ke_tu', '')}); "
                  f"nguồn: {th.get('nguon', '')}. Chi tiết tại Bảng tổng hợp số liệu kèm theo:", align="j", indent=True)
        tb = doc.add_table(rows=1, cols=6)
        tb.alignment = WD_TABLE_ALIGNMENT.CENTER
        ke_bang(tb)
        for c, h in enumerate(["STT", "Chỉ tiêu", "Trong kỳ", "Lũy kế", "Cách tính, đối chiếu", "Mức tin cậy"]):
            o(tb.rows[0].cells[c], h, 11, True, giua=True)
        for k, t in enumerate(th.get("chi_tieu", []), 1):
            cs = tb.add_row().cells
            o(cs[0], str(k), giua=True)
            o(cs[1], f"{t['ten']} ({t['don_vi']})" if t.get("don_vi") else t["ten"])
            o(cs[2], t["ky_nay"], giua=True)
            o(cs[3], t["luy_ke"], giua=True)
            o(cs[4], t["cach_tinh"] + (("; Lưu ý: " + t["canh_bao"]) if t.get("canh_bao") else ""))
            o(cs[5], t["muc"], giua=True)
        dat_do_rong(tb, [1.2, 3.4, 2.0, 2.0, 5.8, 2.1])
        para(doc, "", after=0)

    if dx:
        para(doc, "3. Các nội dung đề xuất cần cho ý kiến", bold=True, align="j", indent=True)
        tb = doc.add_table(rows=1, cols=6)
        tb.alignment = WD_TABLE_ALIGNMENT.CENTER
        ke_bang(tb)
        w = [Cm(1.0), Cm(2.4), Cm(4.0), Cm(4.0), Cm(3.2), Cm(1.9)]
        for c, h in enumerate(["STT", "Vị trí", "Vấn đề phát hiện", "Đề xuất sửa đổi", "Căn cứ", "Mức độ"]):
            o(tb.rows[0].cells[c], h, 11, True, giua=True)
        nk = doc_json(a.nhat_ky)["mo_ta_vi_tri"] if a.nhat_ky and os.path.exists(a.nhat_ky) else {}
        for k, d in enumerate(dx, 1):
            cs = tb.add_row().cells
            o(cs[0], str(k), giua=True)
            o(cs[1], d.get("vi_tri_mo_ta") or nk.get(f"d:{d.get('id')}", "Toàn văn bản"))
            o(cs[2], d.get("van_de", ""))
            o(cs[3], "ĐỀ XUẤT: " + d.get("de_xuat", ""))
            o(cs[4], " ".join(x for x in (d.get("can_cu", ""), ("(" + d["nguon"] + ")") if d.get("nguon") else "") if x))
            o(cs[5], d.get("muc_do", ""), giua=True)
        dat_do_rong(tb, [1.2, 2.4, 3.9, 3.9, 3.2, 1.9])
        para(doc, "", after=0)

    so_muc = 4 if dx else 3
    para(doc, f"{so_muc}. Ý kiến đề xuất", bold=True, align="j", indent=True)
    de_nghi = pt.get("de_nghi") or (
        "Đề nghị xem xét, cho ý kiến đối với các nội dung đề xuất nêu trên; giao cơ quan, đơn vị soạn thảo "
        "tiếp thu, hoàn chỉnh dự thảo (chấp nhận hoặc từ chối từng thay đổi đã đánh dấu) trước khi trình ký ban hành.")
    para(doc, de_nghi, align="j", indent=True)
    para(doc, "(Kèm theo: Bản dự thảo đã sửa có theo dõi thay đổi và Phụ lục bảng theo dõi nội dung đã sửa đổi, chờ sửa đổi.)",
         italic=True, align="j", indent=True)
    para(doc, f"Kính trình {kinh_gui} xem xét, quyết định./.",
         align="j", indent=True)

    # ---------------- nơi nhận | chữ ký
    ky = doc.add_table(rows=1, cols=2)
    bo_vien(ky)
    dat_do_rong(ky, [7.5, 9.0])
    l, r = ky.rows[0].cells
    o_rong(l); o_rong(r)
    p = l.paragraphs[0]; p.paragraph_format.space_before = Pt(6); p.paragraph_format.space_after = Pt(0)
    them_chu(p, "Nơi nhận:", 12, bold=True, italic=True)
    for dong in pt.get("noi_nhan") or ["- Như trên;", f"- Lưu: VT, {vt_dv}."]:
        q = l.add_paragraph(); q.paragraph_format.space_after = Pt(0)
        them_chu(q, dong, 11)
    p = r.paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6); p.paragraph_format.space_after = Pt(0)
    if quyen_han:
        them_chu(p, quyen_han, 14, bold=True)
        p = r.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.paragraph_format.space_after = Pt(0)
    them_chu(p, chuc_vu, 14, bold=True)
    for _ in range(4):
        q = r.add_paragraph(); q.paragraph_format.space_after = Pt(0)
    q = r.add_paragraph(); q.alignment = WD_ALIGN_PARAGRAPH.CENTER
    them_chu(q, pt.get("ho_ten", ""), 14, bold=True)

    if y_kien:
        para(doc, "Ý KIẾN CỦA LÃNH ĐẠO", 14, True, align="c", before=18, after=6)
        for _ in range(4):
            para(doc, "." * 110, 11, after=4)

    # ---------------- phụ lục
    nk = doc_json(a.nhat_ky)["mo_ta_vi_tri"] if a.nhat_ky and os.path.exists(a.nhat_ky) else {}
    mo_ta = {tuple(k.split(":", 1)): v for k, v in nk.items()}
    rows = dong_bang_theo_doi(kq, mo_ta)
    if rows:
        p = doc.add_paragraph(); p.add_run().add_break(WD_BREAK.PAGE)
        para(doc, "Phụ lục", 14, True, align="c", after=0)
        para(doc, "BẢNG THEO DÕI NỘI DUNG ĐÃ SỬA ĐỔI VÀ CHỜ SỬA ĐỔI", 14, True, align="c", after=0)
        para(doc, f"(Kèm theo Phiếu trình số      /{ky_hieu} ngày      tháng      năm {dt.date.today().year})",
             14, italic=True, align="c", after=12)
        tb = doc.add_table(rows=1, cols=6)
        tb.alignment = WD_TABLE_ALIGNMENT.CENTER
        ke_bang(tb)
        w = [Cm(1.0), Cm(2.6), Cm(3.4), Cm(3.6), Cm(3.6), Cm(2.3)]
        for c, h in enumerate(["STT", "Vị trí", "Nội dung gốc", "Nội dung đã sửa / đề xuất", "Lý do – căn cứ", "Tình trạng"]):
            o(tb.rows[0].cells[c], h, 11, True, giua=True)
        for k, rr in enumerate(rows, 1):
            cs = tb.add_row().cells
            o(cs[0], str(k), giua=True)
            for c in range(5):
                o(cs[c + 1], rr[c], vang=(c == 2 and rr[4] == "Đã sửa"))
        dat_do_rong(tb, [1.2, 2.6, 3.3, 3.5, 3.6, 2.3])

    z = doc.settings.element.find(qn("w:zoom"))
    if z is not None and z.get(qn("w:percent")) is None:
        z.set(qn("w:percent"), "100")
    doc.save(a.out)
    print(f"Đã lập {a.out}: {len(sua)} mục đã sửa/điền, {len(dx)} đề xuất; người ký: {quyen_han + ' ' if quyen_han else ''}{chuc_vu}"
          f"{' – ' + pt['ho_ten'] if pt.get('ho_ten') else ' (để trống tên)'}")


if __name__ == "__main__":
    main()
