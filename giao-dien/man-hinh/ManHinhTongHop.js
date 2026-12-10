import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanThaTep } from '../thanh-phan/ThanhPhanThaTep.js';

/** Tổng hợp số liệu: ô kỳ trước (mốc), báo cáo các kỳ (sắp thứ tự), mẫu cần điền. */
export class ManHinhTongHop extends ManHinhCoSo {
  get TieuDe() { return 'Tổng hợp số liệu'; }

  get ChiMayTinh() { return true; }

  static GIOI_HAN_NGUON = 20;

  constructor(giaoDien, thamSo) {
    super(giaoDien, thamSo);
    this.tepMoc = null;
    this.cacNguon = [];
    this.tepMau = null;
  }

  async Ve() {
    const KhayMot = (tieuDe, moTa, tep, gan) => {
      const khay = new ThanhPhanThaTep({ tieuDe, moTa, chapNhan: '.docx,.xlsx', nho: true, chuNut: tep ? 'Đổi tệp' : 'Chọn tệp',
        khiChon: (ds) => { gan(ds[0]); this.VeLai(); } });
      if (tep) khay.PhanTu.append(DungPhanTu.Tao('p', null, `✓ ${tep.name}`), DungPhanTu.Nut('Bỏ tệp', () => { gan(null); this.VeLai(); }, { lop: 'nut nut-nho' }));
      return khay;
    };
    const khayMoc = KhayMot('Báo cáo kỳ trước (mốc lũy kế)', 'Báo cáo đã ban hành của kỳ trước – để kiểm chéo lũy kế.', this.tepMoc, (t) => { this.tepMoc = t; });
    if (!this.tepMoc) khayMoc.PhanTu.classList.add('hop-canh-bao');
    const khayMau = KhayMot('Mẫu báo cáo cần điền (.docx)', 'Báo cáo có chỗ trống “…” để điền số.', this.tepMau, (t) => { this.tepMau = t; });
    const khayNguon = new ThanhPhanThaTep({
      tieuDe: 'Báo cáo các kỳ (tuần, tháng)', moTa: `Thả nhiều tệp .docx/.xlsx, tối đa ${ManHinhTongHop.GIOI_HAN_NGUON}; sắp theo thứ tự thời gian.`, chapNhan: '.docx,.xlsx',
      nhieuTep: true, nho: true, chuNut: 'Thêm tệp',
      khiChon: (ds) => {
        const ten = new Set(this.cacNguon.map((t) => t.name));
        const moi = ds.filter((t) => !ten.has(t.name));
        if (moi.length < ds.length) khayNguon.BaoLoi('Có tệp trùng tên đã bỏ qua.');
        this.cacNguon.push(...moi);
        this.cacNguon.sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
        if (this.cacNguon.length > ManHinhTongHop.GIOI_HAN_NGUON) this.cacNguon.length = ManHinhTongHop.GIOI_HAN_NGUON;
        this.VeLai();
      },
    });
    const Doi = (k, buoc) => {
      const j = k + buoc;
      if (j < 0 || j >= this.cacNguon.length) return;
      [this.cacNguon[k], this.cacNguon[j]] = [this.cacNguon[j], this.cacNguon[k]];
      this.VeLai();
    };
    if (this.cacNguon.length) {
      khayNguon.PhanTu.append(DungPhanTu.Tao('ol', { lop: 'ds-tep', ariaLabel: 'Thứ tự báo cáo' }, this.cacNguon.map((t, k) => DungPhanTu.Tao('li', null,
        DungPhanTu.Tao('span', null, `${k + 1}. ${t.name}`),
        DungPhanTu.Tao('span', { lop: 'hang-nut' },
          DungPhanTu.Nut('Lên', () => Doi(k, -1), { lop: 'nut nut-nho', ariaLabel: `Đưa ${t.name} lên`, tatDi: k === 0 }),
          DungPhanTu.Nut('Xuống', () => Doi(k, 1), { lop: 'nut nut-nho', ariaLabel: `Đưa ${t.name} xuống`, tatDi: k === this.cacNguon.length - 1 }),
          DungPhanTu.Nut('Bỏ', () => { this.cacNguon.splice(k, 1); this.VeLai(); }, { lop: 'nut nut-nho', ariaLabel: `Bỏ ${t.name}` }))))));
    }
    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Tổng hợp số liệu trong kỳ và lũy kế'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Máy trích mọi con số kèm câu gốc; bạn (hoặc AI) gán nhãn chỉ tiêu; máy tự cộng, kiểm chéo lũy kế hai cách và xếp mức tin cậy.')),
      DungPhanTu.Tao('div', { lop: 'hang-chinh' }, khayMoc.PhanTu, khayNguon.PhanTu, khayMau.PhanTu),
      !this.tepMoc ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, '! Chưa có báo cáo kỳ trước: chỉ tính được một cách, mức tin cậy cao nhất là “Khá chắc”.') : null,
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Trích số liệu', () => this.Trich(), { lop: 'nut nut-nhan', tatDi: !this.cacNguon.length }),
        this.thamSo.phienId ? DungPhanTu.Nut('Quay lại kết quả rà soát', () => this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId })) : null),
    ];
  }

  async Trich() {
    const kq = await this.Goi(this.DichVu('dichVuTongHop').TrichSoLieu({ tepNguon: this.cacNguon, tepMoc: this.tepMoc || undefined, tepMau: this.tepMau || undefined }));
    if (kq) this.giaoDien.DiToi('XemLaiNhan', { phienTongHopId: kq.phienTongHopId, phienId: this.thamSo.phienId });
  }
}
