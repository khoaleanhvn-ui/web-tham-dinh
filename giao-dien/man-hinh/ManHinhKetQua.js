import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanDaiBuoc } from '../thanh-phan/ThanhPhanDaiBuoc.js';
import { ThanhPhanMucRaSoat } from '../thanh-phan/ThanhPhanMucRaSoat.js';
import { ThanhPhanBoLoc } from '../thanh-phan/ThanhPhanBoLoc.js';
import { ThanhPhanHopThoai } from '../thanh-phan/ThanhPhanHopThoai.js';

/** Kết quả hai cột: văn bản (chỗ sửa tô vàng, đề xuất gạch chân) và danh sách mục để duyệt. */
export class ManHinhKetQua extends ManHinhCoSo {
  get TieuDe() { return 'Kết quả rà soát'; }

  constructor(giaoDien, thamSo) {
    super(giaoDien, thamSo);
    this.boLoc = {};
    this.chiSoChon = 0;
    this.NgheBanPhim = (e) => this.XuLyPhim(e);
    globalThis.document.addEventListener('keydown', this.NgheBanPhim);
  }

  Dong() {
    super.Dong();
    globalThis.document.removeEventListener('keydown', this.NgheBanPhim);
  }

  async Ve() {
    const kq = await this.Goi(this.DichVu('dichVuRaSoat').LayKetQua({ phienId: this.thamSo.phienId }));
    if (!kq) return DungPhanTu.Tao('p', null, 'Không mở được phiên.');
    this.kq = kq;
    this.cotVanBan = DungPhanTu.Tao('article', { lop: 'van-ban', ariaLabel: 'Văn bản dự thảo', tabindex: '0' });
    this.cotMuc = DungPhanTu.Tao('section', { lop: 'cot-muc', ariaLabel: 'Danh sách mục' });
    this.VeHaiCot();
    const tt = kq.tomTat;
    const choAI = Object.values(kq.trangThaiBuoc).includes('ChoAI');
    const choDuyet = kq.muc.filter((m) => m.trangThai === 'ChoDuyet').length;
    return [
      DungPhanTu.Tao('div', { lop: 'hang-chinh' },
        DungPhanTu.Tao('div', { lop: 'truong' },
          DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Kết quả rà soát'),
          DungPhanTu.Tao('p', { lop: 'chu-phu' }, `${tt.tenTep} · ${tt.cheDo === 'DayDu' ? 'Thẩm định đầy đủ' : 'Rà nhanh'} · ${kq.muc.length} mục, ${choDuyet} chờ duyệt`)),
        DungPhanTu.Tao('div', { lop: 'hang-nut' },
          choAI ? DungPhanTu.Nut('Tiếp tục với AI', () => this.giaoDien.DiToi('CauNoi', { phienId: tt.phienId }), { lop: 'nut' }) : null,
          DungPhanTu.Nut('Tổng hợp số liệu vào dự thảo', () => this.giaoDien.DiToi('TongHop', { phienId: tt.phienId }), { lop: 'nut' }),
          DungPhanTu.Nut('Tải về', () => this.giaoDien.DiToi('TaiVe', { phienId: tt.phienId }), { lop: 'nut nut-nhan' }))),
      ThanhPhanDaiBuoc.Ve(kq.trangThaiBuoc, { gon: true }),
      DungPhanTu.Tao('div', { lop: 'hai-cot' }, this.cotVanBan, this.cotMuc),
    ];
  }

  get MucDangHien() {
    return ThanhPhanBoLoc.Loc(this.kq.muc, this.boLoc);
  }

