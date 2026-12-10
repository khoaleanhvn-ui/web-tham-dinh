/**
 * Đối chiếu văn bản viện dẫn (máy trích) với thư viện văn bản của đơn vị; sinh đề xuất máy và
 * danh sách còn phải tra cứu cho phần việc AI `PhapLy`.
 */
export class BoThamDinhPhapLy {
  static NHAN_HIEU_LUC = Object.freeze({
    ConHieuLuc: 'còn hiệu lực', HetHieuLuc: 'hết hiệu lực', HetMotPhan: 'hết hiệu lực một phần',
    ChuaCoHieuLuc: 'chưa có hiệu lực', ChuaRo: 'chưa rõ hiệu lực',
  });

  /** Chuẩn hoá số hiệu để so: bỏ khoảng trắng, in hoa, Đ thống nhất. */
  static ChuanHoaSoHieu(s) {
    return String(s || '').replace(/\s+/gu, '').toUpperCase();
  }

  /**
   * @param {object[]} vanBanVienDan kết quả PhanTichVienDan
   * @param {object[]} thuVien danh sách VanBanPhapLuat
   * @returns {{doiChieu:object[], deXuat:object[]}}
   */
  DoiChieu(vanBanVienDan, thuVien) {
    const theoSo = new Map((thuVien || []).map((v) => [BoThamDinhPhapLy.ChuanHoaSoHieu(v.soHieu), v]));
    const doiChieu = [];
    const deXuat = [];
    for (const vd of vanBanVienDan || []) {
      const vb = vd.so_hieu ? theoSo.get(BoThamDinhPhapLy.ChuanHoaSoHieu(vd.so_hieu)) : null;
      if (!vb) {
        doiChieu.push({ doan: vd.doan, so_hieu: vd.so_hieu, trangThai: 'KhongCo' });
        continue;
      }
      const nhan = BoThamDinhPhapLy.NHAN_HIEU_LUC[vb.hieuLuc] || 'chưa rõ hiệu lực';
      doiChieu.push({ doan: vd.doan, so_hieu: vd.so_hieu, trangThai: vb.hieuLuc === 'ConHieuLuc' ? 'KhopConHieuLuc' : 'KhopCanXem', vanBanId: vb.id, hieuLuc: nhan });
      if (['HetHieuLuc', 'HetMotPhan', 'ChuaCoHieuLuc'].includes(vb.hieuLuc)) {
        deXuat.push({
          doan: vd.doan, neo: vd.so_hieu, nhom: 'Pháp lý', muc_do: vb.hieuLuc === 'HetMotPhan' ? 'Cần xác minh' : 'Lỗi thời',
          van_de: `${vb.loai || 'Văn bản'} số ${vb.soHieu} ${nhan} (theo thư viện văn bản của đơn vị).`,
          de_xuat: vb.vanBanThayThe ? `Thay bằng ${vb.vanBanThayThe} (kiểm tra lại trước khi sửa).` : 'Thay bằng văn bản đang có hiệu lực.',
          can_cu: `${vb.loai || 'Văn bản'} số ${vb.soHieu}${vb.trichYeu ? ` ${vb.trichYeu}` : ''}`,
          nguon: `Thư viện văn bản của đơn vị${vb.nguonUrl ? ` (${vb.nguonUrl})` : ''}`,
        });
      }
    }
    return { doiChieu, deXuat };
  }
}
