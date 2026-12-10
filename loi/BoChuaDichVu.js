/** Đăng ký, cấp phát đối tượng dùng chung; thay bản giả khi kiểm thử (thiết kế mục 8.2). */
export class BoChuaDichVu {
  constructor() {
    this.cacHamTao = new Map();
    this.cacDoiTuong = new Map();
  }

  /**
   * @param {string} ten
   * @param {(boChua: BoChuaDichVu) => *} hamTao
   * @returns {BoChuaDichVu}
   */
  DangKy(ten, hamTao) {
    this.cacHamTao.set(ten, hamTao);
    this.cacDoiTuong.delete(ten);
    return this;
  }

  /**
   * @param {string} ten
   * @param {*} doiTuong
   * @returns {BoChuaDichVu}
   */
  DangKyGiaTri(ten, doiTuong) {
    this.cacHamTao.set(ten, () => doiTuong);
    this.cacDoiTuong.set(ten, doiTuong);
    return this;
  }

  /** @param {string} ten @returns {*} */
  Lay(ten) {
    if (this.cacDoiTuong.has(ten)) return this.cacDoiTuong.get(ten);
    const hamTao = this.cacHamTao.get(ten);
    if (!hamTao) throw new Error(`Chưa đăng ký ${ten}`);
    const doiTuong = hamTao(this);
    this.cacDoiTuong.set(ten, doiTuong);
    return doiTuong;
  }

  /** @param {string} ten @returns {boolean} */
  Co(ten) {
    return this.cacHamTao.has(ten);
  }
}
