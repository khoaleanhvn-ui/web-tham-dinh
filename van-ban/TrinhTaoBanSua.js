import { TaiLieuDocx } from './TaiLieuDocx.js';
import { NutXml } from './NutXml.js';
import { TrinhSuaDoiTheoDoi } from './TrinhSuaDoiTheoDoi.js';
import { TrinhChuThich } from './TrinhChuThich.js';
import { TrinhTrangTheoDoi } from './TrinhTrangTheoDoi.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';

/**
 * Tạo bản dự thảo đã sửa (main() của ap_dung_sua_doi.py): chú thích ĐỀ XUẤT → sửa có theo dõi →
 * trang theo dõi → zoom 100%. Trả nhị phân .docx và nhật ký (mô tả vị trí, lỗi neo, chồng lấn).
 */
export class TrinhTaoBanSua {
  /**
   * @param {Uint8Array} nhiPhanGoc
   * @param {object} ketQua KetQuaRaSoat (sua_doi, de_xuat)
   * @param {{tacGia:string, ngay:string, gopNhomNho?:string[], khongPhuLuc?:boolean}} tuyChon
   * @returns {Promise<{nhiPhan:Uint8Array, baoCao:{soSua:number, soChuThich:number, moTaViTri:object, loi:string[], cacMaLoi:object[], cacMaDaApDung:string[]}}>}
   * @throws {LoiUngDung} E_XUAT_TEP khi không tạo được tệp
   */
  static async Tao(nhiPhanGoc, ketQua, tuyChon) {
    const taiLieu = await TaiLieuDocx.Mo(nhiPhanGoc);
    try {
      const goc = taiLieu.LayDanhSachDoan().map((d) => d.LayChu());
      const nhatKy = { goc, moTa: new Map(), loi: [] };
      const chuThich = await new TrinhChuThich({ tacGia: tuyChon.tacGia, ngay: tuyChon.ngay }).GanChuThich(taiLieu, ketQua.de_xuat || [], nhatKy);
      const sua = new TrinhSuaDoiTheoDoi({ tacGia: tuyChon.tacGia, ngay: tuyChon.ngay }).ApDung(taiLieu, ketQua.sua_doi || [], nhatKy);
      if (!tuyChon.khongPhuLuc) {
        new TrinhTrangTheoDoi().ThemTrang(taiLieu, TrinhTrangTheoDoi.LapDongBang(ketQua, nhatKy.moTa, tuyChon.gopNhomNho || []));
      }
      const caiDat = await taiLieu.LayPhanXml('word/settings.xml');
      if (caiDat) {
        const zoom = NutXml.ConDau(caiDat.documentElement, 'zoom');
        if (zoom && NutXml.LayThuocTinh(zoom, 'percent') === null) {
          NutXml.DatThuocTinh(zoom, 'percent', '100');
          taiLieu.DatPhanXml('word/settings.xml', caiDat);
        }
      }
      const nhiPhan = await taiLieu.XuatNhiPhan();
      return {
        nhiPhan,
        baoCao: {
          soSua: sua.soSua,
          soChuThich: chuThich.soChuThich,
          moTaViTri: Object.fromEntries(nhatKy.moTa),
          loi: nhatKy.loi,
          cacMaLoi: [...chuThich.cacMaLoi, ...sua.cacMaLoi],
          cacMaDaApDung: sua.cacMaDaApDung,
        },
      };
    } catch (loi) {
      if (loi instanceof LoiUngDung) throw loi;
      throw new LoiUngDung('E_XUAT_TEP', 'Chưa tạo được bản dự thảo đã sửa.', { loai: loi && loi.name ? loi.name : 'Loi' });
    }
  }

  /**
   * Chấp nhận mọi thay đổi có theo dõi (dùng để kiểm tra: xoá w:del, mở w:ins).
   * @param {import('./TaiLieuDocx.js').TaiLieuDocx} taiLieu
   */
  static ChapNhanThayDoi(taiLieu) {
    const than = taiLieu.LayThan();
    for (const del of NutXml.HauDue(than, 'del')) if (del.parentNode) del.parentNode.removeChild(del);
    for (const ins of NutXml.HauDue(than, 'ins')) {
      const cha = ins.parentNode;
      if (!cha) continue;
      while (ins.firstChild) cha.insertBefore(ins.firstChild, ins);
      cha.removeChild(ins);
    }
    taiLieu.DanhDauDaSua();
  }
}
