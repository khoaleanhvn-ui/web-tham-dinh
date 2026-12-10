import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanHopThoai } from '../thanh-phan/ThanhPhanHopThoai.js';
import { ThanhPhanXemTruocGoi } from '../thanh-phan/ThanhPhanXemTruocGoi.js';
import { ThanhPhanTienDo } from '../thanh-phan/ThanhPhanTienDo.js';

/**
 * Nhờ AI làm tiếp (thiết kế 4.4, QĐ-39). Một màn, ba khối theo thứ tự cố định:
 * (1) Phạm vi gửi – tuỳ chọn và xác nhận, dùng chung; (2) hai thẻ “Tự động” (mặc định: chọn AI, trang tự gửi
 * và nhận) và “Thủ công” (ba bước sao chép – dán như trước); (3) thanh dưới: xem kết quả, tuỳ chọn khác.
 * Mở trang AI bằng liên kết thường (chỉ địa chỉ trang chủ, không kèm dữ liệu).
 */
export class ManHinhCauNoi extends ManHinhCoSo {
  get TieuDe() { return 'Nhờ AI làm tiếp'; }

  get ChiMayTinh() { return true; }

  static CAC_AI_THU_CONG = [['ChatGPT', 'https://chatgpt.com/'], ['Gemini', 'https://gemini.google.com/app'], ['Claude', 'https://claude.ai/new']];

  constructor(giaoDien, thamSo) {
    super(giaoDien, thamSo);
    this.tuyChon = { gomLamSach: true, cheDuLieuCaNhan: true };
    this.ketQuaGanNhat = null;
    this.the = 'TuDong';
    this.daXacNhan = false;
    this.daSaoChep = new Set();
    this.dangChay = false;
  }

  get LaTongHop() { return Boolean(this.thamSo.phienTongHopId); }

  get LaSoanThao() { return Boolean(this.thamSo.phienSoanThaoId); }

  get DoiTuong() {
    if (this.LaSoanThao) return { phienSoanThaoId: this.thamSo.phienSoanThaoId };
    return this.LaTongHop ? { phienTongHopId: this.thamSo.phienTongHopId } : { phienId: this.thamSo.phienId };
  }

  async NapPhien() {
    if (this.LaSoanThao) {
      const st = await this.Goi(this.DichVu('dichVuSoanThao').LayPhienSoanThao({ phienSoanThaoId: this.thamSo.phienSoanThaoId }));
      return st ? { goi: st.goi, xacNhanPhamVi: st.xacNhanPhamVi, tenTep: `Soạn “${st.chuDe}” theo mẫu ${st.tenMau}`, trangThaiBuoc: null, duThao: st.duThao } : null;
    }
    if (this.LaTongHop) {
      const p = await this.Goi(this.DichVu('dichVuTongHop').LayPhienTongHop({ phienTongHopId: this.thamSo.phienTongHopId }));
      return p ? { goi: p.goi, xacNhanPhamVi: true, tenTep: 'Tổng hợp số liệu', trangThaiBuoc: null } : null;
    }
    const kq = await this.Goi(this.DichVu('dichVuRaSoat').LayKetQua({ phienId: this.thamSo.phienId }));
    return kq ? { goi: kq.goi, xacNhanPhamVi: kq.xacNhanPhamVi, tenTep: kq.tomTat.tenTep, trangThaiBuoc: kq.trangThaiBuoc } : null;
  }

