import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanBang } from '../thanh-phan/ThanhPhanBang.js';
import { ThanhPhanHopThoai } from '../thanh-phan/ThanhPhanHopThoai.js';
import { ThanhPhanThaTep } from '../thanh-phan/ThanhPhanThaTep.js';

/**
 * Thư viện mẫu (U6): mẫu báo cáo định kỳ, kế hoạch, đề án của đơn vị kèm văn bản ví dụ viết tốt.
 * Bản claude.ai: thư viện dùng chung, chỉ chủ sở hữu thêm, sửa.
 */
export class ManHinhMau extends ManHinhCoSo {
  get TieuDe() { return 'Thư viện mẫu'; }

  get ChiMayTinh() { return true; }

  get MucDieuHuong() { return 'Mau'; }

  static CAC_LOAI = [
    ['BaoCaoTuan', 'Báo cáo tuần'], ['BaoCaoThang', 'Báo cáo tháng'], ['BaoCaoQuy', 'Báo cáo quý'], ['BaoCaoNam', 'Báo cáo năm'],
    ['KeHoach', 'Kế hoạch'], ['DeAn', 'Đề án'], ['Khac', 'Văn bản khác'],
  ];

  static SO_VI_DU_TOI_DA = 3;

  constructor(giaoDien, thamSo) {
    super(giaoDien, thamSo);
    /** null: không sửa; 'moi': thêm mẫu; mã mẫu: đang sửa */
    this.dangSua = thamSo.themMoi ? 'moi' : null;
    this.bieuMau = null;
  }

  get LaQuanTri() {
    return Boolean(this.giaoDien.nguoiDung && this.giaoDien.nguoiDung.vaiTro === 'QuanTri');
  }

