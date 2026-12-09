import { TroLyAI } from './TroLyAI.js';
import { TrinhDungLoiNhac } from './TrinhDungLoiNhac.js';
import { TrinhPhanTichKetQuaAI } from './TrinhPhanTichKetQuaAI.js';

/**
 * Cầu nối sao chép – dán: dùng cho ChatGPT, Gemini, Claude hay AI khác bằng gói cá nhân của người dùng.
 * Trang không gửi gì đi: người dùng tự dán gói vào AI rồi dán câu trả lời lại.
 */
export class TroLyCauNoi extends TroLyAI {
  /**
   * @param {{ma:string, ten:string, diaChi?:string|null}} thongTin
   */
  constructor({ ma, ten, diaChi = null }) {
    super();
    this.ma = ma;
    this.ten = ten;
    this.diaChi = diaChi;
  }

  get Ma() { return this.ma; }

  get Ten() { return this.ten; }

  get CheDo() { return 'CauNoi'; }

  /**
   * @param {object} yeuCauAI
   * @param {{maGoi:string, gioiHan:number, ngayTao:string, mau?:object}} tuyChon
   * @returns {Promise<object[]>} các phần GoiLenhAI (chưa có mã băm đoạn – tầng Dịch vụ bổ sung)
   */
  async TaoGoiLenh(yeuCauAI, tuyChon) {
    const cacPhan = await TrinhDungLoiNhac.Dung(yeuCauAI, tuyChon);
    return cacPhan.map((p) => ({
      maGoi: tuyChon.maGoi,
      phienId: yeuCauAI.phienId,
      loaiGoi: yeuCauAI.loaiGoi,
      cacPhanViec: p.cacPhanViec,
      cacKhoa: p.cacKhoa,
      phan: p.phan,
      dauDoan: p.dauDoan,
      cuoiDoan: p.cuoiDoan,
      cacDoan: p.cacDoan,
      cheDuLieuCaNhan: yeuCauAI.cheDuLieuCaNhan,
      soKyTu: p.soKyTu,
      noiDung: p.noiDung,
      ngayTao: tuyChon.ngayTao,
      trangThai: 'Cho',
      troLy: this.Ma,
    }));
  }

  /**
   * @param {string} vanBan câu trả lời dán lại
   * @param {object[]} cacGoi các gói của phiên
   * @returns {{goi:object, ketQua:object, cacLoi:string[], daSuaNgoacCong:boolean}}
   */
  NhanKetQuaDan(vanBan, cacGoi) {
    const tach = TrinhPhanTichKetQuaAI.TachKhoiJson(vanBan);
    const goi = TrinhPhanTichKetQuaAI.KiemTraMaGoi(tach.duLieu, cacGoi);
    const { ketQua, cacLoi } = TrinhPhanTichKetQuaAI.KiemTraLuocDo(tach.duLieu, goi);
    return { goi, ketQua, cacLoi, daSuaNgoacCong: Boolean(tach.daSuaNgoacCong) };
  }
}
