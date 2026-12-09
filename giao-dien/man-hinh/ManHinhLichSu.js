import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanBang } from '../thanh-phan/ThanhPhanBang.js';
import { ThanhPhanHopThoai } from '../thanh-phan/ThanhPhanHopThoai.js';

/** Danh sách phiên: mở lại, xuất, xoá, nhập phiên. Phiên tự dọn sau 90 ngày không dùng. */
export class ManHinhLichSu extends ManHinhCoSo {
  get TieuDe() { return 'Lịch sử rà soát'; }

  async Ve() {
    const ds = await this.Goi(this.DichVu('dichVuRaSoat').DanhSachPhien({ trang: 1, kichThuoc: 50 }));
    const oNhap = DungPhanTu.Tao('input', { type: 'file', accept: '.json', lop: 'an-di', khiDoi: async (e) => {
      const tep = e.target.files[0];
      if (!tep) return;
      const kq = await this.Goi(this.DichVu('dichVuRaSoat').NhapPhien({ tep }));
      if (kq) { this.giaoDien.thongBao.Hien(`Đã nhập phiên ${kq.tenTep}.`); this.VeLai(); }
    } });
    const Ngay = (iso) => (iso ? new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '');
    const Buoc = (tt) => Object.values(tt).filter((v) => v === 'DaXong').length;
    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Lịch sử rà soát'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Phiên không dùng quá 90 ngày được tự xoá. Xuất phiên để lưu lâu hơn hoặc chuyển sang máy khác.')),
      DungPhanTu.Tao('div', { lop: 'hang-nut' }, DungPhanTu.Nut('Nhập phiên từ tệp', () => oNhap.click(), { lop: 'nut' }), oNhap),
      ds && ds.muc.length ? ThanhPhanBang.Ve({
        nhan: 'Các phiên rà soát', cot: [{ ten: 'Tệp' }, { ten: 'Loại' }, { ten: 'Chế độ' }, { ten: 'Bước xong' }, { ten: 'Cập nhật' }, { ten: '' }],
        hang: ds.muc.map((p) => [p.tenTep, p.loaiVanBan || '–', p.cheDo === 'DayDu' ? 'Đầy đủ' : 'Rà nhanh', `${Buoc(p.trangThaiBuoc)}/7`, Ngay(p.ngayCapNhat),
          DungPhanTu.Tao('span', { lop: 'hang-nut' },
            DungPhanTu.Nut('Mở', () => this.giaoDien.DiToi('KetQua', { phienId: p.phienId }), { lop: 'nut nut-nho nut-chinh', ariaLabel: `Mở ${p.tenTep}` }),
            DungPhanTu.Nut('Xuất', () => this.Goi(this.DichVu('dichVuRaSoat').XuatPhien({ phienId: p.phienId })), { lop: 'nut nut-nho', ariaLabel: `Xuất ${p.tenTep}` }),
            DungPhanTu.Nut('Xoá', async () => {
              if (!(await ThanhPhanHopThoai.XacNhan('Xoá phiên?', `Phiên ${p.tenTep} và bản gốc lưu kèm sẽ bị xoá, không khôi phục được.`, 'Xoá'))) return;
              if (await this.Goi(this.DichVu('dichVuRaSoat').XoaPhien({ phienId: p.phienId }))) this.VeLai();
            }, { lop: 'nut nut-nho', ariaLabel: `Xoá ${p.tenTep}` }))]),
      }) : DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Chưa có phiên nào.'),
    ];
  }
}