  async Ve() {
    const ds = await this.Goi(this.DichVu('dichVuMau').DanhSachMau({ trang: 1, kichThuoc: 100 }));
    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Thư viện mẫu của đơn vị'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Mẫu báo cáo định kỳ, kế hoạch, đề án dùng để soạn văn bản mới. Mẫu không dùng để huấn luyện AI: khi soạn, khung của mẫu và văn bản ví dụ được đưa vào gói lệnh như ví dụ.')),
      this.dangSua ? await this.VeBieuMau() : null,
      !this.dangSua && this.LaQuanTri ? DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Thêm mẫu', () => { this.dangSua = 'moi'; this.bieuMau = null; this.VeLai(); }, { lop: 'nut nut-chinh' })) : null,
      !this.LaQuanTri ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Chỉ người quản trị thêm, sửa thư viện mẫu dùng chung.') : null,
      ds && ds.muc.length ? ThanhPhanBang.Ve({
        nhan: 'Mẫu trong thư viện',
        cot: [{ ten: 'Tên mẫu' }, { ten: 'Loại' }, { ten: 'Chỗ trống', so: true }, { ten: 'Ví dụ', so: true }, { ten: 'Cập nhật' }, { ten: '' }],
        hang: ds.muc.map((m) => [
          DungPhanTu.Tao('span', null, DungPhanTu.Tao('strong', null, m.ten), m.laKhoTinh ? DungPhanTu.Tao('span', { lop: 'nhan' }, ' Thư viện chung') : null,
            m.moTa ? DungPhanTu.Tao('span', { lop: 'muc-phu' }, ` – ${m.moTa}`) : null),
          m.tenLoai, String(m.soChoTrong), String(m.soViDu), ManHinhMau.Ngay(m.ngayCapNhat),
          DungPhanTu.Tao('span', { lop: 'hang-nut' },
            DungPhanTu.Nut('Soạn', () => this.giaoDien.DiToi('SoanThao', { mauId: m.mauId }), { lop: 'nut nut-nho nut-nhan', ariaLabel: `Soạn từ mẫu ${m.ten}` }),
            DungPhanTu.Nut('Tải mẫu', () => this.Goi(this.DichVu('dichVuMau').XuatTepMau({ mauId: m.mauId })), { lop: 'nut nut-nho', ariaLabel: `Tải tệp mẫu ${m.ten}` }),
            this.LaQuanTri ? DungPhanTu.Nut('Sửa', () => { this.dangSua = m.mauId; this.bieuMau = null; this.VeLai(); }, { lop: 'nut nut-nho', ariaLabel: `Sửa mẫu ${m.ten}` }) : null,
            this.LaQuanTri ? DungPhanTu.Nut('Xuất cho kho chung', () => this.Goi(this.DichVu('dichVuMau').XuatTepMau({ mauId: m.mauId, kieu: 'KhoTinh' })), { lop: 'nut nut-nho', ariaLabel: `Xuất mẫu ${m.ten} cho kho chung (.json)` }) : null,
            this.LaQuanTri && !m.laKhoTinh ? DungPhanTu.Nut('Xoá', () => this.Xoa(m), { lop: 'nut nut-nho', ariaLabel: `Xoá mẫu ${m.ten}` }) : null),
        ]),
      }) : DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Thư viện chưa có mẫu nào. Thêm mẫu báo cáo, kế hoạch của đơn vị (tệp .docx) để soạn văn bản mới theo mẫu.'),
    ];
  }

  static Ngay(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  async VeBieuMau() {
    const laMoi = this.dangSua === 'moi';
    if (!this.bieuMau) {
      if (laMoi) this.bieuMau = { ten: '', loai: 'BaoCaoThang', moTa: '', quyUoc: '', tepMau: null, viDu: null, viDuCu: [] };
      else {
        const m = await this.Goi(this.DichVu('dichVuMau').LayMau({ mauId: this.dangSua }));
        if (!m) { this.dangSua = null; return null; }
        this.bieuMau = { ten: m.ten, loai: m.loai, moTa: m.moTa, quyUoc: m.quyUoc, tepMau: null, viDu: null, viDuCu: m.viDu.map((v) => v.tenTep), tenTepMau: m.tepMau.tenTep };
      }
    }
    const bm = this.bieuMau;
    const khayMau = new ThanhPhanThaTep({
      tieuDe: laMoi ? 'Tệp mẫu (.docx)' : `Tệp mẫu: ${bm.tenTepMau}`, moTa: 'Mẫu của đơn vị; báo cáo định kỳ để sẵn chỗ trống “…” ở chỗ cần điền số.',
      chapNhan: '.docx', nho: true, chuNut: bm.tepMau || !laMoi ? 'Đổi tệp' : 'Chọn tệp', khiChon: (ds) => { bm.tepMau = ds[0]; this.VeLai(); },
    });
    if (bm.tepMau) khayMau.PhanTu.append(DungPhanTu.Tao('p', null, `✓ ${bm.tepMau.name}`));
    const khayViDu = new ThanhPhanThaTep({
      tieuDe: 'Văn bản ví dụ (tuỳ chọn)', moTa: `Tối đa ${ManHinhMau.SO_VI_DU_TOI_DA} văn bản .docx đơn vị đánh giá viết tốt; AI chỉ học bố cục, văn phong.`,
      chapNhan: '.docx', nhieuTep: true, nho: true, chuNut: 'Chọn tệp',
      khiChon: (ds) => {
        if (ds.length > ManHinhMau.SO_VI_DU_TOI_DA) { khayViDu.BaoLoi(`Chỉ nhận ${ManHinhMau.SO_VI_DU_TOI_DA} văn bản ví dụ.`); return; }
        bm.viDu = ds;
        this.VeLai();
      },
    });
    const dsViDu = bm.viDu ? bm.viDu.map((t) => t.name) : bm.viDuCu;
    if (dsViDu.length) khayViDu.PhanTu.append(DungPhanTu.Tao('ul', { lop: 'ds-tep' }, dsViDu.map((t) => DungPhanTu.Tao('li', null, `✓ ${t}`))));
    return DungPhanTu.Tao('section', { lop: 'hop', ariaLabel: laMoi ? 'Thêm mẫu' : 'Sửa mẫu' },
      DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, laMoi ? 'Thêm mẫu mới' : 'Sửa mẫu'),
      DungPhanTu.Tao('div', { lop: 'luoi-hai' },
        DungPhanTu.TruongNhap('Tên mẫu', bm.ten, (gt) => { bm.ten = gt; }, 'mau-ten', { goiY: 'vd. Báo cáo tháng công tác văn hoá – xã hội' }),
        DungPhanTu.TruongChon('Loại', ManHinhMau.CAC_LOAI, bm.loai, (gt) => { bm.loai = gt; }, 'mau-loai')),
      DungPhanTu.TruongNhap('Mô tả ngắn', bm.moTa, (gt) => { bm.moTa = gt; }, 'mau-mo-ta'),
      DungPhanTu.TruongNhap('Quy ước của đơn vị khi soạn (tuỳ chọn)', bm.quyUoc, (gt) => { bm.quyUoc = gt; }, 'mau-quy-uoc',
        { dai: true, goiY: 'vd. Số liệu làm tròn 2 chữ số thập phân; mục III luôn có phần kiến nghị.' }),
      DungPhanTu.Tao('div', { lop: 'hang-chinh' }, khayMau.PhanTu, khayViDu.PhanTu),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut(laMoi ? 'Lưu mẫu' : 'Lưu thay đổi', () => this.Luu(), { lop: 'nut nut-nhan' }),
        DungPhanTu.Nut('Huỷ', () => { this.dangSua = null; this.bieuMau = null; this.VeLai(); }, { lop: 'nut' })));
  }

  async Luu() {
    const bm = this.bieuMau;
    if (!bm.ten.trim()) { this.giaoDien.thongBao.Hien('Cần đặt tên cho mẫu.', { laLoi: true }); return; }
    if (this.dangSua === 'moi' && !bm.tepMau) { this.giaoDien.thongBao.Hien('Cần chọn tệp mẫu .docx.', { laLoi: true }); return; }
    const chung = { ten: bm.ten, loai: bm.loai, moTa: bm.moTa, quyUoc: bm.quyUoc };
    if (bm.tepMau) chung.tepMau = bm.tepMau;
    if (bm.viDu) chung.viDu = bm.viDu;
    const kq = this.dangSua === 'moi'
      ? await this.Goi(this.DichVu('dichVuMau').ThemMau({ ...chung, viDu: bm.viDu || [] }))
      : await this.Goi(this.DichVu('dichVuMau').CapNhatMau({ mauId: this.dangSua, ...chung }));
    if (!kq) return;
    this.giaoDien.thongBao.Hien(`Đã lưu mẫu “${kq.ten}”${kq.soChoTrong ? ` – ${kq.soChoTrong} chỗ trống để điền số` : ''}.`);
    this.dangSua = null;
    this.bieuMau = null;
    this.VeLai();
  }

  async Xoa(m) {
    if (!(await ThanhPhanHopThoai.XacNhan('Xoá mẫu?', `Mẫu “${m.ten}” sẽ bị xoá khỏi thư viện mẫu.`, 'Xoá'))) return;
    if (await this.Goi(this.DichVu('dichVuMau').XoaMau({ mauId: m.mauId }))) this.VeLai();
  }
}
