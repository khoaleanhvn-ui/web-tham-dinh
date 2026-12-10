/**
 * Lỗi có mã của ứng dụng (thiết kế mục 5.6, 6.3). Chỉ dùng 28 mã ở bảng 6.3.
 */
export class LoiUngDung extends Error {
  /** 28 mã lỗi → có thể thử lại hay không (thiết kế mục 6.3). */
  static CAC_MA = Object.freeze({
    E_DAU_VAO: false,
    E_DINH_DANG_TEP: false,
    E_TEP_QUA_LON: false,
    E_VAN_BAN_MAT: false,
    E_VAN_BAN_DANG: false,
    E_CHUA_DANG_NHAP: false,
    E_KHONG_CO_QUYEN: false,
    E_CHUA_XAC_NHAN_PHAM_VI: false,
    E_KHONG_TIM_THAY_PHIEN: false,
    E_KHONG_TIM_THAY_MUC: false,
    E_KHONG_TIM_THAY: false,
    E_TRUNG_SO_HIEU: false,
    E_SAI_THU_TU_BUOC: false,
    E_GIOI_HAN_CLAUDE: true,
    E_CLAUDE_TU_CHOI: true,
    E_KHONG_TIM_THAY_NEO: false,
    E_CHONG_LAN: false,
    E_XUAT_TEP: true,
    E_NGUOI_DUNG_TU_CHOI_TAI: true,
    E_MAT_KET_NOI_DU_LIEU: true,
    E_HET_DUNG_LUONG: true,
    E_TRO_LY_KHONG_KHA_DUNG: false,
    E_KET_QUA_SAI_DINH_DANG: true,
    E_SAI_MA_GOI: false,
    E_THIEU_NGUON: false,
    E_KHONG_SAO_CHEP_DUOC: true,
    E_THIEU_MOC_LUY_KE: false,
    E_KHONG_XAC_DINH: true,
  });

  /**
   * @param {string} ma một trong 28 mã
   * @param {string} thongDiep câu thường cho cán bộ (không thuật ngữ kỹ thuật)
   * @param {object|null} [chiTiet]
   * @param {boolean} [coTheThuLai] mặc định theo bảng 6.3
   */
  constructor(ma, thongDiep, chiTiet = null, coTheThuLai = undefined) {
    super(thongDiep);
    const maHopLe = Object.hasOwn(LoiUngDung.CAC_MA, ma) ? ma : 'E_KHONG_XAC_DINH';
    this.name = 'LoiUngDung';
    this.ma = maHopLe;
    this.thongDiep = thongDiep;
    this.chiTiet = chiTiet;
    this.coTheThuLai = coTheThuLai === undefined ? LoiUngDung.CAC_MA[maHopLe] : Boolean(coTheThuLai);
  }

  /**
   * Đổi lỗi bất kỳ thành `LoiUngDung` (lỗi lạ → E_KHONG_XAC_DINH).
   * @param {unknown} loi
   * @returns {LoiUngDung}
   */
  static TuLoiBatKy(loi) {
    if (loi instanceof LoiUngDung) return loi;
    return new LoiUngDung('E_KHONG_XAC_DINH', 'Có lỗi ngoài dự kiến. Kết quả đã có vẫn được giữ.', {
      loai: loi && loi.name ? String(loi.name) : 'Loi',
    });
  }

  /** @returns {{ok:false, phienBanApi:string, loi:{ma:string, thongDiep:string, chiTiet:object|null, coTheThuLai:boolean}}} */
  ChuyenSangPhanHoi() {
    return {
      ok: false,
      phienBanApi: '1.0',
      loi: { ma: this.ma, thongDiep: this.thongDiep, chiTiet: this.chiTiet, coTheThuLai: this.coTheThuLai },
    };
  }
}
