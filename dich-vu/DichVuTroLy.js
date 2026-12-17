import { DichVuCoSo } from './DichVuCoSo.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { CauHinhUngDung } from '../loi/CauHinhUngDung.js';
import { TrinhBam } from '../cong/TrinhBam.js';
import { TrinhDungLoiNhac } from '../tro-ly/TrinhDungLoiNhac.js';
import { TrinhPhanTichKetQuaAI } from '../tro-ly/TrinhPhanTichKetQuaAI.js';
import { BoSoanYeuCauAI } from '../nghiep-vu/ai/BoSoanYeuCauAI.js';
import { BoTiepNhanKetQuaAI } from '../nghiep-vu/ai/BoTiepNhanKetQuaAI.js';
import { BoCheDuLieuCaNhan } from '../nghiep-vu/ai/BoCheDuLieuCaNhan.js';
import { KhoPhienRaSoat } from '../nghiep-vu/kho/KhoPhienRaSoat.js';
import { KhoCauHinh } from '../nghiep-vu/kho/KhoCauHinh.js';
import { KhoMauVanBan } from '../nghiep-vu/kho/KhoMauVanBan.js';
import { KhoThuVienVanBan } from '../nghiep-vu/kho/KhoThuVienVanBan.js';
import { BoSoanThao } from '../nghiep-vu/noi-dung/BoSoanThao.js';

/**
 * Điều phối AI (thiết kế 5.3): soạn yêu cầu (Nghiệp vụ) → trợ lý dựng gói / gọi trực tiếp → kiểm, tiếp nhận kết quả.
 */
export class DichVuTroLy extends DichVuCoSo {
  constructor(boChua) {
    super(boChua);
    const kho = boChua.Lay('khoDuLieu');
    this.khoPhien = new KhoPhienRaSoat(kho);
    this.khoCauHinh = new KhoCauHinh(kho);
    this.khoMau = new KhoMauVanBan(kho, boChua.Lay('khoTinh'));
    this.khoThuVien = new KhoThuVienVanBan(kho, boChua.Lay('khoTinh'));
  }

  get boChon() { return this.boChua.Lay('boChonTroLy'); }

  static ChuanTuyChon(tuyChon = {}) {
    return { gomLamSach: tuyChon.gomLamSach !== false, cheDuLieuCaNhan: tuyChon.cheDuLieuCaNhan !== false };
  }

  /** Phiên rà soát, phiên tổng hợp hoặc phiên soạn thảo theo yêu cầu. */
  async DocDoiTuong(yeuCau) {
    if (yeuCau.phienSoanThaoId) return { loai: 'SoanThao', phien: await this.khoPhien.DocSoanThao(yeuCau.phienSoanThaoId) };
    if (yeuCau.phienTongHopId) return { loai: 'TongHop', phien: await this.khoPhien.DocTongHop(yeuCau.phienTongHopId) };
    if (!yeuCau.phienId) throw new LoiUngDung('E_DAU_VAO', 'Thiếu mã phiên.');
    return { loai: 'RaSoat', phien: await this.khoPhien.Doc(yeuCau.phienId) };
  }

  async LuuDoiTuong(dt) {
    if (dt.loai === 'TongHop') await this.khoPhien.LuuTongHop(dt.phien);
    else if (dt.loai === 'SoanThao') await this.khoPhien.LuuSoanThao(dt.phien);
    else await this.khoPhien.Luu(dt.phien, this.dongHo.LayChuoiIso());
    this.Phat('phien-thay-doi', { phienId: dt.phien.duLieu.phienSoanThaoId || dt.phien.duLieu.phienId || dt.phien.duLieu.phienTongHopId });
  }

  /** Dựng gói (không lưu). */
  async DungGoi(dt, tuyChon, maGoi) {
    const cauHinh = await this.khoCauHinh.Doc();
    let soan;
    if (dt.loai === 'TongHop') soan = BoSoanYeuCauAI.SoanTongHop(dt.phien, { tuyChon });
    else if (dt.loai === 'SoanThao') soan = BoSoanThao.SoanYeuCau(dt.phien, await this.khoMau.Doc(dt.phien.duLieu.mauId), { tuyChon });
    else soan = BoSoanYeuCauAI.Soan(dt.phien, { cauHinh, tuyChon });
    const cacPhan = await this.boChon.LayTroLyDungGoi().TaoGoiLenh(soan.yeuCau, {
      maGoi, gioiHan: CauHinhUngDung.LayGiaTri('GIOI_HAN_KY_TU_GOI'), ngayTao: this.dongHo.LayChuoiIso(),
    });
    return { soan, cacPhan };
  }

