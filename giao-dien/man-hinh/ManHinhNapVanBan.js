import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanThaTep } from '../thanh-phan/ThanhPhanThaTep.js';

/** Nạp văn bản pháp luật từ .docx: chọn tệp → điền thông tin → thêm vào thư viện (xuất được .json). */
export class ManHinhNapVanBan extends ManHinhCoSo {
  get TieuDe() { return 'Nạp văn bản pháp luật'; }

  get ChiMayTinh() { return true; }

  constructor(giaoDien, thamSo) {
    super(giaoDien, thamSo);
    this.tep = null;
    this.thongTin = { soHieu: '', loai: '', coQuanBanHanh: '', ngayBanHanh: '', trichYeu: '', hieuLuc: 'ConHieuLuc', nguonUrl: '', vanBanThayThe: '' };
  }

  async Ve() {
    const tt = this.thongTin;
    const khay = new ThanhPhanThaTep({
      tieuDe: this.tep ? `✓ ${this.tep.name}` : 'Chọn văn bản pháp luật (.docx)', moTa: 'Văn bản công khai tải từ nguồn chính thống; máy tách theo Điều.',
      chapNhan: '.docx', nho: true, chuNut: this.tep ? 'Đổi tệp' : 'Chọn tệp',
      khiChon: (ds) => {
        this.tep = ds[0];
        if (!tt.soHieu) {
          const m = /(\p{Nd}+\/\p{Nd}{4}\/[\p{L}\p{N}-]+)/u.exec(ds[0].name.replace(/_/gu, '/'));
          if (m) tt.soHieu = m[1].toUpperCase();
        }
        this.VeLai();
      },
    });
    const Nhap = (nhan, khoa, goiY = '') => DungPhanTu.TruongNhap(nhan, tt[khoa], (gt) => { tt[khoa] = gt; }, `nv-${khoa}`, { goiY });
    return [
      DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Nạp văn bản pháp luật vào thư viện'),
      khay.PhanTu,
      DungPhanTu.Tao('section', { lop: 'hop' },
        DungPhanTu.Tao('div', { lop: 'luoi-truong' },
          Nhap('Số hiệu (bắt buộc)', 'soHieu', 'vd. 30/2020/NĐ-CP'),
          Nhap('Loại văn bản', 'loai', 'vd. Nghị định'),
          Nhap('Cơ quan ban hành', 'coQuanBanHanh', 'vd. Chính phủ'),
          Nhap('Ngày ban hành', 'ngayBanHanh', 'dd/mm/yyyy'),
          DungPhanTu.TruongChon('Hiệu lực', [['ConHieuLuc', 'Còn hiệu lực'], ['HetMotPhan', 'Hết hiệu lực một phần'], ['HetHieuLuc', 'Hết hiệu lực'], ['ChuaCoHieuLuc', 'Chưa có hiệu lực'], ['ChuaRo', 'Chưa rõ']],
            tt.hieuLuc, (gt) => { tt.hieuLuc = gt; }, 'nv-hieu-luc'),
          Nhap('Văn bản thay thế (nếu có)', 'vanBanThayThe'),
          Nhap('Đường dẫn nguồn chính thống (https://…)', 'nguonUrl', 'https://vanban.chinhphu.vn/…')),
        DungPhanTu.TruongNhap('Trích yếu', tt.trichYeu, (gt) => { tt.trichYeu = gt; }, 'nv-trich-yeu', { dai: true })),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Thêm vào thư viện', () => this.Nap(), { lop: 'nut nut-nhan' }),
        DungPhanTu.Nut('Quay lại thư viện', () => this.giaoDien.DiToi('ThuVien'))),
    ];
  }

  async Nap() {
    const tt = { ...this.thongTin };
    for (const k of Object.keys(tt)) if (!tt[k]) delete tt[k];
    if (!tt.soHieu) { this.giaoDien.thongBao.Hien('Cần nhập số hiệu văn bản.', { laLoi: true }); return; }
    const kq = this.tep
      ? await this.Goi(this.DichVu('dichVuThuVien').NapTuTep({ tep: this.tep, thongTin: tt }))
      : await this.Goi(this.DichVu('dichVuThuVien').ThemVanBan({ thongTin: tt }));
    if (kq) {
      this.giaoDien.thongBao.Hien(`Đã thêm ${kq.soHieu} vào thư viện${kq.cacDieu ? ` (${kq.cacDieu.length} điều)` : ''}.`);
      this.giaoDien.DiToi('ThuVien');
    }
  }
}
