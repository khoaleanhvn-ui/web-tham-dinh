import { BuocXuLy } from './BuocXuLy.js';
import { BoKiemTraTuDong } from '../kiem-tra/BoKiemTraTuDong.js';
import { BoNhanDienVanBan } from '../kiem-tra/BoNhanDienVanBan.js';
import { TrinhCanChinhTheThuc } from '../../van-ban/TrinhCanChinhTheThuc.js';
import { LoiUngDung } from '../../loi/LoiUngDung.js';

/** Bước 1: nhận diện văn bản (Đảng, mật – kể cả đầu, chân trang), loại văn bản; chạy bộ dò máy một lần. */
export class BuocTiepNhan extends BuocXuLy {
  get Ten() { return 'TiepNhan'; }

  /**
   * Kiểm chặn trước khi tạo phiên (AC-04, AC-18).
   * @throws {LoiUngDung} E_VAN_BAN_MAT, E_VAN_BAN_DANG
   */
  static async KiemTraChan(taiLieu) {
    const doanText = taiLieu.LayDanhSachDoan().map((d) => [d.chiSo, d.LayChu()]);
    const nd = new BoNhanDienVanBan().NhanDienDayDu(doanText, await taiLieu.LayDauChanTrang());
    if (nd.laVanBanMat) {
      throw new LoiUngDung('E_VAN_BAN_MAT', `Văn bản có dấu độ mật (${nd.viTriMat}). Không xử lý văn bản mật trên công cụ này.`, { viTri: nd.viTriMat });
    }
    if (nd.laVanBanDang) {
      throw new LoiUngDung('E_VAN_BAN_DANG', 'Đây là văn bản của Đảng (thể thức theo hướng dẫn của Đảng, không theo Nghị định 30). Công cụ không rà soát loại này.');
    }
    return nd;
  }

  async ChayPhanMay(phien, nguCanh) {
    const { taiLieu, cauHinh } = nguCanh;
    const doanText = taiLieu.LayDanhSachDoan().map((d) => [d.chiSo, d.LayChu()]);
    const loai = new BoNhanDienVanBan().DoanLoai(doanText);
    if (loai.loai) {
      phien.duLieu.vanBan.loai = BuocXuLy.VietHoaDau(loai.loai);
      phien.duLieu.loaiInHoa = loai.loai;
    }
    if (loai.trichYeu) phien.duLieu.vanBan.trich_yeu = loai.trichYeu;
    const mayKiem = await new BoKiemTraTuDong(cauHinh).ChayTatCa(taiLieu);
    phien.duLieu.mayKiem = mayKiem;
    // Đo thể thức tự căn chỉnh được (QĐ-49) – dùng ở bước Thể thức, không cần mở lại tệp
    phien.duLieu.dinhDangNd30 = await TrinhCanChinhTheThuc.Do(taiLieu);
    const canhBao = [...mayKiem.canh_bao];
    if (!loai.loai) canhBao.push('Chưa nhận ra tên loại văn bản ở đầu văn bản – kiểm tra nội dung theo danh mục chung.');
    phien.duLieu.canhBao = canhBao;
    return { canhBao };
  }
}