  static async MaBam(dt, cacDoan) {
    const ra = {};
    if (dt.loai !== 'RaSoat') return ra;
    for (const i of cacDoan) {
      const chu = dt.phien.LayChuDoan(i);
      if (chu !== null) ra[i] = (await TrinhBam.BamChu(chu)).slice(0, 8);
    }
    return ra;
  }

  DanhSachTroLy(yeuCau = {}) {
    return this.BocPhanHoi('DichVuTroLy.DanhSachTroLy', yeuCau, async () => {
      const ds = await this.boChon.LayDanhSachKhaDung();
      return ds.map((t) => ({ ...t, dangChon: t.ma === this.boChon.maHienTai }));
    });
  }

  ChonTroLy(yeuCau) {
    return this.BocPhanHoi('DichVuTroLy.ChonTroLy', yeuCau, async () => {
      const t = await this.boChon.ChonTroLy(yeuCau.ma);
      await this.khoCauHinh.LuuTuyChon('troLyDangChon', { ma: t.Ma });
      return t.LayTomTat();
    });
  }

  /** YeuCau {phienId, khongPhaiVanBanMat:true} */
  XacNhanPhamVi(yeuCau) {
    return this.BocPhanHoi('DichVuTroLy.XacNhanPhamVi', yeuCau, async () => {
      const dt = await this.DocDoiTuong(yeuCau);
      dt.phien.duLieu.xacNhanPhamVi = true;
      await this.LuuDoiTuong(dt);
      return { daXacNhan: true };
    });
  }

  /** → {soGoi, soKyTu, cacPhanViec[]} */
  UocLuongGoi(yeuCau) {
    return this.BocPhanHoi('DichVuTroLy.Goi', yeuCau, async () => {
      const dt = await this.DocDoiTuong(yeuCau);
      const { cacPhan, soan } = await this.DungGoi(dt, DichVuTroLy.ChuanTuyChon(yeuCau.tuyChon), 'G-XXXXXXXX');
      return {
        soGoi: cacPhan.length,
        soKyTu: cacPhan.reduce((a, p) => a + p.soKyTu, 0),
        cacPhanViec: soan.yeuCau.cacPhanViec,
        soDuLieuCaNhan: soan.bangThay.length,
      };
    });
  }

  /** → {noiDung, cacPhan[{phan, soKyTu}], viTriDuLieuCaNhan[], bangThay[]} (bảng thay chỉ hiện trên máy) */
  XemTruocGoi(yeuCau) {
    return this.BocPhanHoi('DichVuTroLy.Goi', yeuCau, async () => {
      const dt = await this.DocDoiTuong(yeuCau);
      const { cacPhan, soan } = await this.DungGoi(dt, DichVuTroLy.ChuanTuyChon(yeuCau.tuyChon), 'G-XXXXXXXX');
      return {
        noiDung: cacPhan.map((p) => p.noiDung).join('\n\n=====\n\n'),
        cacPhan: cacPhan.map((p) => ({ phan: p.phan, soKyTu: p.soKyTu })),
        viTriDuLieuCaNhan: soan.viTriDuLieuCaNhan || [],
        bangThay: soan.bangThay.map((x) => ({ ma: x.ma, loai: x.loai, goc: x.goc })),
      };
    });
  }

  /** Tạo (hoặc dùng lại) gói đang chờ. → GoiLenhAI[] */
  TaoGoiLenh(yeuCau) {
    return this.BocPhanHoi('DichVuTroLy.Goi', yeuCau, async () => this.TaoGoiNoiBo(yeuCau));
  }

