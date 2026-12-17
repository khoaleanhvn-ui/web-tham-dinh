import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';

/** Thông tin đơn vị, người ký, quy ước; dung lượng; xuất/nhập cấu hình. */
export class ManHinhCauHinh extends ManHinhCoSo {
  get TieuDe() { return 'Cấu hình đơn vị'; }

  get ChiMayTinh() { return true; }

  async Ve() {
    const ch = await this.Goi(this.DichVu('dichVuCauHinh').LayCauHinh({}));
    if (!ch) return DungPhanTu.Tao('p', null, 'Chưa đọc được cấu hình.');
    const dl = await this.Goi(this.DichVu('dichVuCauHinh').LayDungLuong({}), { imLang: ['E_KHONG_XAC_DINH'] });
    const laQuanTri = this.giaoDien.nguoiDung && this.giaoDien.nguoiDung.cheDoQuanTri;
    const ban = structuredClone(ch);
    delete ban.daDienThongTin;
    const Nhap = (nhan, khoa, goiY = '') => DungPhanTu.TruongNhap(nhan, ban[khoa] ?? '', (gt) => { ban[khoa] = gt; }, `ch-${khoa}`, { goiY });
    const Dong = (nhan, khoa, goiY = '') => DungPhanTu.TruongNhap(nhan, (ban[khoa] || []).join('\n'), (gt) => { ban[khoa] = gt.split(/\r?\n/u).map((x) => x.trim()).filter(Boolean); }, `ch-${khoa}`, { goiY, dai: true });
    const cacNguoiKy = Object.entries(ban.nguoi_ky || {});
    const oNhap = DungPhanTu.Tao('input', { type: 'file', accept: '.json', lop: 'an-di', khiDoi: async (e) => {
      const tep = e.target.files[0];
      if (tep && await this.Goi(this.DichVu('dichVuCauHinh').NhapCauHinh({ tep }))) { await this.giaoDien.NapCauHinh(); this.giaoDien.CapNhatDau(); this.VeLai(); }
    } });
    const MB = (b) => `${(b / 1024 / 1024).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`;
    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Thông tin đơn vị'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, 'Dùng cho phiếu trình và quy ước rà soát. Lưu trên máy này (bản claude.ai: chỉ chủ sở hữu sửa cấu hình dùng chung).'),
        DungPhanTu.Tao('div', { lop: 'hang-nut' },
          DungPhanTu.Nut('Tuỳ chỉnh giao diện', () => this.giaoDien.DiToi('GiaoDien'), { lop: 'nut nut-nho', bieuTuong: 'XemTruoc' }))),
      DungPhanTu.Tao('fieldset', { lop: 'hop', tatDi: !laQuanTri },
        DungPhanTu.Tao('legend', { lop: 'tieu-de-nho' }, 'Cơ quan'),
        DungPhanTu.Tao('div', { lop: 'luoi-truong' },
          Nhap('Tên cơ quan', 'ten_co_quan', 'vd. UBND phường Thanh Hoà'),
          Nhap('Địa danh (ghi ngày tháng)', 'dia_danh', 'vd. Thanh Hoà'),
          Nhap('Tỉnh', 'tinh', 'vd. Đồng Tháp'),
          Nhap('Ký hiệu cơ quan', 'ky_hieu_co_quan', 'vd. UBND'),
          Nhap('Ký hiệu phiếu trình', 'ky_hieu_phieu_trinh', 'PTr'),
          DungPhanTu.TruongChon('Quy ước dấu thanh', [['cu', 'Kiểu cũ: hoà, thuỷ'], ['moi', 'Kiểu mới: hòa, thủy']], ban.quy_uoc_dau_thanh, (gt) => { ban.quy_uoc_dau_thanh = gt; }, 'ch-dau-thanh'),
          Nhap('Tác giả ghi trong theo dõi thay đổi', 'tac_gia_sua_doi')),
        Dong('Tên cơ quan in hoa (mỗi dòng một dòng ở góc trái)', 'ten_co_quan_in_hoa', 'UỶ BAN NHÂN DÂN\nPHƯỜNG THANH HOÀ'),
        Dong('Đơn vị trực thuộc (mỗi dòng một đơn vị)', 'don_vi_truc_thuoc'),
        Dong('Từ viết tắt thông dụng (mỗi dòng một từ)', 'viet_tat_thong_dung')),
      DungPhanTu.Tao('fieldset', { lop: 'hop', tatDi: !laQuanTri },
        DungPhanTu.Tao('legend', { lop: 'tieu-de-nho' }, 'Người ký phiếu trình'),
        DungPhanTu.TruongChon('Người ký mặc định', cacNguoiKy.map(([ma, v]) => [ma, v.chuc_vu]), ban.nguoi_ky_mac_dinh, (gt) => { ban.nguoi_ky_mac_dinh = gt; }, 'ch-ky-md'),
        cacNguoiKy.map(([ma, v]) => DungPhanTu.Tao('div', { lop: 'luoi-truong' },
          DungPhanTu.TruongNhap('Quyền hạn', v.quyen_han, (gt) => { ban.nguoi_ky[ma].quyen_han = gt; }, `ch-${ma}-qh`, { goiY: 'vd. KT. CHỦ TỊCH' }),
          DungPhanTu.TruongNhap('Chức vụ', v.chuc_vu, (gt) => { ban.nguoi_ky[ma].chuc_vu = gt; }, `ch-${ma}-cv`),
          DungPhanTu.TruongNhap('Kính gửi', v.kinh_gui, (gt) => { ban.nguoi_ky[ma].kinh_gui = gt; }, `ch-${ma}-kg`)))),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        laQuanTri ? DungPhanTu.Nut('Lưu cấu hình', async () => {
          if (await this.Goi(this.DichVu('dichVuCauHinh').LuuCauHinh({ cauHinh: ban }))) {
            await this.giaoDien.NapCauHinh();
            this.giaoDien.CapNhatDau();
            this.giaoDien.thongBao.Hien('Đã lưu thông tin đơn vị.');
            const qv = this.thamSo.quayVe;
            if (qv) this.giaoDien.DiToi(qv[0], qv[1]);
            else this.VeLai();
          }
        }, { lop: 'nut nut-nhan' }) : DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Chỉ người quản trị sửa được cấu hình dùng chung.'),
        DungPhanTu.Nut('Xuất cấu hình', () => this.Goi(this.DichVu('dichVuCauHinh').XuatCauHinh({})), { lop: 'nut' }),
        laQuanTri ? DungPhanTu.Nut('Nhập cấu hình', () => oNhap.click(), { lop: 'nut' }) : null, oNhap),
      dl && dl.gioiHan ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, `Dung lượng đã dùng trên máy: ${MB(dl.daDung)} / ${MB(dl.gioiHan)}${dl.daXinLuuBen ? ' · trình duyệt giữ dữ liệu bền' : ''}.`) : null,
    ];
  }
}
