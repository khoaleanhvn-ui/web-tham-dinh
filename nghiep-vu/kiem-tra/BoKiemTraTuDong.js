import { QuyTacKiemTra } from './QuyTacKiemTra.js';
import { QuyTacLapTu } from './QuyTacLapTu.js';
import { QuyTacKhoangTrang } from './QuyTacKhoangTrang.js';
import { QuyTacDauThanh } from './QuyTacDauThanh.js';
import { QuyTacChinhTa } from './QuyTacChinhTa.js';
import { QuyTacVietHoa } from './QuyTacVietHoa.js';
import { QuyTacNgayThang } from './QuyTacNgayThang.js';
import { QuyTacTuLoiThoi } from './QuyTacTuLoiThoi.js';
import { QuyTacVietTat } from './QuyTacVietTat.js';
import { QuyTacChoTrong } from './QuyTacChoTrong.js';
import { PhanTichVienDan } from './PhanTichVienDan.js';
import { BoNhanDienVanBan } from './BoNhanDienVanBan.js';
import { BoKiemTraTheThuc } from './BoKiemTraTheThuc.js';
import { TienIchChu } from './TienIchChu.js';
import { BoKiemTraSoLieu } from '../so-lieu/BoKiemTraSoLieu.js';
import duLieuChinhTa from '../../du-lieu/chinh-ta.json' with { type: 'json' };
import duLieuTuLoiThoi from '../../du-lieu/tu-loi-thoi.json' with { type: 'json' };

/**
 * Chạy mọi quy tắc theo đúng thứ tự `kiem_tra_tu_dong.py`, gán mã A1…, loại chồng lấn.
 * Kết quả trùng khối JSON giai đoạn 1 (`canh_bao`, `the_thuc`, `phat_hien`, `sua_doi_de_nghi`…).
 */
export class BoKiemTraTuDong {
  /**
   * @param {object} cauHinh cấu hình đơn vị (dạng cau-hinh.json)
   * @param {object} [duLieu] dữ liệu kiểm tra (mặc định: du-lieu/*.json)
   */
  constructor(cauHinh, duLieu = null) {
    this.cauHinh = cauHinh || {};
    this.duLieu = duLieu || { ...duLieuChinhTa, ...duLieuTuLoiThoi };
    const boiCanh = { cauHinh: this.cauHinh, duLieu: this.duLieu };
    this.cacQuyTacDoan = [
      new QuyTacLapTu(boiCanh), new QuyTacKhoangTrang(boiCanh), new QuyTacDauThanh(boiCanh),
      new QuyTacChinhTa(boiCanh), new QuyTacVietHoa(boiCanh), new QuyTacNgayThang(boiCanh),
    ];
    this.quyTacTuLoiThoi = new QuyTacTuLoiThoi(boiCanh);
    this.quyTacVietTat = new QuyTacVietTat(boiCanh);
    this.quyTacChoTrong = new QuyTacChoTrong(boiCanh);
    this.phanTichVienDan = new PhanTichVienDan();
    this.boNhanDien = new BoNhanDienVanBan();
    this.boTheThuc = new BoKiemTraTheThuc();
    this.boSoLieu = new BoKiemTraSoLieu();
  }

  /** Loại chồng lấn (bo_chong_lan). */
  static BoChongLan(ds) {
    const sapXep = TienIchChu.SapXep(ds, (x) => [x.doan, x.vi_tri, -x.cu.length]);
    const ra = [];
    const cuoi = new Map();
    for (const x of sapXep) {
      const e = x.vi_tri + x.cu.length;
      if (cuoi.has(x.doan) && x.vi_tri < cuoi.get(x.doan)) continue;
      cuoi.set(x.doan, e);
      ra.push(x);
    }
    return ra;
  }

  /**
   * @param {import('../../van-ban/TaiLieuDocx.js').TaiLieuDocx} taiLieu
   * @returns {Promise<object>} kết quả như `tu_dong.json`
   */
  async ChayTatCa(taiLieu) {
    const doanText = taiLieu.LayDanhSachDoan().map((d) => [d.chiSo, d.LayChu()]);
    const ph = [];
    const vv = [];
    const lt = [];
    const dong = doanText.slice(0, 25).find(([, t]) => /,\s*ngày\s+\S+\s+tháng\s+\S+\s+năm/u.test(t));
    const dongDiaDanh = dong ? dong[0] : null;
    for (const [i, text] of doanText) {
      if (!text.trim()) continue;
      const boiCanhDoan = { vung: QuyTacKiemTra.VungTrichDan(text), laDongDiaDanh: i === dongDiaDanh };
      for (const quyTac of this.cacQuyTacDoan) quyTac.Kiem(i, text, ph, boiCanhDoan);
      this.phanTichVienDan.Trich(i, text, vv);
      this.quyTacTuLoiThoi.Kiem(i, text, lt);
    }
    const phatHien = TienIchChu.SapXep(ph, (x) => [x.doan, x.vi_tri]);
    phatHien.forEach((x, k) => { x.id = `A${k + 1}`; });
    const chac = BoKiemTraTuDong.BoChongLan(ph.filter((x) => x.chac_chan && x.moi !== null && x.moi !== undefined));
    return {
      canh_bao: this.boNhanDien.NhanDien(doanText),
      the_thuc: await this.boTheThuc.Do(taiLieu),
      dong_dia_danh: dongDiaDanh,
      phat_hien: phatHien,
      sua_doi_de_nghi: chac.map((x) => ({ id: x.id, doan: x.doan, vi_tri: x.vi_tri, cu: x.cu, moi: x.moi, nhom: x.nhom, ly_do: x.ly_do })),
      van_ban_vien_dan: vv,
      viet_tat: this.quyTacVietTat.KiemToanVan(doanText),
      tu_loi_thoi: lt,
      bang_chu: this.boSoLieu.KiemBangChu(doanText),
      cho_trong: this.quyTacChoTrong.KiemToanVan(taiLieu, doanText),
    };
  }
}
