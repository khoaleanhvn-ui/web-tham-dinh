/**
 * Kiểm nguồn pháp lý AI dẫn (QĐ-11): tên miền thuộc danh sách `nguon_tra_cuu`, https.
 * Link hợp lệ → giữ mức AI đề nghị, ghi "AI dẫn …, chưa mở kiểm"; không có link hợp lệ → "Cần xác minh".
 */
export class BoKiemTraNguon {
  /** @param {Array<{thu_tu:number, ten:string, mien:string[]}>} nguonTraCuu */
  constructor(nguonTraCuu) {
    this.nguonTraCuu = nguonTraCuu || [];
  }

  /** Lấy tên máy chủ của một địa chỉ http(s) bằng biểu thức (không cần API URL của nền tảng). */
  static LayMien(lienKet) {
    const m = /^https?:\/\/(?:[^@/\s]*@)?([^/:?#\s]+)/iu.exec(lienKet);
    return m ? m[1].toLowerCase().replace(/\.$/u, '') : null;
  }

  /**
   * @param {string} nguon
   * @returns {{loai:'hop-le'|'ngoai-danh-sach'|'khong-link', link?:string, tenNguon?:string, nhan:string}}
   */
  PhanLoai(nguon) {
    const cacLink = String(nguon || '').match(/https?:\/\/[^\s)"'<>]+/giu) || [];
    if (!cacLink.length) return { loai: 'khong-link', nhan: 'Cần xác minh (không có link)' };
    for (const link of cacLink) {
      const mien = BoKiemTraNguon.LayMien(link);
      if (!mien) continue;
      const khop = this.nguonTraCuu.find((n) => (n.mien || []).some((d) => mien === d || mien.endsWith(`.${d}`)));
      if (khop && /^https:\/\//iu.test(link)) {
        return { loai: 'hop-le', link, tenNguon: khop.ten, nhan: `hợp lệ – ${khop.ten}` };
      }
    }
    return { loai: 'ngoai-danh-sach', link: cacLink[0], nhan: 'Cần xác minh (link ngoài danh sách nguồn)' };
  }

  /**
   * Gắn nhãn cho một đề xuất pháp lý của AI (sửa tại chỗ).
   * @param {object} deXuat trường giai đoạn 1
   * @returns {{hopLe:boolean, canhBao:string|null}}
   */
  GanNhan(deXuat) {
    const pl = this.PhanLoai(deXuat.nguon);
    if (pl.loai === 'hop-le') {
      deXuat.nguon = `AI dẫn ${pl.link} (${pl.tenNguon}), chưa mở kiểm`;
      return { hopLe: true, canhBao: null };
    }
    const cu = deXuat.nguon ? ` Nguồn AI ghi: ${deXuat.nguon}.` : '';
    deXuat.muc_do = 'Cần xác minh';
    deXuat.nguon = pl.loai === 'khong-link' ? 'Chưa có nguồn hợp lệ' : `Ngoài danh sách nguồn: ${pl.link}`;
    deXuat.van_de = `${deXuat.van_de || ''} (Chưa xác minh được nguồn.${cu})`.trim();
    return { hopLe: false, canhBao: `${deXuat.neo || 'Đề xuất pháp lý'}: ${pl.nhan}` };
  }

  /** Danh sách nguồn có tên miền, dạng dòng cho lời nhắc. */
  LayDongNguonHopLe() {
    return this.nguonTraCuu.filter((n) => (n.mien || []).length).map((n) => `  ${n.thu_tu}. ${n.ten}: ${n.mien.join(', ')}`).join('\n');
  }
}
