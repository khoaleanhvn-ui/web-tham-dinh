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

  static Loc(cacMuc, boLoc) {
    return cacMuc.filter((m) => (!boLoc.loai || m.loai === boLoc.loai)
      && (!boLoc.trangThai || m.trangThai === boLoc.trangThai)
      && (!boLoc.nguonGoc || m.nguonGoc === boLoc.nguonGoc)
      && (!boLoc.nhom || m.duLieu.nhom === boLoc.nhom)
      && (!boLoc.mucDo || m.duLieu.muc_do === boLoc.mucDo));
  }
}
