import { KhoDuLieu } from './KhoDuLieu.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { CauHinhUngDung } from '../loi/CauHinhUngDung.js';

/**
 * Kho `db` của claude.ai (thiết kế mục 7.1, QĐ-17). Dữ liệu riêng ở `data/users/<id>/…`;
 * dữ liệu dùng chung (`cau-hinh/don-vi` – L-010, `cau-hinh/giao-dien` – QĐ-46, `thu-vien-van-ban/…`, `thu-vien-mau/…`)
 * mọi người đọc, chỉ chủ sở hữu ghi.
 * Không lưu nhị phân bản gốc.
 */
export class KhoDuLieuClaudeAi extends KhoDuLieu {
  /**
   * @param {object} db không gian tên `db` của nền tảng
   * @param {string} nguoiDungId
   */
  constructor(db, nguoiDungId) {
    super();
    this.db = db;
    this.nguoiDungId = nguoiDungId;
  }

  /** Kho riêng của người dùng (xoá được bằng "Xoá dữ liệu"). */
  static CAC_KHO_RIENG = ['phien', 'phienTongHop', 'troLy'];

  /** Đường dẫn bộ sưu tập riêng của người dùng. */
  DuongDanRieng(kho) {
    return `data/users/${this.nguoiDungId}/danh-sach/${kho}`;
  }

  /** Đường dẫn bộ sưu tập (số đoạn lẻ) cho một kho. */
  LayDuongDanBoSuuTap(kho) {
    switch (kho) {
      case 'thuVien': return 'thu-vien-van-ban';
      case 'mau': return 'thu-vien-mau';
      case 'cauHinh':
      case 'cauHinhChung':
      case 'giaoDien': return 'cau-hinh';
      default: return this.DuongDanRieng(kho);
    }
  }

  async CoThoiHan(hua) {
    const choToiDa = CauHinhUngDung.LayGiaTri('CHO_DU_LIEU_MS');
    let hen;
    const hetGio = new Promise((_, loi) => {
      hen = setTimeout(() => loi(new LoiUngDung('E_MAT_KET_NOI_DU_LIEU', 'Đang làm việc ngoại tuyến – kết quả chưa được lưu.')), choToiDa);
    });
    try {
      return await Promise.race([hua, hetGio]);
    } catch (loi) {
      if (loi instanceof LoiUngDung) throw loi;
      const ma = loi && loi.code;
      if (ma === 'quota_exceeded') throw new LoiUngDung('E_HET_DUNG_LUONG', 'Kho dữ liệu đã đầy. Hãy xoá bớt phiên cũ.');
      if (ma === 'invalid_argument') throw new LoiUngDung('E_KHONG_CO_QUYEN', 'Bạn không có quyền ghi dữ liệu này.');
      throw new LoiUngDung('E_MAT_KET_NOI_DU_LIEU', 'Không kết nối được kho dữ liệu.', { ma: ma || null });
    } finally {
      clearTimeout(hen);
    }
  }

  /** Bản ghi lưu kèm khoá vì mã tài liệu chỉ nhận một số ký tự. */
  static ChuanHoaKhoa(khoa) {
    return String(khoa).replace(/[^A-Za-z0-9_\-.~:@+]/gu, '_').slice(0, 180) || '_';
  }

  async DocTai(duongDan, khoa) {
    const anh = await this.CoThoiHan(this.db.collection(duongDan).doc(KhoDuLieuClaudeAi.ChuanHoaKhoa(khoa)).get());
    if (!anh.exists) return null;
    const duLieu = anh.data();
    return duLieu && Object.hasOwn(duLieu, 'giaTri') ? structuredClone(duLieu.giaTri) : null;
  }

  async Doc(kho, khoa) {
    const giaTri = await this.DocTai(this.LayDuongDanBoSuuTap(kho), khoa);
    // L-010: bản cũ lưu cấu hình đơn vị ở chỗ riêng; chưa có bản chung thì đọc bản cũ.
    if (giaTri === null && kho === 'cauHinh') return this.DocTai(this.DuongDanRieng('cauHinh'), khoa);
    return giaTri;
  }

  async Ghi(kho, khoa, giaTri) {
    if (kho === 'banGoc') return;
    await this.CoThoiHan(this.db.collection(this.LayDuongDanBoSuuTap(kho)).doc(KhoDuLieuClaudeAi.ChuanHoaKhoa(khoa)).set({ khoa: String(khoa), giaTri }));
  }

  async Xoa(kho, khoa) {
    if (kho === 'banGoc') return;
    await this.CoThoiHan(this.db.collection(this.LayDuongDanBoSuuTap(kho)).doc(KhoDuLieuClaudeAi.ChuanHoaKhoa(khoa)).delete());
  }

  async TruyVan(kho) {
    if (kho === 'banGoc') return [];
    return this.TruyVanTai(this.LayDuongDanBoSuuTap(kho));
  }

  async TruyVanTai(duongDan) {
    const anh = await this.CoThoiHan(this.db.collection(duongDan).limit(1000).get());
    return anh.docs.filter((d) => d.exists).map((d) => {
      const duLieu = d.data();
      return { khoa: String(duLieu.khoa || d.id), giaTri: structuredClone(duLieu.giaTri) };
    });
  }

  TheoDoi(kho, khoa, ham) {
    try {
      return this.db.collection(this.LayDuongDanBoSuuTap(kho)).doc(KhoDuLieuClaudeAi.ChuanHoaKhoa(khoa))
        .onSnapshot((anh) => ham(anh.exists ? structuredClone(anh.data().giaTri) : null), () => {});
    } catch {
      return () => {};
    }
  }

  /** Xoá dữ liệu riêng của người dùng (kể cả cấu hình kiểu cũ); dữ liệu dùng chung giữ nguyên (L-010). */
  async XoaTatCa() {
    for (const kho of [...KhoDuLieuClaudeAi.CAC_KHO_RIENG, 'cauHinh']) {
      const duongDan = this.DuongDanRieng(kho);
      for (const { khoa } of await this.TruyVanTai(duongDan)) {
        await this.CoThoiHan(this.db.collection(duongDan).doc(KhoDuLieuClaudeAi.ChuanHoaKhoa(khoa)).delete());
      }
    }
  }
}
