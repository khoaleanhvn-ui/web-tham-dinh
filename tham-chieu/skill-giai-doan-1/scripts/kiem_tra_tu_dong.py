# -*- coding: utf-8 -*-
"""Rà soát tự động bước đầu (máy dò, Claude quyết định).

    python kiem_tra_tu_dong.py du_thao.docx --json tu_dong.json

Kết quả JSON gồm:
  canh_bao          – văn bản Đảng / văn bản mật (phải DỪNG)
  the_thuc          – khổ giấy, lề, phông, cỡ chữ đo được
  phat_hien         – từng lỗi: doan, vi_tri (vị trí ký tự trong đoạn gốc), cu, moi, nhom,
                      chac_chan (True = được tự sửa), ly_do
  sua_doi_de_nghi   – các phát hiện chac_chan đã loại chồng lấn, dán thẳng vào ket-qua-ra-soat.json
  van_ban_vien_dan  – số hiệu văn bản được viện dẫn + ngữ cảnh (để thẩm định pháp lý)
  viet_tat          – chữ viết tắt chưa được giải nghĩa ở lần đầu
  tu_loi_thoi       – cụm từ nghi lỗi thời sau sắp xếp bộ máy 2025 (CHỈ đề xuất)
  bang_chu          – đối chiếu số bằng số / bằng chữ
"""
import argparse
import calendar
import json
import os
import re
import sys
import unicodedata
from collections import Counter

from docx import Document
from docx.oxml.ns import qn

from common import HERE, cac_doan, chu_cua_doan, doc_cau_hinh, ghi_json, vi_tri_bang
from kiem_tra_so_lieu import che_do_chu

DL = json.load(open(os.path.join(HERE, "du_lieu_kiem_tra.json"), encoding="utf-8"))
CH = doc_cau_hinh()
CHU = r"A-Za-zÀ-ỹĐđ"
TU = re.compile(rf"[{CHU}0-9]+")

# ------------------------------------------------------------------ dấu thanh
_DAU = {"̀", "́", "̉", "̃", "̣"}


def _tach(c):
    n = unicodedata.normalize("NFD", c)
    dau = [x for x in n if x in _DAU]
    goc = "".join(x for x in n if x not in _DAU)
    return unicodedata.normalize("NFC", goc), (dau[0] if dau else None)


def _ghep(goc, dau):
    return unicodedata.normalize("NFC", goc + dau)


def chuyen_dau_thanh(am_tiet_text, kieu):
    """Trả về danh sách (start, end, cu, moi) cần đổi trong đoạn.
    kieu='cu' : hòa→hoà, thủy→thuỷ, khỏe→khoẻ (dấu đặt trên nguyên âm thứ hai của vần mở oa/oe/uy)
    kieu='moi': ngược lại."""
    out = []
    for m in re.finditer(rf"(?<![{CHU}])([{CHU}]*?)([oOuUò-ỹÒ-Ỹ][aAeEyYà-ỹÀ-Ỹ])(?![{CHU}])", am_tiet_text):
        dau_tu, cap = m.group(1), m.group(2)
        c1, c2 = cap[0], cap[1]
        g1, d1 = _tach(c1)
        g2, d2 = _tach(c2)
        if g1.lower() not in ("o", "u") or g2.lower() not in ("a", "e", "y"):
            continue
        if (g1.lower(), g2.lower()) not in (("o", "a"), ("o", "e"), ("u", "y")):
            continue
        if dau_tu.lower().endswith("q") or (g1.lower() == "u" and dau_tu.lower().endswith("g")):
            continue  # qu-, gu- : 'u' là phụ âm đầu
        if kieu == "cu" and d1 and not d2:
            moi = g1 + _ghep(g2, d1)
        elif kieu == "moi" and d2 and not d1:
            moi = _ghep(g1, d2) + g2
        else:
            continue
        s = m.start(2)
        out.append((s, s + 2, cap, moi))
    return out


def vung_trich_dan(text):
    """Các khoảng nằm trong ngoặc kép (không tự sửa bên trong)."""
    vung = []
    for m in re.finditer(r"[\"“][^\"”]{1,400}[\"”]", text):
        vung.append((m.start(), m.end()))
    return vung


