# -*- coding: utf-8 -*-
"""Kiểm tra số liệu bằng máy (KHÔNG tính nhẩm). Làm tròn theo cau-hinh.json (mặc định 2 chữ số thập phân, làm tròn nửa lên).

Ba chế độ:

1) bang  – tự dò mọi bảng trong .docx, đối chiếu dòng "Tổng/Cộng" với tổng các dòng chi tiết:
       python kiem_tra_so_lieu.py bang du_thao.docx [--json kq_bang.json]

2) kiem  – kiểm các phép tính Claude liệt kê từ lời văn (tổng, hiệu, %, tăng/giảm, bình quân...):
       python kiem_tra_so_lieu.py kiem phep_tinh.json [--json kq_kiem.json]
   phep_tinh.json là danh sách:
       [{"id": "T1", "doan": 23,
         "mo_ta": "Tỷ lệ thu ngân sách so dự toán",
         "bieu_thuc": "vn('12.345,6') / vn('15.000') * 100",
         "gia_tri_ghi": "82,3"}]
   - Trong bieu_thuc: số viết kiểu máy (12345.6) HOẶC bọc chuỗi kiểu Việt Nam bằng vn('12.345,6').
   - Được dùng + - * / ( ), sum([...]), round(x, n), abs(x).
   - gia_tri_ghi: con số đúng như đang ghi trong dự thảo (bỏ ký hiệu %, đơn vị).
   - "so_le" (tuỳ chọn) ghi đè số chữ số thập phân.

3) chu   – đối chiếu "số bằng số" với "(bằng chữ: ...)" trong toàn văn bản:
       python kiem_tra_so_lieu.py chu du_thao.docx [--json kq_chu.json]
"""
import argparse
import ast
import json
import operator
import re
import sys
import unicodedata
from decimal import Decimal

from docx import Document
from docx.oxml.ns import qn

from common import (cac_doan, chu_cua_doan, doc_cau_hinh, doc_so_vn, ghi_json,
                    doc_json, lam_tron, viet_so_vn)

# ----------------------------------------------------------- biểu thức an toàn

_OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
        ast.Div: operator.truediv, ast.USub: operator.neg, ast.UAdd: operator.pos}


def _eval(node):
    if isinstance(node, ast.Expression):
        return _eval(node.body)
    if isinstance(node, ast.Constant):
        if isinstance(node.value, (int, float)):
            return Decimal(str(node.value))
        raise ValueError("Hằng không hợp lệ")
    if isinstance(node, ast.BinOp) and type(node.op) in _OPS:
        return _OPS[type(node.op)](_eval(node.left), _eval(node.right))
    if isinstance(node, ast.UnaryOp) and type(node.op) in _OPS:
        return _OPS[type(node.op)](_eval(node.operand))
    if isinstance(node, ast.List):
        return [_eval(e) for e in node.elts]
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
        name = node.func.id
        if name == "vn":
            s = node.args[0].value
            v = doc_so_vn(s)
            if v is None:
                raise ValueError(f"Không đọc được số '{s}'")
            return v
        args = [_eval(a) for a in node.args]
        if name == "sum":
            return sum(args[0], Decimal(0))
        if name == "abs":
            return abs(args[0])
        if name == "round":
            return lam_tron(args[0], int(args[1]) if len(args) > 1 else 0)
    raise ValueError(f"Biểu thức không được phép: {ast.dump(node)[:80]}")


def tinh(bieu_thuc):
    # chuyển số thực kiểu Python sang chuỗi để giữ độ chính xác Decimal
    return _eval(ast.parse(bieu_thuc.strip(), mode="eval"))


def che_do_kiem(path, so_le_md):
    out = []
    for it in doc_json(path):
        so_le = int(it.get("so_le", so_le_md))
        r = dict(it)
        try:
            gt = tinh(it["bieu_thuc"])
            kq = lam_tron(gt, so_le)
            ghi = doc_so_vn(str(it.get("gia_tri_ghi", "")))
            r["ket_qua_may"] = viet_so_vn(kq, so_le)
            if ghi is None:
                r["trang_thai"] = "khong_doc_duoc_gia_tri_ghi"
            elif ghi == kq:
                r["trang_thai"] = "dung"
            else:
                r["trang_thai"] = "sai"
                r["de_nghi_sua"] = viet_so_vn(kq, so_le)
                r["chenh_lech"] = viet_so_vn(ghi - kq, so_le)
        except Exception as e:  # noqa
            r["trang_thai"] = "loi_bieu_thuc"
            r["loi"] = str(e)
        out.append(r)
    return out


