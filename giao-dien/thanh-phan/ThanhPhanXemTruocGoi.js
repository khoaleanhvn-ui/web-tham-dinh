import { DungPhanTu } from './DungPhanTu.js';

/** Xem trước đúng nội dung sẽ rời máy; tô sáng các mã che dữ liệu cá nhân [DLn]. */
export class ThanhPhanXemTruocGoi {
  /**
   * @param {{noiDung:string, bangThay:Array<{ma:string, loai:string, goc:string}>}} xemTruoc
   */
  static Ve(xemTruoc) {
    const khoi = DungPhanTu.Tao('pre', { lop: 'xem-truoc', tabindex: '0', ariaLabel: 'Nội dung gửi đi' });
    const chu = xemTruoc.noiDung;
    let viTri = 0;
    for (const m of chu.matchAll(/\[DL\p{Nd}+\]/gu)) {
      if (m.index > viTri) khoi.append(chu.slice(viTri, m.index));
      khoi.append(DungPhanTu.Tao('mark', { lop: 'danh-dau-ca-nhan' }, m[0]));
      viTri = m.index + m[0].length;
    }
    khoi.append(chu.slice(viTri));
    const bang = xemTruoc.bangThay.length
      ? DungPhanTu.Tao('div', { lop: 'hop hop-nhat' },
        DungPhanTu.Tao('strong', null, `Đã che ${xemTruoc.bangThay.length} dữ liệu cá nhân (bảng đối chiếu chỉ ở trên máy này):`),
        DungPhanTu.Tao('ul', { lop: 'ds-gach' }, xemTruoc.bangThay.map((x) => DungPhanTu.Tao('li', null, `${x.ma} = ${x.goc} (${x.loai})`))))
      : DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Không dò thấy số điện thoại, số định danh, thư điện tử hay họ tên cần che.');
    return DungPhanTu.Tao('div', { lop: 'truong' }, bang, khoi);
  }
}