def trong(vung, s):
    return any(a <= s < b for a, b in vung)


# ------------------------------------------------------------------ các bộ dò

def do_lap_tu(i, text, ph):
    toks = [(m.start(), m.end(), m.group()) for m in TU.finditer(text)]
    hop_le = set(DL["lap_hop_le"])
    chuc_nang = set(DL["tu_chuc_nang"])
    k = 0
    while k < len(toks) - 1:
        a, b = toks[k], toks[k + 1]
        if a[2].lower() == b[2].lower() and re.fullmatch(r"\s+", text[a[1]:b[0]]) and not a[2].isdigit():
            cap = f"{a[2].lower()} {b[2].lower()}"
            if cap not in hop_le:
                ph.append(dict(doan=i, vi_tri=a[0], cu=text[a[0]:b[1]], moi=a[2], nhom="Lặp từ",
                               chac_chan=a[2].lower() in chuc_nang,
                               ly_do=f"Lặp từ \"{a[2]}\"" + ("" if a[2].lower() in chuc_nang else " – kiểm tra có phải từ láy/ý đồ diễn đạt")))
                k += 2
                continue
        # lặp cụm 2–5 từ: "trên địa bàn trên địa bàn"
        found = False
        for n in range(5, 1, -1):
            if k + 2 * n > len(toks):
                continue
            A, B = toks[k:k + n], toks[k + n:k + 2 * n]
            if [x[2].lower() for x in A] == [x[2].lower() for x in B] and \
                    all(re.fullmatch(r"\s+", text[x[1]:y[0]]) for x, y in zip(toks[k:k + 2 * n - 1], toks[k + 1:k + 2 * n])):
                ph.append(dict(doan=i, vi_tri=A[0][0], cu=text[A[0][0]:B[-1][1]], moi=text[A[0][0]:A[-1][1]],
                               nhom="Lặp từ", chac_chan=True, ly_do=f"Lặp cụm \"{text[A[0][0]:A[-1][1]]}\""))
                k += 2 * n
                found = True
                break
        if found:
            continue
        k += 1


def do_khoang_trang(i, text, ph):
    for m in re.finditer(r"(?<=\S)  +(?=\S)", text):
        truoc = text[:m.start()].split()[-1:] or [""]
        if text[m.end():m.end() + 1] == "/" or truoc[0] in ("Số:", "số:", "ngày", "tháng", "năm"):
            continue  # chỗ trống cố ý để điền số, ngày tháng
        ph.append(dict(doan=i, vi_tri=m.start(), cu=m.group(), moi=" ", nhom="Khoảng trắng", chac_chan=True,
                       ly_do="Thừa dấu cách"))
    for m in re.finditer(rf"(?<=[^\s]) +([,.;:!?)\]])([{CHU}])?", text):
        if m.group(1) == "." and text[m.end(1):m.end(1) + 2] == "..":
            continue
        cu = m.group(0)[:-1] if m.group(2) else m.group(0)
        moi = m.group(1) + (" " if m.group(2) and m.group(1) in ",;:" else "")
        ph.append(dict(doan=i, vi_tri=m.start(), cu=cu, moi=moi, nhom="Dấu câu", chac_chan=True,
                       ly_do="Sai vị trí dấu cách quanh dấu câu"))
    for m in re.finditer(r"([(\[]) +", text):
        ph.append(dict(doan=i, vi_tri=m.start(), cu=m.group(), moi=m.group(1), nhom="Dấu câu", chac_chan=True,
                       ly_do="Thừa dấu cách sau dấu mở ngoặc"))
    for m in re.finditer(rf"(?<! )([,;])(?=[{CHU}])", text):
        ph.append(dict(doan=i, vi_tri=m.start(), cu=m.group(1), moi=m.group(1) + " ", nhom="Dấu câu", chac_chan=True,
                       ly_do="Thiếu dấu cách sau dấu câu"))
    for m in re.finditer(r"([,;:])\1+", text):
        ph.append(dict(doan=i, vi_tri=m.start(), cu=m.group(), moi=m.group(1), nhom="Dấu câu", chac_chan=True,
                       ly_do="Lặp dấu câu"))


