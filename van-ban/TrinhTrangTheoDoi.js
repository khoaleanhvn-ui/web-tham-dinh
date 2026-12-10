import { TrinhDungDoan } from './TrinhDungDoan.js';

/**
 * Trang "BẢNG THEO DÕI NỘI DUNG ĐÃ SỬA ĐỔI VÀ CHỜ SỬA ĐỔI" cuối bản sửa
 * (dong_bang_theo_doi, them_trang_theo_doi) – dòng bảng dùng chung với phiếu trình.
 */
export class TrinhTrangTheoDoi {
  static DO_RONG_CM = [1.2, 2.7, 3.3, 3.6, 3.6, 2.1];

  static TIEU_DE_COT = ['STT', 'Vị trí', 'Nội dung gốc', 'Nội dung đã sửa / đề xuất', 'Lý do – căn cứ', 'Tình trạng'];

  /**
   * Các dòng bảng theo dõi: [vị trí, nội dung gốc, đã sửa/đề xuất, lý do – căn cứ, tình trạng].
   * @param {object} kq KetQuaRaSoat dạng giai đoạn 1
   * @param {Map<string,string>} moTa khoá "s:<id>" / "d:<id>"
   * @param {string[]} gopNhomNho nhóm gộp thành một dòng
   * @returns {string[][]}
   */
  static LapDongBang(kq, moTa, gopNhomNho = []) {
    const gop = new Set(gopNhomNho);
    const hang = [];
    const nho = new Map();
    for (const s of kq.sua_doi || []) {
      if (gop.has(s.nhom)) {
        if (!nho.has(s.nhom)) nho.set(s.nhom, []);
        nho.get(s.nhom).push(s);
        continue;
      }
      hang.push([
        s.vi_tri_mo_ta || moTa.get(`s:${s.id}`) || '',
        s.cu || (s.chen_sau ? `(chèn sau “${s.chen_sau}”)` : '(ô trống)'),
        s.moi || '(xoá)',
        [s.nhom, s.ly_do, s.can_cu].filter(Boolean).join(' – '),
        'Đã sửa',
      ]);
    }
    for (const [nhom, ds] of nho) {
      const vd = ds.slice(0, 4).map((x) => `“${x.cu}” → “${x.moi}”`).join('; ') + (ds.length > 4 ? ' …' : '');
      hang.push([`${ds.length} chỗ trong văn bản`, `${nhom}`, vd, ds[0].ly_do || '', 'Đã sửa']);
    }
    for (const d of kq.de_xuat || []) {
      hang.push([
        d.vi_tri_mo_ta || moTa.get(`d:${d.id}`) || 'Toàn văn bản',
        d.noi_dung_goc || d.neo || '',
        `ĐỀ XUẤT: ${d.de_xuat || ''}`,
        [d.van_de, d.can_cu ? `Căn cứ: ${d.can_cu}` : null, d.nguon ? `Nguồn: ${d.nguon}` : null].filter(Boolean).join(' – '),
        `Chờ sửa đổi (${d.muc_do || 'Đề xuất'})`,
      ]);
    }
    return hang;
  }

  /**
   * Dựng bảng theo dõi (6 cột) – dùng cho cả bản sửa và phụ lục phiếu trình.
   * @param {Document} tai
   * @param {string[][]} hang
   * @returns {Element} w:tbl
   */
  static DungBang(tai, hang) {
    const O = (chu, tuyChon = {}, giua = false) => [TrinhDungDoan.Doan(tai, chu, { co: 11, ...tuyChon }, { sau: 0, canh: giua ? 'c' : undefined })];
    const cacHang = [TrinhTrangTheoDoi.TIEU_DE_COT.map((h) => O(h, { dam: true }, true))];
    hang.forEach((r, k) => {
      cacHang.push([O(String(k + 1), {}, true), ...r.map((chu, c) => O(chu, { vang: c === 2 && r[4] === 'Đã sửa' }))]);
    });
    return TrinhDungDoan.TaoBang(tai, TrinhTrangTheoDoi.DO_RONG_CM, cacHang);
  }

  /**
   * Thêm trang theo dõi vào cuối thân văn bản.
   * @param {import('./TaiLieuDocx.js').TaiLieuDocx} taiLieu
   * @param {string[][]} hang
   */
  ThemTrang(taiLieu, hang) {
    const tai = taiLieu.tai;
    const than = taiLieu.LayThan();
    TrinhDungDoan.ThemVaoThan(than, TrinhDungDoan.DoanNgatTrang(tai));
    TrinhDungDoan.ThemVaoThan(than, TrinhDungDoan.Doan(tai, 'BẢNG THEO DÕI NỘI DUNG ĐÃ SỬA ĐỔI VÀ CHỜ SỬA ĐỔI', { co: 14, dam: true }, { canh: 'c', sau: 6 }));
    TrinhDungDoan.ThemVaoThan(than, TrinhDungDoan.Doan(tai, '(Trang phục vụ rà soát, không thuộc nội dung văn bản – xoá trang này trước khi trình ký, ban hành)', { co: 12, nghieng: true }, { canh: 'c', sau: 6 }));
    TrinhDungDoan.ThemVaoThan(than, TrinhTrangTheoDoi.DungBang(tai, hang));
    taiLieu.DanhDauDaSua();
  }
}
