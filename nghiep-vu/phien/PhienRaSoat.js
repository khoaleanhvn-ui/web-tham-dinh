import { LoiUngDung } from '../../loi/LoiUngDung.js';
import { CauHinhUngDung } from '../../loi/CauHinhUngDung.js';
import { BoKiemNeo } from '../ai/BoKiemNeo.js';

/**
 * Gốc một lần rà soát: dữ liệu phiên (lưu bền được) + máy trạng thái bước (thiết kế mục 5.4).
 * Mục rà soát giữ trường giai đoạn 1 trong `duLieu` (sua_doi / de_xuat).
 */
export class PhienRaSoat {
  static CAC_BUOC = ['TiepNhan', 'LamSach', 'SoLieu', 'TheThuc', 'NoiDung', 'PhapLy', 'XuatTep'];

  static TEN_BUOC = Object.freeze({
    TiepNhan: 'Tiếp nhận', LamSach: 'Làm sạch', SoLieu: 'Số liệu', TheThuc: 'Thể thức',
    NoiDung: 'Nội dung', PhapLy: 'Pháp lý', XuatTep: 'Xuất tệp',
  });

  /** Bước chỉ có phần AI: chế độ Rà nhanh thì bỏ qua. */
  static BUOC_CHI_AI = ['NoiDung', 'PhapLy'];

  /** Phần việc AI → bước. */
  static BUOC_CUA_PHAN_VIEC = Object.freeze({ LamSach: 'LamSach', TrichPhepTinh: 'SoLieu', NoiDung: 'NoiDung', PhapLy: 'PhapLy' });

  /** @param {object} duLieu dữ liệu phiên đã lưu */
  constructor(duLieu) {
    this.duLieu = duLieu;
  }

  /**
   * @param {{phienId:string, tenTep:string, maBam:string, kichThuoc:number, cheDo:string, nguoiKy?:string, coTongHop?:boolean,
   *   ngayTao:string, cacDoan:Array<{doan:number, bang:number[]|null, text:string}>}} thongTin
   * @returns {PhienRaSoat}
   */
  static KhoiTao(thongTin) {
    const buoc = {};
    for (const ten of PhienRaSoat.CAC_BUOC) buoc[ten] = { trangThai: 'ChuaChay' };
    return new PhienRaSoat({
      phienBanLuocDo: CauHinhUngDung.LayGiaTri('PHIEN_BAN_LUOC_DO'),
      phienId: thongTin.phienId,
      tenTep: thongTin.tenTep,
      maBam: thongTin.maBam,
      kichThuoc: thongTin.kichThuoc,
      cheDo: thongTin.cheDo === 'RaNhanh' ? 'RaNhanh' : 'DayDu',
      nguoiKy: thongTin.nguoiKy || '',
      coTongHop: Boolean(thongTin.coTongHop),
      ngayTao: thongTin.ngayTao,
      ngayCapNhat: thongTin.ngayTao,
      cacDoan: thongTin.cacDoan,
      vanBan: { ten_file: thongTin.tenTep, che_do: thongTin.cheDo === 'RaNhanh' ? 'Rà nhanh' : 'Thẩm định đầy đủ' },
      phieuTrinh: {},
      canhBao: [],
      mayKiem: null,
      buoc,
      muc: [],
      demMa: { M: 0, A: 0 },
      phepTinh: [],
      goi: [],
      xacNhanPhamVi: false,
      tongHopSoLieu: null,
      moTaViTri: {},
    });
  }

  get phienId() { return this.duLieu.phienId; }

  get cheDo() { return this.duLieu.cheDo; }

  /** Chữ của đoạn i (bản gốc). */
  LayChuDoan(i) {
    const d = this.duLieu.cacDoan[i];
    return d ? d.text : null;
  }

  LayTrangThai(ten) {
    return this.duLieu.buoc[ten].trangThai;
  }