_XUNG_HO = {"ông", "bà", "anh", "chị", "em", "cháu", "đồng", "chí", "đ/c", "cô", "thầy", "bé"}
_HO = {"nguyễn", "trần", "lê", "phạm", "hoàng", "huỳnh", "phan", "vũ", "võ", "đặng", "bùi", "đỗ", "hồ", "ngô",
       "dương", "lý", "đào", "đoàn", "trương", "lương", "lâm", "mai", "tô", "châu", "cao", "đinh", "trịnh", "tạ",
       "hà", "quách", "thái", "la", "từ", "kiều", "lưu", "tăng", "thạch", "kim", "diệp", "triệu", "phùng", "văn",
       "nghiêm", "khổng", "mạc", "lạc", "giang", "tôn", "đồng", "chu", "trang", "doãn", "hứa", "lữ", "âu", "tống"}


def _co_the_la_ten_nguoi(text, s):
    """Âm tiết tại s thuộc chuỗi tên viết hoa bắt đầu bằng họ phổ biến, hoặc đứng sau từ xưng hô -> nghi tên người."""
    toks = [(m.start(), m.end(), m.group()) for m in re.finditer(rf"[{CHU}/]+", text)]
    k = next((j for j, t in enumerate(toks) if t[0] <= s < t[1]), None)
    if k is None:
        return False
    hoa = lambda t: t[2][:1].isupper() and not t[2].isupper()
    if not hoa(toks[k]):
        return False
    a = k
    while a > 0 and hoa(toks[a - 1]) and text[toks[a - 1][1]:toks[a][0]] == " ":
        a -= 1
    if k - a >= 1 and toks[a][2].lower() in _HO:
        return True
    return a > 0 and toks[a - 1][2].lower() in _XUNG_HO


def do_dau_thanh(i, text, ph, vung):
    kieu = CH.get("quy_uoc_dau_thanh", "cu")
    vd = "hoà, thuỷ" if kieu == "cu" else "hòa, thủy"
    for s, e, cu, moi in chuyen_dau_thanh(text, kieu):
        if trong(vung, s):
            continue
        if _co_the_la_ten_nguoi(text, s):
            ph.append(dict(doan=i, vi_tri=s, cu=cu, moi=moi, nhom="Quy ước dấu thanh", chac_chan=False,
                           ly_do=f"Nghi là tên người – giữ đúng như giấy tờ tuỳ thân; chỉ sửa theo quy ước ({vd}) nếu đúng tên giấy tờ"))
            continue
        ph.append(dict(doan=i, vi_tri=s, cu=cu, moi=moi, nhom="Quy ước dấu thanh", chac_chan=True,
                       ly_do=f"Thống nhất cách bỏ dấu theo quy ước của đơn vị ({vd})"))


def do_chinh_ta(i, text, ph, vung):
    for sai, dung in DL["chinh_ta"].items():
        for m in re.finditer(rf"(?<![{CHU}]){re.escape(sai)}(?![{CHU}])", text, flags=re.I):
            if trong(vung, m.start()):
                continue
            goc = m.group()
            moi = dung[0].upper() + dung[1:] if goc[0].isupper() else dung
            if goc.isupper():
                moi = dung.upper()
            ph.append(dict(doan=i, vi_tri=m.start(), cu=goc, moi=moi, nhom="Chính tả", chac_chan=True,
                           ly_do=f"Viết sai chính tả: \"{goc}\" → \"{moi}\""))


def _ky_tu_truoc(text, s):
    j = s - 1
    while j >= 0 and text[j] in " \t ":
        j -= 1
    return text[j] if j >= 0 else ""