# ----------------------------------------------------------- bảng

_TONG = re.compile(r"^\s*(tổng\s*cộng|tổng\s*số|tổng|cộng|toàn\s*phường)\b", re.I)


def _o(tc):
    return " ".join("".join(t.text or "" for t in p.iter(qn("w:t"))) for p in tc.iter(qn("w:p"))).strip()


def _so_trong_o(text):
    t = text.strip().replace(" ", "")
    if not t or t in ("-", "–", "x", "X"):
        return None
    if re.fullmatch(r"[\d\.,]+%?", t):
        return doc_so_vn(t)
    return None


def che_do_bang(docx_path, so_le):
    doc = Document(docx_path)
    ket_qua = []
    for bi, tbl in enumerate(doc.tables, 1):
        rows = [[_o(tc) for tc in tr.iter(qn("w:tc"))] for tr in tbl._tbl.iter(qn("w:tr"))]
        if not rows:
            continue
        ncol = max(len(r) for r in rows)
        rows = [r + [""] * (ncol - len(r)) for r in rows]
        # dòng tiêu đề = các dòng đầu không có số
        h = 0
        while h < len(rows) and not any(_so_trong_o(c) is not None for c in rows[h][1:]):
            h += 1
        tieu_de = [" ".join(rows[r][c] for r in range(h)).lower() for c in range(ncol)]
        bo_cot = {c for c in range(ncol) if re.search(r"\bstt\b|^tt$|%|tỷ lệ|tỉ lệ|xếp hạng|năm\b", tieu_de[c])}
        la_tong = [bool(_TONG.match(" ".join(r[:2]))) for r in rows]
        for ri in range(h, len(rows)):
            if not la_tong[ri]:
                continue
            # khối chi tiết: phía trên tới dòng tổng trước; nếu rỗng thì lấy phía dưới
            tren = [k for k in range(ri - 1, h - 1, -1)]
            khoi = []
            for k in tren:
                if la_tong[k]:
                    break
                khoi.append(k)
            vi_tri_khoi = "phía trên"
            if not khoi:
                for k in range(ri + 1, len(rows)):
                    if la_tong[k]:
                        break
                    khoi.append(k)
                vi_tri_khoi = "phía dưới"
            for c in range(1, ncol):
                if c in bo_cot:
                    continue
                tong_ghi = _so_trong_o(rows[ri][c])
                vals = [_so_trong_o(rows[k][c]) for k in khoi]
                vals = [v for v in vals if v is not None]
                if tong_ghi is None or not vals:
                    continue
                tong_may = lam_tron(sum(vals, Decimal(0)), so_le)
                if tong_may != tong_ghi:
                    ket_qua.append({
                        "bang": bi, "hang_tong": ri + 1, "cot": c + 1,
                        "tieu_de_cot": tieu_de[c].strip(), "nhan_dong": " ".join(rows[ri][:2]).strip(),
                        "gia_tri_ghi": rows[ri][c], "tong_may": viet_so_vn(tong_may, so_le),
                        "so_dong_cong": len(vals), "khoi": vi_tri_khoi,
                        "luu_y": "Nếu bảng có dòng nhóm/tiểu mục thì tổng máy có thể cộng trùng – Claude phải xem lại cấu trúc trước khi kết luận.",
                    })
        if bo_cot:
            ket_qua.append({"bang": bi, "thong_tin": "Bỏ qua cột STT/tỷ lệ/năm: " + ", ".join(str(c + 1) for c in sorted(bo_cot)) +
                            ". Cột tỷ lệ phải kiểm bằng chế độ 'kiem'."})
    return ket_qua


# ----------------------------------------------------------- bằng chữ

