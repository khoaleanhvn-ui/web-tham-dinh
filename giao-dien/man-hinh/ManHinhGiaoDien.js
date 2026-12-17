import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { DichVuCauHinh } from '../../dich-vu/DichVuCauHinh.js';

/**
 * Tuỳ chỉnh giao diện (QĐ-46): chữ hiển thị, màu, phông, cỡ chữ, căn lề tiêu đề, hình nền.
 * Mọi thay đổi xem trước ngay trên toàn trang; rời màn mà chưa lưu thì trả lại giao diện cũ.
 * Chữ gán bằng `textContent`; màu chỉ nhận mã hex; phông chỉ trong danh sách đóng gói.
 */
export class ManHinhGiaoDien extends ManHinhCoSo {
  /** Bảng màu gợi ý – đều đạt tương phản ≥ 4,5:1 (kiểm trong kiem-thu/don-vi/kho-giao-dien.test.js). */
  static BANG_MAU = [
    ['Đỏ son – xanh mực', { nhan: '#b3122b', dauTrang: '#1f2a44', nen: '#f6f2e9', chu: '#1b1f1d' }],
    ['Xanh công vụ', { nhan: '#0b5cad', dauTrang: '#0d2b4e', nen: '#f2f5f9', chu: '#17202a' }],
    ['Lục bảo', { nhan: '#0f6b4f', dauTrang: '#123b32', nen: '#f1f5f1', chu: '#18211d' }],
    ['Nâu trầm', { nhan: '#8a3b12', dauTrang: '#2b2b2b', nen: '#f5f3ef', chu: '#1c1c1c' }],
    ['Tím than', { nhan: '#6b2c91', dauTrang: '#2a1f3d', nen: '#f6f3f8', chu: '#1d1a22' }],
  ];

  static CAC_MAU = [
    ['nhan', 'Màu nhấn (nút chính, điểm nhấn)'],
    ['dauTrang', 'Màu dải đầu trang'],
    ['nen', 'Màu nền trang'],
    ['chu', 'Màu chữ'],
  ];

  static CAC_PHONG = [['BeVietnamPro', 'Be Vietnam Pro (mặc định)'], ['Tinos', 'Tinos (kiểu Times New Roman)'], ['HeThong', 'Phông hệ thống (Segoe UI…)']];

  get TieuDe() { return 'Tuỳ chỉnh giao diện'; }

  get ChiMayTinh() { return true; }

  get LaQuanTri() { return Boolean(this.giaoDien.nguoiDung && this.giaoDien.nguoiDung.cheDoQuanTri); }

  get LaClaudeAi() { return this.giaoDien.MoiTruong === 'ClaudeAi'; }

  /** Áp bản nháp lên toàn trang và cập nhật bảng tương phản. */
  XemTruoc() {
    this.giaoDien.ApGiaoDien(structuredClone(this.banNhap));
    this.VeTuongPhan();
  }

  VeTuongPhan() {
    if (!this.dsTuongPhan) return;
    const cacCap = DichVuCauHinh.KiemTuongPhan(this.banNhap.mau);
    DungPhanTu.Thay(this.dsTuongPhan, cacCap.map((c) => DungPhanTu.Tao('li', { lop: c.dat ? 'tp-dat' : 'tp-khong' },
      `${c.dat ? '✓' : '✕'} ${c.ten}: ${String(c.tyLe).replace('.', ',')}:1${c.dat ? '' : ' – chưa đạt 4,5:1'}`)));
  }

