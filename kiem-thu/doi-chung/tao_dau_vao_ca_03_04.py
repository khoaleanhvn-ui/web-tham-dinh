# -*- coding: utf-8 -*-
"""Sinh tệp đầu vào giả cho bộ đối chứng ca-03, ca-04 (dữ liệu bịa, không phải văn bản thật).

ca-03-hop-van-ban: dự thảo có hộp văn bản trong mc:AlternateContent (Choice wps + Fallback VML),
                   một hộp văn bản trong ô bảng; đoạn trong hộp bị đếm hai lần như common.py.
ca-04-dau-mat-header: dự thảo bình thường, chữ "MẬT" chỉ nằm ở đầu trang (header), chân trang có số trang.

Chạy (từ gốc kho mã, môi trường có python-docx 1.1.2):
    .venv-tham-chieu/Scripts/python kiem-thu/doi-chung/tao_dau_vao_ca_03_04.py
"""
import os

from docx import Document
from docx.oxml import parse_xml
from docx.shared import Mm, Pt

GOC = os.path.dirname(os.path.abspath(__file__))
W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
KHAI_BAO = (
    W + ' xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"'
    ' xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"'
    ' xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"'
    ' xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"'
    ' xmlns:v="urn:schemas-microsoft-com:vml"'
)


def dinh_dang(doc):
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Mm(210), Mm(297)
    sec.top_margin, sec.bottom_margin, sec.left_margin, sec.right_margin = Mm(20), Mm(20), Mm(30), Mm(15)
    kieu = doc.styles["Normal"]
    kieu.font.name = "Times New Roman"
    kieu.font.size = Pt(14)


def cac_doan_xml(cac_dong):
    return "".join(f'<w:p><w:r><w:t xml:space="preserve">{d}</w:t></w:r></w:p>' for d in cac_dong)


def run_hop_van_ban(cac_dong, so):
    """Một <w:r> chứa hộp văn bản: Choice (wps:txbx) và Fallback (v:textbox), cùng nội dung."""
    noi_dung = cac_doan_xml(cac_dong)
    return parse_xml(
        f'<w:r {KHAI_BAO}><mc:AlternateContent>'
        f'<mc:Choice Requires="wps"><w:drawing><wp:anchor distT="0" distB="0" distL="114300" distR="114300" simplePos="0" '
        f'relativeHeight="{251659264 + so}" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1">'
        f'<wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>0</wp:posOffset></wp:positionH>'
        f'<wp:positionV relativeFrom="paragraph"><wp:posOffset>0</wp:posOffset></wp:positionV>'
        f'<wp:extent cx="3600000" cy="720000"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapSquare wrapText="bothSides"/>'
        f'<wp:docPr id="{so}" name="Hộp văn bản {so}"/><wp:cNvGraphicFramePr/>'
        f'<a:graphic><a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape">'
        f'<wps:wsp><wps:cNvSpPr txBox="1"/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="3600000" cy="720000"/></a:xfrm>'
        f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></wps:spPr>'
        f'<wps:txbx><w:txbxContent>{noi_dung}</w:txbxContent></wps:txbx><wps:bodyPr/></wps:wsp>'
        f'</a:graphicData></a:graphic></wp:anchor></w:drawing></mc:Choice>'
        f'<mc:Fallback><w:pict><v:shape id="HopVanBan{so}" type="#_x0000_t202" style="width:283pt;height:57pt">'
        f'<v:textbox><w:txbxContent>{noi_dung}</w:txbxContent></v:textbox></v:shape></w:pict></mc:Fallback>'
        f'</mc:AlternateContent></w:r>'
    )


def tao_ca_03(duong_dan):
    doc = Document()
    dinh_dang(doc)
    for d in ["ỦY BAN NHÂN DÂN", "PHƯỜNG THỬ NGHIỆM", "Số:      /BC-UBND",
              "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", "Độc lập - Tự do - Hạnh phúc",
              "Thử Nghiệm, ngày 30 tháng 11 năm 2026", "BÁO CÁO",
              "Kết quả thực hiện nhiệm vụ tháng 11 năm 2026"]:
        doc.add_paragraph(d)
    p = doc.add_paragraph("Tình hình chung của của phường được duy trì ổn định. ")
    p._p.append(run_hop_van_ban(["Ghi chú: số liệu tính đến ngày 30/11/2026.",
                                  "Tổng thu ngân sách đạt  1.250 triệu đồng/2.000 triệu đồng, đạt 62,5% dự toán."], 1))
    p.add_run("Các phong trào văn hoá , thể thao được triển khai sâu rộng.")
    doc.add_paragraph("Căn cứ Nghị định số 30/2020/NĐ-CP ngày 05/3/2020 của Chính phủ về công tác văn thư; "
                      "Kế hoạch số 45/KH-UBND ngày 10/01/2026 của UBND phường Thử Nghiệm.")
    bang = doc.add_table(rows=2, cols=2)
    bang.cell(0, 0).text, bang.cell(0, 1).text = "Chỉ tiêu", "Kết quả"
    bang.cell(1, 0).text = "Hồ sơ tiếp nhận"
    o = bang.cell(1, 1).paragraphs[0]
    o.add_run("120 hồ sơ ")
    o._p.append(run_hop_van_ban(["Trong đó trực tuyến 85 hồ sơ ( 70,8%)."], 2))
    doc.add_paragraph("Năm 2026, UBND phường tiếp tục chỉ đạo thực hiện thực hiện các nhiệm vụ trọng tâm.")
    doc.add_paragraph("Nơi nhận:")
    doc.add_paragraph("- UBND tỉnh Đồng Tháp;")
    doc.add_paragraph("- Lưu: VT.")
    doc.save(duong_dan)


def tao_ca_04(duong_dan):
    doc = Document()
    dinh_dang(doc)
    sec = doc.sections[0]
    sec.header.paragraphs[0].text = "MẬT"
    sec.footer.paragraphs[0].text = "Trang 1"
    for d in ["ỦY BAN NHÂN DÂN", "PHƯỜNG THỬ NGHIỆM", "Số:      /KH-UBND",
              "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", "Độc lập - Tự do - Hạnh phúc",
              "Thử Nghiệm, ngày 01 tháng 12 năm 2026", "KẾ HOẠCH",
              "Triển khai nhiệm vụ thử nghiệm năm 2027",
              "Căn cứ Kế hoạch số 12/KH-UBND ngày 05/01/2026 của UBND phường Thử Nghiệm;",
              "Ủy ban nhân dân phường xây dựng kế hoạch như sau:",
              "1. Mục đích: bảo đảm tiến độ , chất lượng các nhiệm vụ được giao.",
              "2. Kinh phí: 50.000.000 đồng (Bằng chữ: Năm mươi triệu đồng).",
              "Nơi nhận:", "- Như trên;", "- Lưu: VT."]:
        doc.add_paragraph(d)
    doc.save(duong_dan)


if __name__ == "__main__":
    for thu_muc, ham in [("ca-03-hop-van-ban", tao_ca_03), ("ca-04-dau-mat-header", tao_ca_04)]:
        os.makedirs(os.path.join(GOC, thu_muc), exist_ok=True)
        ham(os.path.join(GOC, thu_muc, "dau-vao.docx"))
        print("Đã tạo", thu_muc)
