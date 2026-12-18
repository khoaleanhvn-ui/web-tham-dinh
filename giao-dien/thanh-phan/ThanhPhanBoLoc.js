import { DungPhanTu } from './DungPhanTu.js';

/** Bộ lọc mục rà soát theo loại, nhóm, mức, nguồn gốc, trạng thái. */
export class ThanhPhanBoLoc {
  /**
   * @param {object[]} cacMuc
   * @param {object} boLoc trạng thái lọc hiện tại
   * @param {(boLoc:object)=>void} khiDoi
   */
  static Ve(cacMuc, boLoc, khiDoi) {
    const Duy = (ds) => [...new Set(ds.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
    const Doi = (khoa) => (gt) => khiDoi({ ...boLoc, [khoa]: gt || undefined });
    return DungPhanTu.Tao('div', { lop: 'bo-loc', role: 'group', ariaLabel: 'Lọc mục' },
      DungPhanTu.TruongChon('Loại', [['', 'Tất cả'], ['sua_doi', 'Sửa'], ['de_xuat', 'Đề xuất']], boLoc.loai || '', Doi('loai'), 'loc-loai'),
      DungPhanTu.TruongChon('Trạng thái', [['', 'Tất cả'], ['ChoDuyet', 'Chờ duyệt'], ['DaChapNhan', 'Đã chấp nhận'], ['Bo', 'Đã bỏ']], boLoc.trangThai || '', Doi('trangThai'), 'loc-trang-thai'),
      DungPhanTu.TruongChon('Nguồn gốc', [['', 'Tất cả'], ['May', 'Máy'], ['AI', 'AI'], ['TongHop', 'Tổng hợp']], boLoc.nguonGoc || '', Doi('nguonGoc'), 'loc-nguon'),
      DungPhanTu.TruongChon('Nhóm', [['', 'Tất cả'], ...Duy(cacMuc.map((m) => m.duLieu.nhom)).map((n) => [n, n])], boLoc.nhom || '', Doi('nhom'), 'loc-nhom'),
      DungPhanTu.TruongChon('Mức', [['', 'Tất cả'], ...Duy(cacMuc.map((m) => m.duLieu.muc_do)).map((n) => [n, n])], boLoc.mucDo || '', Doi('mucDo'), 'loc-muc'));
  }

  /** Lọc nhanh hay dùng (QĐ-48): nhãn, bộ lọc. Bộ lọc khác các mẫu này thì mở phần “Lọc chi tiết”. */
  static LOC_NHANH = [
    ['Tất cả', {}],
    ['Chờ duyệt', { trangThai: 'ChoDuyet' }],
    ['Của AI', { nguonGoc: 'AI' }],
    ['Của máy', { nguonGoc: 'May' }],
    ['Từ tổng hợp', { nguonGoc: 'TongHop' }],
    ['Đề xuất', { loai: 'de_xuat' }],
  ];

  /** Hai bộ lọc giống nhau (bỏ qua khoá rỗng). */
  static Giong(a, b) {
    const Gon = (bl) => Object.entries(bl).filter(([, gt]) => gt).sort(([x], [y]) => x.localeCompare(y));
    return JSON.stringify(Gon(a)) === JSON.stringify(Gon(b));
  }

  /** Bộ lọc hiện tại là một mẫu lọc nhanh. */
  static LaLocNhanh(boLoc) {
    return ThanhPhanBoLoc.LOC_NHANH.some(([, bl]) => ThanhPhanBoLoc.Giong(bl, boLoc));
  }

  /**
   * Hàng nút lọc nhanh kèm số mục; nút đang dùng có `aria-pressed="true"`. Mẫu không có mục nào thì ẩn (trừ “Tất cả”, “Chờ duyệt”).
   * @param {object[]} cacMuc
   * @param {object} boLoc
   * @param {(boLoc:object)=>void} khiDoi
   */
  static VeNhanh(cacMuc, boLoc, khiDoi) {
    return DungPhanTu.Tao('div', { lop: 'loc-nhanh', role: 'group', ariaLabel: 'Lọc nhanh' },
      ThanhPhanBoLoc.LOC_NHANH.map(([ten, bl], k) => {
        const so = ThanhPhanBoLoc.Loc(cacMuc, bl).length;
        if (!so && k > 1) return null;
        const dangDung = ThanhPhanBoLoc.Giong(bl, boLoc);
        return DungPhanTu.Tao('button', { type: 'button', lop: 'chip-loc', ariaPressed: dangDung ? 'true' : 'false', khiBam: () => khiDoi({ ...bl }) },
          ten, DungPhanTu.Tao('span', { lop: 'chip-so' }, String(so)));
      }));
  }

  static Loc(cacMuc, boLoc) {
    return cacMuc.filter((m) => (!boLoc.loai || m.loai === boLoc.loai)
      && (!boLoc.trangThai || m.trangThai === boLoc.trangThai)
      && (!boLoc.nguonGoc || m.nguonGoc === boLoc.nguonGoc)
      && (!boLoc.nhom || m.duLieu.nhom === boLoc.nhom)
      && (!boLoc.mucDo || m.duLieu.muc_do === boLoc.mucDo));
  }
}