  DatTrangThai(ten, trangThai, them = {}) {
    this.duLieu.buoc[ten] = { ...this.duLieu.buoc[ten], ...them, trangThai };
  }

  /**
   * Kiểm thứ tự: các bước trước phải Đã xong, Bỏ qua hoặc Chờ AI; bước Xuất tệp cần bước 1–4 không ở Chưa chạy / Đang chạy.
   * @throws {LoiUngDung} E_SAI_THU_TU_BUOC
   */
  KiemTraCoTheChay(ten) {
    const viTri = PhienRaSoat.CAC_BUOC.indexOf(ten);
    if (viTri < 0) throw new LoiUngDung('E_DAU_VAO', `Không có bước “${ten}”.`);
    const truoc = ten === 'XuatTep' ? PhienRaSoat.CAC_BUOC.slice(0, 4) : PhienRaSoat.CAC_BUOC.slice(0, viTri);
    const chuaXong = truoc.filter((b) => !['DaXong', 'BoQua', 'ChoAI'].includes(this.LayTrangThai(b)));
    if (chuaXong.length) {
      throw new LoiUngDung('E_SAI_THU_TU_BUOC', `Cần chạy xong bước ${chuaXong.map((b) => PhienRaSoat.TEN_BUOC[b]).join(', ')} trước.`, { buoc: ten, chuaXong });
    }
  }

  /** Bước kế tiếp còn Chưa chạy (trừ Xuất tệp) hoặc null. */
  LayBuocKeTiep() {
    return PhienRaSoat.CAC_BUOC.slice(0, 6).find((b) => this.LayTrangThai(b) === 'ChuaChay') || null;
  }

  /**
   * Thêm mục rà soát; mã do web gán (M… máy, A… AI, TH… tổng hợp).
   * @param {{loai:'sua_doi'|'de_xuat', nguonGoc:'May'|'AI'|'TongHop', buoc:string, trangThai?:string, duLieu:object}} muc
   * @returns {object} mục đã thêm
   */
  ThemMuc({ loai, nguonGoc, buoc, trangThai, duLieu }) {
    let id = duLieu.id;
    if (nguonGoc !== 'TongHop') {
      const tienTo = nguonGoc === 'AI' ? 'A' : 'M';
      this.duLieu.demMa[tienTo] += 1;
      id = `${tienTo}${this.duLieu.demMa[tienTo]}`;
    }
    const muc = {
      id, loai, nguonGoc, buoc,
      trangThai: trangThai || (nguonGoc === 'AI' ? 'ChoDuyet' : 'DaChapNhan'),
      duLieu: { ...duLieu, id },
    };
    this.duLieu.muc.push(muc);
    return muc;
  }

  /** Bỏ mục của một bước (khi chạy lại phần máy hoặc nhận lại kết quả). */
  XoaMucCuaBuoc(buoc, nguonGoc) {
    this.duLieu.muc = this.duLieu.muc.filter((m) => !(m.buoc === buoc && m.nguonGoc === nguonGoc));
  }

  /** @throws {LoiUngDung} E_KHONG_TIM_THAY_MUC */
  LayMuc(id) {
    const muc = this.duLieu.muc.find((m) => m.id === id);
    if (!muc) throw new LoiUngDung('E_KHONG_TIM_THAY_MUC', `Không có mục ${id} trong phiên.`, { maMuc: id });
    return muc;
  }

