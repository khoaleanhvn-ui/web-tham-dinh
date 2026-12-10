import { TrinhZip } from '../cong/TrinhZip.js';
import { TaiLieuDocx } from './TaiLieuDocx.js';
import { TrinhDungDoan } from './TrinhDungDoan.js';
import { TrinhTrangTheoDoi } from './TrinhTrangTheoDoi.js';
import { DinhDangND30 } from './DinhDangND30.js';

/**
 * Phiếu trình kết quả rà soát theo thể thức NĐ 30/2020 kèm phụ lục bảng theo dõi (tao_phieu_trinh.py).
 */
export class TrinhTaoPhieuTrinh {
  /** Đếm như Counter.most_common(): số lần giảm dần, bằng nhau giữ thứ tự gặp. */
  static DemNhieuNhat(ds) {
    const dem = new Map();
    for (const x of ds) dem.set(x, (dem.get(x) || 0) + 1);
    return [...dem.entries()].map((x, i) => [x, i]).sort((a, b) => b[0][1] - a[0][1] || a[1] - b[1]).map((x) => x[0]);
  }

  /** str.capitalize() của Python. */
  static VietHoaDau(s) {
    return s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : s;
  }

  /**
   * @param {object} kq KetQuaRaSoat (van_ban, phieu_trinh, sua_doi, de_xuat, tong_hop_so_lieu, tom_tat)
   * @param {object} ch cấu hình đơn vị dạng cau-hinh.json
   * @param {{homNay:Date, moTaViTri?:Record<string,string>, trangThaiBuoc?:string[]}} tuyChon
   * @returns {Promise<Uint8Array>} tệp .docx
   */
  static async Tao(kq, ch, tuyChon) {
    const homNay = tuyChon.homNay;
    const co = ch.co_chu_noi_dung || 14;
    const vb = kq.van_ban || {};
    const pt = kq.phieu_trinh || {};
    const loaiKy = pt.loai_nguoi_ky || ch.nguoi_ky_mac_dinh;
    const mauKy = ch.nguoi_ky[loaiKy];
    let donVi = null;
    if (loaiKy === 'truong_phong') {
      const ten = pt.don_vi || ((ch.don_vi_truc_thuoc || [])[0] || {}).in_hoa || '';
      donVi = (ch.don_vi_truc_thuoc || []).find((d) => d.in_hoa === ten)
        || { in_hoa: ten, viet_tat: pt.viet_tat_don_vi || '', chuc_vu_truong: 'TRƯỞNG PHÒNG' };
    }
    const chucVu = pt.chuc_vu || (donVi ? donVi.chuc_vu_truong : mauKy.chuc_vu);
    const quyenHan = pt.quyen_han ?? mauKy.quyen_han;
    const kinhGui = pt.kinh_gui || mauKy.kinh_gui;
    const vtDv = pt.viet_tat_don_vi || (donVi || {}).viet_tat || ch.ky_hieu_co_quan;
    const kyHieu = DinhDangND30.TaoKyHieu(ch.ky_hieu_phieu_trinh, vtDv);
    const yKien = pt.y_kien_lanh_dao ?? mauKy.y_kien_lanh_dao;
    const moTa = new Map(Object.entries(tuyChon.moTaViTri || {}));

    const zip = TrinhZip.TaoMoi();
    for (const [duongDan, noiDung] of Object.entries(DinhDangND30.KhungTepTrong(co))) zip.file(duongDan, noiDung);
    const taiLieu = await TaiLieuDocx.Mo(await TrinhZip.XuatNhiPhan(zip));
    const tai = taiLieu.tai;
    const than = taiLieu.LayThan();
    const Them = (el) => TrinhDungDoan.ThemVaoThan(than, el);
    const Run = (chu, size = co, dam = false, nghieng = false, vang = false) => TrinhDungDoan.TaoRun(tai, chu, { co: size, dam, nghieng, vang });
    const Para = (chu = '', { size = co, dam = false, nghieng = false, canh, thut = false, truoc = 0, sau = 6, vang = false } = {}) => (
      TrinhDungDoan.TaoDoan(tai, chu ? [Run(chu, size, dam, nghieng, vang)] : [], { truoc, sau, dong: 1.15, canh, thutDau: thut ? 1.27 : 0 })
    );
    const DuongKe = (daiCm, rongCm) => {
      const le = Math.max((rongCm - daiCm) / 2, 0);
      return TrinhDungDoan.TaoDoan(tai, [Run('', 2)], { truoc: 0, sau: 0, thutTrai: le, thutPhai: le, vienDuoi: true });
    };
    const Giua = (chu, size, dam = false, nghieng = false, { truoc, sau = 0 } = {}) => TrinhDungDoan.TaoDoan(tai, [Run(chu, size, dam, nghieng)], { canh: 'c', truoc, sau });

    // ---- phần đầu: tên cơ quan | quốc hiệu, tiêu ngữ
    const W_TRAI = 7.0;
    const W_PHAI = 9.5;
    const oTrai = [];
    if (donVi) {
      oTrai.push(Giua(ch.co_quan_chu_quan_viet_tat || '', 12));
      oTrai.push(Giua(donVi.in_hoa, 12, true));
    } else {
      const ten = ch.ten_co_quan_in_hoa || [];
      oTrai.push(Giua(ten[0] || '', 13, true));
      oTrai.push(Giua(ten[1] || '', 13, true));
    }
    oTrai.push(DuongKe(2.2, W_TRAI));
    oTrai.push(TrinhDungDoan.TaoDoan(tai, [Run(`Số: ${pt.so || '      '}/${kyHieu}`, 13)], { canh: 'c', truoc: 6 }));
    const oPhai = [
      Giua(ch.quy_uoc_dau_thanh === 'cu' ? 'CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM' : 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 12, true),
      Giua('Độc lập - Tự do - Hạnh phúc', 13, true),
      DuongKe(6.0, W_PHAI),
      TrinhDungDoan.TaoDoan(tai, [Run(DinhDangND30.DinhDangNgay(ch.dia_danh || '', pt.ngay || 'auto', homNay), 14, false, true)], { canh: 'c', truoc: 6 }),
    ];
    Them(TrinhDungDoan.TaoBang(tai, [W_TRAI, W_PHAI], [[oTrai, oPhai]], { vien: false }));

    // ---- tên loại, trích yếu, kính gửi
    Them(Para('PHIẾU TRÌNH', { size: 14, dam: true, canh: 'c', truoc: 18, sau: 0 }));
    const loai = vb.loai || 'văn bản';
    const trich = vb.trich_yeu || '';
    Them(Para(`Về việc rà soát dự thảo ${loai.toLowerCase()}${trich ? ` ${trich}` : ''}`, { size: 14, dam: true, canh: 'c', sau: 0 }));
    Them(DuongKe(4.0, 16.5));
    Them(TrinhDungDoan.TaoDoan(tai, [Run('Kính gửi: '), Run(kinhGui, co, false, false, kinhGui.startsWith('['))], { canh: 'c', truoc: 12, sau: 12, dong: 1.15 }));

    const sua = kq.sua_doi || [];
    const dx = kq.de_xuat || [];
    const tenDvTrinh = donVi ? (donVi.ten || TrinhTaoPhieuTrinh.VietHoaDau(donVi.in_hoa)) : ch.ten_co_quan;
    const moDau = pt.mo_dau || (`Thực hiện nhiệm vụ được giao, ${tenDvTrinh} `
      + `đã rà soát dự thảo ${loai.toLowerCase()}${trich ? ` ${trich}` : ''}`
      + `${vb.co_quan_soan_thao ? ` do ${vb.co_quan_soan_thao} soạn thảo` : ''}; `
      + 'kết quả như sau:');
    Them(Para(moDau, { canh: 'j', thut: true }));

    Them(Para('1. Thông tin dự thảo', { dam: true, canh: 'j', thut: true }));
    for (const [nhan, k] of [['Loại văn bản', 'loai'], ['Số, ký hiệu (nếu có)', 'so_ky_hieu'], ['Trích yếu', 'trich_yeu'],
      ['Cơ quan, đơn vị soạn thảo', 'co_quan_soan_thao'], ['Người ký dự kiến', 'nguoi_ky_du_kien'],
      ['Tệp tiếp nhận', 'ten_file'], ['Phạm vi rà soát', 'che_do']]) {
      if (vb[k]) Them(Para(`- ${nhan}: ${vb[k]}.`, { canh: 'j', thut: true }));
    }

    Them(Para('2. Tổng hợp kết quả rà soát', { dam: true, canh: 'j', thut: true }));
    const dien = sua.filter((s) => s.nhom === 'Tổng hợp số liệu');
    const suaLoi = sua.filter((s) => s.nhom !== 'Tổng hợp số liệu');
    const demS = TrinhTaoPhieuTrinh.DemNhieuNhat(suaLoi.map((s) => s.nhom || 'Khác'));
    const demD = TrinhTaoPhieuTrinh.DemNhieuNhat(dx.map((d) => d.muc_do || 'Đề xuất'));
    Them(Para(`a) Đã sửa trực tiếp trong dự thảo (có theo dõi thay đổi, tô vàng): ${suaLoi.length} lỗi`
      + (suaLoi.length ? `: ${demS.map(([k, v]) => `${k.toLowerCase()} ${v}`).join('; ')}` : '')
      + (dien.length ? `; đã điền ${dien.length} số liệu tổng hợp` : '') + '.', { canh: 'j', thut: true }));
    Them(Para(`b) Nội dung đề xuất, chờ sửa đổi (chưa sửa vào dự thảo, đã gắn chú thích “ĐỀ XUẤT”): ${dx.length} nội dung`
      + (dx.length ? `: ${demD.map(([k, v]) => `${k.toLowerCase()} ${v}`).join('; ')}` : '') + '.', { canh: 'j', thut: true }));
    if (kq.tom_tat) Them(Para(kq.tom_tat, { canh: 'j', thut: true }));
    for (const dong of tuyChon.trangThaiBuoc || []) Them(Para(dong, { nghieng: true, canh: 'j', thut: true }));
    if (!vb.doi_chieu_nguon) {
      Them(Para('c) Số liệu trong dự thảo mới được kiểm tra tính thống nhất nội bộ (tổng, tỷ lệ, khớp giữa lời văn '
        + 'và bảng biểu); chưa được đối chiếu với báo cáo, số liệu nguồn.', { nghieng: true, canh: 'j', thut: true }));
    }
    const O = (chu, { dam = false, giua = false, vang = false } = {}) => [TrinhDungDoan.Doan(tai, chu ?? '', { co: 11, dam, vang }, { sau: 0, canh: giua ? 'c' : undefined })];
    const th = kq.tong_hop_so_lieu;
    if (th) {
      Them(Para(`c) Số liệu tổng hợp kỳ ${th.ky_bao_cao || ''} (lũy kế tính từ ${th.luy_ke_tu || ''}); `
        + `nguồn: ${th.nguon || ''}. Chi tiết tại Bảng tổng hợp số liệu kèm theo:`, { canh: 'j', thut: true }));
      const hang = [['STT', 'Chỉ tiêu', 'Trong kỳ', 'Lũy kế', 'Cách tính, đối chiếu', 'Mức tin cậy'].map((h) => O(h, { dam: true, giua: true }))];
      (th.chi_tieu || []).forEach((t, k) => {
        hang.push([O(String(k + 1), { giua: true }), O(t.don_vi ? `${t.ten} (${t.don_vi})` : t.ten), O(t.ky_nay, { giua: true }),
          O(t.luy_ke, { giua: true }), O(t.cach_tinh + (t.canh_bao ? `; Lưu ý: ${t.canh_bao}` : '')), O(t.muc, { giua: true })]);
      });
      Them(TrinhDungDoan.TaoBang(tai, [1.2, 3.4, 2.0, 2.0, 5.8, 2.1], hang));
      Them(Para('', { sau: 0 }));
    }
    if (dx.length) {
      Them(Para('3. Các nội dung đề xuất cần cho ý kiến', { dam: true, canh: 'j', thut: true }));
      const hang = [['STT', 'Vị trí', 'Vấn đề phát hiện', 'Đề xuất sửa đổi', 'Căn cứ', 'Mức độ'].map((h) => O(h, { dam: true, giua: true }))];
      dx.forEach((d, k) => {
        hang.push([O(String(k + 1), { giua: true }), O(d.vi_tri_mo_ta || moTa.get(`d:${d.id}`) || 'Toàn văn bản'), O(d.van_de || ''),
          O(`ĐỀ XUẤT: ${d.de_xuat || ''}`), O([d.can_cu || '', d.nguon ? `(${d.nguon})` : ''].filter(Boolean).join(' ')), O(d.muc_do || '', { giua: true })]);
      });
      Them(TrinhDungDoan.TaoBang(tai, [1.2, 2.4, 3.9, 3.9, 3.2, 1.9], hang));
      Them(Para('', { sau: 0 }));
    }
    const soMuc = dx.length ? 4 : 3;
    Them(Para(`${soMuc}. Ý kiến đề xuất`, { dam: true, canh: 'j', thut: true }));
    Them(Para(pt.de_nghi || ('Đề nghị xem xét, cho ý kiến đối với các nội dung đề xuất nêu trên; giao cơ quan, đơn vị soạn thảo '
      + 'tiếp thu, hoàn chỉnh dự thảo (chấp nhận hoặc từ chối từng thay đổi đã đánh dấu) trước khi trình ký ban hành.'), { canh: 'j', thut: true }));
    Them(Para('(Kèm theo: Bản dự thảo đã sửa có theo dõi thay đổi và Phụ lục bảng theo dõi nội dung đã sửa đổi, chờ sửa đổi.)', { nghieng: true, canh: 'j', thut: true }));
    Them(Para(`Kính trình ${kinhGui} xem xét, quyết định./.`, { canh: 'j', thut: true }));

    // ---- nơi nhận | chữ ký
    const trai = [TrinhDungDoan.TaoDoan(tai, [Run('Nơi nhận:', 12, true, true)], { truoc: 6, sau: 0 })];
    for (const dong of pt.noi_nhan || ['- Như trên;', `- Lưu: VT, ${vtDv}.`]) trai.push(TrinhDungDoan.TaoDoan(tai, [Run(dong, 11)], { sau: 0 }));
    const phai = [];
    if (quyenHan) {
      phai.push(TrinhDungDoan.TaoDoan(tai, [Run(quyenHan, 14, true)], { canh: 'c', truoc: 6, sau: 0 }));
      phai.push(TrinhDungDoan.TaoDoan(tai, [Run(chucVu, 14, true)], { canh: 'c', sau: 0 }));
    } else {
      phai.push(TrinhDungDoan.TaoDoan(tai, [Run(chucVu, 14, true)], { canh: 'c', truoc: 6, sau: 0 }));
    }
    for (let k = 0; k < 4; k += 1) phai.push(TrinhDungDoan.TaoDoan(tai, [], { sau: 0 }));
    phai.push(TrinhDungDoan.TaoDoan(tai, [Run(pt.ho_ten || '', 14, true)], { canh: 'c' }));
    Them(TrinhDungDoan.TaoBang(tai, [7.5, 9.0], [[trai, phai]], { vien: false, canhGiua: false }));

    if (yKien) {
      Them(Para('Ý KIẾN CỦA LÃNH ĐẠO', { size: 14, dam: true, canh: 'c', truoc: 18, sau: 6 }));
      for (let k = 0; k < 4; k += 1) Them(Para('.'.repeat(110), { size: 11, sau: 4 }));
    }

    // ---- phụ lục
    const hangPhuLuc = TrinhTrangTheoDoi.LapDongBang(kq, moTa, ch.gop_nhom_nho || []);
    if (hangPhuLuc.length) {
      Them(TrinhDungDoan.DoanNgatTrang(tai));
      Them(Para('Phụ lục', { size: 14, dam: true, canh: 'c', sau: 0 }));
      Them(Para('BẢNG THEO DÕI NỘI DUNG ĐÃ SỬA ĐỔI VÀ CHỜ SỬA ĐỔI', { size: 14, dam: true, canh: 'c', sau: 0 }));
      Them(Para(`(Kèm theo Phiếu trình số      /${kyHieu} ngày      tháng      năm ${homNay.getFullYear()})`, { size: 14, nghieng: true, canh: 'c', sau: 12 }));
      const bang = TrinhTrangTheoDoi.DungBang(tai, hangPhuLuc);
      Them(bang);
    }
    taiLieu.DanhDauDaSua();
    return taiLieu.XuatNhiPhan();
  }
}
