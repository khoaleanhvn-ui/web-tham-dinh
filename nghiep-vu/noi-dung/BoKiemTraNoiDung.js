import danhMuc from '../../du-lieu/danh-muc-loai-van-ban.json' with { type: 'json' };

/**
 * Sinh dữ liệu cho phần việc AI `NoiDung`: danh mục kiểm tra theo loại văn bản và dàn ý (đề mục + câu đầu mỗi đoạn).
 * Kết quả AI về nội dung luôn là đề xuất.
 */
export class BoKiemTraNoiDung {
  static DO_DAI_CAU_DAU = 200;

  /**
   * @param {string} loaiInHoa tên loại in hoa ("TỜ TRÌNH") hoặc rỗng
   * @returns {string} danh mục kiểm tra (văn bản thường)
   */
  static LayDanhMucKiemTra(loaiInHoa) {
    const ra = [];
    for (const [tieuDe, apDung] of Object.entries(danhMuc.ap_dung)) {
      if (apDung.includes('*') || (loaiInHoa && apDung.includes(loaiInHoa))) ra.push(`${tieuDe}:\n${danhMuc.muc[tieuDe]}`);
    }
    return ra.join('\n');
  }

  /** Đề mục (dòng ngắn, đánh số La Mã/số/chữ, in hoa) giữ nguyên; đoạn khác lấy câu đầu. */
  static LaDeMuc(text) {
    const t = text.trim();
    return t.length <= 120 && (/^([IVXLC]+\.|\p{Nd}+(\.\p{Nd}+)*\.?\s|[a-zđ]\)\s|Điều\s+\p{Nd}+|Chương\s|Mục\s)/u.test(t) || (t === t.toUpperCase() && /\p{L}/u.test(t)));
  }

  /**
   * @param {Array<{doan:number, text:string}>} cacDoan
   * @returns {Array<{doan:number, text:string}>}
   */
  static TaoDanY(cacDoan) {
    const ra = [];
    for (const d of cacDoan) {
      const t = d.text.trim();
      if (!t) continue;
      if (BoKiemTraNoiDung.LaDeMuc(t)) { ra.push({ doan: d.doan, text: t }); continue; }
      const m = /^[\s\S]*?[.;:!?](?=\s|$)/u.exec(t);
      let cau = m ? m[0] : t;
      if (cau.length > BoKiemTraNoiDung.DO_DAI_CAU_DAU) cau = `${cau.slice(0, BoKiemTraNoiDung.DO_DAI_CAU_DAU)}…`;
      ra.push({ doan: d.doan, text: cau === t ? t : `${cau} […]` });
    }
    return ra;
  }
}