  async Ve() {
    const p = await this.NapPhien();
    if (!p) return DungPhanTu.Tao('p', null, 'Không mở được phiên.');
    const ds = (await this.Goi(this.DichVu('dichVuTroLy').DanhSachTroLy({}))) || [];
    this.dsTroLy = ds;
    this.daXacNhan = this.daXacNhan || Boolean(p.xacNhanPhamVi) || this.LaTongHop;
    const dangCho = p.goi.filter((g) => g.trangThai === 'Cho');
    const maGoi = dangCho.length ? dangCho[0].maGoi : null;
    const cacPhan = maGoi ? p.goi.filter((g) => g.maGoi === maGoi) : [];
    const boSung = p.goi.filter((g) => g.choBoSung && g.cauNhacSua);
    const choAI = p.trangThaiBuoc ? Object.entries(p.trangThaiBuoc).filter(([, v]) => v === 'ChoAI').map(([k]) => k) : [];
    let xongHet = !dangCho.length && (this.LaTongHop ? p.goi.some((g) => g.trangThai === 'DaNhan') : !choAI.length);
    if (this.LaSoanThao) xongHet = !dangCho.length && Boolean(p.duThao && p.duThao.doan.length);
    let tieuDe = 'Nhờ AI rà soát tiếp';
    if (this.LaTongHop) tieuDe = 'Nhờ AI lập bảng số liệu';
    if (this.LaSoanThao) tieuDe = 'Nhờ AI soạn dự thảo theo mẫu';
    this.vungChay = DungPhanTu.Tao('div', { ariaLive: 'polite' });

    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, tieuDe),
        DungPhanTu.Tao('p', { lop: 'chu-phu' }, p.tenTep)),
      this.ketQuaGanNhat,
      boSung.length ? this.VeBoSung(boSung) : null,
      xongHet ? this.VeXong(p) : [
        this.VePhamVi(p, cacPhan),
        this.VeCacThe(cacPhan, maGoi),
      ],
      this.VeThanhDuoi(choAI, maGoi, xongHet),
    ];
  }

  /* ---------- Khối 1: phạm vi gửi (dùng chung hai thẻ) ---------- */

  VePhamVi(p, cacPhan) {
    const uocLuong = DungPhanTu.Tao('p', { lop: 'chu-phu', ariaLive: 'polite' }, cacPhan.length ? '' : 'Đang ước lượng…');
    const CapNhatUocLuong = async () => {
      const u = await this.Goi(this.DichVu('dichVuTroLy').UocLuongGoi({ ...this.DoiTuong, tuyChon: this.tuyChon }));
      if (u) uocLuong.textContent = `Sẽ gửi ${u.soGoi} phần · ${DungPhanTu.So(u.soKyTu)} ký tự${u.soDuLieuCaNhan ? ` · che ${u.soDuLieuCaNhan} dữ liệu cá nhân` : ''}.`;
    };
    const daTaoGoi = cacPhan.length > 0;
    if (!daTaoGoi) setTimeout(CapNhatUocLuong, 0);
    const Doi = () => { this.CapNhatNutGui(); };
    return DungPhanTu.Tao('section', { lop: 'hop pham-vi', ariaLabelledby: 'pv-tieu-de' },
      DungPhanTu.Tao('h2', { lop: 'tieu-de-nho', id: 'pv-tieu-de' }, 'Phạm vi gửi cho AI'),
      daTaoGoi
        ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, `Gói đang chờ: ${cacPhan.length} phần${cacPhan[0].cheDuLieuCaNhan ? ' · đã che dữ liệu cá nhân' : ''}. Muốn đổi tuỳ chọn thì “Tạo lại gói” ở cuối trang.`)
        : [
          !this.LaTongHop && !this.LaSoanThao ? DungPhanTu.HopKiem('Đọc soát toàn văn bằng AI (chính tả, số liệu) – tắt để giảm số phần', this.tuyChon.gomLamSach,
            (gt) => { this.tuyChon.gomLamSach = gt; CapNhatUocLuong(); }, 'cn-toan-van') : null,
          DungPhanTu.HopKiem('Che dữ liệu cá nhân (số điện thoại, số định danh, thư điện tử, họ tên)', this.tuyChon.cheDuLieuCaNhan,
            (gt) => { this.tuyChon.cheDuLieuCaNhan = gt; CapNhatUocLuong(); }, 'cn-che'),
        ],
      !this.daXacNhan ? DungPhanTu.HopKiem(this.LaSoanThao ? 'Tôi xác nhận mẫu, văn bản ví dụ và yêu cầu soạn không chứa bí mật nhà nước, được phép gửi cho AI.' : 'Tôi xác nhận văn bản này không chứa bí mật nhà nước và được phép gửi cho AI.', Boolean(this.xacNhanTam),
        (gt) => { this.xacNhanTam = gt; Doi(); }, 'cn-xac-nhan') : DungPhanTu.Tao('p', { lop: 'chu-phu' }, '✓ Đã xác nhận văn bản được phép gửi cho AI.'),
      DungPhanTu.Tao('div', { lop: 'hang-nut' }, uocLuong,
        DungPhanTu.Nut('Xem trước nội dung gửi đi', () => this.XemTruoc(), { lop: 'nut nut-nho' })));
  }

  get CoTheGui() { return this.daXacNhan || Boolean(this.xacNhanTam); }

  /** Bật/tắt các nút gửi theo xác nhận và khoá API. */
  CapNhatNutGui() {
    for (const n of this.goc.querySelectorAll('[data-can-xac-nhan]')) {
      n.disabled = !this.CoTheGui || n.dataset.thieuKhoa === '1' || this.dangChay;
    }
  }

  /** Lưu xác nhận phạm vi (một lần) trước khi tạo gói hoặc gửi. */
  async ChotXacNhan() {
    if (this.daXacNhan || this.LaTongHop) return true;
    if (!this.xacNhanTam) return false;
    const xn = await this.Goi(this.DichVu('dichVuTroLy').XacNhanPhamVi({ ...this.DoiTuong, khongPhaiVanBanMat: true }));
    if (xn) this.daXacNhan = true;
    return Boolean(xn);
  }

  async XemTruoc() {
    const xt = await this.Goi(this.DichVu('dichVuTroLy').XemTruocGoi({ ...this.DoiTuong, tuyChon: this.tuyChon }));
    if (!xt) return;
    await ThanhPhanHopThoai.Mo({ tieuDe: `Nội dung sẽ rời máy (${xt.cacPhan.length} phần)`, noiDung: ThanhPhanXemTruocGoi.Ve(xt), rong: true });
  }

  /* ---------- Khối 2: hai thẻ ---------- */

  VeCacThe(cacPhan, maGoi) {
    const cacThe = [['TuDong', 'Tự động', 'Trang tự gửi cho AI và nhận kết quả'], ['ThuCong', 'Thủ công', 'Sao chép – dán qua trang của AI']];
    const nutThe = cacThe.map(([ma, ten, mo]) => DungPhanTu.Tao('button', {
      type: 'button', role: 'tab', id: `the-${ma}`, ariaSelected: String(this.the === ma), ariaControls: `bang-${ma}`,
      tabindex: this.the === ma ? '0' : '-1', lop: 'the-chon',
      khiBam: () => { if (this.the !== ma && !this.dangChay) { this.the = ma; this.VeLai(); } },
      khiPhim: (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        if (this.dangChay) return;
        this.the = this.the === 'TuDong' ? 'ThuCong' : 'TuDong';
        this.VeLai().then(() => { const t = this.goc.querySelector(`#the-${this.the}`); if (t) t.focus(); });
      },
    }, DungPhanTu.Tao('strong', null, ten), DungPhanTu.Tao('span', null, mo)));
    return DungPhanTu.Tao('section', { lop: 'khoi-the' },
      DungPhanTu.Tao('div', { role: 'tablist', ariaLabel: 'Cách gửi cho AI', lop: 'hang-the' }, nutThe),
      DungPhanTu.Tao('div', { role: 'tabpanel', id: `bang-${this.the}`, ariaLabelledby: `the-${this.the}`, lop: 'bang-the' },
        this.the === 'TuDong' ? this.VeTuDong(cacPhan) : this.VeThuCong(cacPhan, maGoi)));
  }

  /** Một bước đánh số (dùng cho cả hai thẻ): trạng thái Xong / DangLam / Cho. */
  static Buoc(so, tieuDe, trangThai, ...noiDung) {
    return DungPhanTu.Tao('li', { lop: ['buoc-doc', `buoc-${trangThai}`], ariaCurrent: trangThai === 'DangLam' ? 'step' : null },
      DungPhanTu.Tao('span', { lop: 'buoc-so', ariaHidden: 'true' }, trangThai === 'Xong' ? '✓' : String(so)),
      DungPhanTu.Tao('div', { lop: 'buoc-than' }, DungPhanTu.Tao('h3', { lop: 'buoc-tieu-de' }, tieuDe), noiDung));
  }

  /* --- Thẻ Tự động --- */

  VeTuDong(cacPhan) {
    const tuDong = this.dsTroLy.filter((t) => t.cheDo === 'QuaApi' || t.cheDo === 'TrucTiep');
    if (!tuDong.length) return DungPhanTu.Tao('p', null, 'Bản này chưa có AI gửi tự động. Dùng thẻ “Thủ công”.');
    const chon = this.maTuDong && tuDong.some((t) => t.ma === this.maTuDong) ? tuDong.find((t) => t.ma === this.maTuDong) : (tuDong.find((t) => t.dangChonTuDong) || tuDong[0]);
    this.maTuDong = chon.ma;
    const canKhoa = chon.cheDo === 'QuaApi';
    const coKhoa = !canKhoa || chon.coKhoa;
    const nutGui = DungPhanTu.Nut(`Gửi cho ${chon.ten} và nhận kết quả`, () => this.GuiTuDong(chon), {
      lop: 'nut nut-nhan nut-lon', dataCanXacNhan: '1', dataThieuKhoa: coKhoa ? '0' : '1', tatDi: !this.CoTheGui || !coKhoa,
    });
    const soPhan = cacPhan.length ? cacPhan.filter((g) => g.trangThai === 'Cho').length : null;
    return DungPhanTu.Tao('ol', { lop: 'ds-buoc' },
      ManHinhCauNoi.Buoc(1, 'Chọn AI', 'Xong',
        DungPhanTu.Tao('div', { lop: 'luoi-chon-ai', role: 'radiogroup', ariaLabel: 'AI gửi tự động' }, tuDong.map((t) => DungPhanTu.Tao('label', { lop: ['the-ai', t.ma === chon.ma ? 'dang-chon' : null] },
          DungPhanTu.Tao('input', { type: 'radio', name: 'ai-tu-dong', value: t.ma, daChon: t.ma === chon.ma, khiDoi: async () => {
            this.maTuDong = t.ma;
            await this.Goi(this.DichVu('dichVuTroLy').ChonTroLyTuDong({ ma: t.ma }));
            this.VeLai();
          } }),
          DungPhanTu.Tao('strong', null, t.ten),
          DungPhanTu.Tao('span', { lop: 'chu-nho' }, t.cheDo === 'TrucTiep' ? 'Ngay trên claude.ai, không cần khoá' : (t.coKhoa ? `Đã có khoá ${t.khoaRutGon}` : 'Cần khoá API')))))),
      canKhoa ? ManHinhCauNoi.Buoc(2, `Khoá API ${chon.ten}`, coKhoa ? 'Xong' : 'DangLam', this.VeKhoa(chon)) : null,
      ManHinhCauNoi.Buoc(canKhoa ? 3 : 2, 'Gửi và nhận kết quả', coKhoa ? 'DangLam' : 'Cho',
        DungPhanTu.Tao('p', { lop: 'chu-phu' }, `Trang gửi lần lượt ${soPhan ? `${soPhan} phần` : 'từng phần'} cho ${chon.ten}, chờ trả lời rồi tự nhận vào kết quả. Mỗi phần thường mất 1–3 phút; phần pháp lý có tra cứu web lâu hơn.`),
        this.vungChay,
        DungPhanTu.Tao('div', { lop: 'hang-nut' }, nutGui)));
  }

  VeKhoa(t) {
    if (t.coKhoa) {
      return DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Tao('span', { lop: 'chu-phu' }, `Khoá ${t.khoaRutGon}${t.moHinh && t.moHinh !== t.moHinhMacDinh ? ` · mô hình ${t.moHinh}` : ''}`),
        DungPhanTu.Nut('Đổi khoá', async () => { await this.Goi(this.DichVu('dichVuTroLy').DatKhoaApi({ ma: t.ma, khoa: '' })); this.VeLai(); }, { lop: 'nut nut-nho' }));
    }
    const oKhoa = DungPhanTu.Tao('input', { lop: 'o-nhap', id: 'td-khoa', type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'Dán khoá API vào đây' });
    const oMoHinh = DungPhanTu.Tao('input', { lop: 'o-nhap', id: 'td-mo-hinh', type: 'text', placeholder: t.moHinhMacDinh || '' });
    const nho = DungPhanTu.Tao('input', { type: 'checkbox', id: 'td-nho', daChon: true });
    const Luu = async () => {
      if (!oKhoa.value.trim()) { oKhoa.focus(); return; }
      const kq = await this.Goi(this.DichVu('dichVuTroLy').DatKhoaApi({ ma: t.ma, khoa: oKhoa.value, moHinh: oMoHinh.value.trim(), nho: nho.checked }));
      if (kq) { this.giaoDien.thongBao.Hien(`Đã lưu khoá API ${t.ten}.`); this.VeLai(); }
    };
    oKhoa.addEventListener('keydown', (e) => { if (e.key === 'Enter') Luu(); });
    return [
      DungPhanTu.Tao('div', { lop: 'truong' }, DungPhanTu.Tao('label', { htmlFor: 'td-khoa', lop: 'an-di' }, `Khoá API ${t.ten}`), oKhoa),
      DungPhanTu.Tao('label', { lop: 'hop-kiem' }, nho, ' Nhớ khoá trên máy này (không gửi đi đâu ngoài máy chủ AI)'),
      DungPhanTu.Tao('details', { lop: 'nang-cao' }, DungPhanTu.Tao('summary', null, 'Mô hình (nâng cao)'),
        DungPhanTu.Tao('div', { lop: 'truong' }, DungPhanTu.Tao('label', { htmlFor: 'td-mo-hinh' }, 'Tên mô hình – để trống dùng mặc định'), oMoHinh)),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Lưu khoá', Luu, { lop: 'nut nut-chinh' }),
        DungPhanTu.Tao('a', { lop: 'lien-ket', href: t.diaChi, target: '_blank', rel: 'noopener noreferrer' }, `Lấy khoá ${t.ten} ↗`)),
      DungPhanTu.Tao('p', { lop: 'chu-nho chu-phu' }, 'Khoá API khác gói trả tiền hằng tháng (ChatGPT Plus, Claude Pro, Gemini Advanced không kèm khoá). Phí tính theo lượng dùng vào tài khoản API của bạn.'),
    ];
  }

  async GuiTuDong(t) {
    if (!(await this.ChotXacNhan())) return;
    this.dangChay = true;
    this.CapNhatNutGui();
    for (const n of this.goc.querySelectorAll('.the-chon, input[name="ai-tu-dong"]')) n.disabled = true;
    const batDau = Date.now();
    const cacPhan = [];
    const tienDo = DungPhanTu.Tao('div');
    const dongHo = DungPhanTu.Tao('span', { lop: 'chu-phu' }, '0:00');
    const ds = DungPhanTu.Tao('ol', { lop: 'ds-phan-chay' });
    const VeTienDo = (da, tong) => DungPhanTu.Thay(tienDo, ThanhPhanTienDo.Ve(da, tong, 'Phần đã nhận'));
    VeTienDo(0, 1);
    DungPhanTu.Thay(this.vungChay, DungPhanTu.Tao('div', { lop: 'hop hop-chay', role: 'status' },
      DungPhanTu.Tao('div', { lop: 'hang-chay' }, DungPhanTu.Tao('span', { lop: 'vong-quay', ariaHidden: 'true' }), DungPhanTu.Tao('strong', null, `Đang làm việc với ${t.ten}…`), dongHo),
      tienDo, ds,
      DungPhanTu.Nut('Dừng', () => this.DichVu('dichVuTroLy').HuyGuiTuDong({ maTroLy: t.ma }), { lop: 'nut nut-nho' })));
    const demGio = setInterval(() => {
      const s = Math.floor((Date.now() - batDau) / 1000);
      dongHo.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }, 1000);
    const MO_TA = { Gui: 'đang gửi, chờ AI trả lời…', Nhan: 'đã trả lời, đang nhận vào kết quả…', BoSung: 'nhờ AI bổ sung mục còn thiếu…', Xong: '✓ đã nhận' };
    const huyNghe = this.giaoDien.boChua.Lay('bus').DangKyNghe('tien-do-ai', (d) => {
      if (d.giaiDoan === 'Xong') { VeTienDo(d.tong, d.tong); return; }
      cacPhan[d.phan - 1] = d.giaiDoan;
      for (let k = 0; k < d.phan - 1; k += 1) cacPhan[k] = 'Xong';
      VeTienDo(d.phan - 1, d.tong);
      DungPhanTu.Thay(ds, Array.from({ length: d.tong }, (_, k) => {
        const gd = cacPhan[k] || 'Cho';
        return DungPhanTu.Tao('li', { lop: ['phan-chay', `phan-${gd}`] }, `Phần ${k + 1}/${d.tong}: ${gd === 'Cho' ? 'chờ lượt' : MO_TA[gd]}`);
      }));
    });
    const ph = await this.DichVu('dichVuTroLy').GuiTuDong({ ...this.DoiTuong, maTroLy: t.ma, tuyChon: this.tuyChon });
    clearInterval(demGio);
    huyNghe();
    this.dangChay = false;
    if (ph.ok) this.ketQuaGanNhat = ph.duLieu.daDung ? DungPhanTu.Tao('div', { lop: 'hop hop-canh-bao', role: 'status' }, 'Đã dừng. Các phần đã nhận vẫn được giữ; bấm gửi lại để làm tiếp phần còn lại.') : this.VeKetQuaNhap(ph.duLieu);
    else {
      const loi = ph.loi;
      this.ketQuaGanNhat = DungPhanTu.Tao('div', { lop: 'hop hop-loi', role: 'alert' },
        DungPhanTu.Tao('strong', null, loi.thongDiep),
        DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Các phần đã nhận trước đó vẫn được giữ.'),
        DungPhanTu.Tao('div', { lop: 'hang-nut' },
          loi.chiTiet && loi.chiTiet.canKhoa && t.cheDo === 'QuaApi' ? DungPhanTu.Nut('Nhập lại khoá', async () => {
            await this.Goi(this.DichVu('dichVuTroLy').DatKhoaApi({ ma: t.ma, khoa: '' }));
            this.ketQuaGanNhat = null;
            this.VeLai();
          }, { lop: 'nut nut-nho' }) : null,
          DungPhanTu.Nut('Chuyển sang thủ công', () => { this.the = 'ThuCong'; this.ketQuaGanNhat = null; this.VeLai(); }, { lop: 'nut nut-nho' })));
    }
    await this.VeLai();
    const dau = this.goc.querySelector('[role="status"], [role="alert"]');
    if (dau) { dau.setAttribute('tabindex', '-1'); dau.focus(); }
  }

  /* --- Thẻ Thủ công --- */

  VeThuCong(cacPhan, maGoi) {
    if (!maGoi) {
      const nutTao = DungPhanTu.Nut('Tạo gói lệnh', () => this.TaoGoi(), { lop: 'nut nut-nhan', dataCanXacNhan: '1', dataThieuKhoa: '0', tatDi: !this.CoTheGui });
      return DungPhanTu.Tao('ol', { lop: 'ds-buoc' },
        ManHinhCauNoi.Buoc(1, 'Tạo và sao chép gói lệnh', 'DangLam',
          DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Trang soạn sẵn gói lệnh gồm yêu cầu và phần văn bản cần AI xem.'),
          DungPhanTu.Tao('div', { lop: 'hang-nut' }, nutTao)),
        ManHinhCauNoi.Buoc(2, 'Dán vào AI của bạn', 'Cho'),
        ManHinhCauNoi.Buoc(3, 'Dán câu trả lời của AI', 'Cho'));
    }
    const daNhan = cacPhan.filter((g) => g.trangThai === 'DaNhan').length;
    const phanCho = cacPhan.find((g) => g.trangThai === 'Cho');
    const tong = cacPhan.length;
    const nhan = tong > 1 ? ` phần ${phanCho.phan.so}/${tong}` : '';
    const daChep = this.daSaoChep.has(`${maGoi}-${phanCho.phan.so}`);
    const oDan = DungPhanTu.Tao('textarea', { lop: 'o-chu', id: 'cn-dan', placeholder: 'Dán toàn bộ câu trả lời của AI vào đây…' });
    const Nhap = async () => {
      if (!oDan.value.trim()) { oDan.focus(); return; }
      const ph = await this.DichVu('dichVuTroLy').NhapKetQua({ ...this.DoiTuong, vanBanDan: oDan.value });
      this.ketQuaGanNhat = ph.ok ? this.VeKetQuaNhap(ph.duLieu) : this.VeLoiNhap(ph.loi);
      await this.VeLai();
      const dau = this.goc.querySelector('[role="status"], [role="alert"]');
      if (dau) { dau.setAttribute('tabindex', '-1'); dau.focus(); }
    };
    oDan.addEventListener('paste', () => setTimeout(Nhap, 0));
    const cacAI = [...ManHinhCauNoi.CAC_AI_THU_CONG];
    return [
      tong > 1 ? ThanhPhanTienDo.Ve(daNhan, tong, 'Phần đã nhận') : null,
      DungPhanTu.Tao('ol', { lop: 'ds-buoc' },
        ManHinhCauNoi.Buoc(1, `Sao chép gói lệnh${nhan}`, daChep ? 'Xong' : 'DangLam',
          DungPhanTu.Tao('p', { lop: 'chu-phu' }, `${DungPhanTu.So(phanCho.soKyTu)} ký tự · đoạn ${phanCho.dauDoan ?? '–'}–${phanCho.cuoiDoan ?? '–'}`),
          DungPhanTu.Tao('div', { lop: 'hang-nut' }, DungPhanTu.Nut(`Sao chép gói${nhan}`, async () => {
            await this.giaoDien.SaoChep(phanCho.noiDung, `gói lệnh${nhan}`);
            this.daSaoChep.add(`${maGoi}-${phanCho.phan.so}`);
            this.VeLai();
          }, { lop: daChep ? 'nut' : 'nut nut-chinh' }))),
        ManHinhCauNoi.Buoc(2, 'Dán vào AI của bạn và gửi', daChep ? 'DangLam' : 'Cho',
          DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Mở cuộc trò chuyện mới (nên dùng chế độ tạm thời), dán gói và gửi. Đợi AI trả lời xong, kể cả phần tra cứu.'),
          DungPhanTu.Tao('div', { lop: 'hang-nut' }, cacAI.map(([ten, diaChi]) => DungPhanTu.Tao('a', { lop: 'nut nut-nho', href: diaChi, target: '_blank', rel: 'noopener noreferrer' }, `Mở ${ten} ↗`)))),
        ManHinhCauNoi.Buoc(3, 'Dán câu trả lời của AI', daChep ? 'DangLam' : 'Cho',
          DungPhanTu.Tao('label', { htmlFor: 'cn-dan', lop: 'chu-phu' }, 'Dán vào ô dưới – trang tự nhận ngay khi dán.'),
          oDan,
          DungPhanTu.Tao('div', { lop: 'hang-nut' }, DungPhanTu.Nut('Nhận kết quả', Nhap, { lop: 'nut nut-nhan' })))),
    ];
  }

  async TaoGoi() {
    if (!(await this.ChotXacNhan())) return;
    const goi = await this.Goi(this.DichVu('dichVuTroLy').TaoGoiLenh({ ...this.DoiTuong, tuyChon: this.tuyChon }));
    if (goi) await this.VeLai();
  }

  /** Mục AI trả thiếu: sao chép câu nhắc bổ sung, dán câu trả lời bổ sung (L-007). */
  VeBoSung(boSung) {
    const g = boSung[0];
    const oDan = DungPhanTu.Tao('textarea', { lop: 'o-chu', id: 'cn-bo-sung', placeholder: 'Dán câu trả lời bổ sung của AI…' });
    const Nhap = async () => {
      if (!oDan.value.trim()) { oDan.focus(); return; }
      const ph = await this.DichVu('dichVuTroLy').NhapKetQua({ ...this.DoiTuong, vanBanDan: oDan.value });
      this.ketQuaGanNhat = ph.ok ? this.VeKetQuaNhap(ph.duLieu) : this.VeLoiNhap(ph.loi);
      await this.VeLai();
    };
    return DungPhanTu.Tao('details', { lop: 'hop hop-nhat bo-sung' },
      DungPhanTu.Tao('summary', null, `Còn mục AI trả thiếu ở phần ${g.phan.so}/${g.phan.tong} – nhờ AI bổ sung (không bắt buộc)`),
      DungPhanTu.Tao('ol', { lop: 'ds-gach' },
        DungPhanTu.Tao('li', null, 'Sao chép câu nhắc bổ sung, dán vào đúng cuộc trò chuyện cũ với AI.'),
        DungPhanTu.Tao('li', null, 'Dán câu trả lời của AI vào ô dưới.')),
      DungPhanTu.Tao('div', { lop: 'hang-nut' }, DungPhanTu.Nut('Sao chép câu nhắc bổ sung', () => this.giaoDien.SaoChep(g.cauNhacSua, 'câu nhắc bổ sung'), { lop: 'nut nut-nho' })),
      oDan,
      DungPhanTu.Tao('div', { lop: 'hang-nut' }, DungPhanTu.Nut('Nhận phần bổ sung', Nhap, { lop: 'nut nut-nho nut-chinh' })));
  }

  /* ---------- Khối 3: kết thúc và thanh dưới ---------- */

  VeXong(p) {
    if (this.LaSoanThao) {
      return DungPhanTu.Tao('div', { lop: 'hop hop-tot', role: 'status' },
        DungPhanTu.Tao('strong', null, `✓ Đã nhận dự thảo của AI: ${p.duThao.doan.length} đoạn.`),
        DungPhanTu.Tao('details', null, DungPhanTu.Tao('summary', null, 'Xem nhanh dự thảo'),
          DungPhanTu.Tao('p', null, DungPhanTu.Tao('strong', null, p.duThao.tieuDe || '')),
          p.duThao.doan.slice(0, 80).map((d) => DungPhanTu.Tao('p', { lop: d.kieu === 'Doan' ? null : 'chu-dam' }, d.noiDung))),
        DungPhanTu.Tao('div', { lop: 'hang-nut' },
          DungPhanTu.Nut('Tạo tệp dự thảo và rà soát', () => this.TaoDuThao(false), { lop: 'nut nut-nhan' })));
    }
    return DungPhanTu.Tao('div', { lop: 'hop hop-tot', role: 'status' },
      DungPhanTu.Tao('strong', null, '✓ Đã nhận đủ kết quả của AI.'),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        this.LaTongHop
          ? DungPhanTu.Nut('Xem lại bảng số liệu', () => this.giaoDien.DiToi('XemLaiNhan', { phienTongHopId: this.thamSo.phienTongHopId, phienId: this.thamSo.phienId }), { lop: 'nut nut-nhan' })
          : DungPhanTu.Nut('Duyệt kết quả', () => this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId }), { lop: 'nut nut-nhan' })));
  }

  async TaoDuThao(khongDungAI) {
    const kq = await this.Goi(this.DichVu('dichVuSoanThao').TaoDuThao({ phienSoanThaoId: this.thamSo.phienSoanThaoId, khongDungAI }));
    if (kq) this.giaoDien.DiToi('TiepNhan', { phienId: kq.phienId });
  }

  /** Thanh dưới cố định: bên trái đi tiếp mà không cần AI, bên phải các thao tác phụ gom trong một menu. */
  VeThanhDuoi(choAI, maGoi, xongHet) {
    const cacPhu = [];
    if (maGoi && !xongHet) {
      cacPhu.push(DungPhanTu.Nut('Tạo lại gói (huỷ gói đang chờ)', async () => {
        const dongY = await ThanhPhanHopThoai.XacNhan('Tạo lại gói?', 'Câu trả lời của gói cũ sẽ không nhận được nữa.', 'Tạo lại');
        if (!dongY) return;
        await this.Goi(this.DichVu('dichVuTroLy').HuyGoi({ ...this.DoiTuong, maGoi }));
        this.VeLai();
      }, { lop: 'nut nut-nho' }));
    }
    if (!this.LaTongHop && !this.LaSoanThao && choAI.length) {
      cacPhu.push(DungPhanTu.Nut('Không dùng AI nữa: bỏ phần AI, giữ kết quả của máy', async () => {
        const dongY = await ThanhPhanHopThoai.XacNhan('Bỏ phần AI?', 'Các bước đang chờ AI sẽ ghi “Bỏ qua”; kết quả của máy giữ nguyên.', 'Bỏ phần AI');
        if (!dongY) return;
        for (const buoc of choAI) await this.Goi(this.DichVu('dichVuTroLy').BoPhanAI({ phienId: this.thamSo.phienId, buoc }));
        this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId });
      }, { lop: 'nut nut-nho' }));
    }
    let nutTrai = null;
    if (this.LaSoanThao && !xongHet) nutTrai = DungPhanTu.Nut('Không dùng AI: tạo khung theo đề mục của mẫu', () => this.TaoDuThao(true), { lop: 'nut' });
    else if (!this.LaTongHop && !this.LaSoanThao && !xongHet) nutTrai = DungPhanTu.Nut('Xem kết quả đã có', () => this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId }), { lop: 'nut' });
    if (!nutTrai && !cacPhu.length) return null;
    return DungPhanTu.Tao('div', { lop: 'thanh-duoi' },
      nutTrai,
      cacPhu.length ? DungPhanTu.Tao('details', { lop: 'menu-phu' }, DungPhanTu.Tao('summary', { lop: 'nut nut-nho' }, 'Tuỳ chọn khác'),
        DungPhanTu.Tao('div', { lop: 'menu-phu-than' }, cacPhu)) : null);
  }

  VeKetQuaNhap(r) {
    const cau = [];
    if (r.soSuaDoi) cau.push(`${r.soSuaDoi} chỗ sửa`);
    if (r.soDeXuat) cau.push(`${r.soDeXuat} đề xuất`);
    let chinh = r.coBangSoLieu !== undefined
      ? (r.coBangSoLieu ? 'Đã nhận bảng số liệu của AI.' : 'Câu trả lời chưa có bảng số liệu.')
      : `${r.laBoSung ? 'Đã nhận phần bổ sung' : 'Đã nhận'}: ${cau.length ? cau.join(', ') : 'không có mục mới'}${r.soMucChuyenDeXuat ? `; ${r.soMucChuyenDeXuat} chỗ sửa không khớp văn bản đã chuyển thành đề xuất` : ''}.`;
    if (r.coDuThao !== undefined) chinh = r.coDuThao ? `Đã nhận dự thảo của AI (${r.soDoanDuThao} đoạn).` : 'Câu trả lời chưa có dự thảo.';
    return DungPhanTu.Tao('div', { lop: ['hop', r.canhBao.length ? 'hop-canh-bao' : 'hop-tot'], role: 'status' },
      DungPhanTu.Tao('strong', null, `✓ ${chinh}`),
      r.canhBao.length ? DungPhanTu.Tao('ul', { lop: 'ds-gach' }, r.canhBao.slice(0, 8).map((c) => DungPhanTu.Tao('li', null, c))) : null);
  }

  VeLoiNhap(loi) {
    const cacLoi = loi.chiTiet && Array.isArray(loi.chiTiet.cacLoi) ? loi.chiTiet.cacLoi : [];
    const cauNhac = loi.chiTiet && loi.chiTiet.cauNhacSua;
    return DungPhanTu.Tao('div', { lop: 'hop hop-loi', role: 'alert' },
      DungPhanTu.Tao('strong', null, loi.thongDiep),
      cacLoi.length ? DungPhanTu.Tao('details', null, DungPhanTu.Tao('summary', null, `Chi tiết (${cacLoi.length})`),
        DungPhanTu.Tao('ul', { lop: 'ds-gach' }, cacLoi.slice(0, 8).map((c) => DungPhanTu.Tao('li', null, c)))) : null,
      cauNhac ? DungPhanTu.Nut('Sao chép câu nhắc sửa', () => this.giaoDien.SaoChep(cauNhac, 'câu nhắc sửa'), { lop: 'nut nut-nho' }) : null);
  }
}
