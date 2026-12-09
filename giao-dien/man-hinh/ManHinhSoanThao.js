import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanThaTep } from '../thanh-phan/ThanhPhanThaTep.js';

/**
 * Soạn từ mẫu (U7, U8). Báo cáo định kỳ: mẫu + báo cáo nguồn → xem lại nhãn → điền số → rà soát.
 * Kế hoạch, đề án, văn bản khác: chủ đề → AI soạn qua cầu nối (hoặc khung không dùng AI) → rà soát.
 */
export class ManHinhSoanThao extends ManHinhCoSo {
  get TieuDe() { return 'Soạn từ mẫu'; }

  get ChiMayTinh() { return true; }

  static GIOI_HAN_NGUON = 20;

  constructor(giaoDien, thamSo) {
    super(giaoDien, thamSo);
    this.mauId = thamSo.mauId || null;
    this.ky = '';
    this.tepMoc = null;
    this.cacNguon = [];
    this.chuDe = '';
    this.yeuCauBoSung = '';
  }

  async Ve() {
    const ds = await this.Goi(this.DichVu('dichVuMau').DanhSachMau({ trang: 1, kichThuoc: 100 }));
    const cacMau = ds ? ds.muc : [];
    const dau = DungPhanTu.Tao('div', { lop: 'truong' },
      DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Soạn văn bản từ mẫu của đơn vị'),
      DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Dự thảo soạn ra luôn được mở sang rà soát (làm sạch, số liệu, thể thức, pháp lý) trước khi tải về.'));
    if (!cacMau.length) {
      return [dau, DungPhanTu.Tao('div', { lop: 'hop hop-nhat' },
        DungPhanTu.Tao('p', null, 'Thư viện mẫu chưa có mẫu nào. Thêm mẫu báo cáo, kế hoạch của đơn vị (tệp .docx) trước.'),
        DungPhanTu.Nut('Thêm mẫu', () => this.giaoDien.DiToi('Mau', { themMoi: true }), { lop: 'nut nut-chinh' }))];
    }
    if (!this.mauId || !cacMau.some((m) => m.mauId === this.mauId)) this.mauId = cacMau[0].mauId;
    const mau = cacMau.find((m) => m.mauId === this.mauId);
    const chiTiet = await this.Goi(this.DichVu('dichVuMau').LayMau({ mauId: this.mauId }));
    return [
      dau,
      DungPhanTu.Tao('div', { lop: 'bo-loc' },
        DungPhanTu.TruongChon('Mẫu', cacMau.map((m) => [m.mauId, `${m.ten} (${m.tenLoai})`]), this.mauId, (gt) => { this.mauId = gt; this.VeLai(); }, 'st-mau'),
        DungPhanTu.Nut('Thư viện mẫu', () => this.giaoDien.DiToi('Mau'), { lop: 'nut nut-nho' })),
      chiTiet ? DungPhanTu.Tao('details', { lop: 'hop' },
        DungPhanTu.Tao('summary', null, `Khung của mẫu (${chiTiet.khung.length} dòng)${chiTiet.viDu.length ? ` · ${chiTiet.viDu.length} văn bản ví dụ` : ''}`),
        DungPhanTu.Tao('ol', { lop: 'ds-gach' }, chiTiet.khung.slice(0, 60).map((d) => DungPhanTu.Tao('li', null, d)))) : null,
      mau.laBaoCaoDinhKy ? this.VeBaoCaoDinhKy(mau) : this.VeDanY(mau),
    ];
  }

  VeBaoCaoDinhKy(mau) {
    const khayMoc = new ThanhPhanThaTep({
      tieuDe: 'Báo cáo kỳ trước (mốc lũy kế)', moTa: 'Báo cáo đã ban hành của kỳ trước – để kiểm chéo lũy kế.', chapNhan: '.docx,.xlsx', nho: true,
      chuNut: this.tepMoc ? 'Đổi tệp' : 'Chọn tệp', khiChon: (ds) => { this.tepMoc = ds[0]; this.VeLai(); },
    });
    if (this.tepMoc) khayMoc.PhanTu.append(DungPhanTu.Tao('p', null, `✓ ${this.tepMoc.name}`), DungPhanTu.Nut('Bỏ tệp', () => { this.tepMoc = null; this.VeLai(); }, { lop: 'nut nut-nho' }));
    const khayNguon = new ThanhPhanThaTep({
      tieuDe: 'Báo cáo nguồn của kỳ này', moTa: `Báo cáo tuần, tháng, báo cáo của các bộ phận (.docx/.xlsx), tối đa ${ManHinhSoanThao.GIOI_HAN_NGUON}.`,
      chapNhan: '.docx,.xlsx', nhieuTep: true, nho: true, chuNut: 'Thêm tệp',
      khiChon: (ds) => {
        const ten = new Set(this.cacNguon.map((t) => t.name));
        this.cacNguon.push(...ds.filter((t) => !ten.has(t.name)));
        this.cacNguon.sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
        this.cacNguon.length = Math.min(this.cacNguon.length, ManHinhSoanThao.GIOI_HAN_NGUON);
        this.VeLai();
      },
    });
    if (this.cacNguon.length) {
      khayNguon.PhanTu.append(DungPhanTu.Tao('ol', { lop: 'ds-tep', ariaLabel: 'Báo cáo nguồn' }, this.cacNguon.map((t, k) => DungPhanTu.Tao('li', null,
        DungPhanTu.Tao('span', null, `${k + 1}. ${t.name}`),
        DungPhanTu.Nut('Bỏ', () => { this.cacNguon.splice(k, 1); this.VeLai(); }, { lop: 'nut nut-nho', ariaLabel: `Bỏ ${t.name}` })))));
    }
    return DungPhanTu.Tao('section', { lop: 'hop', ariaLabel: 'Soạn báo cáo định kỳ' },
      DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, `Soạn ${mau.tenLoai.toLowerCase()} từ báo cáo nguồn`),
      DungPhanTu.Tao('p', { lop: 'chu-phu' }, mau.coChiTieuLanTruoc
        ? 'Danh sách chỉ tiêu của kỳ trước được dùng lại; bạn chỉ cần gán số của kỳ này.'
        : 'Lần đầu dùng mẫu này: ở bước sau bạn (hoặc AI) gán số vào chỉ tiêu và chỗ trống của mẫu; các kỳ sau dùng lại danh sách chỉ tiêu.'),
      DungPhanTu.TruongNhap('Kỳ báo cáo', this.ky, (gt) => { this.ky = gt; }, 'st-ky', { goiY: 'vd. Tháng 11/2026' }),
      DungPhanTu.Tao('div', { lop: 'hang-chinh' }, khayMoc.PhanTu, khayNguon.PhanTu),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Trích số liệu', () => this.TrichSoLieu(), { lop: 'nut nut-nhan', tatDi: !this.cacNguon.length })));
  }

  async TrichSoLieu() {
    const kq = await this.Goi(this.DichVu('dichVuSoanThao').SoanBaoCaoDinhKy({
      mauId: this.mauId, ky: this.ky.trim(), tepNguon: this.cacNguon, tepMoc: this.tepMoc || undefined,
    }));
    if (kq) this.giaoDien.DiToi('XemLaiNhan', { phienTongHopId: kq.phienTongHopId });
  }

  VeDanY(mau) {
    return DungPhanTu.Tao('section', { lop: 'hop', ariaLabel: 'Soạn dàn ý, dự thảo' },
      DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, `Soạn ${mau.tenLoai.toLowerCase()} theo mẫu`),
      DungPhanTu.TruongNhap('Chủ đề cần soạn', this.chuDe, (gt) => { this.chuDe = gt; }, 'st-chu-de', { goiY: 'vd. Tổ chức Ngày hội đọc sách năm 2027' }),
      DungPhanTu.TruongNhap('Yêu cầu bổ sung (tuỳ chọn)', this.yeuCauBoSung, (gt) => { this.yeuCauBoSung = gt; }, 'st-yeu-cau',
        { dai: true, goiY: 'Thời gian, địa điểm, đơn vị chủ trì, kinh phí… – thông tin nào không có, dự thảo sẽ ghi “[cần bổ sung]”.' }),
      DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'AI của bạn soạn theo khung mẫu và văn bản ví dụ (qua sao chép – dán). Không dùng AI: trang tạo khung theo đề mục của mẫu để bạn tự viết.'),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Soạn bằng AI', () => this.SoanDanY(false), { lop: 'nut nut-nhan' }),
        DungPhanTu.Nut('Tạo khung, không dùng AI', () => this.SoanDanY(true), { lop: 'nut' })));
  }

  async SoanDanY(khongDungAI) {
    if (!this.chuDe.trim()) { this.giaoDien.thongBao.Hien('Cần nhập chủ đề cần soạn.', { laLoi: true }); return; }
    const st = await this.Goi(this.DichVu('dichVuSoanThao').SoanDanY({ mauId: this.mauId, chuDe: this.chuDe.trim(), yeuCauBoSung: this.yeuCauBoSung.trim() }));
    if (!st) return;
    if (!khongDungAI) { this.giaoDien.DiToi('CauNoi', { phienSoanThaoId: st.phienSoanThaoId }); return; }
    const kq = await this.Goi(this.DichVu('dichVuSoanThao').TaoDuThao({ phienSoanThaoId: st.phienSoanThaoId, khongDungAI: true }));
    if (kq) this.giaoDien.DiToi('TiepNhan', { phienId: kq.phienId });
  }
}
