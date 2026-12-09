import { BoCheDuLieuCaNhan } from './BoCheDuLieuCaNhan.js';
import { BoKiemTraNoiDung } from '../noi-dung/BoKiemTraNoiDung.js';
import { BoKiemTraNguon } from '../phap-ly/BoKiemTraNguon.js';
import { PhienRaSoat } from '../phien/PhienRaSoat.js';
import { LoiUngDung } from '../../loi/LoiUngDung.js';

/**
 * Gom các phần việc AI đang chờ của phiên thành `YeuCauAI` (dữ liệu thuần, không gọi AI).
 * Tầng Trợ lý dựng văn bản gói từ yêu cầu này.
 */
export class BoSoanYeuCauAI {
  static THU_TU = ['LamSach', 'TrichPhepTinh', 'NoiDung', 'PhapLy'];

  /** Phần việc đang chờ (bước ở trạng thái Chờ AI). */
  static LayPhanViecCho(phien, { gomLamSach = true } = {}) {
    return BoSoanYeuCauAI.THU_TU.filter((pv) => phien.LayTrangThai(PhienRaSoat.BUOC_CUA_PHAN_VIEC[pv]) === 'ChoAI')
      .filter((pv) => gomLamSach || pv !== 'LamSach');
  }

  /**
   * @param {PhienRaSoat} phien
   * @param {{cauHinh:object, tuyChon?:{gomLamSach?:boolean, cheDuLieuCaNhan?:boolean}}} vao
   * @returns {{yeuCau:object, bangThay:object[], viTriDuLieuCaNhan:object[]}}
   * @throws {LoiUngDung} E_DAU_VAO khi không còn phần việc AI nào chờ
   */
  static Soan(phien, { cauHinh, tuyChon = {} }) {
    const cheDuLieu = tuyChon.cheDuLieuCaNhan !== false;
    const cacPhanViec = BoSoanYeuCauAI.LayPhanViecCho(phien, tuyChon);
    if (!cacPhanViec.length) throw new LoiUngDung('E_DAU_VAO', 'Không còn phần việc nào chờ AI. Chạy các bước trước, hoặc bật lại phần Làm sạch.');
    const che = new BoCheDuLieuCaNhan();
    const viTriDuLieuCaNhan = [];
    const Che = (chu, doan = null) => {
      if (!cheDuLieu) return chu;
      const r = che.Che(chu);
      for (const v of r.viTri) viTriDuLieuCaNhan.push({ doan, ...v });
      return r.chu;
    };
    const dl = phien.duLieu;
    const cacDoan = dl.cacDoan.filter((d) => d.text.trim()).map((d) => ({ doan: d.doan, text: Che(d.text, d.doan) }));
    const phuLuc = {};
    if (cacPhanViec.includes('LamSach')) {
      phuLuc.mayDaSua = dl.muc.filter((m) => m.nguonGoc === 'May' && m.loai === 'sua_doi' && m.trangThai === 'DaChapNhan')
        .map((m) => Che(`[${m.duLieu.doan}] "${m.duLieu.cu}" → "${m.duLieu.moi}" (${m.duLieu.nhom})`));
      phuLuc.phatHienChuaChac = (dl.mayKiem.phat_hien || []).filter((p) => p.chac_chan === false)
        .map((p) => Che(`[${p.doan}] "${p.cu}"${p.moi ? ` → "${p.moi}"` : ''} (${p.nhom}): ${p.ly_do}`));
    }
    if (cacPhanViec.includes('PhapLy')) {
      const doiChieu = new Map((dl.doiChieuThuVien || []).map((x) => [`${x.doan}|${x.so_hieu}`, x]));
      phuLuc.vanBanVienDan = (dl.mayKiem.van_ban_vien_dan || []).map((v) => {
        const dc = doiChieu.get(`${v.doan}|${v.so_hieu}`);
        const thuVien = dc && dc.trangThai !== 'KhongCo' ? ` [thư viện đơn vị: ${dc.hieuLuc}]` : '';
        return Che(`[${v.doan}] ${v.loai}${v.so_hieu ? ` số ${v.so_hieu}` : ' (chưa ghi số)'}${v.ngay ? ` ngày ${v.ngay}` : ''}${thuVien}: "${v.ngu_canh}"`);
      });
    }
    const yeuCau = {
      phienId: phien.phienId,
      loaiGoi: 'RaSoat',
      cacPhanViec,
      cacDoan,
      danY: BoKiemTraNoiDung.TaoDanY(cacDoan),
      phuLuc,
      thamSo: {
        LOAI_VAN_BAN: dl.vanBan.loai || 'chưa rõ',
        DANH_MUC_KIEM_TRA: BoKiemTraNoiDung.LayDanhMucKiemTra(dl.loaiInHoa || ''),
        NGUON_HOP_LE: new BoKiemTraNguon(cauHinh.nguon_tra_cuu).LayDongNguonHopLe(),
      },
      cheDuLieuCaNhan: cheDuLieu,
    };
    return { yeuCau, bangThay: che.bangThay, viTriDuLieuCaNhan };
  }

  /**
   * Yêu cầu AI lập bảng số liệu (U2, phần việc LapBangSoLieu).
   * @param {import('../phien/PhienTongHop.js').PhienTongHop} phienTongHop
   */
  static SoanTongHop(phienTongHop, { tuyChon = {} } = {}) {
    const che = new BoCheDuLieuCaNhan();
    const cheDuLieu = tuyChon.cheDuLieuCaNhan !== false;
    const Che = (s) => (cheDuLieu ? che.Che(s).chu : s);
    const dl = phienTongHop.duLieu;
    const cacDong = dl.ungVienSo.map((u, k) => Che(`[${k + 1}] ${u.file} · ${u.vi_tri} · số ${u.so}${u.don_vi ? ` ${u.don_vi}` : ''} · gợi ý ${u.nhan_goi_y} · “${u.cau}”`));
    const choTrong = dl.choTrong.map((c) => Che(`[${c.doan}] lần ${c.lan}: “${c.ngu_canh}”`));
    const yeuCau = {
      phienId: dl.phienTongHopId,
      loaiGoi: 'TongHop',
      cacPhanViec: ['LapBangSoLieu'],
      cacDoan: [],
      danY: [],
      phuLuc: { ungVienSo: cacDong, choTrong, nguon: dl.cacTep.map((t, k) => `${t.laMoc ? 'M' : `N${k + 1}`}: ${t.tenTep}${t.laMoc ? ' (báo cáo kỳ trước – mốc lũy kế)' : ''}`) },
      thamSo: {},
      cheDuLieuCaNhan: cheDuLieu,
    };
    return { yeuCau, bangThay: che.bangThay };
  }
}