  async TaoGoiNoiBo(yeuCau) {
    const dt = await this.DocDoiTuong(yeuCau);
    const dl = dt.phien.duLieu;
    if (dt.loai !== 'TongHop' && !dl.xacNhanPhamVi) {
      throw new LoiUngDung('E_CHUA_XAC_NHAN_PHAM_VI', 'Cần xác nhận văn bản không chứa bí mật nhà nước trước khi gửi AI.');
    }
    const tuyChon = DichVuTroLy.ChuanTuyChon(yeuCau.tuyChon);
    const dangCho = dl.goi.filter((g) => g.trangThai === 'Cho');
    const { cacPhan, soan } = await this.DungGoi(dt, tuyChon, 'G-XXXXXXXX');
    const khoaMoi = JSON.stringify([soan.yeuCau.cacPhanViec, tuyChon]);
    if (dangCho.length && dangCho.every((g) => g.khoaTao === khoaMoi)) {
      const maGoi = dangCho[0].maGoi;
      return dl.goi.filter((g) => g.maGoi === maGoi).map(({ bangThay, ...g }) => g);
    }
    for (const g of dangCho) g.trangThai = 'Huy';
    const maGoi = this.boSinhMa.SinhMaGoi();
    const cacGoi = [];
    for (const p of cacPhan) {
      const noiDung = p.noiDung.split('G-XXXXXXXX').join(maGoi);
      const goi = {
        ...p, maGoi, noiDung, soKyTu: noiDung.length, khoaTao: khoaMoi,
        maBamDoan: await DichVuTroLy.MaBam(dt, p.cacDoan), bangThay: soan.bangThay,
      };
      dl.goi.push(goi);
      cacGoi.push(goi);
    }
    await this.LuuDoiTuong(dt);
    this.nhatKy.GhiThongTin(`Tạo gói ${maGoi}: ${cacGoi.length} phần, ${soan.yeuCau.cacPhanViec.join(', ')}`);
    return cacGoi.map(({ bangThay, ...g }) => g);
  }

  /** Nhận một câu trả lời (đã tách) vào phiên. */
  async NhanVaoPhien(dt, vanBanDan) {
    const dl = dt.phien.duLieu;
    const troLy = this.boChon.LayTroLyDungGoi();
    const { goi, ketQua, cacLoi, daSuaNgoacCong } = troLy.NhanKetQuaDan(vanBanDan, dl.goi);
    const soMucHopLe = Object.values(ketQua).reduce((a, v) => a + (Array.isArray(v) ? v.length : 1), 0);
    if (cacLoi.length && !soMucHopLe) {
      throw new LoiUngDung('E_KET_QUA_SAI_DINH_DANG', 'Câu trả lời chưa dùng được. Sao chép câu nhắc sửa gửi lại AI.', {
        cacLoi, cauNhacSua: await TrinhDungLoiNhac.TaoCauNhacSua(goi, cacLoi),
      });
    }
    const laBoSung = goi.trangThai === 'DaNhan';
    goi.choBoSung = false;
    delete goi.cauNhacSua;
    const ra = { maGoi: goi.maGoi, phan: `${goi.phan.so}/${goi.phan.tong}`, soSuaDoi: 0, soDeXuat: 0, soMucChuyenDeXuat: 0, canhBao: [], conCho: [], laBoSung };
    if (daSuaNgoacCong) ra.canhBao.push('Câu trả lời có ngoặc kép cong “ ”, trang đã tự đổi thành ngoặc thẳng.');
    if (dt.loai === 'TongHop') {
      if (ketQua.so_lieu) dl.soLieu = BoCheDuLieuCaNhan.KhoiPhuc(ketQua.so_lieu, goi.bangThay || []);
      goi.trangThai = 'DaNhan';
      ra.coBangSoLieu = Boolean(ketQua.so_lieu);
    } else if (dt.loai === 'SoanThao') {
      if (ketQua.duThao) dl.duThao = BoSoanThao.ChuanHoaDuThao(BoCheDuLieuCaNhan.KhoiPhuc(ketQua.duThao, goi.bangThay || []));
      goi.trangThai = 'DaNhan';
      ra.coDuThao = Boolean(ketQua.duThao);
      ra.soDoanDuThao = dl.duThao ? dl.duThao.doan.length : 0;
    } else {
      const maBamHienTai = await DichVuTroLy.MaBam(dt, Object.keys(goi.maBamDoan || {}).map(Number));
      const kq = BoTiepNhanKetQuaAI.TiepNhan(dt.phien, goi, ketQua, {
        cauHinh: await this.khoCauHinh.Doc(), maBamHienTai, ngay: this.dongHo.LayNgayVn(), thuVien: await this.khoThuVien.TatCa(),
      });
      Object.assign(ra, { soSuaDoi: kq.soSuaDoi, soDeXuat: kq.soDeXuat, soMucChuyenDeXuat: kq.soMucChuyenDeXuat, soPhepTinh: kq.soPhepTinh });
      ra.canhBao.push(...kq.canhBao);
      ra.conCho = BoTiepNhanKetQuaAI.DanhDauDaNhan(dt.phien, goi);
    }
    if (cacLoi.length) {
      // Cảnh báo cho người dùng không dùng tên trường; chi tiết kỹ thuật chỉ nằm trong câu nhắc gửi AI (L-007)
      const cacDoan = [...new Set(cacLoi.map((l) => (/\(đoạn (\p{Nd}+)\)/u.exec(l) || [])[1]).filter(Boolean))];
      ra.canhBao.push(`${cacLoi.length} mục AI trả lời thiếu nội dung nên chưa nhận${cacDoan.length ? ` (đoạn ${cacDoan.slice(0, 8).join(', ')})` : ''}. Có thể nhờ AI gửi bổ sung các mục này.`);
      ra.cauNhacSua = await TrinhDungLoiNhac.TaoCauNhacSua(goi, cacLoi, null, { chiMucLoi: true });
      ra.soMucThieu = cacLoi.length;
      goi.choBoSung = true;
      goi.cauNhacSua = ra.cauNhacSua;
    }
    await this.LuuDoiTuong(dt);
    this.nhatKy.GhiThongTin(`Nhận gói ${ra.maGoi} phần ${ra.phan}: ${ra.soSuaDoi} sửa, ${ra.soDeXuat} đề xuất`);
    return ra;
  }