def do_viet_hoa(i, text, ph, vung):
    # "điều 5" -> "Điều 5"
    for m in re.finditer(r"(?<![" + CHU + r"])điều (\d+)", text):
        ph.append(dict(doan=i, vi_tri=m.start(), cu="điều", moi="Điều", nhom="Viết hoa", chac_chan=True,
                       ly_do="Viện dẫn điều: viết hoa chữ cái đầu (Phụ lục II NĐ 30/2020)"))
    # "Khoản 2", "Điểm a" giữa câu -> viết thường
    for m in re.finditer(r"(?<![" + CHU + r"])(Khoản \d+|Điểm [a-zđ]\b)", text):
        truoc = _ky_tu_truoc(text, m.start())
        if truoc in ("", ".", "!", "?", ":", ";", "(", "\"", "“", "-", "–", "+", "*", "•", ")"):
            continue
        w = m.group().split()[0]
        ph.append(dict(doan=i, vi_tri=m.start(), cu=w, moi=w.lower(), nhom="Viết hoa", chac_chan=True,
                       ly_do="Viện dẫn khoản, điểm giữa câu: viết thường (Phụ lục II NĐ 30/2020)"))
    # "Phường Thanh Hoà" giữa câu -> "phường"; "phường 1" -> "Phường 1"
    for m in re.finditer(r"(?<![" + CHU + r"])(Phường|Tỉnh|Xã|Huyện|Thành phố|Ấp|Khu phố|Thị xã|Thị trấn) (?=[A-ZĐÀ-Ỹ][a-zà-ỹđ])", text):
        truoc = _ky_tu_truoc(text, m.start())
        if truoc in ("", ".", "!", "?", ":", "\"", "“", "-", "–", "+", "*", "•") or trong(vung, m.start()):
            continue
        w = m.group(1)
        ph.append(dict(doan=i, vi_tri=m.start(), cu=w, moi=w[0].lower() + w[1:], nhom="Viết hoa", chac_chan=True,
                       ly_do="Danh từ chung chỉ đơn vị hành chính đứng trước tên riêng: viết thường (Phụ lục II NĐ 30/2020)"))
    for m in re.finditer(r"(?<![" + CHU + r"])(phường|xã) (\d+)\b", text):
        w = m.group(1)
        ph.append(dict(doan=i, vi_tri=m.start(), cu=w, moi=w.capitalize(), nhom="Viết hoa", chac_chan=True,
                       ly_do="Đơn vị hành chính đặt tên bằng số: viết hoa cả danh từ chung (Phụ lục II NĐ 30/2020)"))


_NGAY_CHU = re.compile(r"ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})")
_NGAY_SO = re.compile(r"(?<![\d/])(\d{1,2})/(\d{1,2})/(\d{4})(?![\d/])")


def do_ngay_thang(i, text, ph, la_dong_dia_danh):
    for rx in (_NGAY_CHU, _NGAY_SO):
        for m in rx.finditer(text):
            d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
            if not (1 <= mo <= 12) or not (1 <= d <= calendar.monthrange(y, mo)[1]):
                ph.append(dict(doan=i, vi_tri=m.start(), cu=m.group(), moi=None, nhom="Ngày tháng", chac_chan=False,
                               ly_do=f"Ngày không tồn tại: {m.group()} – đề nghị cơ quan soạn thảo kiểm tra"))
    if la_dong_dia_danh:
        m = _NGAY_CHU.search(text)
        if m:
            d, mo = m.group(1), m.group(2)
            if len(d) == 1:
                ph.append(dict(doan=i, vi_tri=m.start(1), cu=d, moi="0" + d, nhom="Thể thức", chac_chan=True,
                               ly_do="Ngày nhỏ hơn 10 phải thêm số 0 phía trước (Phụ lục I NĐ 30/2020)"))
            if mo in ("1", "2"):
                ph.append(dict(doan=i, vi_tri=m.start(2), cu=mo, moi="0" + mo, nhom="Thể thức", chac_chan=True,
                               ly_do="Tháng 1, 2 phải thêm số 0 phía trước (Phụ lục I NĐ 30/2020)"))


_SH_QPPL = re.compile(r"(?<![\d/])(\d{1,4})/(\d{4})/([A-ZĐ][A-ZĐ0-9]*(?:-[A-ZĐ0-9]+)*)")
_SH_HC = re.compile(r"(?<![\d/])(\d{1,5})/([A-ZĐ][A-ZĐa-z0-9]*(?:-[A-ZĐ0-9a-z]+)+)")
_SH_DANG = re.compile(r"(?<![\d/])(\d{1,4})-([A-ZĐ]{1,4})/([A-ZĐ]+)")
_LOAI = r"(Hiến pháp|Bộ luật|Luật|Pháp lệnh|Nghị quyết|Nghị định|Quyết định|Thông tư liên tịch|Thông tư|Chỉ thị|Kế hoạch|Công văn|Hướng dẫn|Thông báo|Kết luận|Chương trình|Đề án|Báo cáo|Tờ trình)"


