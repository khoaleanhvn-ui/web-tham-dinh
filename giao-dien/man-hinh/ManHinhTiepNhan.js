import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanDaiBuoc } from '../thanh-phan/ThanhPhanDaiBuoc.js';

/** Thông tin tệp vừa nhận, người ký, thông tin đơn vị lần đầu; bắt đầu rà soát. */
export class ManHinhTiepNhan extends ManHinhCoSo {
  get TieuDe() { return 'Tiếp nhận dự thảo'; }

  get ChiMayTinh() { return true; }

  async Ve() {
    const kq = await this.Goi(this.DichVu('dichVuRaSoat').LayKetQua({ phienId: this.thamSo.phienId }));
    if (!kq) return DungPhanTu.Tao('p', null, 'Không mở được phiên.');
    const tt = kq.tomTat;
    const ch = this.giaoDien.cauHinh || {};
    const cacNguoiKy = Object.entries(ch.nguoi_ky || {}).map(([ma, v]) => [ma, `${v.quyen_han ? `${v.quyen_han} ` : ''}${v.chuc_vu}`]);
    const pt = { loai_nguoi_ky: kq.phieuTrinh.loai_nguoi_ky || ch.nguoi_ky_mac_dinh || '', don_vi: kq.phieuTrinh.don_vi || '', ho_ten: kq.phieuTrinh.ho_ten || '' };
    const vb = { co_quan_soan_thao: kq.vanBan.co_quan_soan_thao || '', trich_yeu: kq.vanBan.trich_yeu || '', nguoi_ky_du_kien: kq.vanBan.nguoi_ky_du_kien || '' };
    const chuaDien = !ch.ten_co_quan || !ch.dia_danh;

    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Đã nhận dự thảo'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, `${tt.tenTep} · ${DungPhanTu.So(tt.soDoan)} đoạn · ${tt.loaiVanBan ? `nhận diện: ${tt.loaiVanBan}` : 'chưa nhận diện loại văn bản'} · ${tt.cheDo === 'DayDu' ? 'Thẩm định đầy đủ' : 'Rà nhanh'}`)),
      ThanhPhanDaiBuoc.Ve(tt.trangThaiBuoc),
      tt.canhBao.length ? DungPhanTu.Tao('div', { lop: 'hop hop-canh-bao' },
        DungPhanTu.Tao('strong', null, 'Lưu ý khi tiếp nhận'),
        DungPhanTu.Tao('ul', { lop: 'ds-gach' }, tt.canhBao.map((c) => DungPhanTu.Tao('li', null, c)))) : null,
      chuaDien ? DungPhanTu.Tao('div', { lop: 'hop hop-nhat' },
        DungPhanTu.Tao('p', null, 'Chưa có thông tin đơn vị (tên cơ quan, địa danh, người ký). Phiếu trình cần các thông tin này; bạn điền một lần, lưu trên máy.'),
        DungPhanTu.Tao('div', { lop: 'hang-nut' }, DungPhanTu.Nut('Điền thông tin đơn vị', () => this.giaoDien.DiToi('CauHinh', { quayVe: ['TiepNhan', { phienId: tt.phienId }] }), { lop: 'nut nut-nho' }))) : null,
      DungPhanTu.Tao('section', { lop: 'hop' },
        DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Thông tin cho phiếu trình (có thể để sau)'),
        DungPhanTu.Tao('div', { lop: 'luoi-truong' },
          cacNguoiKy.length ? DungPhanTu.TruongChon('Người ký phiếu trình', cacNguoiKy, pt.loai_nguoi_ky, (gt) => { pt.loai_nguoi_ky = gt; }, 'tn-nguoi-ky') : null,
          DungPhanTu.TruongNhap('Đơn vị soạn thảo', vb.co_quan_soan_thao, (gt) => { vb.co_quan_soan_thao = gt; }, 'tn-don-vi', { goiY: 'vd. Phòng Văn hoá – Xã hội' }),
          DungPhanTu.TruongNhap('Trích yếu dự thảo', vb.trich_yeu, (gt) => { vb.trich_yeu = gt; }, 'tn-trich-yeu'),
          DungPhanTu.TruongNhap('Người ký dự thảo (dự kiến)', vb.nguoi_ky_du_kien, (gt) => { vb.nguoi_ky_du_kien = gt; }, 'tn-ky-du-kien', { goiY: 'vd. Chủ tịch UBND phường' }),
          DungPhanTu.TruongNhap('Đơn vị trình phiếu (in hoa)', pt.don_vi, (gt) => { pt.don_vi = gt; }, 'tn-pt-don-vi', { goiY: 'vd. PHÒNG VĂN HOÁ - XÃ HỘI' }),
          DungPhanTu.TruongNhap('Họ tên người ký phiếu', pt.ho_ten, (gt) => { pt.ho_ten = gt; }, 'tn-ho-ten'))),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Bắt đầu rà soát', async () => {
          await this.Goi(this.DichVu('dichVuRaSoat').CapNhatThongTin({ phienId: tt.phienId, vanBan: vb, phieuTrinh: pt }));
          this.giaoDien.DiToi('DangXuLy', { phienId: tt.phienId });
        }, { lop: 'nut nut-nhan' }),
        DungPhanTu.Nut('Huỷ, chọn tệp khác', async () => {
          await this.Goi(this.DichVu('dichVuRaSoat').XoaPhien({ phienId: tt.phienId }));
          this.giaoDien.DiToi('TrangChu');
        })),
    ];
  }
}
