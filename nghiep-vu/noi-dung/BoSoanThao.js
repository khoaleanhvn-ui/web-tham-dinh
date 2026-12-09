import { BoKiemTraNoiDung } from './BoKiemTraNoiDung.js';
import { BoCheDuLieuCaNhan } from '../ai/BoCheDuLieuCaNhan.js';

/**
 * Soạn từ mẫu (U6–U8, chặng 6) – phần nghiệp vụ, không gọi AI:
 * khung (dàn ý) của mẫu, trích văn bản ví dụ, soạn `YeuCauAI` phần việc `SoanDanY`,
 * khung dự thảo không dùng AI, chuẩn hoá dự thảo AI trả về.
 */
export class BoSoanThao {
  static LOAI_MAU = Object.freeze({
    BaoCaoTuan: 'Báo cáo tuần',
    BaoCaoThang: 'Báo cáo tháng',
    BaoCaoQuy: 'Báo cáo quý',
    BaoCaoNam: 'Báo cáo năm',
    KeHoach: 'Kế hoạch',
    DeAn: 'Đề án',
    Khac: 'Văn bản khác',
  });

  static KIEU_DOAN = ['TieuDe1', 'TieuDe2', 'Doan'];

  static GIOI_HAN_KHUNG = 3500;

  static GIOI_HAN_VI_DU = 2500;

  static SO_VI_DU_TOI_DA = 3;

  static SO_DOAN_TOI_DA = 400;

  /** Khung mặc định theo loại khi mẫu không có đề mục đánh số. */
  static KHUNG_MAC_DINH = Object.freeze({
    KeHoach: ['I. MỤC ĐÍCH, YÊU CẦU', 'II. NỘI DUNG, NHIỆM VỤ', 'III. KINH PHÍ THỰC HIỆN', 'IV. TỔ CHỨC THỰC HIỆN'],
    DeAn: ['I. SỰ CẦN THIẾT, CĂN CỨ XÂY DỰNG ĐỀ ÁN', 'II. MỤC TIÊU', 'III. NỘI DUNG, GIẢI PHÁP', 'IV. KINH PHÍ', 'V. TỔ CHỨC THỰC HIỆN'],
    BaoCao: ['I. KẾT QUẢ THỰC HIỆN', 'II. TỒN TẠI, HẠN CHẾ VÀ NGUYÊN NHÂN', 'III. NHIỆM VỤ TRỌNG TÂM THỜI GIAN TỚI', 'IV. KIẾN NGHỊ, ĐỀ XUẤT'],
    Khac: ['I. ', 'II. ', 'III. '],
  });

  static LaBaoCaoDinhKy(loai) {
    return String(loai).startsWith('BaoCao');
  }

  static NhomLoai(loai) {
    if (BoSoanThao.LaBaoCaoDinhKy(loai)) return 'BaoCao';
    return Object.hasOwn(BoSoanThao.KHUNG_MAC_DINH, loai) ? loai : 'Khac';
  }

  /** Tên loại in hoa cho dự thảo, ký hiệu loại theo Phụ lục III Nghị định 30/2020/NĐ-CP. */
  static TenLoai(loai) {
    const nhom = BoSoanThao.NhomLoai(loai);
    if (nhom === 'BaoCao') return { inHoa: 'BÁO CÁO', kyHieu: 'BC' };
    if (nhom === 'KeHoach') return { inHoa: 'KẾ HOẠCH', kyHieu: 'KH' };
    if (nhom === 'DeAn') return { inHoa: 'ĐỀ ÁN', kyHieu: 'ĐA' };
    return { inHoa: '', kyHieu: '' };
  }

  /** Đề mục lớn (I., II.) hay nhỏ (1., 2.) – null nếu không phải đề mục đánh số. */
  static KieuDeMuc(text) {
    const t = String(text).trim();
    if (t.length > 160) return null;
    if (/^(?:PHẦN|Phần)\s+[\p{L}\p{N}]+/u.test(t) || /^[IVXLC]+\.\s*\S/u.test(t)) return 'TieuDe1';
    if (/^\p{Nd}{1,2}\.\s*\S/u.test(t)) return 'TieuDe2';
    return null;
  }

  /**
   * Khung (dàn ý) của mẫu: đề mục giữ nguyên, đoạn khác lấy câu đầu.
   * @param {Array<{doan:number, text:string}>} cacDoan đoạn của tệp mẫu
   * @returns {string[]}
   */
  static TaoKhung(cacDoan) {
    const ra = [];
    let tong = 0;
    for (const d of BoKiemTraNoiDung.TaoDanY(cacDoan.filter((x) => x.text.trim()))) {
      const dong = d.text.replace(/\s+/gu, ' ').trim();
      if (tong + dong.length > BoSoanThao.GIOI_HAN_KHUNG) { ra.push('[…]'); break; }
      ra.push(dong);
      tong += dong.length + 1;
    }
    return ra;
  }

  /** Trích chữ văn bản ví dụ, cắt theo giới hạn. */
  static TrichViDu(cacDoan, gioiHan = BoSoanThao.GIOI_HAN_VI_DU) {
    const chu = cacDoan.map((d) => d.text.replace(/\s+/gu, ' ').trim()).filter(Boolean).join('\n');
    return chu.length > gioiHan ? `${chu.slice(0, gioiHan)} […]` : chu;
  }