  /** YeuCau {phienId|phienTongHopId, vanBanDan} → KetQuaNhap */
  NhapKetQua(yeuCau) {
    return this.BocPhanHoi('DichVuTroLy.NhapKetQua', yeuCau, async () => {
      const cacCauTraLoi = TrinhPhanTichKetQuaAI.TachCacCauTraLoi(yeuCau.vanBanDan);
      if (cacCauTraLoi.length === 1) return this.NhanVaoPhien(await this.DocDoiTuong(yeuCau), yeuCau.vanBanDan);
      return this.NhanNhieuCauTraLoi(yeuCau, cacCauTraLoi);
    });
  }

  /**
   * Nhiều câu trả lời dán chung một lần (QĐ-43): nhận lần lượt từng phần; phần nào lỗi thì ghi cảnh báo,
   * các phần khác vẫn nhận. Không phần nào nhận được → báo lỗi của phần đầu. → KetQuaNhap (gộp, `cacPhan`)
   */
  async NhanNhieuCauTraLoi(yeuCau, cacCauTraLoi) {
    const tong = DichVuTroLy.KetQuaGopRong();
    let loiDau = null;
    for (const cau of cacCauTraLoi) {
      try {
        DichVuTroLy.CongKetQua(tong, await this.NhanVaoPhien(await this.DocDoiTuong(yeuCau), cau));
      } catch (loi) {
        if (!(loi instanceof LoiUngDung)) throw loi;
        loiDau = loiDau || loi;
        let phan = null;
        try { phan = String(TrinhPhanTichKetQuaAI.TachKhoiJson(cau).duLieu.phan || '') || null; } catch { /* không đọc được phần */ }
        tong.soPhanLoi += 1;
        tong.cacPhanLoi.push({ phan, thongDiep: loi.thongDiep, cauNhacSua: (loi.chiTiet && loi.chiTiet.cauNhacSua) || null });
        tong.canhBao.push(`${phan ? `Phần ${phan}` : 'Một câu trả lời'} chưa nhận được: ${loi.thongDiep}`);
      }
    }
    if (!tong.cacPhan.length) throw loiDau;
    tong.phan = tong.cacPhan.join(', ');
    return tong;
  }

  /** Kết quả gộp rỗng (gửi tự động, dán nhiều câu trả lời). */
  static KetQuaGopRong() {
    return { maGoi: null, phan: '', soSuaDoi: 0, soDeXuat: 0, soMucChuyenDeXuat: 0, canhBao: [], conCho: [], cacPhan: [], soPhanLoi: 0, cacPhanLoi: [] };
  }

  /** Cộng kết quả một phần vào kết quả gộp. */
  static CongKetQua(tong, kq) {
    tong.soSuaDoi += kq.soSuaDoi;
    tong.soDeXuat += kq.soDeXuat;
    tong.soMucChuyenDeXuat += kq.soMucChuyenDeXuat;
    tong.canhBao.push(...kq.canhBao);
    tong.conCho = kq.conCho;
    tong.cacPhan.push(kq.phan);
    tong.maGoi = kq.maGoi;
    if (kq.cauNhacSua) tong.cauNhacSua = kq.cauNhacSua;
    if (kq.coBangSoLieu !== undefined) tong.coBangSoLieu = kq.coBangSoLieu;
    if (kq.coDuThao !== undefined) Object.assign(tong, { coDuThao: kq.coDuThao, soDoanDuThao: kq.soDoanDuThao });
    return tong;
  }

