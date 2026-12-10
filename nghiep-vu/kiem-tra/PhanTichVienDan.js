/** Trích số hiệu, ngày, loại văn bản viện dẫn (do_vien_dan). */
export class PhanTichVienDan {
  static SH_QPPL = /(?<![\p{Nd}/])(\p{Nd}{1,4})\/(\p{Nd}{4})\/([A-ZĐ][A-ZĐ0-9]*(?:-[A-ZĐ0-9]+)*)/gu;

  static SH_HC = /(?<![\p{Nd}/])(\p{Nd}{1,5})\/([A-ZĐ][A-ZĐa-z0-9]*(?:-[A-ZĐ0-9a-z]+)+)/gu;

  static SH_DANG = /(?<![\p{Nd}/])(\p{Nd}{1,4})-([A-ZĐ]{1,4})\/([A-ZĐ]+)/gu;

  static LOAI = /(Hiến pháp|Bộ luật|Luật|Pháp lệnh|Nghị quyết|Nghị định|Quyết định|Thông tư liên tịch|Thông tư|Chỉ thị|Kế hoạch|Công văn|Hướng dẫn|Thông báo|Kết luận|Chương trình|Đề án|Báo cáo|Tờ trình)/gu;

  /**
   * @param {number} i số đoạn
   * @param {string} text chữ của đoạn
   * @param {object[]} vv danh sách `van_ban_vien_dan` nhận kết quả
   */
  Trich(i, text, vv) {
    const laCanCu = /^\s*(Căn cứ|Thực hiện|Theo đề nghị|Xét đề nghị)/u.test(text);
    const da = [];
    for (const [mau, kieu] of [[PhanTichVienDan.SH_QPPL, 'QPPL/có năm'], [PhanTichVienDan.SH_HC, 'hành chính/cá biệt'], [PhanTichVienDan.SH_DANG, 'văn bản Đảng']]) {
      mau.lastIndex = 0;
      for (const m of text.matchAll(mau)) {
        const s = m.index;
        const e = s + m[0].length;
        if (da.some(([a, b]) => a <= s && s < b)) continue;
        da.push([s, e]);
        const truoc = text.slice(Math.max(0, s - 60), s);
        const loai = [...truoc.matchAll(PhanTichVienDan.LOAI)].map((x) => x[1]);
        const sau = text.slice(e, e + 220);
        const ngay = /ngày\s+(\p{Nd}{1,2}(?:\/\p{Nd}{1,2}\/\p{Nd}{4}|\s+tháng\s+\p{Nd}{1,2}\s+năm\s+\p{Nd}{4}))/u.exec(sau);
        vv.push({
          doan: i, so_hieu: m[0], kieu, loai: loai.length ? loai[loai.length - 1] : null,
          ngay: ngay ? ngay[1] : null, la_dong_can_cu: laCanCu,
          ngu_canh: text.slice(Math.max(0, s - 40), e + 160).trim(),
        });
      }
    }
    for (const m of text.matchAll(/(Bộ luật|Luật) ([A-ZĐÀ-Ỹ][^,;.()]{3,120}?)(?=\s+(?:số|ngày|năm)(?![\p{L}\p{N}_])|[,;.()]|$)/gu)) {
      const e = m.index + m[0].length;
      if (!/\p{Nd}+\/\p{Nd}{4}\/QH/u.test(text.slice(e, e + 30))) {
        vv.push({
          doan: i, so_hieu: null, kieu: 'luật (chưa ghi số)', loai: m[1], ngay: null, la_dong_can_cu: laCanCu,
          ngu_canh: text.slice(m.index, e + 80).trim(),
        });
      }
    }
  }
}
