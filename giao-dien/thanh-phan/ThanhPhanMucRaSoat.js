import { DungPhanTu } from './DungPhanTu.js';

/** Một mục rà soát (sửa đổi hoặc đề xuất) với Chấp nhận / Bỏ / Sửa lại; đề xuất gắn chữ cụ thể có thêm “Áp dụng vào văn bản”. */
export class ThanhPhanMucRaSoat {
  static MUC_DO = new Map([
    ['Trái quy định', ['✕', 'md-trai']], ['Lỗi thời', ['↻', 'md-loi-thoi']], ['Chưa rõ', ['…', 'md-chua-ro']],
    ['Cần xác minh', ['?', 'md-xac-minh']], ['Góp ý', ['◇', 'md-gop-y']],
  ]);

  static NGUON_GOC = Object.freeze({ May: 'Máy', AI: 'AI', TongHop: 'Tổng hợp' });

  static TRANG_THAI = Object.freeze({ DaChapNhan: '✓ Đã chấp nhận', ChoDuyet: '◆ Chờ duyệt', Bo: '✕ Đã bỏ' });

  /** Nhãn mức độ của đề xuất. */
  static NhanMucDo(mucDo) {
    const [kyHieu, lop] = ThanhPhanMucRaSoat.MUC_DO.get(mucDo) || ['◇', 'md-gop-y'];
    return DungPhanTu.Tao('span', { lop: ['nhan', lop] }, `${kyHieu} ${mucDo}`);
  }

  /**
   * @param {object} muc
   * @param {{dangChon:boolean, khiChon:Function, khiHanhDong:(hanhDong:string, noiDungMoi?:string)=>void}} vao
   */
  static Ve(muc, { dangChon, khiChon, khiHanhDong }) {
    const d = muc.duLieu;
    const laSua = muc.loai === 'sua_doi';
    // Mục căn chỉnh thể thức (QĐ-49): mô tả hiện trạng và cách sửa, không gạch chữ
    const noiDung = laSua && d.dinhDang
      ? DungPhanTu.Tao('div', { lop: 'muc-noi-dung' },
        DungPhanTu.Tao('p', null, DungPhanTu.Tao('strong', null, 'Hiện tại: '), d.cu),
        DungPhanTu.Tao('p', null, DungPhanTu.Tao('strong', null, 'Sửa thành: '), d.moi))
      : laSua
      ? DungPhanTu.Tao('p', { lop: 'muc-noi-dung' },
        d.cu ? DungPhanTu.Tao('span', { lop: 'chu-cu' }, d.cu) : DungPhanTu.Tao('span', { lop: 'muc-phu' }, `(chèn sau “${d.chen_sau || ''}”)`),
        ' → ', DungPhanTu.Tao('span', { lop: 'cho-sua' }, d.moi === '' ? '(xoá)' : d.moi))
      : DungPhanTu.Tao('div', { lop: 'muc-noi-dung' },
        DungPhanTu.Tao('p', null, d.van_de),
        DungPhanTu.Tao('p', null, DungPhanTu.Tao('strong', null, 'Đề xuất: '), d.de_xuat));
    const phu = [
      laSua && d.ly_do ? `Lý do: ${d.ly_do}` : null,
      !laSua && d.neo ? `Chỗ: “${d.neo}”` : null,
      !laSua && d.can_cu ? `Căn cứ: ${d.can_cu}` : null,
      !laSua && d.nguon ? `Nguồn: ${d.nguon}` : null,
      d.ghi_chu ? `Ghi chú: ${d.ghi_chu}` : null,
    ].filter(Boolean);
    const coChoDuyet = muc.trangThai !== 'DaChapNhan';
    // Đề xuất gắn với một chữ trong đoạn: cho áp dụng thành chỗ sửa có theo dõi (QĐ-38)
    const apDungDuoc = !laSua && !muc.daApDung && d.neo && d.doan !== null && d.doan !== undefined;
    const trangThai = muc.daApDung ? `↳ Đã áp dụng thành chỗ sửa ${muc.daApDung}` : ThanhPhanMucRaSoat.TRANG_THAI[muc.trangThai] || muc.trangThai;
    return DungPhanTu.Tao('li', {
      lop: ['muc', dangChon && 'dang-chon', `tt-muc-${muc.trangThai}`], id: `muc-${muc.id}`, tabindex: '-1', dataMa: muc.id,
      khiBam: (e) => { if (!e.target.closest('button')) khiChon(); },
    },
    DungPhanTu.Tao('div', { lop: 'muc-dau' },
      DungPhanTu.Tao('span', { lop: ['nhan', laSua ? 'nhan-da-sua' : 'nhan-de-xuat'] }, laSua ? (d.dinhDang ? '✓ Căn chỉnh' : '✓ Sửa') : '◆ Đề xuất'),
      !laSua ? ThanhPhanMucRaSoat.NhanMucDo(d.muc_do) : null,
      DungPhanTu.Tao('span', { lop: 'nhan' }, d.nhom || ''),
      DungPhanTu.Tao('span', { lop: 'nhan nhan-nguon' }, ThanhPhanMucRaSoat.NGUON_GOC[muc.nguonGoc] || muc.nguonGoc),
      d.doan !== null && d.doan !== undefined ? DungPhanTu.Tao('span', { lop: 'chu-nho' }, `đoạn ${d.doan}`) : DungPhanTu.Tao('span', { lop: 'chu-nho' }, 'toàn văn bản'),
      DungPhanTu.Tao('span', { lop: 'chu-nho' }, `· ${trangThai}`)),
    noiDung,
    phu.map((p) => DungPhanTu.Tao('p', { lop: 'muc-phu' }, p)),
    muc.daApDung ? null : DungPhanTu.Tao('div', { lop: 'hang-nut' },
      apDungDuoc ? DungPhanTu.Nut('Áp dụng vào văn bản', () => khiHanhDong('ApDung'), { lop: 'nut nut-nho nut-chinh', ariaLabel: `Áp dụng đề xuất ${muc.id} vào văn bản` }) : null,
      DungPhanTu.Nut(coChoDuyet ? 'Chấp nhận' : 'Đã chấp nhận', () => khiHanhDong('ChapNhan'), { lop: coChoDuyet && !apDungDuoc ? 'nut nut-nho nut-chinh' : 'nut nut-nho', tatDi: !coChoDuyet, ariaLabel: `Chấp nhận mục ${muc.id}` }),
      DungPhanTu.Nut(muc.trangThai === 'Bo' ? 'Đã bỏ' : 'Bỏ', () => khiHanhDong('Bo'), { lop: 'nut nut-nho', tatDi: muc.trangThai === 'Bo', ariaLabel: `Bỏ mục ${muc.id}` }),
      // Mục căn chỉnh thể thức (QĐ-49) không có chữ để sửa lại
      d.dinhDang ? null : DungPhanTu.Nut('Sửa lại', () => khiHanhDong('SuaNoiDung'), { lop: 'nut nut-nho', ariaLabel: `Sửa lại mục ${muc.id}` })));
  }
}
