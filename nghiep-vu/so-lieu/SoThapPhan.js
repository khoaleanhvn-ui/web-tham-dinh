/**
 * Số thập phân chính xác: giá trị = so × 10^(−mu), `so` là BigInt, `mu` ≥ 0.
 * Mô phỏng `decimal.Decimal` của Python (ngữ cảnh 28 chữ số có nghĩa, làm tròn nửa chẵn cho phép tính;
 * `LamTron` làm tròn nửa lên như `lam_tron` của common.py). Không dùng Number cho tiền, tỷ lệ.
 */
export class SoThapPhan {
  static DO_CHINH_XAC = 28;

  /**
   * @param {bigint} so
   * @param {number} [mu]
   */
  constructor(so, mu = 0) {
    this.so = so;
    this.mu = mu;
  }

  /** @param {number|bigint|string} giaTri số kiểu máy: "12", "-3.5", "1e3" */
  static Tu(giaTri) {
    if (giaTri instanceof SoThapPhan) return giaTri;
    if (typeof giaTri === 'bigint') return new SoThapPhan(giaTri, 0);
    const chuoi = String(giaTri).trim();
    const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/u.exec(chuoi);
    if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) throw new Error(`Không đọc được số "${chuoi}"`);
    const phanLe = m[3] || '';
    let so = BigInt((m[2] || '0') + phanLe);
    let mu = phanLe.length - (m[4] ? Number(m[4]) : 0);
    if (mu < 0) { so *= 10n ** BigInt(-mu); mu = 0; }
    if (m[1] === '-') so = -so;
    return new SoThapPhan(so, mu);
  }

  static KHONG = new SoThapPhan(0n, 0);

  /** Đưa hai số về cùng số mũ. */
  static CungMu(a, b) {
    const mu = Math.max(a.mu, b.mu);
    return [a.so * 10n ** BigInt(mu - a.mu), b.so * 10n ** BigInt(mu - b.mu), mu];
  }

  static SoChuSo(n) {
    const tuyetDoi = n < 0n ? -n : n;
    return tuyetDoi === 0n ? 1 : tuyetDoi.toString().length;
  }

  /**
   * Làm tròn `so` (đang ở mũ `mu`) còn `soChuSo` chữ số có nghĩa, nửa chẵn (ngữ cảnh Python).
   * @param {bigint} so @param {number} mu @param {boolean} [conDu] còn phần dư khác 0 bị cắt trước đó
   */
  static ChuanHoa(so, mu, conDu = false) {
    const thua = SoThapPhan.SoChuSo(so) - SoThapPhan.DO_CHINH_XAC;
    if (thua > 0 || conDu) {
      const bo = BigInt(Math.max(thua, 0));
      const chia = 10n ** bo;
      const am = so < 0n;
      const tuyetDoi = am ? -so : so;
      let thuong = tuyetDoi / chia;
      const du = tuyetDoi % chia;
      if (bo > 0n) {
        const haiDu = du * 2n;
        if (haiDu > chia || (haiDu === chia && (conDu || thuong % 2n === 1n))) thuong += 1n;
      }
      so = am ? -thuong : thuong;
      mu -= Number(bo);
    }
    if (mu < 0) { so *= 10n ** BigInt(-mu); mu = 0; }
    return new SoThapPhan(so, mu).BoSoKhongCuoi();
  }

  /** Bỏ số 0 thừa ở phần lẻ (giá trị không đổi). */
  BoSoKhongCuoi() {
    let { so, mu } = this;
    while (mu > 0 && so % 10n === 0n) { so /= 10n; mu -= 1; }
    return new SoThapPhan(so, mu);
  }

  /** @param {SoThapPhan} b */
  Cong(b) {
    const [x, y, mu] = SoThapPhan.CungMu(this, b);
    return SoThapPhan.ChuanHoa(x + y, mu);
  }

  /** @param {SoThapPhan} b */
  Tru(b) {
    const [x, y, mu] = SoThapPhan.CungMu(this, b);
    return SoThapPhan.ChuanHoa(x - y, mu);
  }

  /** @param {SoThapPhan} b */
  Nhan(b) {
    return SoThapPhan.ChuanHoa(this.so * b.so, this.mu + b.mu);
  }

  /**
   * @param {SoThapPhan} b
   * @throws {Error} chia cho 0
   */
  Chia(b) {
    if (b.so === 0n) throw new Error('Chia cho 0');
    if (this.so === 0n) return SoThapPhan.KHONG;
    const k = Math.max(0, SoThapPhan.DO_CHINH_XAC + 12 + SoThapPhan.SoChuSo(b.so) - SoThapPhan.SoChuSo(this.so));
    const tu = this.so * 10n ** BigInt(k);
    const thuong = tu / b.so;
    const du = tu % b.so;
    return SoThapPhan.ChuanHoa(thuong, k + this.mu - b.mu, du !== 0n);
  }

  Am() { return new SoThapPhan(-this.so, this.mu); }

  TuyetDoi() { return this.so < 0n ? this.Am() : this; }

  /** @param {SoThapPhan} b @returns {-1|0|1} */
  SoSanh(b) {
    const [x, y] = SoThapPhan.CungMu(this, b);
    return x < y ? -1 : x > y ? 1 : 0;
  }

  /** @param {SoThapPhan} b */
  Bang(b) { return this.SoSanh(b) === 0; }

  LaKhong() { return this.so === 0n; }

  LaAm() { return this.so < 0n; }

  /**
   * Làm tròn nửa lên (xa số 0) tới `soLe` chữ số thập phân; giữ đúng `soLe` chữ số lẻ.
   * @param {number} [soLe]
   */
  LamTron(soLe = 2) {
    if (this.mu <= soLe) return new SoThapPhan(this.so * 10n ** BigInt(soLe - this.mu), soLe);
    const chia = 10n ** BigInt(this.mu - soLe);
    const am = this.so < 0n;
    const tuyetDoi = am ? -this.so : this.so;
    let thuong = tuyetDoi / chia;
    if ((tuyetDoi % chia) * 2n >= chia) thuong += 1n;
    return new SoThapPhan(am ? -thuong : thuong, soLe);
  }

  /** @returns {bigint} phần nguyên (cắt về 0) */
  PhanNguyen() {
    return this.so / 10n ** BigInt(this.mu);
  }

  /** Chuỗi kiểu máy với đúng `mu` chữ số lẻ: "-1234.50". */
  toString() {
    const am = this.so < 0n;
    let chu = (am ? -this.so : this.so).toString();
    if (this.mu > 0) {
      chu = chu.padStart(this.mu + 1, '0');
      chu = `${chu.slice(0, -this.mu)}.${chu.slice(-this.mu)}`;
    }
    return (am ? '-' : '') + chu;
  }

  toJSON() { return this.toString(); }
}
