import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanThaTep } from '../thanh-phan/ThanhPhanThaTep.js';

/** Tải bản sửa, phiếu trình, bảng tổng hợp, gói thẩm định; nhắc ba việc trước khi trình ký. */
export class ManHinhTaiVe extends ManHinhCoSo {
  get TieuDe() { return 'Tải về'; }

  async Ve() {
    const kq = await this.Goi(this.DichVu('dichVuRaSoat').LayKetQua({ phienId: this.thamSo.phienId }));
    if (!kq) return DungPhanTu.Tao('p', null, 'Không mở được phiên.');
    this.kq = kq;
    this.vungBaoCao = DungPhanTu.Tao('div', { ariaLive: 'polite' });
    this.vungTepGoc = DungPhanTu.Tao('div');
    const choDuyet = kq.muc.filter((m) => m.trangThai === 'ChoDuyet').length;
    const daChapNhan = kq.muc.filter((m) => m.trangThai === 'DaChapNhan').length;
    const chuaXong = Object.entries(kq.trangThaiBuoc).filter(([b, v]) => b !== 'XuatTep' && ['ChoAI', 'ChuaChay', 'Loi'].includes(v)).length;
    const ch = this.giaoDien.cauHinh || {};
    const thieuDonVi = !ch.ten_co_quan || !ch.dia_danh;
    if (!kq.coBanGoc) this.VeChonTepGoc(null);
    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Tải về'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, `${kq.tomTat.tenTep} · ${daChapNhan} mục đã chấp nhận sẽ vào bản sửa${choDuyet ? ` · ${choDuyet} mục chờ duyệt không đưa vào` : ''}`)),
      choDuyet || chuaXong ? DungPhanTu.Tao('div', { lop: 'hop hop-canh-bao' },
        DungPhanTu.Tao('p', null, `${chuaXong ? `${chuaXong} bước chưa thực hiện xong` : ''}${chuaXong && choDuyet ? '; ' : ''}${choDuyet ? `${choDuyet} mục còn chờ duyệt` : ''}. Phiếu trình sẽ ghi rõ phần chưa thực hiện.`),
        DungPhanTu.Nut('Quay lại duyệt', () => this.giaoDien.DiToi('KetQua', { phienId: kq.tomTat.phienId }), { lop: 'nut nut-nho' })) : null,
      thieuDonVi ? DungPhanTu.Tao('div', { lop: 'hop hop-nhat' },
        DungPhanTu.Tao('p', null, 'Phiếu trình cần thông tin đơn vị (tên cơ quan, địa danh, người ký).'),
        DungPhanTu.Nut('Điền thông tin đơn vị', () => this.giaoDien.DiToi('CauHinh', { quayVe: ['TaiVe', { phienId: kq.tomTat.phienId }] }), { lop: 'nut nut-nho' })) : null,
      this.vungTepGoc,
      DungPhanTu.Tao('div', { lop: 'luoi-ba' },
        this.VeThe('Bản sửa (.docx)', 'Sửa có theo dõi thay đổi (Track Changes) tô vàng, chú thích ĐỀ XUẤT và trang bảng theo dõi.', 'BanSua', true),
        this.VeThe('Bản đã sửa (.docx)', 'Văn bản sạch: mọi chỗ sửa đã chấp nhận đã áp, không còn đánh dấu, chú thích – để đọc lại, in, trình ký.', 'BanSach', true),
        this.VeThe('Phiếu trình kết quả rà soát', 'Đúng thể thức Nghị định 30/2020/NĐ-CP, kèm phụ lục.', 'PhieuTrinh', true),
        kq.tomTat && kq.ketQua.tong_hop_so_lieu ? this.VeThe('Bảng tổng hợp số liệu (.xlsx)', 'Từng chỉ tiêu: trong kỳ, lũy kế, cách tính, mức tin cậy.', 'BangTongHop', false) : null,
        this.VeThe('Gói thẩm định (.zip)', 'Bản sửa, bản đã sửa, phiếu trình trong một tệp – để chuyển cho người thẩm định.', 'GoiThamDinh', false)),
      this.vungBaoCao,
      DungPhanTu.Tao('section', { lop: 'hop hop-nhat' },
        DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Trước khi trình ký, trong Word:'),
        DungPhanTu.Tao('ol', { lop: 'ds-gach' },
          DungPhanTu.Tao('li', null, 'Duyệt từng thay đổi (Review → Accept/Reject) – mọi chỗ sửa đều có theo dõi, tô vàng.'),
          DungPhanTu.Tao('li', null, 'Xử lý từng chú thích ĐỀ XUẤT rồi xoá chú thích.'),
          DungPhanTu.Tao('li', null, 'Xoá trang “Bảng theo dõi” ở cuối văn bản.'))),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Quay lại kết quả', () => this.giaoDien.DiToi('KetQua', { phienId: kq.tomTat.phienId })),
        DungPhanTu.Nut('Rà soát dự thảo khác', () => this.giaoDien.DiToi('TrangChu'))),
    ];
  }

  VeThe(ten, mo, loai, chinh) {
    return DungPhanTu.Tao('section', { lop: 'hop' },
      DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, ten),
      DungPhanTu.Tao('p', { lop: 'chu-phu' }, mo),
      DungPhanTu.Nut(`Tải ${ten.split(' (')[0].toLowerCase()}`, () => this.Tai(loai), { lop: chinh ? 'nut nut-chinh' : 'nut' }));
  }

  VeChonTepGoc(loaiCho) {
    const khay = new ThanhPhanThaTep({
      tieuDe: 'Chọn lại tệp dự thảo gốc', moTa: 'Bản này không lưu tệp gốc; cần chọn lại đúng tệp để tạo bản sửa.', chapNhan: '.docx', nho: true,
      khiChon: async (cacTep) => {
        const ph = await this.DichVu('dichVuRaSoat').MoLaiPhien({ phienId: this.kq.tomTat.phienId, tep: cacTep[0] });
        if (!ph.ok) { khay.BaoLoi(ph.loi.thongDiep); return; }
        DungPhanTu.Thay(this.vungTepGoc, DungPhanTu.Tao('p', { lop: 'chu-phu' }, `✓ Đã nhận lại tệp gốc ${cacTep[0].name}.`));
        if (loaiCho) this.Tai(loaiCho);
      },
    });
    DungPhanTu.Thay(this.vungTepGoc, khay.PhanTu);
  }

  async Tai(loai) {
    DungPhanTu.Thay(this.vungBaoCao, DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Đang tạo tệp…'));
    const ph = await this.DichVu('dichVuRaSoat').XuatTep({ phienId: this.kq.tomTat.phienId, loai });
    if (!ph.ok && ph.loi.chiTiet && ph.loi.chiTiet.canTepGoc) {
      DungPhanTu.Thay(this.vungBaoCao);
      this.VeChonTepGoc(loai);
      this.vungTepGoc.querySelector('button').focus();
      return;
    }
    const kq = this.giaoDien.XuLyPhanHoi(ph, { thuLai: () => this.Tai(loai) });
    if (!kq) { DungPhanTu.Thay(this.vungBaoCao); return; }
    const bc = kq.baoCao;
    DungPhanTu.Thay(this.vungBaoCao, DungPhanTu.Tao('div', { lop: ['hop', bc && bc.loi && bc.loi.length ? 'hop-canh-bao' : 'hop-tot'], role: 'status' },
      DungPhanTu.Tao('strong', null, `✓ Đã lưu ${kq.tenTep}`),
      bc && bc.banSach ? DungPhanTu.Tao('p', null, `${bc.soSua} chỗ sửa đã áp vào văn bản, không còn đánh dấu.${bc.soDeXuat ? ` ${bc.soDeXuat} đề xuất không tự sửa được – xem chú thích trong bản sửa.` : ''}`) : null,
      bc && !bc.banSach ? DungPhanTu.Tao('p', null, `${bc.soSua} chỗ sửa có theo dõi, ${bc.soChuThich} chú thích.`) : null,
      bc && bc.loi && bc.loi.length ? [DungPhanTu.Tao('p', null, 'Một số mục không đặt được vào văn bản (không tìm thấy chỗ sửa hoặc chồng lên mục khác) – hãy kiểm tra:'),
        DungPhanTu.Tao('ul', { lop: 'ds-gach' }, bc.loi.slice(0, 10).map((l) => DungPhanTu.Tao('li', null, String(l))))] : null));
  }
}