def do_vien_dan(i, text, vv):
    la_can_cu = bool(re.match(r"\s*(Căn cứ|Thực hiện|Theo đề nghị|Xét đề nghị)", text))
    da = set()
    for rx, kieu in ((_SH_QPPL, "QPPL/có năm"), (_SH_HC, "hành chính/cá biệt"), (_SH_DANG, "văn bản Đảng")):
        for m in rx.finditer(text):
            if any(a <= m.start() < b for a, b in da):
                continue
            da.add((m.start(), m.end()))
            truoc = text[max(0, m.start() - 60):m.start()]
            loai = re.findall(_LOAI, truoc)
            sau = text[m.end():m.end() + 220]
            ngay = re.search(r"ngày\s+(\d{1,2}(?:/\d{1,2}/\d{4}|\s+tháng\s+\d{1,2}\s+năm\s+\d{4}))", sau)
            vv.append(dict(doan=i, so_hieu=m.group(), kieu=kieu, loai=loai[-1] if loai else None,
                           ngay=ngay.group(1) if ngay else None, la_dong_can_cu=la_can_cu,
                           ngu_canh=text[max(0, m.start() - 40):m.end() + 160].strip()))
    for m in re.finditer(r"(Bộ luật|Luật) ([A-ZĐÀ-Ỹ][^,;.()]{3,120}?)(?=\s+(?:số|ngày|năm)\b|[,;.()]|$)", text):
        if not re.search(r"\d+/\d{4}/QH", text[m.end():m.end() + 30]):
            vv.append(dict(doan=i, so_hieu=None, kieu="luật (chưa ghi số)", loai=m.group(1),
                           ngay=None, la_dong_can_cu=la_can_cu, ngu_canh=text[m.start():m.end() + 80].strip()))


_VT = re.compile(r"(?<![A-Za-zÀ-ỹĐđ/\-])([A-ZĐ]{2,}[0-9]*(?:-[A-ZĐ0-9]+)*)(?![A-Za-zÀ-ỹĐđ/])")
_LA_MA = re.compile(r"^(?=[IVXLC]+$)M{0,3}(C[MD]|D?C{0,3})(X[CL]|L?X{0,3})(I[XV]|V?I{0,3})$")
_BO_VT = {"TM", "KT", "TL", "TUQ", "Q", "VT", "V", "STT", "TT", "CHXHCN", "PHỤ", "LỤC", "KÍNH", "GỬI"}


def do_viet_tat(doan_text):
    lan_dau, dinh_nghia, dem = {}, set(), Counter()
    def it_hoa(line):
        chu = [c for c in line if c.isalpha()]
        return chu and sum(c.isupper() for c in chu) / len(chu) > 0.6
    for i, text0 in doan_text:
        text = "\n".join(l for l in text0.split("\n") if not it_hoa(l))
        if not text.strip():
            continue
        for m in re.finditer(r"\(\s*([A-ZĐ][A-ZĐ0-9\-]{1,})\s*\)", text):
            dinh_nghia.add(m.group(1))
        for m in _VT.finditer(text):
            t = m.group(1)
            if t in _BO_VT or _LA_MA.match(t):
                continue
            dem[t] += 1
            lan_dau.setdefault(t, i)
    thong_dung = set(CH.get("viet_tat_thong_dung", []))
    return [dict(viet_tat=t, so_lan=dem[t], doan_dau_tien=lan_dau[t], thong_dung=t in thong_dung)
            for t in sorted(dem, key=lambda x: lan_dau[x]) if t not in dinh_nghia]


def do_loi_thoi(i, text, lt):
    for it in DL["tu_loi_thoi"]:
        for m in re.finditer(it["mau"], text):
            lt.append(dict(doan=i, vi_tri=m.start(), cum_tu=m.group(), goi_y=it["goi_y"],
                           ngu_canh=text[max(0, m.start() - 50):m.end() + 50]))


