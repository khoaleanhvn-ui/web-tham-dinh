/**
 * Kho dữ liệu trừu tượng (thiết kế mục 7). Dữ liệu chia theo "kho" (bộ sưu tập):
 * `phien`, `banGoc`, `phienTongHop`, `cauHinh`, `troLy`, `thuVien`, `mau`, `giaoDien` (QĐ-46).
 */
export class KhoDuLieu {
  /** @param {string} kho @param {string} khoa @returns {Promise<object|null>} */
  async Doc(kho, khoa) { throw new Error(`Chưa cài đặt Doc ${kho}/${khoa}`); }

  /** @param {string} kho @param {string} khoa @param {object} giaTri @returns {Promise<void>} */
  async Ghi(kho, khoa, giaTri) { throw new Error(`Chưa cài đặt Ghi ${kho}/${khoa}/${typeof giaTri}`); }

  /**
   * Gộp nông các trường vào bản ghi đã có.
   * @param {string} kho @param {string} khoa @param {object} thayDoi
   */
  async CapNhat(kho, khoa, thayDoi) {
    const cu = (await this.Doc(kho, khoa)) || {};
    await this.Ghi(kho, khoa, { ...cu, ...thayDoi });
  }

  /** @param {string} kho @param {string} khoa @returns {Promise<void>} */
  async Xoa(kho, khoa) { throw new Error(`Chưa cài đặt Xoa ${kho}/${khoa}`); }

  /** @param {string} kho @returns {Promise<Array<{khoa:string, giaTri:object}>>} */
  async TruyVan(kho) { throw new Error(`Chưa cài đặt TruyVan ${kho}`); }

  /**
   * Theo dõi thay đổi (mặc định: không hỗ trợ, trả hàm huỷ rỗng).
   * @param {string} kho @param {string} khoa @param {(giaTri:object|null) => void} ham
   * @returns {() => void}
   */
  TheoDoi(kho, khoa, ham) { void kho; void khoa; void ham; return () => {}; }

  /** @returns {Promise<{daDung:number, gioiHan:number, daXinLuuBen:boolean}>} */
  async LayDungLuong() { return { daDung: 0, gioiHan: 0, daXinLuuBen: false }; }

  /** @returns {Promise<void>} */
  async XoaTatCa() {}

  /** @returns {boolean} kho có giữ nhị phân bản gốc được không */
  CoLuuBanGoc() { return false; }
}