  /**
   * Yêu cầu AI soạn dự thảo (phần việc `SoanDanY`).
   * @param {{duLieu:object}} phien PhienSoanThao
   * @param {object} mau MauVanBan (đã có `khung`, `viDu[].trich`)
   * @param {{tuyChon?:{cheDuLieuCaNhan?:boolean}}} [vao]
   * @returns {{yeuCau:object, bangThay:object[], viTriDuLieuCaNhan:object[]}}
   */
  static SoanYeuCau(phien, mau, { tuyChon = {} } = {}) {
    const cheDuLieu = tuyChon.cheDuLieuCaNhan !== false;
    const che = new BoCheDuLieuCaNhan();
    const viTriDuLieuCaNhan = [];
    const Che = (chu) => {
      if (!cheDuLieu) return chu;
      const r = che.Che(chu);
      for (const v of r.viTri) viTriDuLieuCaNhan.push({ doan: null, ...v });
      return r.chu;
    };
    const dl = phien.duLieu;
    const tenLoai = BoSoanThao.LOAI_MAU[mau.loai] || 'văn bản';
    const yeuCau = [`Loại văn bản: ${tenLoai}.`, `Chủ đề: ${Che(dl.chuDe)}`];
    if (dl.yeuCauBoSung) yeuCau.push(`Yêu cầu bổ sung: ${Che(dl.yeuCauBoSung)}`);
    if (mau.quyUoc) yeuCau.push(`Quy ước của đơn vị: ${Che(mau.quyUoc)}`);
    const viDu = [];
    (mau.viDu || []).slice(0, BoSoanThao.SO_VI_DU_TOI_DA).forEach((v, k) => {
      viDu.push(`# VĂN BẢN VÍ DỤ ${k + 1} (chỉ học bố cục, văn phong; không chép số liệu, tên riêng)`, Che(v.trich || ''));
    });
    return {
      yeuCau: {
        phienId: dl.phienSoanThaoId,
        loaiGoi: 'SoanThao',
        cacPhanViec: ['SoanDanY'],
        cacDoan: [],
        danY: [],
        phuLuc: { yeuCauSoan: yeuCau, khungMau: (mau.khung || []).map((d) => Che(d)), viDu },
        thamSo: { LOAI_VAN_BAN: tenLoai.toLowerCase() },
        cheDuLieuCaNhan: cheDuLieu,
      },
      bangThay: che.bangThay,
      viTriDuLieuCaNhan,
    };
  }

  /**
   * Khung dự thảo không dùng AI: đề mục đánh số của mẫu (hoặc khung mặc định theo loại), mỗi đề mục kèm chỗ cần soạn.
   * @returns {{tieuDe:string, doan:Array<{kieu:string, noiDung:string}>}}
   */
  static KhungKhongAI(mau, chuDe) {
    const deMuc = (mau.khung || []).map((t) => ({ kieu: BoSoanThao.KieuDeMuc(t), noiDung: t }))
      .filter((d) => d.kieu && !/\[…\]$/u.test(d.noiDung));
    const nguon = deMuc.length >= 2 ? deMuc : BoSoanThao.KHUNG_MAC_DINH[BoSoanThao.NhomLoai(mau.loai)].map((t) => ({ kieu: 'TieuDe1', noiDung: t }));
    const doan = [];
    nguon.forEach((d, k) => {
      doan.push(d);
      const sau = nguon[k + 1];
      if (!sau || sau.kieu === 'TieuDe1' || d.kieu === 'TieuDe2') doan.push({ kieu: 'Doan', noiDung: '[cần bổ sung nội dung]' });
    });
    return { tieuDe: String(chuDe || '').trim(), doan };
  }

  /**
   * Chuẩn hoá dự thảo AI trả về (đã kiểm lược đồ ở tầng Trợ lý).
   * @returns {{tieuDe:string, doan:Array<{kieu:string, noiDung:string}>}}
   */
  static ChuanHoaDuThao(duThao) {
    const doan = (Array.isArray(duThao && duThao.doan) ? duThao.doan : [])
      .filter((d) => d && BoSoanThao.KIEU_DOAN.includes(d.kieu) && typeof d.noiDung === 'string' && d.noiDung.trim())
      .slice(0, BoSoanThao.SO_DOAN_TOI_DA)
      .map((d) => ({ kieu: d.kieu, noiDung: d.noiDung.replace(/[ \t]+/gu, ' ').trim() }));
    return { tieuDe: String((duThao && duThao.tieuDe) || '').trim(), doan };
  }

  /**
   * Bảng nhãn khởi đầu cho kỳ mới: giữ danh sách chỉ tiêu (kèm chỗ điền) đã dùng lần trước với cùng mẫu.
   * @param {object} soLieu bảng nhãn mẫu của phiên tổng hợp mới
   * @param {object[]|null} chiTieuLanTruoc
   * @param {string} ky
   */
  static BangNhanKyMoi(soLieu, chiTieuLanTruoc, ky) {
    return { ...soLieu, ky_bao_cao: ky || soLieu.ky_bao_cao, chi_tieu: Array.isArray(chiTieuLanTruoc) ? JSON.parse(JSON.stringify(chiTieuLanTruoc)) : soLieu.chi_tieu };
  }
}