def do_canh_bao(doan_text):
    cb = []
    dau = " | ".join(t for _, t in doan_text[:15])
    if re.search(r"ĐẢNG CỘNG SẢN VIỆT NAM|ĐẢNG BỘ|ĐẢNG UỶ|ĐẢNG ỦY|CHI BỘ|BAN CHẤP HÀNH", dau):
        cb.append("VĂN BẢN ĐẢNG: ngoài phạm vi skill (thể thức theo hướng dẫn của Đảng, không theo NĐ 30). DỪNG và báo người dùng.")
    for i, t in doan_text[:20]:
        if re.fullmatch(r"\s*(MẬT|TỐI MẬT|TUYỆT MẬT)\s*", t) or re.search(r"\b(TUYỆT MẬT|TỐI MẬT)\b", t):
            cb.append(f"Đoạn {i} có dấu độ mật '{t.strip()}': KHÔNG xử lý văn bản mật trên Claude. DỪNG và báo người dùng.")
    return cb


def do_the_thuc(doc):
    sec = doc.sections[0]
    mm = lambda v: round(v / 36000, 1) if v is not None else None
    tt = dict(kho_giay=f"{mm(sec.page_width)}x{mm(sec.page_height)}",
              le=dict(tren=mm(sec.top_margin), duoi=mm(sec.bottom_margin), trai=mm(sec.left_margin), phai=mm(sec.right_margin)))
    van_de = []
    if not (209 <= (mm(sec.page_width) or 0) <= 211 and 296 <= (mm(sec.page_height) or 0) <= 298):
        van_de.append("Khổ giấy không phải A4 (210x297 mm)")
    gioi_han = dict(tren=(20, 25), duoi=(20, 25), trai=(30, 35), phai=(15, 20))
    for k, (a, b) in gioi_han.items():
        v = tt["le"][k]
        if v is not None and not (a - 0.6 <= v <= b + 0.6):
            van_de.append(f"Lề {k} {v} mm ngoài khoảng {a}–{b} mm")
    fonts, sizes = Counter(), Counter()
    try:
        st = doc.styles["Normal"].font
        if st.name:
            fonts[st.name] += 1
        if st.size:
            sizes[st.size.pt] += 1
    except KeyError:
        pass
    for r in doc.element.body.iter(qn("w:r")):
        rp = r.find(qn("w:rPr"))
        if rp is None:
            continue
        rf = rp.find(qn("w:rFonts"))
        if rf is not None and rf.get(qn("w:ascii")):
            fonts[rf.get(qn("w:ascii"))] += 1
        sz = rp.find(qn("w:sz"))
        if sz is not None:
            sizes[int(sz.get(qn("w:val"))) / 2] += 1
    tt["phong_chu"] = dict(fonts)
    tt["co_chu"] = {str(k): v for k, v in sizes.most_common()}
    la = [f for f in fonts if "times new roman" not in f.lower()]
    if la:
        van_de.append("Có phông khác Times New Roman: " + ", ".join(la))
    tt["van_de"] = van_de
    return tt


_CHO_TRONG = re.compile(r"…+|\.{3,}|\b[xX]{2,}\b|\[\s*\]|\[cần bổ sung[^\]]*\]|_{3,}|\(\s*\.\.\.\s*\)")