_SO = {"không": 0, "một": 1, "mốt": 1, "hai": 2, "ba": 3, "bốn": 4, "tư": 4, "năm": 5, "lăm": 5,
       "nhăm": 5, "sáu": 6, "bảy": 7, "bẩy": 7, "tám": 8, "chín": 9}
_THANG = {"nghìn": 10**3, "ngàn": 10**3, "triệu": 10**6, "tỷ": 10**9, "tỉ": 10**9}


def _chuan(s):
    s = unicodedata.normalize("NFC", s.lower())
    return re.findall(r"[a-zà-ỹđ]+", s)


def chu_sang_so(cum):
    """'Hai tỷ ba trăm linh năm triệu đồng' -> Decimal(2305000000). None nếu không đọc được."""
    toks = _chuan(cum)
    toks = [t for t in toks if t not in ("đồng", "chẵn", "và", "lẻ_", "bằng", "chữ", "vnđ", "vnd")]
    if "phẩy" in toks or "phảy" in toks:
        k = toks.index("phẩy") if "phẩy" in toks else toks.index("phảy")
        nguyen = chu_sang_so(" ".join(toks[:k]))
        phan_le = toks[k + 1:]
        if nguyen is None or not phan_le:
            return None
        zeros = 0
        while phan_le and phan_le[0] == "không":
            zeros += 1
            phan_le = phan_le[1:]
        le = chu_sang_so(" ".join(phan_le)) if phan_le else Decimal(0)
        if le is None:
            return None
        return nguyen + Decimal("0." + "0" * zeros + str(int(le)))
    total, chunk, d, co_so = 0, 0, None, False
    for t in toks:
        if t in _SO:
            if d is not None:  # "hai lăm" = 25 (lược "mươi")
                chunk += d * 10
            d = _SO[t]
            co_so = True
        elif t == "mười":
            chunk += 10
            co_so = True
        elif t == "mươi":
            chunk += (d if d is not None else 1) * 10
            d = None
        elif t == "trăm":
            chunk += (d if d is not None else 1) * 100
            d = None
        elif t in ("linh", "lẻ"):
            continue
        elif t in _THANG:
            s = _THANG[t]
            val = chunk + (d or 0)
            if total < s:
                total = (total + val) * s
            else:
                total += val * s
            chunk, d = 0, None
        else:
            return None  # từ lạ
    if not co_so:
        return None
    return Decimal(total + chunk + (d or 0))


_BANG_CHU = re.compile(
    r"(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)\s*(?:đồng|đ|VNĐ|vnđ)?\s*[\(\[]?\s*[;,]?\s*[Bb]ằng\s+chữ\s*:\s*([^\)\]\n;]+)")


def che_do_chu(docx_path):
    doc = Document(docx_path)
    out = []
    for i, p in enumerate(cac_doan(doc)):
        text = chu_cua_doan(p)
        for m in _BANG_CHU.finditer(text):
            so = doc_so_vn(m.group(1))
            chu = m.group(2).strip().rstrip(".")
            gt = chu_sang_so(chu)
            r = {"doan": i, "so": m.group(1), "chu": chu}
            if so is None or gt is None:
                r["trang_thai"] = "khong_doc_duoc"
            elif so == gt:
                r["trang_thai"] = "dung"
            else:
                r["trang_thai"] = "sai"
                r["chu_doc_ra"] = viet_so_vn(gt, 2)
            out.append(r)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("che_do", choices=["bang", "kiem", "chu"])
    ap.add_argument("dau_vao")
    ap.add_argument("--json")
    a = ap.parse_args()
    so_le = int(doc_cau_hinh().get("lam_tron_so_le", 2))
    if a.che_do == "bang":
        kq = che_do_bang(a.dau_vao, so_le)
    elif a.che_do == "kiem":
        kq = che_do_kiem(a.dau_vao, so_le)
    else:
        kq = che_do_chu(a.dau_vao)
    if a.json:
        ghi_json(kq, a.json)
    print(json.dumps(kq, ensure_ascii=False, indent=2))
    sai = [x for x in kq if x.get("trang_thai") in ("sai", "loi_bieu_thuc") or "tong_may" in x]
    print(f"\n==> {len(kq)} mục; {len(sai)} mục SAI/cần xem.", file=sys.stderr)


if __name__ == "__main__":
    main()
