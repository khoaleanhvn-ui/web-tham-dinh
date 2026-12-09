/**
 * Tra cứu thư viện văn bản của đơn vị: theo số hiệu, từ khoá; lấy điều, khoản.
 * Dùng cho `DichVuThuVien.TraCuu/LayDieuKhoan` và làm công cụ cho Claude trực tiếp.
 */
export class CongCuTraCuuThuVien {
  /** @param {object[]} thuVien danh sách VanBanPhapLuat */
  constructor(thuVien) {
    this.thuVien = thuVien || [];
  }

  static BoDau(s) {
    return String(s || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gu, 'd').replace(/Đ/gu, 'D').toLowerCase();
  }

  /** @returns {object[]} văn bản tóm tắt khớp */
  TraCuu({ tuKhoa = '', soHieu = '', chiConHieuLuc = false } = {}) {
    const tk = CongCuTraCuuThuVien.BoDau(tuKhoa).trim();
    const sh = String(soHieu).replace(/\s+/gu, '').toUpperCase();
    return this.thuVien.filter((v) => (!sh || v.soHieu.replace(/\s+/gu, '').toUpperCase().includes(sh))
      && (!tk || CongCuTraCuuThuVien.BoDau(`${v.soHieu} ${v.loai} ${v.trichYeu} ${v.coQuanBanHanh}`).includes(tk))
      && (!chiConHieuLuc || v.hieuLuc === 'ConHieuLuc'))
      .map((v) => CongCuTraCuuThuVien.TomTat(v));
  }

  static TomTat(v) {
    return {
      id: v.id, soHieu: v.soHieu, loai: v.loai, coQuanBanHanh: v.coQuanBanHanh, ngayBanHanh: v.ngayBanHanh,
      trichYeu: v.trichYeu, hieuLuc: v.hieuLuc, vanBanThayThe: v.vanBanThayThe, nguonUrl: v.nguonUrl, soDieu: (v.cacDieu || []).length, laKhoTinh: Boolean(v.laKhoTinh),
    };
  }

  /** @returns {{trichDan:string, viTri:string}|null} */
  LayDieuKhoan(vanBanId, dieu, khoan) {
    const v = this.thuVien.find((x) => x.id === vanBanId);
    if (!v) return null;
    if (!dieu) return { trichDan: `${v.loai} số ${v.soHieu} ${v.trichYeu}`.trim(), viTri: v.soHieu };
    const d = (v.cacDieu || []).find((x) => x.dieu === Number(dieu));
    if (!d) return null;
    let noiDung = d.noiDung;
    if (khoan) {
      const dong = d.noiDung.split('\n');
      const k = dong.findIndex((x) => x.startsWith(`${khoan}.`));
      if (k >= 0) {
        const sau = dong.slice(k + 1).findIndex((x) => /^\p{Nd}+\./u.test(x));
        noiDung = dong.slice(k, sau < 0 ? undefined : k + 1 + sau).join('\n');
      }
    }
    return { trichDan: `Điều ${d.dieu}. ${d.tieuDe}\n${noiDung}`.trim(), viTri: `${khoan ? `Khoản ${khoan} ` : ''}Điều ${d.dieu} ${v.loai} số ${v.soHieu}` };
  }
}
