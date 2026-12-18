import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanThaTep } from '../thanh-phan/ThanhPhanThaTep.js';
import { ThanhPhanBuocTongHop } from '../thanh-phan/ThanhPhanBuocTongHop.js';
import { BieuTuong } from '../thanh-phan/BieuTuong.js';

/**
 * Tổng hợp số liệu – bước 1 (QĐ-48): dòng thời gian các kỳ (mốc kỳ trước → kỳ 1 … n → ô thêm kỳ),
 * mẫu cần điền (tuỳ chọn), bảng “sẵn sàng” cho biết thiếu gì và hệ quả; đổi thứ tự bằng kéo thả hoặc nút.
 */
export class ManHinhTongHop extends ManHinhCoSo {
  get TieuDe() { return 'Tổng hợp số liệu'; }

  static GIOI_HAN_NGUON = 20;

  constructor(giaoDien, thamSo) {
    super(giaoDien, thamSo);
    this.tepMoc = null;
    this.cacNguon = [];
    this.tepMau = null;
    this.keoTu = null;
  }

  /** Đuôi tệp viết hoa (DOCX, XLSX) để hiện nhãn loại tệp. */
  static DuoiTep(ten) {
    const m = /\.([\p{L}\p{N}]+)$/u.exec(ten || '');
    return m ? m[1].toUpperCase() : '';
  }

  /** Thêm báo cáo kỳ: bỏ tệp trùng tên, sắp theo tên (số trong tên theo thứ tự số), giữ tối đa GIOI_HAN_NGUON. */
  ThemNguon(ds, baoLoi) {
    const ten = new Set(this.cacNguon.map((t) => t.name));
    const moi = ds.filter((t) => !ten.has(t.name));
    const conCho = ManHinhTongHop.GIOI_HAN_NGUON - this.cacNguon.length;
    if (moi.length < ds.length) baoLoi('Có tệp trùng tên đã bỏ qua.');
    else if (moi.length > conCho) baoLoi(`Chỉ nhận tối đa ${ManHinhTongHop.GIOI_HAN_NGUON} báo cáo kỳ; ${moi.length - conCho} tệp sau cùng đã bỏ qua.`);
    this.cacNguon.push(...moi);
    this.cacNguon.sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
    if (this.cacNguon.length > ManHinhTongHop.GIOI_HAN_NGUON) this.cacNguon.length = ManHinhTongHop.GIOI_HAN_NGUON;
    this.VeLai();
  }

  DoiCho(tu, toi) {
    if (tu === toi || tu < 0 || toi < 0 || tu >= this.cacNguon.length || toi >= this.cacNguon.length) return;
    const [tep] = this.cacNguon.splice(tu, 1);
    this.cacNguon.splice(toi, 0, tep);
    this.VeLai();
  }

  /** Ô mốc lũy kế (đầu dòng thời gian) hoặc ô mẫu: khay một tệp; có tệp thì hiện tên kèm nút đổi, bỏ. */
  KhayMotTep({ tieuDe, moTa, tep, gan, lop, nhan }) {
    const khay = new ThanhPhanThaTep({ tieuDe, moTa: tep ? '' : moTa, chapNhan: lop === 'o-mau-dien' ? '.docx' : '.docx,.xlsx', nho: true, chuNut: tep ? 'Đổi tệp' : 'Chọn tệp',
      khiChon: (ds) => { gan(ds[0]); this.VeLai(); } });
    const el = khay.PhanTu;
    el.classList.add('o-ky', lop, tep ? 'co-tep' : 'chua-co-tep');
    el.prepend(DungPhanTu.Tao('span', { lop: 'o-ky-nhan' }, nhan, tep ? DungPhanTu.Tao('span', { lop: 'o-ky-duoi' }, ManHinhTongHop.DuoiTep(tep.name)) : null));
    if (tep) {
      el.querySelector('strong').after(DungPhanTu.Tao('span', { lop: 'o-ky-tep' }, BieuTuong.Tao('VanBan'), DungPhanTu.Tao('span', null, tep.name)));
      el.append(DungPhanTu.Nut('Bỏ tệp', () => { gan(null); this.VeLai(); }, { lop: 'nut nut-nho nut-phang', ariaLabel: `Bỏ tệp ${tep.name}` }));
    }
    return el;
  }