  /**
   * @param {string} id
   * @param {'ChapNhan'|'Bo'|'SuaNoiDung'|'ApDung'} hanhDong ApDung: đổi đề xuất thành chỗ sửa có theo dõi (QĐ-38)
   * @param {string} [noiDungMoi]
   * @returns {object} mục đã cập nhật (ApDung: chỗ sửa mới)
   */
  CapNhatMuc(id, hanhDong, noiDungMoi) {
    const muc = this.LayMuc(id);
    if (hanhDong === 'ApDung') return this.ApDungDeXuat(muc, noiDungMoi);
    if (hanhDong === 'ChapNhan') muc.trangThai = 'DaChapNhan';
    else if (hanhDong === 'Bo') muc.trangThai = 'Bo';
    else if (hanhDong === 'SuaNoiDung') {
      if (typeof noiDungMoi !== 'string') throw new LoiUngDung('E_DAU_VAO', 'Thiếu nội dung mới.');
      if (muc.loai === 'sua_doi') muc.duLieu.moi = noiDungMoi;
      else muc.duLieu.de_xuat = noiDungMoi;
      muc.daSua = true;
      muc.trangThai = 'DaChapNhan';
    } else {
      throw new LoiUngDung('E_DAU_VAO', `Hành động “${hanhDong}” không hợp lệ.`);
    }
    return muc;
  }

  /**
   * Áp dụng đề xuất vào văn bản: thay chữ ở chỗ neo bằng `noiDungMoi` thành chỗ sửa có theo dõi (đã chấp nhận);
   * đề xuất chuyển sang "Bỏ" và ghi `daApDung` = mã chỗ sửa để giao diện, phiếu trình không tính hai lần.
   * @param {object} muc mục đề xuất
   * @param {string} noiDungMoi chữ thay cho chỗ neo
   * @returns {object} chỗ sửa mới
   * @throws {LoiUngDung} E_DAU_VAO (không phải đề xuất, không gắn chữ cụ thể, chữ mới rỗng hoặc trùng), E_CHONG_LAN
   */
  ApDungDeXuat(muc, noiDungMoi) {
    const d = muc.duLieu;
    if (muc.loai !== 'de_xuat') throw new LoiUngDung('E_DAU_VAO', 'Chỉ áp dụng được đề xuất; chỗ sửa thì bấm “Chấp nhận”.');
    if (muc.daApDung) throw new LoiUngDung('E_DAU_VAO', `Đề xuất này đã áp dụng thành chỗ sửa ${muc.daApDung}.`);
    const chu = d.doan === null || d.doan === undefined ? null : this.LayChuDoan(d.doan);
    if (chu === null || !d.neo || !BoKiemNeo.KiemDeXuat(d, chu)) {
      throw new LoiUngDung('E_DAU_VAO', 'Đề xuất này không gắn với một chữ cụ thể trong văn bản, nên không áp dụng tự động được. Hãy sửa trực tiếp trong Word.');
    }
    const moi = String(noiDungMoi ?? '').trim();
    if (!moi || moi === d.neo) throw new LoiUngDung('E_DAU_VAO', 'Hãy nhập chữ mới khác chữ đang có ở văn bản.');
    const sua = { doan: d.doan, cu: d.neo, moi, lan: BoKiemNeo.ChuanLan(d.lan) };
    const khoang = BoKiemNeo.KhoangSuaDoi(sua, chu);
    const trung = this.duLieu.muc.find((m) => m.loai === 'sua_doi' && m.trangThai !== 'Bo' && m.duLieu.doan === d.doan
      && (() => { const k = BoKiemNeo.KhoangSuaDoi(m.duLieu, chu); return k && BoKiemNeo.ChongLan(k, khoang); })());
    if (trung) throw new LoiUngDung('E_CHONG_LAN', `Chỗ này trùng với chỗ sửa ${trung.id} (“${trung.duLieu.cu || ''}” → “${trung.duLieu.moi || ''}”). Bỏ chỗ sửa đó trước nếu muốn áp dụng đề xuất này.`);
    const moiMuc = this.ThemMuc({
      loai: 'sua_doi', nguonGoc: muc.nguonGoc, buoc: muc.buoc, trangThai: 'DaChapNhan',
      duLieu: { ...sua, nhom: d.nhom, ly_do: `Theo đề xuất ${muc.id}: ${d.van_de || d.de_xuat || ''}`.trim(), ...(muc.nguonGoc === 'TongHop' ? { id: `${muc.id}-AD` } : {}) },
    });
    muc.trangThai = 'Bo';
    muc.daApDung = moiMuc.id;
    return moiMuc;
  }

