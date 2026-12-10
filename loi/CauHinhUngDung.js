/**
 * Hằng số kỹ thuật của ứng dụng (thiết kế mục 2, 5, 7). Không chứa thông tin cơ quan.
 */
export class CauHinhUngDung {
  static GIA_TRI = Object.freeze({
    PHIEN_BAN_UNG_DUNG: '1.0.0',
    PHIEN_BAN_API: '1.0',
    PHIEN_BAN_LUOC_DO: 1,
    GIOI_HAN_TEP_MB: 10,
    GIOI_HAN_GIAI_NEN_MB: 100,
    GIOI_HAN_SO_PHAN: 2000,
    GIOI_HAN_TEP_NGUON: 20,
    GIOI_HAN_KY_TU_GOI: 12000,
    SO_NGAY_GIU_PHIEN: 90,
    CHO_NANG_LUC_MS: 10000,
    CHO_DU_LIEU_MS: 10000,
    SO_LAN_THU_LAI_CLAUDE: 2,
    TEN_CO_SO_DU_LIEU: 'tro-ly-tham-dinh',
    TAC_GIA_MAC_DINH: 'Trợ lý rà soát',
  });

  /**
   * @param {string} khoa
   * @returns {*}
   */
  static LayGiaTri(khoa) {
    if (!Object.hasOwn(CauHinhUngDung.GIA_TRI, khoa)) throw new Error(`Không có cấu hình ${khoa}`);
    return CauHinhUngDung.GIA_TRI[khoa];
  }
}
