import { BoThamDinhPhapLy } from './BoThamDinhPhapLy.js';

/**
 * Kiểm nguồn pháp lý AI dẫn (QĐ-11): tên miền thuộc danh sách `nguon_tra_cuu`, https.
 * Khớp thư viện của đơn vị → nguồn là thư viện; link hợp lệ → giữ mức AI đề nghị, ghi "AI dẫn ngày …, chưa mở kiểm"
 * (nguồn thứ cấp thì ghi thêm); không có link hợp lệ → "Cần xác minh".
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
   * Văn bản trong thư viện mà đề xuất nhắc tới số hiệu (so sau khi bỏ khoảng trắng, in hoa; trước số hiệu không phải chữ số).
   * @param {object} deXuat
   * @param {object[]} thuVien danh sách VanBanPhapLuat
   * @returns {object|null}
   */
  static KhopThuVien(deXuat, thuVien) {
    const chu = BoThamDinhPhapLy.ChuanHoaSoHieu([deXuat.can_cu, deXuat.neo, deXuat.van_de, deXuat.de_xuat].filter(Boolean).join(' '));
    for (const vb of thuVien || []) {
      const so = BoThamDinhPhapLy.ChuanHoaSoHieu(vb.soHieu);
      if (!so) continue;
      for (let k = chu.indexOf(so); k >= 0; k = chu.indexOf(so, k + 1)) {
        if (k === 0 || !/[0-9]/u.test(chu[k - 1])) return vb;
      }
    }
    return null;
  }

  /**
   * Gắn nhãn cho một đề xuất pháp lý của AI (sửa tại chỗ).
   * @param {object} deXuat trường giai đoạn 1
   * @param {{ngay?:string, thuVien?:object[]}} [nguCanh] ngày nhận (dd/mm/yyyy), thư viện văn bản của đơn vị
   * @returns {{hopLe:boolean, canhBao:string|null}}
   */
  GanNhan(deXuat, { ngay = null, thuVien = [] } = {}) {
    const vb = BoKiemTraNguon.KhopThuVien(deXuat, thuVien);
    if (vb) {
      deXuat.nguon = `Thư viện văn bản của đơn vị: ${vb.loai ? `${vb.loai} ` : ''}${vb.soHieu}`;
      return { hopLe: true, canhBao: null };
    }
    const pl = this.PhanLoai(deXuat.nguon);
    if (pl.loai === 'hop-le') {
      const thuCap = /thứ cấp/u.test(pl.tenNguon) ? '; nguồn thứ cấp, cần đối chiếu văn bản gốc' : '';
      deXuat.nguon = `AI dẫn${ngay ? ` ngày ${ngay}` : ''}: ${pl.link} (${pl.tenNguon}), chưa mở kiểm${thuCap}`;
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
