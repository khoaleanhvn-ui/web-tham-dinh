import { DichVuCoSo } from './DichVuCoSo.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';

/** Người dùng hiện tại, môi trường chạy. */
export class DichVuNguoiDung extends DichVuCoSo {
  /** → {id, vaiTro, moiTruong, cheDoQuanTri} */
  LayNguoiDungHienTai(yeuCau = {}) {
    return this.BocPhanHoi('DichVuNguoiDung.LayNguoiDungHienTai', yeuCau, async () => {
      const moiTruong = this.boChua.Lay('moiTruong');
      const nd = this.boChua.Lay('nguoiDung');
      const id = await nd.LayId();
      if (!id) throw new LoiUngDung('E_CHUA_DANG_NHAP', 'Chưa nhận ra người dùng claude.ai. Đăng nhập rồi mở lại trang.');
      const laQuanTri = await nd.LaQuanTri();
      return { id, vaiTro: laQuanTri ? 'QuanTri' : 'NguoiDung', moiTruong, cheDoQuanTri: laQuanTri, khoDuLieu: this.boChua.Lay('loaiKho') };
    });
  }
}