  VeHaiCot() {
    const cuonVb = this.cotVanBan.scrollTop;
    const cuonMuc = this.cotMuc.scrollTop;
    const ds = this.MucDangHien;
    if (this.chiSoChon >= ds.length) this.chiSoChon = Math.max(0, ds.length - 1);
    const mucChon = ds[this.chiSoChon] || null;
    DungPhanTu.Thay(this.cotVanBan, this.VeVanBan(mucChon));
    const choMay = this.kq.muc.filter((m) => m.nguonGoc === 'May' && m.trangThai === 'ChoDuyet').length;
    const choAI = this.kq.muc.filter((m) => m.nguonGoc === 'AI' && m.trangThai === 'ChoDuyet').length;
    const DoiLoc = (bl) => { this.boLoc = bl; this.chiSoChon = 0; this.VeHaiCot(); };
    const tong = this.kq.muc.length;
    const daDuyet = this.kq.muc.filter((m) => m.trangThai !== 'ChoDuyet').length;
    const thanh = DungPhanTu.Tao('span');
    thanh.style.setProperty('width', `${tong ? Math.round((daDuyet / tong) * 100) : 100}%`);
    // Phần lọc chi tiết mở sẵn khi bộ lọc đang dùng không phải lọc nhanh; giữ trạng thái đóng/mở qua các lần vẽ lại
    if (!ThanhPhanBoLoc.LaLocNhanh(this.boLoc)) this.moLocChiTiet = true;
    const locChiTiet = DungPhanTu.Tao('details', { lop: 'loc-chi-tiet', open: this.moLocChiTiet ? true : null },
      DungPhanTu.Tao('summary', null, 'Lọc chi tiết (loại, trạng thái, nguồn, nhóm, mức)'),
      ThanhPhanBoLoc.Ve(this.kq.muc, this.boLoc, DoiLoc));
    locChiTiet.addEventListener('toggle', () => { this.moLocChiTiet = locChiTiet.open; });
    DungPhanTu.Thay(this.cotMuc,
      tong ? DungPhanTu.Tao('div', { lop: 'tien-do-duyet' },
        DungPhanTu.Tao('div', { lop: 'tien-do-duyet-chu' },
          DungPhanTu.Tao('strong', null, `Đã duyệt ${daDuyet}/${tong}`),
          DungPhanTu.Tao('span', { lop: 'chu-phu' }, daDuyet === tong ? 'Xong – có thể tải về' : `${tong - daDuyet} mục chờ duyệt`)),
        DungPhanTu.Tao('div', { lop: 'tien-do', role: 'progressbar', ariaLabel: 'Tiến độ duyệt', ariaValuemin: '0', ariaValuemax: String(tong), ariaValuenow: String(daDuyet) }, thanh)) : null,
      ThanhPhanBoLoc.VeNhanh(this.kq.muc, this.boLoc, DoiLoc),
      locChiTiet,
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        choMay ? DungPhanTu.Nut(`Chấp nhận ${choMay} mục của máy đang chờ`, () => this.HangLoat({ nguonGoc: 'May', trangThai: 'ChoDuyet' }, 'ChapNhan'), { lop: 'nut nut-nho' }) : null,
        choAI ? DungPhanTu.Nut(`Chấp nhận ${choAI} mục của AI`, () => this.HangLoat({ nguonGoc: 'AI', trangThai: 'ChoDuyet' }, 'ChapNhan'), { lop: 'nut nut-nho' }) : null,
        ds.length ? DungPhanTu.Nut('Bỏ các mục đang lọc', () => this.HangLoat({ ...this.boLoc }, 'Bo'), { lop: 'nut nut-nho' }) : null),
      DungPhanTu.Tao('p', { lop: 'ghi-chu-phim an-tren-dien-thoai' }, 'Phím tắt: ', DungPhanTu.Tao('kbd', null, 'J'), ' mục sau · ', DungPhanTu.Tao('kbd', null, 'K'), ' mục trước · ',
        DungPhanTu.Tao('kbd', null, 'A'), ' chấp nhận · ', DungPhanTu.Tao('kbd', null, 'B'), ' bỏ'),
      ds.length
        ? DungPhanTu.Tao('ul', { lop: 'ds-muc' }, ds.map((m, k) => ThanhPhanMucRaSoat.Ve(m, {
          dangChon: k === this.chiSoChon,
          khiChon: () => { this.chiSoChon = k; this.VeHaiCot(); this.CuonToiDoan(); },
          khiHanhDong: (hd) => this.HanhDong(m, hd),
        })))
        : DungPhanTu.Tao('p', { lop: 'chu-phu' }, this.kq.muc.length ? 'Không có mục nào theo bộ lọc.' : 'Không phát hiện lỗi nào. Bạn vẫn có thể tải phiếu trình.'));
    this.cotVanBan.scrollTop = cuonVb;
    this.cotMuc.scrollTop = cuonMuc;
  }

  /** Khoảng [dau, cuoi) của mục trong đoạn, hoặc null. */
  static KhoangCua(muc, chu) {
    const d = muc.duLieu;
    const can = muc.loai === 'sua_doi' ? (d.cu || '') : (d.neo || '');
    if (!can) return null;
    if (Number.isInteger(d.vi_tri) && chu.slice(d.vi_tri, d.vi_tri + can.length) === can) return [d.vi_tri, d.vi_tri + can.length];
    const i = chu.indexOf(can);
    return i >= 0 ? [i, i + can.length] : null;
  }

  VeVanBan(mucChon) {
    const theoDoan = new Map();
    for (const m of this.kq.muc) {
      if (m.trangThai === 'Bo' || m.duLieu.doan === null || m.duLieu.doan === undefined) continue;
      if (!theoDoan.has(m.duLieu.doan)) theoDoan.set(m.duLieu.doan, []);
      theoDoan.get(m.duLieu.doan).push(m);
    }
    return this.kq.cacDoan.map((dv) => {
      const chu = dv.text;
      const cacKhoang = (theoDoan.get(dv.doan) || []).map((m) => ({ m, k: ManHinhKetQua.KhoangCua(m, chu) })).filter((x) => x.k)
        .sort((a, b) => a.k[0] - b.k[0] || (a.m.loai === 'sua_doi' ? -1 : 1));
      const p = DungPhanTu.Tao('p', {
        lop: ['doan', mucChon && mucChon.duLieu.doan === dv.doan && 'dang-chon'], id: `doan-${dv.doan}`, dataDoan: String(dv.doan),
      }, DungPhanTu.Tao('span', { lop: 'doan-so', ariaHidden: 'true' }, String(dv.doan)));
      let viTri = 0;
      for (const { m, k } of cacKhoang) {
        if (k[0] < viTri) continue;
        p.append(chu.slice(viTri, k[0]));
        const doan = chu.slice(k[0], k[1]);
        if (m.loai === 'sua_doi') {
          const lop = m.trangThai === 'DaChapNhan' ? 'cho-sua' : 'cho-sua-cho';
          p.append(DungPhanTu.Tao('span', { lop: 'chu-cu', title: `${m.id}: ${m.duLieu.nhom}` }, doan),
            DungPhanTu.Tao('mark', { lop }, m.duLieu.moi));
        } else {
          p.append(DungPhanTu.Tao('span', { lop: 'cho-de-xuat', title: `${m.id}: ${m.duLieu.van_de}` }, doan));
        }
        viTri = k[1];
      }
      p.append(chu.slice(viTri));
      return p;
    });
  }

  CuonToiDoan() {
    const m = this.MucDangHien[this.chiSoChon];
    if (!m || m.duLieu.doan === null || m.duLieu.doan === undefined) return;
    const el = this.cotVanBan.querySelector(`#doan-${m.duLieu.doan}`);
    if (el) el.scrollIntoView({ block: 'center' });
    const mucEl = this.cotMuc.querySelector(`#muc-${m.id}`);
    if (mucEl) { mucEl.scrollIntoView({ block: 'nearest' }); mucEl.focus({ preventScroll: true }); }
  }

  async HanhDong(muc, hanhDong) {
    let noiDungMoi;
    if (hanhDong === 'SuaNoiDung') {
      const o = DungPhanTu.Tao('textarea', { lop: 'o-chu', id: 'sua-lai', ariaLabel: 'Nội dung mới' });
      o.value = muc.loai === 'sua_doi' ? muc.duLieu.moi : muc.duLieu.de_xuat;
      const dongY = await ThanhPhanHopThoai.Mo({
        tieuDe: muc.loai === 'sua_doi' ? 'Sửa lại chữ thay thế' : 'Sửa lại nội dung đề xuất',
        noiDung: [muc.loai === 'sua_doi' ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, `Chữ gốc: “${muc.duLieu.cu || ''}”`) : DungPhanTu.Tao('p', { lop: 'chu-phu' }, muc.duLieu.van_de), o],
        cacNut: [{ chu: 'Lưu và chấp nhận', lop: 'nut nut-nhan', giaTri: true }, { chu: 'Huỷ', giaTri: false }],
      });
      if (!dongY) return;
      noiDungMoi = o.value;
    }
    if (hanhDong === 'ApDung') {
      const d = muc.duLieu;
      const laChoTrong = /^[.…_\s]*$/u.test(d.neo);
      const o = DungPhanTu.Tao('textarea', { lop: 'o-chu', id: 'ap-dung', ariaLabel: `Chữ thay cho “${d.neo}”` });
      // Đề xuất là câu hướng dẫn (của máy) thì điền sẵn chữ gốc để sửa tại chỗ; là chữ thay thế (thường của AI) thì điền chữ đó
      const laHuongDan = !d.de_xuat || /^(Cơ quan soạn thảo|Đề nghị|Kiểm tra|Xem lại|Rà soát|Bổ sung|Cần|Nên|Sửa|Thay|Ghi|Dùng|Bỏ|Viết)[\s,]/u.test(d.de_xuat) || d.de_xuat.length > Math.max(80, d.neo.length * 4);
      o.value = laChoTrong ? '' : laHuongDan ? d.neo : d.de_xuat;
      const dongY = await ThanhPhanHopThoai.Mo({
        tieuDe: 'Áp dụng đề xuất vào văn bản',
        noiDung: [
          DungPhanTu.Tao('p', { lop: 'chu-phu' }, d.van_de),
          DungPhanTu.Tao('p', null, `Thay “${d.neo}” ở đoạn ${d.doan} bằng:`),
          o,
          DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Chỗ này sẽ thành chỗ sửa có theo dõi (tô vàng) trong bản sửa và được áp vào bản đã sửa; đề xuất không còn là chú thích.'),
        ],
        cacNut: [{ chu: 'Áp dụng', lop: 'nut nut-nhan', giaTri: true }, { chu: 'Huỷ', giaTri: false }],
      });
      if (!dongY) return;
      const sua = await this.Goi(this.DichVu('dichVuRaSoat').CapNhatMuc({ phienId: this.kq.tomTat.phienId, maMuc: muc.id, hanhDong, noiDungMoi: o.value }));
      if (sua) this.giaoDien.thongBao.Hien(`Đã thay “${sua.duLieu.cu}” bằng “${sua.duLieu.moi}” (chỗ sửa ${sua.id}).`);
      await this.VeLai();
      return;
    }
    const moi = await this.Goi(this.DichVu('dichVuRaSoat').CapNhatMuc({ phienId: this.kq.tomTat.phienId, maMuc: muc.id, hanhDong, noiDungMoi }));
    if (!moi) {
      await this.VeLai();
      return;
    }
    const k = this.kq.muc.findIndex((m) => m.id === muc.id);
    if (k >= 0) this.kq.muc[k] = moi;
    this.VeHaiCot();
  }

  async HangLoat(boLoc, hanhDong) {
    const kq = await this.Goi(this.DichVu('dichVuRaSoat').CapNhatHangLoat({ phienId: this.kq.tomTat.phienId, boLoc, hanhDong }));
    if (kq) {
      this.giaoDien.thongBao.Hien(`Đã ${hanhDong === 'ChapNhan' ? 'chấp nhận' : 'bỏ'} ${kq.soMucDaCapNhat} mục.`);
      await this.VeLai();
    }
  }

  XuLyPhim(e) {
    if (this.daDong || !this.kq || e.ctrlKey || e.metaKey || e.altKey) return;
    const dich = e.target;
    if (dich && (dich.closest('input, textarea, select, [role="dialog"]'))) return;
    const ds = this.MucDangHien;
    if (!ds.length) return;
    const phim = e.key.toLowerCase();
    if (phim === 'j' || phim === 'k') {
      e.preventDefault();
      this.chiSoChon = Math.max(0, Math.min(ds.length - 1, this.chiSoChon + (phim === 'j' ? 1 : -1)));
      this.VeHaiCot();
      this.CuonToiDoan();
    } else if (phim === 'a' || phim === 'b') {
      e.preventDefault();
      this.HanhDong(ds[this.chiSoChon], phim === 'a' ? 'ChapNhan' : 'Bo').then(() => this.CuonToiDoan());
    }
  }
}
