import { BoChuaDichVu } from './BoChuaDichVu.js';
import { BusSuKien } from './BusSuKien.js';
import { NhatKy } from './NhatKy.js';
import { DongHo } from './DongHo.js';
import { BoSinhMa } from './BoSinhMa.js';
import { CongNenTang } from '../cong/CongNenTang.js';
import { KhoDuLieuTrinhDuyet } from '../cong/KhoDuLieuTrinhDuyet.js';
import { KhoDuLieuClaudeAi } from '../cong/KhoDuLieuClaudeAi.js';
import { NguoiDungHienTai } from '../cong/NguoiDungHienTai.js';
import { TaiXuong } from '../cong/TaiXuong.js';
import { BoNhoTam } from '../cong/BoNhoTam.js';
import { KhoTinh } from '../cong/KhoTinh.js';
import { BoChonTroLy } from '../tro-ly/BoChonTroLy.js';
import { KhoCauHinh } from '../nghiep-vu/kho/KhoCauHinh.js';
import { DichVuRaSoat } from '../dich-vu/DichVuRaSoat.js';
import { DichVuTroLy } from '../dich-vu/DichVuTroLy.js';
import { DichVuTongHop } from '../dich-vu/DichVuTongHop.js';
import { DichVuThuVien } from '../dich-vu/DichVuThuVien.js';
import { DichVuCauHinh } from '../dich-vu/DichVuCauHinh.js';
import { DichVuNguoiDung } from '../dich-vu/DichVuNguoiDung.js';
import { DichVuMau } from '../dich-vu/DichVuMau.js';
import { DichVuSoanThao } from '../dich-vu/DichVuSoanThao.js';

const THONG_BAO_BI_NHUNG_KHUNG = 'Trang này chỉ chạy khi mở trực tiếp. Hãy gõ địa chỉ trang vào thanh địa chỉ của trình duyệt.';

/**
 * Gốc ghép thành phần (QĐ-22): nhận biết môi trường, lấy khả năng nền tảng, đăng ký mọi đối tượng dùng chung,
 * rồi gắn giao diện. Kiểm thử gọi `TaoBoChua` với bản giả.
 */
export class UngDung {
  /**
   * @param {{moiTruong:'DocLap'|'ClaudeAi', khoDuLieu:object, loaiKho?:string, dongHo?:object, boSinhMa?:object,
   *   nguoiDung?:object, taiXuong?:object, boNhoTam?:object, khoTinh?:object, sample?:Function|null, maTroLyDaChon?:string|null, lienKetClaudeAi?:string|null}} vao
   * @returns {BoChuaDichVu}
   */
  static TaoBoChua(vao) {
    const boChua = new BoChuaDichVu();
    const dongHo = vao.dongHo || new DongHo();
    boChua
      .DangKyGiaTri('moiTruong', vao.moiTruong)
      .DangKyGiaTri('lienKetClaudeAi', vao.lienKetClaudeAi || null)
      .DangKyGiaTri('loaiKho', vao.loaiKho || (vao.moiTruong === 'ClaudeAi' ? 'ClaudeAi' : 'TrinhDuyet'))
      .DangKyGiaTri('khoDuLieu', vao.khoDuLieu)
      .DangKyGiaTri('dongHo', dongHo)
      .DangKyGiaTri('boSinhMa', vao.boSinhMa || new BoSinhMa())
      .DangKyGiaTri('nhatKy', new NhatKy(dongHo))
      .DangKyGiaTri('bus', new BusSuKien())
      .DangKyGiaTri('nguoiDung', vao.nguoiDung || new NguoiDungHienTai(null))
      .DangKyGiaTri('taiXuong', vao.taiXuong || new TaiXuong(null))
      .DangKyGiaTri('boNhoTam', vao.boNhoTam || new BoNhoTam())
      .DangKyGiaTri('khoTinh', vao.khoTinh || new KhoTinh())
      .DangKyGiaTri('boChonTroLy', new BoChonTroLy({ moiTruong: vao.moiTruong, sample: vao.sample || null, maDaChon: vao.maTroLyDaChon || null }))
      .DangKy('dichVuRaSoat', (b) => new DichVuRaSoat(b))
      .DangKy('dichVuTroLy', (b) => new DichVuTroLy(b))
      .DangKy('dichVuTongHop', (b) => new DichVuTongHop(b))
      .DangKy('dichVuThuVien', (b) => new DichVuThuVien(b))
      .DangKy('dichVuCauHinh', (b) => new DichVuCauHinh(b))
      .DangKy('dichVuNguoiDung', (b) => new DichVuNguoiDung(b))
      .DangKy('dichVuMau', (b) => new DichVuMau(b))
      .DangKy('dichVuSoanThao', (b) => new DichVuSoanThao(b));
    return boChua;
  }

