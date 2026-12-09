import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanDaiBuoc } from '../thanh-phan/ThanhPhanDaiBuoc.js';

/** Chạy lần lượt phần máy của các bước, hiện dải bước và sổ ghi phát hiện (aria-live). */
export class ManHinhDangXuLy extends ManHinhCoSo {
  get TieuDe() { return 'Đang xử lý'; }

  async Ve() {
    this.vungDai = DungPhanTu.Tao('div');
    this.soGhi = DungPhanTu.Tao('ol', { lop: 'so-ghi', ariaLive: 'polite', ariaLabel: 'Sổ ghi phát hiện' });
    this.vungNut = DungPhanTu.Tao('div', { lop: 'hang-nut' });
    setTimeout(() => this.Chay(), 0);
    return [
      DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Đang xử lý dự thảo'),
      this.vungDai,
      DungPhanTu.Tao('section', { lop: 'hop hop-nhat' }, DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Sổ ghi'), this.soGhi),
      this.vungNut,
    ];
  }

  Ghi(chu) {
    this.soGhi.append(DungPhanTu.Tao('li', null, chu));
  }

  async VeDai() {
    const kq = await this.Goi(this.DichVu('dichVuRaSoat').LayKetQua({ phienId: this.thamSo.phienId }));
    if (kq) DungPhanTu.Thay(this.vungDai, ThanhPhanDaiBuoc.Ve(kq.trangThaiBuoc));
    return kq;
  }

  async Chay() {
    const phienId = this.thamSo.phienId;
    const raSoat = this.DichVu('dichVuRaSoat');
    let kq = await this.VeDai();
    if (!kq) return;
    for (const [ma, ten] of ThanhPhanDaiBuoc.CAC_BUOC.slice(0, 6)) {
      if (this.daDong) return;
      if (!['ChuaChay', 'Loi'].includes(kq.trangThaiBuoc[ma])) continue;
      this.Ghi(`Bước ${ten}: đang chạy…`);
      const ph = await raSoat.ChayBuoc({ phienId, buoc: ma });
      if (!ph.ok) {
        this.Ghi(`Bước ${ten}: chưa xong – ${ph.loi.thongDiep}`);
        this.giaoDien.XuLyPhanHoi(ph, { thuLai: () => this.Chay() });
        await this.VeDai();
        DungPhanTu.Thay(this.vungNut, DungPhanTu.Nut('Xem kết quả đã có', () => this.giaoDien.DiToi('KetQua', { phienId }), { lop: 'nut' }));
        return;
      }
      const r = ph.duLieu;
      const phan = [];
      if (r.soSuaDoi) phan.push(`${r.soSuaDoi} chỗ sửa`);
      if (r.soDeXuat) phan.push(`${r.soDeXuat} đề xuất`);
      const loiGhi = r.trangThai === 'BoQua' ? 'bỏ qua (Rà nhanh)' : `${phan.length ? phan.join(', ') : 'không phát hiện gì'}${r.trangThai === 'ChoAI' ? ' · phần AI đang chờ' : ''}`;
      this.Ghi(`✓ Bước ${ten}: ${loiGhi}`);
      kq = await this.VeDai();
      if (!kq) return;
    }
    const choAI = Object.values(kq.trangThaiBuoc).includes('ChoAI');
    this.Ghi(choAI ? 'Phần máy đã xong. Các bước có dấu “Chờ AI” cần AI của bạn.' : 'Đã xong các bước rà soát. Mời duyệt kết quả.');
    DungPhanTu.Thay(this.vungNut,
      choAI ? DungPhanTu.Nut('Tiếp tục với AI', () => this.giaoDien.DiToi('ChonTroLy', { phienId }), { lop: 'nut nut-nhan' }) : null,
      DungPhanTu.Nut(choAI ? 'Xem kết quả của máy trước' : 'Xem kết quả', () => this.giaoDien.DiToi('KetQua', { phienId }), { lop: choAI ? 'nut' : 'nut nut-nhan' }));
    const nutDau = this.vungNut.querySelector('button');
    if (nutDau) nutDau.focus();
  }
}
