import { KhoDuLieu } from './KhoDuLieu.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';
import { CauHinhUngDung } from '../loi/CauHinhUngDung.js';

/** IndexedDB, cơ sở dữ liệu `tro-ly-tham-dinh` (thiết kế mục 7.2). */
export class KhoDuLieuTrinhDuyet extends KhoDuLieu {
  static CAC_KHO = ['phien', 'banGoc', 'phienTongHop', 'cauHinh', 'troLy', 'thuVien', 'mau', 'giaoDien'];

  constructor() {
    super();
    this.huaMo = null;
    this.daXinLuuBen = false;
  }

  /** @returns {Promise<IDBDatabase>} */
  Mo() {
    if (!this.huaMo) {
      this.huaMo = new Promise((xong, loi) => {
        const yeuCau = indexedDB.open(CauHinhUngDung.LayGiaTri('TEN_CO_SO_DU_LIEU'), 3);
        yeuCau.onupgradeneeded = () => {
          const coSo = yeuCau.result;
          for (const ten of KhoDuLieuTrinhDuyet.CAC_KHO) {
            if (!coSo.objectStoreNames.contains(ten)) coSo.createObjectStore(ten);
          }
        };
        yeuCau.onsuccess = () => xong(yeuCau.result);
        yeuCau.onerror = () => loi(new LoiUngDung('E_MAT_KET_NOI_DU_LIEU', 'Không mở được nơi lưu dữ liệu trên máy.'));
      });
    }
    return this.huaMo;
  }

  async ThucHien(kho, cheDo, hanhDong) {
    const coSo = await this.Mo();
    return new Promise((xong, loi) => {
      const giaoDich = coSo.transaction(kho, cheDo);
      const yeuCau = hanhDong(giaoDich.objectStore(kho));
      let ketQua;
      if (yeuCau) yeuCau.onsuccess = () => { ketQua = yeuCau.result; };
      giaoDich.oncomplete = () => xong(ketQua);
      const BaoLoi = () => {
        const tenLoi = (giaoDich.error && giaoDich.error.name) || '';
        if (tenLoi === 'QuotaExceededError') loi(new LoiUngDung('E_HET_DUNG_LUONG', 'Bộ nhớ trình duyệt đã đầy. Hãy xoá bớt phiên cũ.'));
        else loi(new LoiUngDung('E_MAT_KET_NOI_DU_LIEU', 'Không ghi, đọc được dữ liệu trên máy.', { tenLoi }));
      };
      giaoDich.onerror = BaoLoi;
      giaoDich.onabort = BaoLoi;
    });
  }

  async Doc(kho, khoa) {
    const giaTri = await this.ThucHien(kho, 'readonly', (k) => k.get(khoa));
    return giaTri === undefined ? null : giaTri;
  }

  async Ghi(kho, khoa, giaTri) {
    await this.ThucHien(kho, 'readwrite', (k) => k.put(giaTri, khoa));
  }

  async Xoa(kho, khoa) {
    await this.ThucHien(kho, 'readwrite', (k) => k.delete(khoa));
  }

  async TruyVan(kho) {
    const coSo = await this.Mo();
    return new Promise((xong, loi) => {
      const ketQua = [];
      const giaoDich = coSo.transaction(kho, 'readonly');
      const yeuCau = giaoDich.objectStore(kho).openCursor();
      yeuCau.onsuccess = () => {
        const conTro = yeuCau.result;
        if (conTro) { ketQua.push({ khoa: String(conTro.key), giaTri: conTro.value }); conTro.continue(); }
      };
      giaoDich.oncomplete = () => xong(ketQua);
      giaoDich.onerror = () => loi(new LoiUngDung('E_MAT_KET_NOI_DU_LIEU', 'Không đọc được dữ liệu trên máy.'));
    });
  }

  /** Xin trình duyệt giữ dữ liệu lâu dài (navigator.storage.persist). */
  async XinLuuBen() {
    try {
      if (navigator.storage && navigator.storage.persist) this.daXinLuuBen = await navigator.storage.persist();
    } catch { this.daXinLuuBen = false; }
    return this.daXinLuuBen;
  }

  async LayDungLuong() {
    try {
      const uocTinh = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : {};
      return { daDung: uocTinh.usage || 0, gioiHan: uocTinh.quota || 0, daXinLuuBen: this.daXinLuuBen };
    } catch {
      return { daDung: 0, gioiHan: 0, daXinLuuBen: this.daXinLuuBen };
    }
  }

  async XoaTatCa() {
    for (const kho of KhoDuLieuTrinhDuyet.CAC_KHO) {
      await this.ThucHien(kho, 'readwrite', (k) => k.clear());
    }
  }

  CoLuuBanGoc() { return true; }
}