  /** Claude trực tiếp (claude.ai): gửi lần lượt từng phần gói đang chờ. → KetQuaNhap (gộp) */
  HoiTrucTiep(yeuCau) {
    return this.GuiTuDong(yeuCau);
  }

  /** Dừng lần gửi tự động đang chạy. YeuCau {maTroLy} */
  HuyGuiTuDong(yeuCau) {
    return this.BocPhanHoi('DichVuTroLy.ChonTroLy', { ma: yeuCau.maTroLy }, async () => {
      this.daHuyTuDong = true;
      const t = this.boChon.LayTroLyTrucTiep();
      if (t && t.HuyYeuCau) t.HuyYeuCau();
      return { daHuy: true };
    });
  }

  /**
   * Gửi tự động – chỉ bản claude.ai, bằng tài khoản Claude của người mở (QĐ-06, thiết kế 3.3; QĐ-40):
   * dựng gói, gửi lần lượt từng phần, nhận vào phiên. Mục AI trả thiếu: người dùng nhờ bổ sung ở màn Nhờ AI.
   * Phát sự kiện `tien-do-ai` {giaiDoan:'Gui'|'Nhan'|'Xong', phan, tong, ten}.
   * YeuCau {phienId|phienTongHopId|phienSoanThaoId, maTroLy, tuyChon?} → KetQuaNhap (gộp)
   */
  GuiTuDong(yeuCau) {
    const { maTroLy, ...conLai } = yeuCau;
    return this.BocPhanHoi('DichVuTroLy.Goi', conLai, async () => {
      const truc = this.boChon.LayTroLyTrucTiep();
      if (!truc || (maTroLy && truc.Ma !== maTroLy)) {
        throw new LoiUngDung('E_TRO_LY_KHONG_KHA_DUNG', 'Gửi tự động chỉ có khi mở công cụ trên claude.ai (đăng nhập bằng tài khoản Claude của mình).');
      }
      const sanSang = await truc.KiemTraSanSang();
      if (!sanSang.sanSang) throw new LoiUngDung('E_TRO_LY_KHONG_KHA_DUNG', sanSang.lyDo);
      this.daHuyTuDong = false;
      const cacGoi = (await this.TaoGoiNoiBo(conLai)).filter((g) => g.trangThai === 'Cho');
      const tong = DichVuTroLy.KetQuaGopRong();
      const Bao = (giaiDoan, phan) => this.Phat('tien-do-ai', { giaiDoan, phan, tong: cacGoi.length, ten: truc.Ten });
      for (const [k, goi] of cacGoi.entries()) {
        if (this.daHuyTuDong) break;
        Bao('Gui', k + 1);
        const traLoi = await truc.HoiTrucTiep(goi);
        Bao('Nhan', k + 1);
        DichVuTroLy.CongKetQua(tong, await this.NhanVaoPhien(await this.DocDoiTuong(conLai), traLoi));
      }
      Bao('Xong', cacGoi.length);
      tong.daDung = this.daHuyTuDong;
      tong.phan = tong.cacPhan.join(', ');
      return tong;
    });
  }

  /** YeuCau {phienId|phienTongHopId|phienSoanThaoId, maGoi} */
  HuyGoi(yeuCau) {
    return this.BocPhanHoi('DichVuTroLy.HuyGoi', yeuCau, async () => {
      const dt = await this.DocDoiTuong(yeuCau);
      const cac = dt.phien.duLieu.goi.filter((g) => g.maGoi === yeuCau.maGoi && g.trangThai === 'Cho');
      if (!cac.length) throw new LoiUngDung('E_SAI_MA_GOI', `Không có gói ${yeuCau.maGoi} đang chờ.`);
      for (const g of cac) g.trangThai = 'Huy';
      await this.LuuDoiTuong(dt);
      return { daHuy: true };
    });
  }

  /** Bỏ phần AI của một bước đang Chờ AI (phần máy giữ nguyên). YeuCau {phienId, buoc} */
  BoPhanAI(yeuCau) {
    return this.BocPhanHoi('DichVuTroLy.BoPhanAI', yeuCau, async () => {
      const dt = await this.DocDoiTuong(yeuCau);
      const buoc = yeuCau.buoc;
      if (dt.loai !== 'RaSoat' || dt.phien.LayTrangThai(buoc) !== 'ChoAI') throw new LoiUngDung('E_DAU_VAO', 'Bước này không chờ AI.');
      dt.phien.DatTrangThai(buoc, 'BoQua', { lyDo: 'người dùng bỏ phần AI' });
      await this.LuuDoiTuong(dt);
      return { trangThai: 'BoQua' };
    });
  }
}
