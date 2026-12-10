import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanDaiBuoc } from '../thanh-phan/ThanhPhanDaiBuoc.js';
import { ThanhPhanTienDo } from '../thanh-phan/ThanhPhanTienDo.js';

/**
 * Chạy lần lượt phần máy của các bước: thanh tiến độ, dải bước (bước đang chạy có vòng quay, bước vừa xong
 * được đánh dấu), sổ ghi hiện dần từng dòng (aria-live). Hoạt cảnh tắt khi hệ điều hành đặt giảm chuyển động.
 */
export class ManHinhDangXuLy extends ManHinhCoSo {
  get TieuDe() { return 'Đang xử lý'; }

  async Ve() {
    this.vungDai = DungPhanTu.Tao('div');
    this.vungTienDo = DungPhanTu.Tao('div', { lop: 'tien-do-xu-ly' });
    this.soGhi = DungPhanTu.Tao('ol', { lop: 'so-ghi', ariaLive: 'polite', ariaLabel: 'Sổ ghi phát hiện' });
    this.vungNut = DungPhanTu.Tao('div', { lop: 'hang-nut' });
    setTimeout(() => this.Chay(), 0);
    return [
      DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Đang xử lý dự thảo'),
      this.vungTienDo,
      this.vungDai,
      DungPhanTu.Tao('section', { lop: 'hop hop-nhat' }, DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Sổ ghi'), this.soGhi),
      this.vungNut,
    ];
  }

  /** Thêm một dòng sổ ghi; trả phần tử để đổi khi bước xong. */
  Ghi(chu, lop = null) {
    const dong = DungPhanTu.Tao('li', { lop: ['dong-ghi', lop] }, lop === 'dang-chay' ? DungPhanTu.Tao('span', { lop: 'vong-quay vong-nho', ariaHidden: 'true' }) : null, chu);
    this.soGhi.append(dong);
    dong.scrollIntoView({ block: 'nearest' });
    return dong;
  }

  /** Vẽ dải bước; `dangChay`: bước đang chạy (hiện vòng quay), `vuaXong`: bước vừa xong. */
  async VeDai({ dangChay = null, vuaXong = null } = {}) {
    const kq = await this.Goi(this.DichVu('dichVuRaSoat').LayKetQua({ phienId: this.thamSo.phienId }));
    if (!kq) return kq;
    const tt = { ...kq.trangThaiBuoc };
    if (dangChay) tt[dangChay] = 'DangChay';
    DungPhanTu.Thay(this.vungDai, ThanhPhanDaiBuoc.Ve(tt, { vuaXong }));
    const cacBuoc = ThanhPhanDaiBuoc.CAC_BUOC.slice(0, 6).map(([m]) => m);
    const soXong = cacBuoc.filter((m) => ['DaXong', 'ChoAI', 'BoQua'].includes(tt[m])).length;
    DungPhanTu.Thay(this.vungTienDo, ThanhPhanTienDo.Ve(soXong, cacBuoc.length, 'Phần máy đã xong'));
    return kq;
  }

  /** Dừng ngắn giữa các bước để người dùng thấy tiến trình (bước máy chạy rất nhanh). */
  static Nghi(ms) {
    return new Promise((xong) => { setTimeout(xong, ms); });
  }

  async Chay() {
    const phienId = this.thamSo.phienId;
    const raSoat = this.DichVu('dichVuRaSoat');
    let kq = await this.VeDai();
    if (!kq) return;
    for (const [ma, ten] of ThanhPhanDaiBuoc.CAC_BUOC.slice(0, 6)) {
      if (this.daDong) return;
      if (!['ChuaChay', 'Loi'].includes(kq.trangThaiBuoc[ma])) continue;
      const dong = this.Ghi(`Bước ${ten}: đang chạy…`, 'dang-chay');
      await this.VeDai({ dangChay: ma });
      const [ph] = await Promise.all([raSoat.ChayBuoc({ phienId, buoc: ma }), ManHinhDangXuLy.Nghi(250)]);
      if (!ph.ok) {
        DungPhanTu.Thay(dong, `✕ Bước ${ten}: chưa xong – ${ph.loi.thongDiep}`);
        dong.className = 'dong-ghi loi';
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
      DungPhanTu.Thay(dong, `✓ Bước ${ten}: ${loiGhi}`);
      dong.className = 'dong-ghi xong';
      kq = await this.VeDai({ vuaXong: ma });
      if (!kq) return;
    }
    const choAI = Object.values(kq.trangThaiBuoc).includes('ChoAI');
    this.Ghi(choAI ? 'Phần máy đã xong. Các bước có dấu “Chờ AI” cần AI của bạn.' : 'Đã xong các bước rà soát. Mời duyệt kết quả.', 'ket-thuc');
    DungPhanTu.Thay(this.vungNut,
      choAI ? DungPhanTu.Nut('Tiếp tục với AI', () => this.giaoDien.DiToi('CauNoi', { phienId }), { lop: 'nut nut-nhan' }) : null,
      DungPhanTu.Nut(choAI ? 'Xem kết quả của máy trước' : 'Xem kết quả', () => this.giaoDien.DiToi('KetQua', { phienId }), { lop: choAI ? 'nut' : 'nut nut-nhan' }));
    const nutDau = this.vungNut.querySelector('button');
    if (nutDau) nutDau.focus();
  }
}