  /** Thẻ một báo cáo kỳ: kéo thả để đổi chỗ; nút trước/sau/bỏ cho bàn phím và màn cảm ứng. */
  TheKy(t, k) {
    const n = this.cacNguon.length;
    const the = DungPhanTu.Tao('li', {
      lop: 'o-ky o-ky-nguon', draggable: 'true', dataSo: String(k),
      khiKeoBatDau: (e) => {
        this.keoTu = k;
        the.classList.add('dang-keo-di');
        if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.name); }
      },
      khiKeoXong: () => { this.keoTu = null; the.classList.remove('dang-keo-di'); },
      khiKeoQua: (e) => { e.preventDefault(); the.classList.add('dang-keo'); },
      khiKeoRa: (e) => { if (!the.contains(e.relatedTarget)) the.classList.remove('dang-keo'); },
      khiTha: (e) => {
        e.preventDefault();
        the.classList.remove('dang-keo');
        const cacTep = e.dataTransfer ? [...e.dataTransfer.files] : [];
        if (cacTep.length) { this.ThemNguon(cacTep, (chu) => this.giaoDien.thongBao.Hien(chu)); return; }
        if (this.keoTu !== null) this.DoiCho(this.keoTu, k);
      },
    },
    DungPhanTu.Tao('span', { lop: 'o-ky-nhan' }, BieuTuong.Tao('Keo', { lop: 'o-ky-keo' }), `Kỳ ${k + 1}`,
      DungPhanTu.Tao('span', { lop: 'o-ky-duoi' }, ManHinhTongHop.DuoiTep(t.name))),
    DungPhanTu.Tao('span', { lop: 'o-ky-tep' }, BieuTuong.Tao('VanBan'), DungPhanTu.Tao('span', null, t.name)),
    DungPhanTu.Tao('span', { lop: 'hang-nut o-ky-nut' },
      DungPhanTu.Nut('←', () => this.DoiCho(k, k - 1), { lop: 'nut nut-nho nut-vuong', ariaLabel: `Đưa ${t.name} lên trước`, tatDi: k === 0, bieuTuong: false }),
      DungPhanTu.Nut('→', () => this.DoiCho(k, k + 1), { lop: 'nut nut-nho nut-vuong', ariaLabel: `Đưa ${t.name} xuống sau`, tatDi: k === n - 1, bieuTuong: false }),
      DungPhanTu.Nut('Bỏ', () => { this.cacNguon.splice(k, 1); this.VeLai(); }, { lop: 'nut nut-nho nut-vuong', ariaLabel: `Bỏ ${t.name}`, bieuTuong: 'Dong' })));
    return the;
  }

  /** Một dòng của bảng “sẵn sàng”: dấu (✓ đạt, ! lưu ý, ○ tuỳ chọn) và lời giải thích. */
  static DongSanSang(dau, chinh, phu) {
    const lop = { '✓': 'ss-dat', '!': 'ss-luu-y', '○': 'ss-tuy-chon' }[dau];
    return DungPhanTu.Tao('li', { lop: ['ss-dong', lop] },
      DungPhanTu.Tao('span', { lop: 'ss-dau', ariaHidden: 'true' }, dau),
      DungPhanTu.Tao('span', null, DungPhanTu.Tao('strong', null, chinh), phu ? DungPhanTu.Tao('span', { lop: 'chu-phu' }, phu) : null));
  }

  async Ve() {
    const soKy = this.cacNguon.length;
    const conCho = ManHinhTongHop.GIOI_HAN_NGUON - soKy;
    const oMoc = this.KhayMotTep({
      tieuDe: 'Báo cáo kỳ trước', moTa: 'Bản đã ban hành – để kiểm chéo lũy kế.', tep: this.tepMoc,
      gan: (t) => { this.tepMoc = t; }, lop: 'o-ky-moc', nhan: 'Mốc lũy kế',
    });
    if (!this.tepMoc) oMoc.classList.add('hop-canh-bao');

    const khayThem = new ThanhPhanThaTep({
      tieuDe: soKy ? 'Thêm kỳ' : 'Thả báo cáo các kỳ',
      moTa: soKy ? `Còn nhận ${conCho} tệp` : `Tuần, tháng… – nhiều tệp .docx/.xlsx một lần, tối đa ${ManHinhTongHop.GIOI_HAN_NGUON}. Báo cáo .pdf: lưu thành .docx trước.`,
      chapNhan: '.docx,.xlsx', nhieuTep: true, nho: true, chuNut: soKy ? 'Thêm tệp' : 'Chọn các tệp',
      khiChon: (ds) => this.ThemNguon(ds, (chu) => khayThem.BaoLoi(chu)),
    });
    khayThem.PhanTu.classList.add('o-ky', 'o-ky-them');
    if (!conCho) khayThem.PhanTu.querySelector('button').disabled = true;

    const oMau = this.KhayMotTep({
      tieuDe: 'Mẫu báo cáo cần điền', moTa: 'Báo cáo có chỗ trống “…” để máy điền số (.docx).', tep: this.tepMau,
      gan: (t) => { this.tepMau = t; }, lop: 'o-mau-dien', nhan: 'Tuỳ chọn',
    });

    const sanSang = DungPhanTu.Tao('section', { lop: 'hop hop-san-sang', ariaLabel: 'Kiểm tra trước khi trích' },
      DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Trước khi trích'),
      DungPhanTu.Tao('ul', { lop: 'ds-san-sang' },
        soKy
          ? ManHinhTongHop.DongSanSang('✓', `${soKy} báo cáo kỳ`, 'Máy cộng số trong kỳ theo đúng thứ tự trên dòng thời gian.')
          : ManHinhTongHop.DongSanSang('○', 'Chưa có báo cáo kỳ', 'Thêm ít nhất một báo cáo tuần hoặc tháng.'),
        this.tepMoc
          ? ManHinhTongHop.DongSanSang('✓', 'Có mốc lũy kế', 'Lũy kế được tính hai cách và đối chiếu với nhau.')
          : ManHinhTongHop.DongSanSang('!', 'Chưa có báo cáo kỳ trước', 'Chỉ tính được một cách, mức tin cậy cao nhất là “Khá chắc”.'),
        this.tepMau
          ? ManHinhTongHop.DongSanSang('✓', 'Có mẫu cần điền', 'Máy tìm các chỗ “…” để điền số sau khi tổng hợp.')
          : ManHinhTongHop.DongSanSang('○', 'Không có mẫu', 'Kết quả là bảng tổng hợp .xlsx; vẫn áp được vào dự thảo đang rà soát.')));

    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Tổng hợp số liệu trong kỳ và lũy kế'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Máy trích mọi con số kèm câu gốc; bạn (hoặc AI) gán chỉ tiêu; máy tự cộng, kiểm chéo lũy kế và xếp mức tin cậy.')),
      ThanhPhanBuocTongHop.Ve(1),
      DungPhanTu.Tao('section', { lop: 'hop khoi-dong-ky', ariaLabel: 'Báo cáo theo thời gian' },
        DungPhanTu.Tao('div', { lop: 'khoi-dau' },
          DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Báo cáo theo thời gian'),
          DungPhanTu.Tao('p', { lop: 'chu-phu' }, soKy > 1
            ? 'Kéo thẻ (hoặc dùng ← →) để đổi thứ tự. Tệp có số trong tên (tuan-1, tuan-2…) được tự xếp.'
            : 'Mốc kỳ trước đứng đầu, sau đó là từng kỳ theo thứ tự thời gian.')),
        DungPhanTu.Tao('ol', { lop: 'dong-ky', ariaLabel: 'Thứ tự báo cáo' },
          DungPhanTu.Tao('li', { lop: 'dong-ky-o' }, oMoc),
          this.cacNguon.map((t, k) => this.TheKy(t, k)),
          DungPhanTu.Tao('li', { lop: 'dong-ky-o' }, khayThem.PhanTu))),
      DungPhanTu.Tao('div', { lop: 'luoi-tong-hop' }, oMau, sanSang),
      DungPhanTu.Tao('div', { lop: 'thanh-luu thanh-hanh-dong' },
        DungPhanTu.Tao('div', { lop: 'hang-nut' },
          DungPhanTu.Nut('Trích số liệu', () => this.Trich(), { lop: 'nut nut-nhan nut-lon', tatDi: !soKy, bieuTuong: 'MuiTen' }),
          this.thamSo.phienId ? DungPhanTu.Nut('Quay lại kết quả rà soát', () => this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId })) : null),
        DungPhanTu.Tao('span', { lop: 'chu-phu', role: 'status' }, soKy
          ? `Trích từ ${soKy + (this.tepMoc ? 1 : 0)} báo cáo${this.tepMau ? ' và mẫu' : ''}; bước sau: gán chỉ tiêu.`
          : 'Thêm ít nhất một báo cáo kỳ để trích.')),
    ];
  }

  async Trich() {
    const kq = await this.Goi(this.DichVu('dichVuTongHop').TrichSoLieu({ tepNguon: this.cacNguon, tepMoc: this.tepMoc || undefined, tepMau: this.tepMau || undefined }));
    if (kq) this.giaoDien.DiToi('XemLaiNhan', { phienTongHopId: kq.phienTongHopId, phienId: this.thamSo.phienId });
  }
}