  /**
   * @param {{nguonGoc?:string, nhom?:string, mucDo?:string, trangThai?:string, loai?:string}} boLoc
   * @param {'ChapNhan'|'Bo'} hanhDong
   * @returns {number}
   */
  CapNhatHangLoat(boLoc, hanhDong) {
    let dem = 0;
    for (const m of this.LocMuc(boLoc)) {
      this.CapNhatMuc(m.id, hanhDong);
      dem += 1;
    }
    return dem;
  }

  LocMuc(boLoc = {}) {
    return this.duLieu.muc.filter((m) => (!boLoc.nguonGoc || m.nguonGoc === boLoc.nguonGoc)
      && (!boLoc.nhom || m.duLieu.nhom === boLoc.nhom)
      && (!boLoc.mucDo || m.duLieu.muc_do === boLoc.mucDo)
      && (!boLoc.trangThai || m.trangThai === boLoc.trangThai)
      && (!boLoc.loai || m.loai === boLoc.loai));
  }

  /** Dòng ghi bước chưa thực hiện, đưa vào phiếu trình. */
  LayDongTrangThaiBuoc() {
    const dong = [];
    for (const b of PhienRaSoat.CAC_BUOC.slice(1, 6)) {
      const tt = this.LayTrangThai(b);
      if (tt === 'ChoAI') dong.push(`- Bước ${PhienRaSoat.TEN_BUOC[b]}: phần AI chưa thực hiện (đang chờ kết quả AI).`);
      else if (tt === 'BoQua') dong.push(`- Bước ${PhienRaSoat.TEN_BUOC[b]}: chưa thực hiện (${this.duLieu.buoc[b].lyDo || 'đã bỏ qua'}).`);
      else if (tt === 'ChuaChay' || tt === 'Loi') dong.push(`- Bước ${PhienRaSoat.TEN_BUOC[b]}: chưa thực hiện.`);
    }
    const choDuyet = this.duLieu.muc.filter((m) => m.trangThai === 'ChoDuyet').length;
    if (choDuyet) dong.push(`- Còn ${choDuyet} mục chờ duyệt chưa đưa vào dự thảo, phiếu trình.`);
    return dong;
  }

  /**
   * Kết quả rà soát dạng giai đoạn 1 (chỉ mục Đã chấp nhận).
   * @returns {object}
   */
  TaoKetQuaRaSoat() {
    const Lay = (loai) => this.duLieu.muc.filter((m) => m.loai === loai && m.trangThai === 'DaChapNhan').map((m) => ({ ...m.duLieu }));
    const kq = {
      van_ban: { ...this.duLieu.vanBan },
      phieu_trinh: { ...this.duLieu.phieuTrinh },
      sua_doi: Lay('sua_doi'),
      de_xuat: Lay('de_xuat'),
    };
    if (this.duLieu.tongHopSoLieu) kq.tong_hop_so_lieu = this.duLieu.tongHopSoLieu;
    return kq;
  }

  /** @returns {{phienId:string, tenTep:string, soDoan:number, canhBao:string[], cheDo:string, ngayTao:string, ngayCapNhat:string, trangThaiBuoc:object}} */
  LayTomTat() {
    const trangThaiBuoc = {};
    for (const b of PhienRaSoat.CAC_BUOC) trangThaiBuoc[b] = this.LayTrangThai(b);
    return {
      phienId: this.duLieu.phienId,
      tenTep: this.duLieu.tenTep,
      soDoan: this.duLieu.cacDoan.length,
      canhBao: [...this.duLieu.canhBao],
      cheDo: this.duLieu.cheDo,
      ngayTao: this.duLieu.ngayTao,
      ngayCapNhat: this.duLieu.ngayCapNhat,
      loaiVanBan: this.duLieu.vanBan.loai || '',
      trangThaiBuoc,
    };
  }

  SangJson() {
    return this.duLieu;
  }
}
