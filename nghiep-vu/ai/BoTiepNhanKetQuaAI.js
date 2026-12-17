import { BoCheDuLieuCaNhan } from './BoCheDuLieuCaNhan.js';
import { BoKiemNeo } from './BoKiemNeo.js';
import { BoKiemTraNguon } from '../phap-ly/BoKiemTraNguon.js';
import { BoKiemTraSoLieu } from '../so-lieu/BoKiemTraSoLieu.js';
import { PhienRaSoat } from '../phien/PhienRaSoat.js';

/**
 * Chuỗi kiểm khi nhận kết quả AI (thiết kế 6.4, sau khi tầng Trợ lý đã tách khối, kiểm mã gói, lược đồ):
 * khôi phục dữ liệu bị che → mã băm đoạn → neo → nguồn (QĐ-11) → tính lại phép tính → Chờ duyệt → gộp, loại chồng lấn.
 */
export class BoTiepNhanKetQuaAI {
  static BuocCuaDeXuat(d) {
    if (d.nhom === 'Pháp lý') return 'PhapLy';
    if (d.nhom === 'Nội dung') return 'NoiDung';
    if (d.nhom === 'Số liệu') return 'SoLieu';
    return 'LamSach';
  }

  /**
   * @param {PhienRaSoat} phien
   * @param {object} goi GoiLenhAI đã lưu trong phiên (maGoi, phan, cacPhanViec, maBamDoan, bangThay)
   * @param {object} ketQua khối `ketQua` câu trả lời AI
   * @param {{cauHinh:object, maBamHienTai:Record<string,string>, ngay?:string, thuVien?:object[]}} nguCanh ngay dd/mm/yyyy ghi vào nhãn nguồn
   * @returns {{soSuaDoi:number, soDeXuat:number, soPhepTinh:number, soMucChuyenDeXuat:number, canhBao:string[], cacMaLoi:object[]}}
   */
  static TiepNhan(phien, goi, ketQua, nguCanh) {
    const kq = BoCheDuLieuCaNhan.KhoiPhuc(ketQua, goi.bangThay || []);
    const canhBao = [];
    const cacMaLoi = [];
    const lech = BoKiemNeo.SoMaBam(goi.maBamDoan, nguCanh.maBamHienTai);
    const doanLech = new Set(lech);
    if (lech.length) canhBao.push(`Chữ của ${lech.length} đoạn đã khác lúc tạo gói (đoạn ${lech.slice(0, 5).join(', ')}…); chỗ sửa ở đó được chuyển thành đề xuất.`);
    const boNguon = new BoKiemTraNguon(nguCanh.cauHinh.nguon_tra_cuu);
    const soLe = Number(nguCanh.cauHinh.lam_tron_so_le ?? 2);
    let soSuaDoi = 0;
    let soDeXuat = 0;
    let soMucChuyenDeXuat = 0;
    const Chu = (doan) => phien.LayChuDoan(doan);
    const ThemDeXuat = (d, buoc) => {
      phien.ThemMuc({ loai: 'de_xuat', nguonGoc: 'AI', buoc: buoc || BoTiepNhanKetQuaAI.BuocCuaDeXuat(d), duLieu: d });
      soDeXuat += 1;
    };
    const KhoangDaCo = (doan) => phien.duLieu.muc
      .filter((m) => m.loai === 'sua_doi' && m.trangThai !== 'Bo' && m.duLieu.doan === doan)
      .map((m) => BoKiemNeo.KhoangSuaDoi(m.duLieu, Chu(doan))).filter(Boolean);
    // AC-14 (L-002): sửa đổi không áp được thì chuyển thành đề xuất kèm ghi chú, không bỏ mất
    const ChuyenDeXuat = (s, buoc, lyDo, giuNeo) => {
      ThemDeXuat({
        doan: Chu(s.doan) === null ? null : s.doan, neo: giuNeo ? s.cu || s.chen_sau : undefined, lan: giuNeo ? s.lan : undefined,
        nhom: s.nhom || 'Chính tả', muc_do: 'Góp ý',
        van_de: `AI đề nghị sửa “${s.cu || s.chen_sau || ''}” → “${s.moi || ''}”${s.ly_do ? ` (${s.ly_do})` : ''} nhưng ${lyDo} – chưa áp vào văn bản.`,
        de_xuat: s.moi || '',
      }, buoc);
      soMucChuyenDeXuat += 1;
    };
    const ThemSuaDoi = (s, buoc, nhanMuc) => {
      const text = Chu(s.doan);
      if (text === null) {
        canhBao.push(`${nhanMuc}: không có đoạn ${s.doan} – chuyển thành đề xuất.`);
        cacMaLoi.push({ muc: nhanMuc, ma: 'E_KHONG_TIM_THAY_NEO' });
        ChuyenDeXuat(s, buoc, `không có đoạn ${s.doan}`, false);
        return;
      }
      if (doanLech.has(s.doan)) {
        ChuyenDeXuat(s, buoc, `chữ đoạn ${s.doan} đã khác lúc tạo gói`, false);
        return;
      }
      const khoang = BoKiemNeo.KhoangSuaDoi(s, text);
      if (!khoang) {
        const lan = BoKiemNeo.ChuanLan(s.lan);
        canhBao.push(`${nhanMuc}: không thấy “${s.cu || s.chen_sau}” ở đoạn ${s.doan}${lan > 1 ? ` (lần thứ ${lan})` : ''} – chuyển thành đề xuất.`);
        cacMaLoi.push({ muc: nhanMuc, ma: 'E_KHONG_TIM_THAY_NEO' });
        ChuyenDeXuat(s, buoc, `không thấy chữ đó ở đoạn ${s.doan}${lan > 1 ? ` (lần thứ ${lan})` : ''}`, false);
        return;
      }
      if (KhoangDaCo(s.doan).some((k) => BoKiemNeo.ChongLan(k, khoang))) {
        ChuyenDeXuat(s, buoc, 'trùng chỗ đã sửa', true);
        return;
      }
      const duLieu = { doan: s.doan, cu: s.cu, moi: s.moi ?? '', lan: s.lan, nhom: s.nhom, ly_do: s.ly_do };
      if (s.chen_sau) { duLieu.chen_sau = s.chen_sau; delete duLieu.cu; }
      if (Number.isInteger(s.vi_tri)) duLieu.vi_tri = s.vi_tri;
      if (s.can_cu) duLieu.can_cu = s.can_cu;
      phien.ThemMuc({ loai: 'sua_doi', nguonGoc: 'AI', buoc, duLieu });
      soSuaDoi += 1;
    };

    (kq.sua_doi || []).forEach((s, k) => ThemSuaDoi(s, 'LamSach', `sua_doi[${k}]`));
    (kq.de_xuat || []).forEach((d0, k) => {
      const d = { doan: d0.doan ?? null, neo: d0.neo, lan: d0.lan, nhom: d0.nhom, muc_do: d0.muc_do, van_de: d0.van_de, de_xuat: d0.de_xuat, can_cu: d0.can_cu, nguon: d0.nguon };
      for (const t of Object.keys(d)) if (d[t] === undefined || d[t] === '') delete d[t];
      if (d.doan === undefined) d.doan = null;
      if (d.doan !== null) {
        const text = Chu(d.doan);
        if (text === null) { d.doan = null; delete d.neo; canhBao.push(`de_xuat[${k}]: không có đoạn ${d0.doan} – gắn vào toàn văn bản.`); }
        else if (!BoKiemNeo.KiemDeXuat(d, text)) {
          canhBao.push(`de_xuat[${k}]: không thấy neo “${d.neo}” ở đoạn ${d.doan} – gắn vào cả đoạn.`);
          cacMaLoi.push({ muc: `de_xuat[${k}]`, ma: 'E_KHONG_TIM_THAY_NEO' });
          delete d.neo;
        }
      }
      if (d.nhom === 'Pháp lý' || d0.nguon) {
        const nhan = boNguon.GanNhan(d, { ngay: nguCanh.ngay, thuVien: nguCanh.thuVien });
        if (!nhan.hopLe) { canhBao.push(nhan.canhBao); cacMaLoi.push({ muc: `de_xuat[${k}]`, ma: 'E_THIEU_NGUON' }); }
      }
      ThemDeXuat(d);
    });
    const phepTinh = (kq.phep_tinh || []).map((p, k) => ({ ...p, id: `PT${phien.duLieu.phepTinh.length + k + 1}` }));
    for (const p of new BoKiemTraSoLieu().KiemPhepTinh(phepTinh, soLe)) {
      const text = Chu(p.doan);
      const cacSo = [...String(p.bieu_thuc || '').matchAll(/vn\('([^']*)'\)/gu)].map((x) => x[1]);
      const coThat = text !== null && cacSo.length > 0 && cacSo.every((s) => text.includes(s));
      p.chung_minh = coThat;
      phien.duLieu.phepTinh.push(p);
      if (!coThat) {
        if (p.trang_thai === 'sai' || p.trang_thai !== 'dung') {
          ThemDeXuat({
            doan: text === null ? null : p.doan, neo: text !== null && p.gia_tri_ghi && text.includes(String(p.gia_tri_ghi)) ? String(p.gia_tri_ghi) : undefined,
            nhom: 'Số liệu', muc_do: 'Cần xác minh',
            van_de: `${p.mo_ta || 'Phép tính'}: chưa chứng minh được (số trong biểu thức không có thật trong đoạn hoặc biểu thức lỗi).`,
            de_xuat: 'Kiểm tra lại phép tính bằng tay.',
          }, 'SoLieu');
        }
        continue;
      }
      if (p.trang_thai === 'sai') {
        ThemSuaDoi({ doan: p.doan, cu: String(p.gia_tri_ghi), moi: p.de_nghi_sua, lan: 1, nhom: 'Số liệu', ly_do: `${p.mo_ta}: ${p.bieu_thuc.replace(/vn\('([^']*)'\)/gu, '$1')} = ${p.ket_qua_may} (máy tính lại)` }, 'SoLieu', p.id);
      }
    }
    return { soSuaDoi, soDeXuat, soPhepTinh: phepTinh.length, soMucChuyenDeXuat, canhBao, cacMaLoi };
  }

  /**
   * Đánh dấu phần gói đã nhận; bước có mọi phần đã nhận → Đã xong.
   * @param {PhienRaSoat} phien
   * @param {{maGoi:string, phan:{so:number}}} goiDaNhan phần gói vừa nhận
   * @returns {string[]} phần còn chờ ("G-… phần 2/3")
   */
  static DanhDauDaNhan(phien, goiDaNhan) {
    // Đánh dấu đúng phần vừa nhận (L-009: trước đây tìm theo mã gói nên luôn trúng phần 1)
    const goi = phien.duLieu.goi.find((g) => g === goiDaNhan || (g.maGoi === goiDaNhan.maGoi && g.phan.so === goiDaNhan.phan.so));
    if (goi) goi.trangThai = 'DaNhan';
    const conHieuLuc = phien.duLieu.goi.filter((g) => g.trangThai !== 'Huy');
    for (const [pv, buoc] of Object.entries(PhienRaSoat.BUOC_CUA_PHAN_VIEC)) {
      const cacPhan = conHieuLuc.filter((g) => g.cacPhanViec.includes(pv));
      if (cacPhan.length && cacPhan.every((g) => g.trangThai === 'DaNhan') && phien.LayTrangThai(buoc) === 'ChoAI') {
        phien.DatTrangThai(buoc, 'DaXong');
      }
    }
    return conHieuLuc.filter((g) => g.trangThai === 'Cho').map((g) => `${g.maGoi} phần ${g.phan.so}/${g.phan.tong}`);
  }
}
