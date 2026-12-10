import { TaiLieuDocx } from '../../van-ban/TaiLieuDocx.js';
import { LoiUngDung } from '../../loi/LoiUngDung.js';

/** Chuyển .docx văn bản pháp luật thành `VanBanPhapLuat` (tách Điều, Khoản) để tra cứu. */
export class BoNapVanBan {
  static HIEU_LUC = ['ConHieuLuc', 'HetHieuLuc', 'HetMotPhan', 'ChuaCoHieuLuc', 'ChuaRo'];

  /**
   * @param {Uint8Array} nhiPhan
   * @param {{soHieu:string, loai?:string, coQuanBanHanh?:string, ngayBanHanh?:string, trichYeu?:string, hieuLuc?:string, nguonUrl?:string, vanBanThayThe?:string}} thongTin
   * @param {string} id
   * @returns {Promise<object>} VanBanPhapLuat
   */
  static async Nap(nhiPhan, thongTin, id) {
    if (!thongTin || !String(thongTin.soHieu || '').trim()) throw new LoiUngDung('E_DAU_VAO', 'Cần nhập số hiệu văn bản.');
    const taiLieu = await TaiLieuDocx.Mo(nhiPhan);
    const cacDoan = taiLieu.LayDanhSachDoan().map((d) => d.LayChu().trim()).filter(Boolean);
    return BoNapVanBan.TuChu(cacDoan, thongTin, id);
  }

  /** Tách Điều từ danh sách đoạn chữ. */
  static TuChu(cacDoan, thongTin, id) {
    const cacDieu = [];
    let hienTai = null;
    for (const t of cacDoan) {
      const m = /^Điều\s+(\p{Nd}+)\.?\s*(.*)$/u.exec(t);
      if (m) {
        hienTai = { dieu: Number(m[1]), tieuDe: m[2], noiDung: [] };
        cacDieu.push(hienTai);
      } else if (hienTai) {
        hienTai.noiDung.push(t);
      }
    }
    return {
      id,
      soHieu: String(thongTin.soHieu).trim(),
      loai: thongTin.loai || '',
      coQuanBanHanh: thongTin.coQuanBanHanh || '',
      ngayBanHanh: thongTin.ngayBanHanh || '',
      trichYeu: thongTin.trichYeu || '',
      hieuLuc: BoNapVanBan.HIEU_LUC.includes(thongTin.hieuLuc) ? thongTin.hieuLuc : 'ChuaRo',
      vanBanThayThe: thongTin.vanBanThayThe || '',
      nguonUrl: thongTin.nguonUrl || '',
      cacDieu: cacDieu.map((d) => ({ dieu: d.dieu, tieuDe: d.tieuDe, noiDung: d.noiDung.join('\n') })),
    };
  }
}
