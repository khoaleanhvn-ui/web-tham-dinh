import { DungPhanTu } from './DungPhanTu.js';

/**
 * Dải 3 bước của luồng tổng hợp số liệu (U2, QĐ-48): 1 Nạp báo cáo → 2 Gán chỉ tiêu → 3 Kết quả và điền mẫu.
 * Chỉ để định hướng: bước trước bước đang làm có dấu ✓, bước đang làm được đánh dấu `aria-current="step"`.
 */
export class ThanhPhanBuocTongHop {
  static CAC_BUOC = [
    ['Nạp báo cáo', 'Mốc kỳ trước, các kỳ, mẫu cần điền'],
    ['Gán chỉ tiêu', 'Gắn từng con số vào chỉ tiêu, trong kỳ hay lũy kế'],
    ['Kết quả và điền mẫu', 'Kiểm chéo lũy kế, mức tin cậy, điền vào mẫu'],
  ];

  /**
   * @param {number} buocHienTai 1, 2 hoặc 3
   * @returns {HTMLElement}
   */
  static Ve(buocHienTai) {
    return DungPhanTu.Tao('ol', { lop: 'buoc-tong-hop', ariaLabel: 'Các bước tổng hợp số liệu' },
      ThanhPhanBuocTongHop.CAC_BUOC.map(([ten, mo], k) => {
        const so = k + 1;
        const trangThai = so < buocHienTai ? 'xong' : so === buocHienTai ? 'dang' : 'cho';
        return DungPhanTu.Tao('li', { lop: ['btn-o', `btn-${trangThai}`], ariaCurrent: trangThai === 'dang' ? 'step' : null },
          DungPhanTu.Tao('span', { lop: 'btn-so', ariaHidden: 'true' }, trangThai === 'xong' ? '✓' : String(so)),
          DungPhanTu.Tao('span', { lop: 'btn-chu' },
            DungPhanTu.Tao('strong', null, ten),
            DungPhanTu.Tao('span', { lop: 'btn-mo' }, mo)),
          trangThai === 'xong' ? DungPhanTu.Tao('span', { lop: 'an-di' }, ' (đã xong)') : null);
      }));
  }
}