  /** Ô chọn màu: bảng màu + mã hex, hai ô đồng bộ nhau. */
  OMau(khoa, nhan) {
    const id = `gd-mau-${khoa}`;
    const oHex = DungPhanTu.Tao('input', { lop: 'o-nhap', id, maxlength: '7', spellcheck: 'false', ariaLabel: `${nhan} – mã hex` });
    const oBang = DungPhanTu.Tao('input', { type: 'color', ariaLabel: `${nhan} – bảng màu` });
    oHex.value = this.banNhap.mau[khoa];
    oBang.value = this.banNhap.mau[khoa];
    oBang.addEventListener('input', () => { oHex.value = oBang.value; this.banNhap.mau[khoa] = oBang.value; this.XemTruoc(); });
    oHex.addEventListener('input', () => {
      const gt = oHex.value.trim();
      if (/^#[0-9a-fA-F]{6}$/u.test(gt)) { oBang.value = gt.toLowerCase(); this.banNhap.mau[khoa] = gt.toLowerCase(); this.XemTruoc(); }
    });
    return DungPhanTu.Tao('div', { lop: 'truong' }, DungPhanTu.Tao('label', { htmlFor: id }, nhan), DungPhanTu.Tao('div', { lop: 'o-mau' }, oBang, oHex));
  }

  async Ve() {
    const dl = await this.Goi(this.DichVu('dichVuCauHinh').LayGiaoDien({}));
    if (!dl) return DungPhanTu.Tao('p', null, 'Chưa đọc được giao diện.');
    if (!this.banNhap) {
      this.banGoc = structuredClone(dl.apDung);
      this.banNhap = structuredClone(dl.apDung);
    }
    const laQuanTri = this.LaQuanTri;
    const bn = this.banNhap;
    this.dsTuongPhan = DungPhanTu.Tao('ul', { lop: 'ds-tuong-phan', ariaLive: 'polite' });
    this.VeTuongPhan();

    const cacGoiY = ManHinhGiaoDien.BANG_MAU.map(([ten, mau]) => {
      const cham = DungPhanTu.Tao('span', { lop: 'hang-nut', ariaHidden: 'true' },
        [mau.dauTrang, mau.nhan, mau.nen].map((m) => {
          const c = DungPhanTu.Tao('span', { lop: 'cham-mau' });
          c.style.backgroundColor = m;
          return c;
        }));
      return DungPhanTu.Tao('button', { type: 'button', lop: 'nut nut-nho mau-goi-y', khiBam: () => { bn.mau = { ...mau }; this.XemTruoc(); this.VeLai(); } }, cham, ten);
    });

    const scope = this.LaClaudeAi
      ? 'Bản claude.ai: lưu xong áp ngay cho mọi người mở trang này.'
      : 'Bản độc lập: lưu xong áp trên máy này. Để áp cho mọi người, bấm "Xuất cho kho chung", đặt tệp tuy-chinh.json vào kho-tinh/giao-dien/ rồi phát hành lại.';

    const ONhapChu = (c) => {
      const id = `gd-chu-${c.khoa}`;
      const o = DungPhanTu.Tao('input', { lop: 'o-nhap', id, maxlength: '300', placeholder: c.macDinh });
      o.value = bn.chu[c.khoa] || '';
      o.addEventListener('input', () => {
        const gt = o.value.trim();
        if (gt) bn.chu[c.khoa] = gt; else delete bn.chu[c.khoa];
        this.XemTruoc();
      });
      return DungPhanTu.Tao('div', { lop: 'truong' }, DungPhanTu.Tao('label', { htmlFor: id }, c.moTa), o);
    };

    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Tuỳ chỉnh giao diện'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, `Đổi tên phần mềm, chữ trên nút, màu sắc, phông và cỡ chữ. Thay đổi hiện ngay trên trang để bạn xem trước. ${scope}`),
        DungPhanTu.Tao('div', { lop: 'hang-nut' }, DungPhanTu.Nut('Về Cấu hình đơn vị', () => this.giaoDien.DiToi('CauHinh'), { lop: 'nut nut-nho', bieuTuong: 'CauHinh' }))),
      laQuanTri ? null : DungPhanTu.Tao('p', { lop: 'hop hop-canh-bao', role: 'note' }, 'Chỉ người quản trị sửa được giao diện dùng chung.'),
      DungPhanTu.Tao('fieldset', { lop: 'hop', tatDi: !laQuanTri },
        DungPhanTu.Tao('legend', { lop: 'tieu-de-nho' }, 'Màu sắc'),
        DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Bảng màu gợi ý:'),
        DungPhanTu.Tao('div', { lop: 'bang-mau-goi-y' }, cacGoiY),
        DungPhanTu.Tao('div', { lop: 'luoi-mau' }, ManHinhGiaoDien.CAC_MAU.map(([khoa, nhan]) => this.OMau(khoa, nhan))),
        DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Độ tương phản (chữ cần từ 4,5:1 để dễ đọc; chưa đạt thì không lưu được):'),
        this.dsTuongPhan),
      DungPhanTu.Tao('fieldset', { lop: 'hop', tatDi: !laQuanTri },
        DungPhanTu.Tao('legend', { lop: 'tieu-de-nho' }, 'Phông, cỡ chữ, bố cục'),
        DungPhanTu.Tao('div', { lop: 'luoi-truong' },
          DungPhanTu.TruongChon('Phông chữ nội dung', ManHinhGiaoDien.CAC_PHONG, bn.phongChu, (gt) => { bn.phongChu = gt; this.XemTruoc(); }, 'gd-phong-chu'),
          DungPhanTu.TruongChon('Phông chữ tiêu đề', ManHinhGiaoDien.CAC_PHONG, bn.phongTieuDe, (gt) => { bn.phongTieuDe = gt; this.XemTruoc(); }, 'gd-phong-tieu-de'),
          DungPhanTu.TruongChon('Cỡ chữ nội dung', [14, 15, 16, 17, 18, 19, 20].map((n) => [String(n), `${n} px${n === 16 ? ' (mặc định)' : ''}`]), String(bn.coChu),
            (gt) => { bn.coChu = Number.parseInt(gt, 10); this.XemTruoc(); }, 'gd-co-chu'),
          DungPhanTu.TruongChon('Căn lề tiêu đề trang chủ', [['trai', 'Căn trái'], ['giua', 'Căn giữa']], bn.canLeTieuDe, (gt) => { bn.canLeTieuDe = gt; this.XemTruoc(); }, 'gd-can-le')),
        DungPhanTu.HopKiem('Hiện hình nền (hoa văn chấm, vầng màu)', bn.hinhNen, (gt) => { bn.hinhNen = gt; this.XemTruoc(); }, 'gd-hinh-nen')),
      DungPhanTu.Tao('fieldset', { lop: 'hop', tatDi: !laQuanTri },
        DungPhanTu.Tao('legend', { lop: 'tieu-de-nho' }, 'Chữ hiển thị'),
        DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Để trống ô nào thì dùng chữ mặc định (hiện mờ trong ô).'),
        dl.danhMuc.map((nhom, k) => DungPhanTu.Tao('details', { lop: 'nhom-chu', open: k === 0 },
          DungPhanTu.Tao('summary', null, nhom.ten),
          DungPhanTu.Tao('div', { lop: 'luoi-truong' }, nhom.cacChu.map(ONhapChu))))),
      DungPhanTu.Tao('div', { lop: 'hang-nut thanh-luu' },
        laQuanTri ? DungPhanTu.Nut('Lưu giao diện', () => this.Luu(), { lop: 'nut nut-nhan', bieuTuong: 'Luu' }) : null,
        laQuanTri ? DungPhanTu.Nut('Huỷ thay đổi', () => this.HuyThayDoi(), { lop: 'nut', bieuTuong: 'LamLai' }) : null,
        laQuanTri ? DungPhanTu.Nut('Về mặc định', () => this.VeMacDinh(), { lop: 'nut', bieuTuong: 'Xoa' }) : null,
        laQuanTri && !this.LaClaudeAi ? DungPhanTu.Nut('Xuất cho kho chung', () => this.Goi(this.DichVu('dichVuCauHinh').XuatGiaoDien({})), { lop: 'nut', bieuTuong: 'TaiXuong' }) : null),
    ];
  }

  async Luu() {
    const apDung = await this.Goi(this.DichVu('dichVuCauHinh').LuuGiaoDien({ giaoDien: this.banNhap }));
    if (!apDung) return;
    this.banGoc = structuredClone(apDung);
    this.banNhap = structuredClone(apDung);
    this.giaoDien.ApGiaoDien(apDung);
    this.giaoDien.thongBao.Hien('Đã lưu giao diện.');
    this.VeLai();
  }

  HuyThayDoi() {
    this.banNhap = structuredClone(this.banGoc);
    this.XemTruoc();
    this.VeLai();
  }

  async VeMacDinh() {
    const apDung = await this.Goi(this.DichVu('dichVuCauHinh').DatLaiGiaoDien({}));
    if (!apDung) return;
    this.banGoc = structuredClone(apDung);
    this.banNhap = structuredClone(apDung);
    this.giaoDien.ApGiaoDien(apDung);
    this.giaoDien.thongBao.Hien(this.LaClaudeAi ? 'Đã đưa giao diện về mặc định.' : 'Đã bỏ tuỳ chỉnh trên máy này (về kho chung hoặc mặc định).');
    this.VeLai();
  }

  /** Rời màn khi chưa lưu: trả lại giao diện đã lưu. */
  Dong() {
    super.Dong();
    if (this.banGoc) this.giaoDien.ApGiaoDien(this.banGoc);
  }
}
