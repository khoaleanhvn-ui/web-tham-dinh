/**
 * Nhận diện văn bản Đảng, dấu độ mật (do_canh_bao) – quét thêm đầu trang, chân trang (AC-04, AC-18) –
 * và đoán loại văn bản từ tên loại ở đầu văn bản.
 */
export class BoNhanDienVanBan {
  static MAU_DANG = /ĐẢNG CỘNG SẢN VIỆT NAM|ĐẢNG BỘ|ĐẢNG UỶ|ĐẢNG ỦY|CHI BỘ|BAN CHẤP HÀNH/u;

  static MAU_MAT_DONG = /^\s*(MẬT|TỐI MẬT|TUYỆT MẬT)\s*$/u;

  static MAU_MAT_TRONG = /(?<![\p{L}\p{N}_])(TUYỆT MẬT|TỐI MẬT)(?![\p{L}\p{N}_])/u;

  static CAC_LOAI = ['TỜ TRÌNH', 'BÁO CÁO', 'KẾ HOẠCH', 'ĐỀ ÁN', 'DỰ ÁN', 'QUYẾT ĐỊNH', 'THÔNG BÁO', 'CHƯƠNG TRÌNH', 'HƯỚNG DẪN', 'CÔNG VĂN', 'GIẤY MỜI', 'BIÊN BẢN', 'NGHỊ QUYẾT'];

  /**
   * Cảnh báo như giai đoạn 1 (chỉ thân văn bản).
   * @param {Array<[number, string]>} doanText
   * @returns {string[]}
   */
  NhanDien(doanText) {
    const canhBao = [];
    const dau = doanText.slice(0, 15).map(([, t]) => t).join(' | ');
    if (BoNhanDienVanBan.MAU_DANG.test(dau)) {
      canhBao.push('VĂN BẢN ĐẢNG: ngoài phạm vi skill (thể thức theo hướng dẫn của Đảng, không theo NĐ 30). DỪNG và báo người dùng.');
    }
    for (const [i, t] of doanText.slice(0, 20)) {
      if (BoNhanDienVanBan.MAU_MAT_DONG.test(t) || BoNhanDienVanBan.MAU_MAT_TRONG.test(t)) {
        canhBao.push(`Đoạn ${i} có dấu độ mật '${t.trim()}': KHÔNG xử lý văn bản mật trên Claude. DỪNG và báo người dùng.`);
      }
    }
    return canhBao;
  }

  /**
   * Nhận diện đầy đủ: thân + đầu, chân trang.
   * @param {Array<[number, string]>} doanText
   * @param {Array<{loai:string, chu:string}>} dauChanTrang
   * @returns {{laVanBanDang:boolean, laVanBanMat:boolean, viTriMat:string|null, canhBao:string[]}}
   */
  NhanDienDayDu(doanText, dauChanTrang = []) {
    const canhBao = this.NhanDien(doanText);
    const laVanBanDang = canhBao.some((c) => c.startsWith('VĂN BẢN ĐẢNG'));
    let laVanBanMat = canhBao.some((c) => c.includes('dấu độ mật'));
    let viTriMat = laVanBanMat ? 'thân văn bản' : null;
    for (const phan of dauChanTrang) {
      for (const dong of phan.chu.split('\n')) {
        if (BoNhanDienVanBan.MAU_MAT_DONG.test(dong) || BoNhanDienVanBan.MAU_MAT_TRONG.test(dong)) {
          laVanBanMat = true;
          viTriMat = viTriMat || (phan.loai === 'dau' ? 'đầu trang' : 'chân trang');
        }
      }
    }
    return { laVanBanDang, laVanBanMat, viTriMat, canhBao };
  }

  /**
   * Đoán loại văn bản từ 12 đoạn đầu (dòng viết hoa toàn bộ là tên loại).
   * @param {Array<[number, string]>} doanText
   * @returns {{loai:string, trichYeu:string}}
   */
  DoanLoai(doanText) {
    const dau = doanText.slice(0, 12);
    for (let k = 0; k < dau.length; k += 1) {
      const t = dau[k][1].trim();
      const loai = BoNhanDienVanBan.CAC_LOAI.find((x) => t === x);
      if (loai) {
        let trichYeu = '';
        for (let j = k + 1; j < Math.min(dau.length, k + 3); j += 1) {
          const s = dau[j][1].trim();
          if (s) { trichYeu = s.replace(/^(Về việc|V\/v)\s*/u, ''); break; }
        }
        return { loai: loai[0] + loai.slice(1).toLowerCase(), trichYeu };
      }
    }
    return { loai: 'Văn bản', trichYeu: '' };
  }
}