def do_cho_trong(doc, doan_text):
    """Chỗ trống cần điền: dấu …, xxx, [ ], ___ và ô bảng trống trong cột số."""
    out = []
    for i, t in doan_text:
        dem = {}
        for m in _CHO_TRONG.finditer(t):
            if re.search(r"v\.v|vân vân", t[max(0, m.start() - 6):m.start()], re.I):
                continue
            dem[m.group()] = dem.get(m.group(), 0) + 1
            out.append(dict(doan=i, cu=m.group(), lan=dem[m.group()],
                            ngu_canh=t[max(0, m.start() - 80):m.end() + 40]))
    ps = cac_doan(doc)
    idx = {id(p): k for k, p in enumerate(ps)}
    for bi, tbl in enumerate(doc.tables, 1):
        rows = tbl.rows
        for hi, row in enumerate(rows[1:], 2):
            for ci, cell in enumerate(row.cells[1:], 2):
                if cell.text.strip():
                    continue
                cot = [r.cells[ci - 1].text.strip() for r in rows[1:] if len(r.cells) >= ci]
                if any(re.fullmatch(r"[\d\.,]+%?", c.replace(" ", "")) for c in cot) or not any(cot):
                    p = cell.paragraphs[0]._p
                    out.append(dict(doan=idx.get(id(p)), cu="", lan=1,
                                    ngu_canh=f"Bảng {bi}, hàng {hi}, cột {ci}: [{row.cells[0].text.strip()} | "
                                             f"{rows[0].cells[ci - 1].text.strip()}] – ô trống"))
    return out


def bo_chong_lan(ds):
    ds = sorted(ds, key=lambda x: (x["doan"], x["vi_tri"], -len(x["cu"])))
    out, cuoi = [], {}
    for x in ds:
        e = x["vi_tri"] + len(x["cu"])
        if x["doan"] in cuoi and x["vi_tri"] < cuoi[x["doan"]]:
            continue
        cuoi[x["doan"]] = e
        out.append(x)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("docx")
    ap.add_argument("--json")
    a = ap.parse_args()
    doc = Document(a.docx)
    ps = cac_doan(doc)
    doan_text = [(i, chu_cua_doan(p)) for i, p in enumerate(ps)]

    ph, vv, lt = [], [], []
    dong_dia_danh = next((i for i, t in doan_text[:25] if re.search(r",\s*ngày\s+\S+\s+tháng\s+\S+\s+năm", t)), None)
    for i, text in doan_text:
        if not text.strip():
            continue
        vung = vung_trich_dan(text)
        do_lap_tu(i, text, ph)
        do_khoang_trang(i, text, ph)
        do_dau_thanh(i, text, ph, vung)
        do_chinh_ta(i, text, ph, vung)
        if text.upper() != text:
            do_viet_hoa(i, text, ph, vung)
        do_ngay_thang(i, text, ph, i == dong_dia_danh)
        do_vien_dan(i, text, vv)
        do_loi_thoi(i, text, lt)

    for k, x in enumerate(sorted(ph, key=lambda x: (x["doan"], x["vi_tri"])), 1):
        x["id"] = f"A{k}"
    chac = bo_chong_lan([x for x in ph if x["chac_chan"] and x.get("moi") is not None])
    kq = dict(
        canh_bao=do_canh_bao(doan_text),
        the_thuc=do_the_thuc(doc),
        dong_dia_danh=dong_dia_danh,
        phat_hien=sorted(ph, key=lambda x: (x["doan"], x["vi_tri"])),
        sua_doi_de_nghi=[dict(id=x["id"], doan=x["doan"], vi_tri=x["vi_tri"], cu=x["cu"], moi=x["moi"],
                              nhom=x["nhom"], ly_do=x["ly_do"]) for x in chac],
        van_ban_vien_dan=vv,
        viet_tat=do_viet_tat(doan_text),
        tu_loi_thoi=lt,
        bang_chu=che_do_chu(a.docx),
        cho_trong=do_cho_trong(doc, doan_text),
    )
    if a.json:
        ghi_json(kq, a.json)
    nhom = Counter(x["nhom"] for x in ph)
    print("CẢNH BÁO:", kq["canh_bao"] or "không")
    print("Thể thức:", kq["the_thuc"]["van_de"] or "không phát hiện vấn đề khổ giấy/lề/phông")
    print(f"Phát hiện: {len(ph)} ({dict(nhom)}); chắc chắn, không chồng lấn: {len(chac)}")
    print(f"Văn bản viện dẫn: {len(vv)}; viết tắt chưa giải nghĩa: {len(kq['viet_tat'])}; "
          f"cụm từ nghi lỗi thời: {len(lt)}; bằng chữ: {len(kq['bang_chu'])}; chỗ trống cần điền: {len(kq['cho_trong'])}")
    if not a.json:
        print(json.dumps(kq, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