  /**
   * Khởi động trong trình duyệt: chọn kho theo môi trường (claude.ai thiếu `user`/`db` → IndexedDB).
   * @returns {Promise<BoChuaDichVu>}
   */
  static async KhoiDongNen() {
    const cong = new CongNenTang();
    const moiTruong = cong.LayMoiTruong();
    let khoDuLieu = new KhoDuLieuTrinhDuyet();
    let loaiKho = 'TrinhDuyet';
    let nguoiDung = new NguoiDungHienTai(null);
    let taiXuong = new TaiXuong(null);
    let sample = null;
    if (moiTruong === 'ClaudeAi') {
      const [user, db, downloads, samp] = await Promise.all(['user', 'db', 'downloads', 'sample'].map((t) => cong.LayNangLuc(t)));
      sample = typeof samp === 'function' ? samp : null;
      if (downloads) taiXuong = new TaiXuong(downloads);
      if (user) {
        nguoiDung = new NguoiDungHienTai(user);
        const id = await nguoiDung.LayId();
        if (db && id) {
          khoDuLieu = new KhoDuLieuClaudeAi(db, id);
          loaiKho = 'ClaudeAi';
        }
      }
    }
    let maTroLyDaChon = null;
    try {
      const daChon = await new KhoCauHinh(khoDuLieu).DocTuyChon('troLyDangChon');
      maTroLyDaChon = daChon ? daChon.ma : null;
    } catch { /* kho chưa sẵn sàng: dùng mặc định */ }
    const lienKetClaudeAi = cong.LayLienKetBanClaudeAi();
    const boChua = UngDung.TaoBoChua({ moiTruong, khoDuLieu, loaiKho, nguoiDung, taiXuong, sample, maTroLyDaChon, lienKetClaudeAi });
    boChua.Lay('dichVuRaSoat').DonDep();
    return boChua;
  }

  /** Điểm vào của `index.html`. */
  static async ChayTrongTrinhDuyet() {
    const goc = globalThis.document.getElementById('ung-dung');
    if (new CongNenTang().BiNhungKhungTraiPhep()) {
      UngDung.BaoBiNhungKhung(goc);
      return null;
    }
    const boChua = await UngDung.KhoiDongNen();
    const { GiaoDienChinh } = await import('../giao-dien/GiaoDienChinh.js');
    new GiaoDienChinh(boChua, goc).KhoiDong();
    return boChua;
  }

  /**
   * Bản độc lập bị nhúng khung (QĐ-36): không khởi động, chỉ báo cho người dùng.
   * @param {HTMLElement} goc
   */
  static BaoBiNhungKhung(goc) {
    const dong = goc.querySelector('.dan-nhap');
    if (dong) dong.textContent = THONG_BAO_BI_NHUNG_KHUNG;
  }
}

if (globalThis.document && globalThis.document.getElementById && globalThis.document.getElementById('ung-dung')) {
  UngDung.ChayTrongTrinhDuyet();
}
