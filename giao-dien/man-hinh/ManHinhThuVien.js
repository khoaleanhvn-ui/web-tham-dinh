import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanBang } from '../thanh-phan/ThanhPhanBang.js';
import { ThanhPhanHopThoai } from '../thanh-phan/ThanhPhanHopThoai.js';

/** Thư viện văn bản pháp luật: tra cứu, xem, đánh dấu hiệu lực (chỉ đọc với người dùng thường). */
export class ManHinhThuVien extends ManHinhCoSo {
  get TieuDe() { return 'Thư viện văn bản'; }

  get MucDieuHuong() { return 'ThuVien'; }

  static HIEU_LUC = [['ConHieuLuc', 'Còn hiệu lực'], ['HetMotPhan', 'Hết hiệu lực một phần'], ['HetHieuLuc', 'Hết hiệu lực'], ['ChuaCoHieuLuc', 'Chưa có hiệu lực'], ['ChuaRo', 'Chưa rõ']];

  constructor(giaoDien, thamSo) {
    super(giaoDien, thamSo);
    this.loc = { tuKhoa: '', chiConHieuLuc: false };
  }

  async Ve() {
    const laQuanTri = this.giaoDien.nguoiDung && this.giaoDien.nguoiDung.cheDoQuanTri;
    const ds = await this.Goi(this.DichVu('dichVuThuVien').TraCuu({ tuKhoa: this.loc.tuKhoa, chiConHieuLuc: this.loc.chiConHieuLuc, trang: 1, kichThuoc: 50 }));
    const TenHl = (ma) => (ManHinhThuVien.HIEU_LUC.find(([m]) => m === ma) || [ma, ma])[1];
    const oTim = DungPhanTu.Tao('input', { lop: 'o-nhap', id: 'tv-tim', type: 'search', placeholder: 'Số hiệu, tên văn bản, từ khoá…',
      khiPhim: (e) => { if (e.key === 'Enter') { this.loc.tuKhoa = e.target.value; this.VeLai(); } } });
    oTim.value = this.loc.tuKhoa;
    const oNhap = DungPhanTu.Tao('input', { type: 'file', accept: '.json', lop: 'an-di', khiDoi: async (e) => {
      const tep = e.target.files[0];
      if (!tep) return;
      const kq = await this.Goi(this.DichVu('dichVuThuVien').NhapTepThuVien({ tep }));
      if (kq) { this.giaoDien.thongBao.Hien(`Đã thêm ${kq.soHieu}.`); this.VeLai(); }
    } });
    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Thư viện văn bản pháp luật'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Bước Pháp lý đối chiếu số hiệu văn bản viện dẫn trong dự thảo với thư viện này để báo văn bản hết hiệu lực, bị thay thế. Thư viện rỗng thì mọi kết luận pháp lý mang “Cần xác minh”.')),
      DungPhanTu.Tao('div', { lop: 'bo-loc' },
        DungPhanTu.Tao('div', { lop: 'truong' }, DungPhanTu.Tao('label', { htmlFor: 'tv-tim' }, 'Tìm'), oTim),
        DungPhanTu.HopKiem('Chỉ văn bản còn hiệu lực', this.loc.chiConHieuLuc, (gt) => { this.loc.chiConHieuLuc = gt; this.VeLai(); }, 'tv-con-hl'),
        DungPhanTu.Nut('Tìm', () => { this.loc.tuKhoa = oTim.value; this.VeLai(); }, { lop: 'nut' })),
      laQuanTri ? DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Nạp văn bản từ tệp .docx', () => this.giaoDien.DiToi('NapVanBan'), { lop: 'nut nut-chinh' }),
        DungPhanTu.Nut('Nhập văn bản (.json)', () => oNhap.click(), { lop: 'nut' }), oNhap)
        : DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Chỉ người quản trị thêm, sửa thư viện dùng chung.'),
      ds && ds.muc.length ? ThanhPhanBang.Ve({
        nhan: 'Văn bản trong thư viện', cot: [{ ten: 'Số hiệu' }, { ten: 'Trích yếu' }, { ten: 'Ngày' }, { ten: 'Hiệu lực' }, { ten: '' }],
        hang: ds.muc.map((v) => [v.laKhoTinh ? DungPhanTu.Tao('span', null, v.soHieu, DungPhanTu.Tao('span', { lop: 'nhan' }, ' Thư viện chung')) : v.soHieu, `${v.loai ? `${v.loai} ` : ''}${v.trichYeu || ''}`, v.ngayBanHanh || '',
          laQuanTri ? DungPhanTu.Tao('select', { lop: 'o-chon', ariaLabel: `Hiệu lực của ${v.soHieu}`, khiDoi: async (e) => {
            const kq = await this.Goi(this.DichVu('dichVuThuVien').CapNhatHieuLuc({ vanBanId: v.id, hieuLuc: e.target.value }));
            if (kq) this.giaoDien.thongBao.Hien(`Đã đổi hiệu lực ${v.soHieu}.`);
          } }, ManHinhThuVien.HIEU_LUC.map(([gt, chu]) => DungPhanTu.Tao('option', { value: gt, selected: gt === v.hieuLuc }, chu)))
            : `${TenHl(v.hieuLuc)}${v.vanBanThayThe ? ` – thay bằng ${v.vanBanThayThe}` : ''}`,
          DungPhanTu.Tao('span', { lop: 'hang-nut' },
            DungPhanTu.Nut('Xem', () => this.Xem(v), { lop: 'nut nut-nho', ariaLabel: `Xem ${v.soHieu}` }),
            DungPhanTu.Nut('Xuất', () => this.Goi(this.DichVu('dichVuThuVien').XuatTepThuVien({ vanBanId: v.id })), { lop: 'nut nut-nho', ariaLabel: `Xuất ${v.soHieu}` }),
            laQuanTri && !v.laKhoTinh ? DungPhanTu.Nut('Xoá', async () => {
              if (!(await ThanhPhanHopThoai.XacNhan('Xoá văn bản khỏi thư viện?', `${v.soHieu} sẽ bị xoá khỏi thư viện trên máy này.`, 'Xoá'))) return;
              if (await this.Goi(this.DichVu('dichVuThuVien').XoaVanBan({ vanBanId: v.id }))) this.VeLai();
            }, { lop: 'nut nut-nho', ariaLabel: `Xoá ${v.soHieu}` }) : null)]),
      }) : DungPhanTu.Tao('p', { lop: 'chu-phu' }, this.loc.tuKhoa ? 'Không có văn bản khớp.' : 'Thư viện chưa có văn bản nào.'),
    ];
  }

  async Xem(v) {
    const tong = await this.Goi(this.DichVu('dichVuThuVien').LayDieuKhoan({ vanBanId: v.id }));
    const noiDung = [
      DungPhanTu.Tao('p', null, tong ? tong.trichDan : v.trichYeu),
      DungPhanTu.Tao('p', { lop: 'chu-phu' }, `${v.coQuanBanHanh || ''} ${v.ngayBanHanh ? `· ${v.ngayBanHanh}` : ''} · ${v.soDieu} điều`),
      v.nguonUrl && /^https:\/\//u.test(v.nguonUrl) ? DungPhanTu.Tao('a', { href: v.nguonUrl, target: '_blank', rel: 'noopener noreferrer' }, 'Mở nguồn chính thống ↗') : null,
    ];
    if (v.soDieu) {
      const oDieu = DungPhanTu.Tao('input', { lop: 'o-nhap', id: 'tv-dieu', type: 'number', min: '1', placeholder: 'Số điều' });
      const ra = DungPhanTu.Tao('p', { lop: 'xem-truoc', ariaLive: 'polite' });
      noiDung.push(DungPhanTu.Tao('div', { lop: 'hang-nut' }, DungPhanTu.Tao('label', { htmlFor: 'tv-dieu' }, 'Xem điều'), oDieu,
        DungPhanTu.Nut('Xem', async () => {
          const d = await this.Goi(this.DichVu('dichVuThuVien').LayDieuKhoan({ vanBanId: v.id, dieu: Number(oDieu.value) || 1 }));
          ra.textContent = d ? d.trichDan : 'Không có điều này.';
        }, { lop: 'nut nut-nho' })), ra);
    }
    await ThanhPhanHopThoai.Mo({ tieuDe: v.soHieu, noiDung, rong: true });
  }
}
