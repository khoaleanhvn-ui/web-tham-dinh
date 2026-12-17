import { LoiUngDung } from '../loi/LoiUngDung.js';
import { CauHinhUngDung } from '../loi/CauHinhUngDung.js';

/** Đọc tệp người dùng chọn; kiểm giới hạn kích thước, giải nén (chống bom nén – mục 9). */
export class TrinhDocTep {
  /**
   * @param {File|Blob|ArrayBuffer|Uint8Array} tep
   * @returns {Promise<Uint8Array>}
   */
  static async DocNhiPhan(tep) {
    if (tep instanceof Uint8Array) return tep;
    if (tep instanceof ArrayBuffer) return new Uint8Array(tep);
    if (tep && typeof tep.arrayBuffer === 'function') return new Uint8Array(await tep.arrayBuffer());
    throw new LoiUngDung('E_DAU_VAO', 'Không đọc được tệp đã chọn.');
  }

  /**
   * Đọc tệp đi kèm trang (cùng nguồn), vd. văn bản thử. Node: đọc từ đĩa.
   * Máy chủ không phục vụ đuôi tệp (vd. `.docx` trên claude.ai) thì đọc bản `<tệp>.json` {base64} cạnh đó (QĐ-44).
   * @param {URL} diaChi
   * @returns {Promise<Uint8Array>}
   */
  static async DocTuDiaChi(diaChi) {
    if (diaChi.protocol === 'file:') {
      const { readFile } = await import('node:fs/promises');
      return new Uint8Array(await readFile(diaChi));
    }
    const phanHoi = await fetch(diaChi).catch(() => null);
    if (phanHoi && phanHoi.ok) return new Uint8Array(await phanHoi.arrayBuffer());
    const banJson = await fetch(new URL(`${diaChi.pathname.split('/').pop()}.json`, diaChi)).catch(() => null);
    if (!banJson || !banJson.ok) throw new LoiUngDung('E_DAU_VAO', 'Không mở được văn bản thử.');
    return TrinhDocTep.GiaiMaBase64((await banJson.json()).base64);
  }

  /**
   * @param {string} chuoi base64
   * @returns {Uint8Array}
   */
  static GiaiMaBase64(chuoi) {
    if (typeof chuoi !== 'string') throw new LoiUngDung('E_DAU_VAO', 'Không mở được văn bản thử.');
    const nhiPhan = atob(chuoi);
    const ra = new Uint8Array(nhiPhan.length);
    for (let i = 0; i < nhiPhan.length; i += 1) ra[i] = nhiPhan.charCodeAt(i);
    return ra;
  }

  /**
   * @param {number} kichThuoc byte
   * @param {number} [gioiHanMb]
   */
  static KiemTraKichThuoc(kichThuoc, gioiHanMb = CauHinhUngDung.LayGiaTri('GIOI_HAN_TEP_MB')) {
    if (kichThuoc > gioiHanMb * 1024 * 1024) {
      throw new LoiUngDung('E_TEP_QUA_LON', `Tệp lớn hơn ${gioiHanMb} MB. Hãy tách tệp hoặc giảm ảnh trong tệp.`, { gioiHanMb });
    }
  }

  /**
   * Kiểm tổng kích thước giải nén và số phần của gói ZIP đã mở.
   * @param {object} zip JSZip
   */
  static KiemTraGioiHan(zip) {
    const cacPhan = Object.values(zip.files);
    const soPhanToiDa = CauHinhUngDung.LayGiaTri('GIOI_HAN_SO_PHAN');
    if (cacPhan.length > soPhanToiDa) {
      throw new LoiUngDung('E_TEP_QUA_LON', `Tệp có hơn ${soPhanToiDa} phần bên trong.`, { soPhan: cacPhan.length });
    }
    let tong = 0;
    for (const phan of cacPhan) {
      const kich = phan._data && typeof phan._data.uncompressedSize === 'number' ? phan._data.uncompressedSize : 0;
      tong += kich;
    }
    const gioiHan = CauHinhUngDung.LayGiaTri('GIOI_HAN_GIAI_NEN_MB') * 1024 * 1024;
    if (tong > gioiHan) throw new LoiUngDung('E_TEP_QUA_LON', 'Tệp giải nén lớn hơn 100 MB.', { tong });
  }
}
