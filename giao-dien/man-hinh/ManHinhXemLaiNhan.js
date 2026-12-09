import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanBang } from '../thanh-phan/ThanhPhanBang.js';

/**
 * Xem lại nhãn: con số trích ra kèm câu gốc; gán chỉ tiêu, Trong kỳ / Lũy kế / Không rõ; chỗ điền trong mẫu;
 * rồi tổng hợp và xem kết quả từng chỉ tiêu.
 */
export class ManHinhXemLaiNhan extends ManHinhCoSo {
  get TieuDe() { return 'Xem lại nhãn số liệu'; }

  get ChiMayTinh() { return true; }

  static LOAI = [['dong_chay', 'Cộng dồn theo kỳ'], ['ton', 'Số tại thời điểm'], ['ty_le', 'Tỷ lệ (%)']];

  static MUC_TIN_CAY = new Map([['Chắc chắn', ['✓', 'tc-chac']], ['Khá chắc', ['◐', 'tc-kha']], ['Nghi ngờ', ['!', 'tc-nghi']]]);

  async Ve() {
    const p = await this.Goi(this.DichVu('dichVuTongHop').LayPhienTongHop({ phienTongHopId: this.thamSo.phienTongHopId }));
    if (!p) return DungPhanTu.Tao('p', null, 'Không mở được phiên tổng hợp.');
    this.p = p;
    if (!this.soLieu) this.soLieu = structuredClone(p.soLieu);
    const sl = this.soLieu;
    const Ve = () => this.VeLai();
    const cacMa = sl.chi_tieu.map((c) => [c.ma, `${c.ma} – ${c.ten}`]);
    const cacNguon = sl.nguon.map((n) => [n.id, `${n.id} · ${n.ky}`]);
    const nguonTheoTep = new Map(sl.nguon.map((n) => [n.file, n.id]));

    const bangNguon = ThanhPhanBang.Ve({
      nhan: 'Nguồn', cot: [{ ten: 'Mã' }, { ten: 'Tệp' }, { ten: 'Tên kỳ' }, { ten: 'Mốc lũy kế' }],
      hang: sl.nguon.map((n, k) => [n.id, n.file,
        DungPhanTu.Tao('input', { lop: 'o-nhap', giaTri: n.ky, ariaLabel: `Tên kỳ của ${n.file}`, khiNhap: (e) => { sl.nguon[k].ky = e.target.value; } }),
        DungPhanTu.Tao('input', { type: 'checkbox', daChon: n.la_moc, ariaLabel: `${n.file} là mốc lũy kế`, khiDoi: (e) => { sl.nguon[k].la_moc = e.target.checked; } })]),
    });

    const bangChiTieu = ThanhPhanBang.Ve({
      nhan: 'Chỉ tiêu', cot: [{ ten: 'Mã' }, { ten: 'Tên chỉ tiêu' }, { ten: 'Đơn vị' }, { ten: 'Loại' }, { ten: 'Tử số / mẫu số' }, { ten: '' }],
      hang: sl.chi_tieu.map((c, k) => [
        DungPhanTu.Tao('input', { lop: 'o-nhap', giaTri: c.ma, ariaLabel: 'Mã chỉ tiêu', khiDoi: (e) => { c.ma = e.target.value.trim().toUpperCase(); Ve(); } }),
        DungPhanTu.Tao('input', { lop: 'o-nhap', giaTri: c.ten, ariaLabel: 'Tên chỉ tiêu', khiNhap: (e) => { c.ten = e.target.value; } }),
        DungPhanTu.Tao('input', { lop: 'o-nhap', giaTri: c.don_vi || '', ariaLabel: 'Đơn vị', khiNhap: (e) => { c.don_vi = e.target.value; } }),
        DungPhanTu.Tao('select', { lop: 'o-chon', ariaLabel: 'Loại chỉ tiêu', khiDoi: (e) => { c.loai = e.target.value; if (c.loai === 'ty_le') c.co_so = 'ky_nay'; Ve(); } },
          ManHinhXemLaiNhan.LOAI.map(([gt, chu]) => DungPhanTu.Tao('option', { value: gt, selected: gt === c.loai }, chu))),
        c.loai === 'ty_le' ? DungPhanTu.Tao('span', { lop: 'hang-nut' },
          this.ChonMa(cacMa, c.tu_so, (gt) => { c.tu_so = gt; }, 'Tử số'),
          this.ChonMa(cacMa, c.mau_so, (gt) => { c.mau_so = gt; }, 'Mẫu số')) : '',
        DungPhanTu.Nut('Xoá', () => { sl.chi_tieu.splice(k, 1); Ve(); }, { lop: 'nut nut-nho', ariaLabel: `Xoá chỉ tiêu ${c.ma}` }),
      ]),
    });

    const bangGiaTri = ThanhPhanBang.Ve({
      nhan: 'Giá trị đã gán', cot: [{ ten: 'Chỉ tiêu' }, { ten: 'Nguồn' }, { ten: 'Trong kỳ' }, { ten: 'Lũy kế' }, { ten: 'Không rõ' }, { ten: '' }],
      hang: sl.gia_tri.map((g, k) => [
        this.ChonMa(cacMa, g.ma, (gt) => { g.ma = gt; }, 'Chỉ tiêu'),
        this.ChonMa(cacNguon, g.nguon, (gt) => { g.nguon = gt; }, 'Nguồn'),
        ...['ky_nay', 'luy_ke', 'khong_ro'].map((t) => DungPhanTu.Tao('input', { lop: 'o-nhap', giaTri: g[t] ?? '', ariaLabel: t, khiNhap: (e) => { g[t] = e.target.value || null; } })),
        DungPhanTu.Nut('Xoá', () => { sl.gia_tri.splice(k, 1); Ve(); }, { lop: 'nut nut-nho' }),
      ]),
    });

    // Giữ lựa chọn gán qua các lần vẽ lại (L-001): mỗi lần bấm Gán màn được vẽ lại
    if (!this.truongGan) this.truongGan = { ma: '', truong: 'ky_nay' };
    const truongGan = this.truongGan;
    if (!cacMa.some(([ma]) => ma === truongGan.ma)) truongGan.ma = cacMa.length ? cacMa[0][0] : '';
    const bangUngVien = ThanhPhanBang.Ve({
      nhan: 'Con số máy trích được', cot: [{ ten: 'Tệp · vị trí' }, { ten: 'Số', so: true }, { ten: 'Câu gốc' }, { ten: 'Gợi ý' }, { ten: 'Gán' }],
      hang: p.ungVienSo.map((u) => [`${u.file} · ${u.vi_tri}`, `${u.so} ${u.don_vi || ''}`, u.cau,
        u.nhan_goi_y === 'luy_ke' ? 'Lũy kế' : u.nhan_goi_y === 'ky_nay' ? 'Trong kỳ' : 'Không rõ',
        DungPhanTu.Nut('Gán', () => {
          if (!truongGan.ma) { this.giaoDien.thongBao.Hien('Thêm chỉ tiêu trước khi gán số.'); return; }
          const nguon = nguonTheoTep.get(u.file);
          let g = sl.gia_tri.find((x) => x.ma === truongGan.ma && x.nguon === nguon);
          if (!g) { g = { ma: truongGan.ma, nguon, ky_nay: null, luy_ke: null, khong_ro: null, vi_tri: u.vi_tri }; sl.gia_tri.push(g); }
          const truong = truongGan.truong === 'goiY' ? (u.nhan_goi_y === 'luy_ke' ? 'luy_ke' : u.nhan_goi_y === 'ky_nay' ? 'ky_nay' : 'khong_ro') : truongGan.truong;
          g[truong] = u.so;
          Ve();
        }, { lop: 'nut nut-nho', ariaLabel: `Gán số ${u.so}` })]),
    });

    const bangChoTrong = p.choTrong.length ? ThanhPhanBang.Ve({
      nhan: 'Chỗ điền trong mẫu', cot: [{ ten: 'Đoạn' }, { ten: 'Ngữ cảnh' }, { ten: 'Chỉ tiêu' }, { ten: 'Điền' }],
      hang: p.choTrong.map((ct) => {
        const Tim = () => { for (const c of sl.chi_tieu) for (const dv of c.dien_vao || []) if (dv.doan === ct.doan && dv.lan === ct.lan && dv.cu === ct.cu) return [c, dv]; return [null, null]; };
        const [ctHienTai, dvHienTai] = Tim();
        const Gan = (ma, truong) => {
          const [cCu] = Tim();
          if (cCu) cCu.dien_vao = cCu.dien_vao.filter((x) => !(x.doan === ct.doan && x.lan === ct.lan && x.cu === ct.cu));
          const c = sl.chi_tieu.find((x) => x.ma === ma);
          if (c) (c.dien_vao = c.dien_vao || []).push({ doan: ct.doan, cu: ct.cu, lan: ct.lan, truong });
          Ve();
        };
        return [String(ct.doan), ct.ngu_canh,
          this.ChonMa([['', '— không điền —'], ...cacMa], ctHienTai ? ctHienTai.ma : '', (gt) => Gan(gt, dvHienTai ? dvHienTai.truong : 'ky_nay'), 'Chỉ tiêu điền'),
          DungPhanTu.Tao('select', { lop: 'o-chon', ariaLabel: 'Điền số', tatDi: !ctHienTai, khiDoi: (e) => Gan(ctHienTai.ma, e.target.value) },
            [['ky_nay', 'Trong kỳ'], ['luy_ke', 'Lũy kế']].map(([gt, chu]) => DungPhanTu.Tao('option', { value: gt, selected: dvHienTai && dvHienTai.truong === gt }, chu)))];
      }),
    }) : DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Không có mẫu cần điền (hoặc mẫu không có chỗ trống “…”).');

    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Xem lại nhãn số liệu'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, `${p.ungVienSo.length} con số từ ${sl.nguon.length} báo cáo. Gán từng số vào chỉ tiêu, hoặc nhờ AI lập bảng rồi xem lại.`),
        p.tenMau ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, `Soạn từ mẫu “${p.tenMau}”${sl.chi_tieu.length ? ` · ${sl.chi_tieu.length} chỉ tiêu` : ''}. Sau khi tổng hợp, bấm “Tạo dự thảo từ mẫu đã điền và rà soát”.`) : null),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Nhờ AI lập bảng', () => this.giaoDien.DiToi('CauNoi', { phienTongHopId: p.phienTongHopId, phienId: this.thamSo.phienId }), { lop: 'nut' }),
        DungPhanTu.Nut('Lưu bảng nhãn', () => this.Luu(), { lop: 'nut' }),
        DungPhanTu.Nut('Tổng hợp', () => this.TongHop(), { lop: 'nut nut-nhan' })),
      this.vungKetQua || null,
      DungPhanTu.Tao('section', { lop: 'hop' },
        DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Kỳ báo cáo'),
        DungPhanTu.Tao('div', { lop: 'luoi-truong' },
          DungPhanTu.TruongNhap('Kỳ báo cáo', sl.ky_bao_cao, (gt) => { sl.ky_bao_cao = gt; }, 'xn-ky', { goiY: 'vd. Tháng 11/2026' }),
          DungPhanTu.TruongNhap('Lũy kế tính từ', sl.luy_ke_tu, (gt) => { sl.luy_ke_tu = gt; }, 'xn-luy-ke', { goiY: 'vd. đầu năm 2026' })),
        bangNguon),
      DungPhanTu.Tao('section', { lop: 'hop' },
        DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Chỉ tiêu'),
        bangChiTieu,
        DungPhanTu.Nut('Thêm chỉ tiêu', () => {
          sl.chi_tieu.push({ ma: `CT${sl.chi_tieu.length + 1}`, ten: 'Chỉ tiêu mới', don_vi: '', loai: 'dong_chay', dien_vao: [] });
          Ve();
        }, { lop: 'nut nut-nho' })),
      DungPhanTu.Tao('section', { lop: 'hop' },
        DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Con số máy trích được'),
        DungPhanTu.Tao('div', { lop: 'hang-nut' },
          this.ChonMa(cacMa, truongGan.ma, (gt) => { truongGan.ma = gt; }, 'Gán vào chỉ tiêu'),
          DungPhanTu.Tao('select', { lop: 'o-chon', ariaLabel: 'Gán vào ô', khiDoi: (e) => { truongGan.truong = e.target.value; } },
            [['ky_nay', 'Trong kỳ'], ['luy_ke', 'Lũy kế'], ['khong_ro', 'Không rõ'], ['goiY', 'Theo gợi ý của máy']].map(([gt, chu]) => DungPhanTu.Tao('option', { value: gt, selected: gt === truongGan.truong }, chu)))),
        bangUngVien),
      DungPhanTu.Tao('section', { lop: 'hop' }, DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Giá trị đã gán'), bangGiaTri),
      DungPhanTu.Tao('section', { lop: 'hop' }, DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Chỗ điền trong mẫu'), bangChoTrong),
    ];
  }

  ChonMa(cacLuaChon, giaTri, khiDoi, nhan) {
    return DungPhanTu.Tao('select', { lop: 'o-chon', ariaLabel: nhan, khiDoi: (e) => khiDoi(e.target.value) },
      (cacLuaChon.length ? cacLuaChon : [['', '(chưa có)']]).map(([gt, chu]) => DungPhanTu.Tao('option', { value: gt, selected: gt === giaTri }, chu)));
  }

  async Luu() {
    const kq = await this.Goi(this.DichVu('dichVuTongHop').LuuBangNhan({ phienTongHopId: this.p.phienTongHopId, soLieu: this.soLieu }));
    if (kq) this.giaoDien.thongBao.Hien(kq.canhBao.length ? `Đã lưu. Lưu ý: ${kq.canhBao.slice(0, 3).join(' ')}` : 'Đã lưu bảng nhãn.');
    return kq;
  }

  async TongHop() {
    if (!(await this.Luu())) return;
    const th = await this.Goi(this.DichVu('dichVuTongHop').TongHop({ phienTongHopId: this.p.phienTongHopId }));
    if (!th) return;
    const id = this.p.phienTongHopId;
    this.vungKetQua = DungPhanTu.Tao('section', { lop: 'hop hop-nhat', role: 'status' },
      DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Kết quả tổng hợp'),
      th.thieuMocLuyKe ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, '! Thiếu báo cáo kỳ trước (mốc lũy kế): mức tin cậy cao nhất là “Khá chắc”.') : null,
      ThanhPhanBang.Ve({
        nhan: 'Kết quả từng chỉ tiêu', cot: [{ ten: 'Chỉ tiêu' }, { ten: 'Trong kỳ', so: true }, { ten: 'Lũy kế', so: true }, { ten: 'Mức tin cậy' }, { ten: 'Cách tính, cảnh báo' }],
        hang: th.chiTieu.map((c) => {
          const [kh, lop] = ManHinhXemLaiNhan.MUC_TIN_CAY.get(c.muc) || ['?', 'tc-kha'];
          return [`${c.ma} – ${c.ten} (${c.don_vi})`, c.ky_nay, c.luy_ke, DungPhanTu.Tao('span', { lop: ['nhan', lop] }, `${kh} ${c.muc}`),
            DungPhanTu.Tao('span', null, c.cach_tinh, c.canh_bao ? DungPhanTu.Tao('span', { lop: 'muc-phu' }, ` ⚠ ${c.canh_bao}`) : null)];
        }),
      }),
      DungPhanTu.Tao('p', { lop: 'chu-phu' }, `${th.suaDoi.length} chỗ được điền; ${th.deXuat.length} chú thích ĐỀ XUẤT về số liệu.`),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        this.p.tenTepMau ? DungPhanTu.Nut('Tạo dự thảo từ mẫu đã điền và rà soát', () => this.TaoDuThao(), { lop: 'nut nut-nhan' }) : null,
        this.p.tenTepMau ? DungPhanTu.Nut('Tải mẫu đã điền số (.docx)', () => this.Xuat('MauDaDien'), { lop: 'nut nut-chinh' }) : null,
        DungPhanTu.Nut('Tải bảng tổng hợp (.xlsx)', () => this.Xuat('BangTongHop'), { lop: 'nut' }),
        this.thamSo.phienId ? DungPhanTu.Nut('Áp vào dự thảo đang rà soát', async () => {
          const ap = await this.Goi(this.DichVu('dichVuTongHop').ApVaoPhien({ phienId: this.thamSo.phienId, phienTongHopId: id }));
          if (ap) {
            if (ap.canhBao.length) this.giaoDien.thongBao.Hien(ap.canhBao.slice(0, 3).join(' '));
            this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId });
          }
        }, { lop: 'nut nut-nhan' }) : null));
    await this.VeLai();
    this.vungKetQua.scrollIntoView({ block: 'start' });
  }

  /** Điền số vào mẫu thành dự thảo sạch, mở sang rà soát (U7). */
  async TaoDuThao(tep = undefined) {
    const ph = await this.DichVu('dichVuSoanThao').TaoDuThaoTuTongHop({ phienTongHopId: this.p.phienTongHopId, tep });
    if (!ph.ok && ph.loi.chiTiet && ph.loi.chiTiet.canTepGoc) {
      const oTep = DungPhanTu.Tao('input', { type: 'file', accept: '.docx', lop: 'an-di', khiDoi: (e) => { if (e.target.files[0]) this.TaoDuThao(e.target.files[0]); } });
      this.goc.append(oTep);
      this.giaoDien.thongBao.Hien(ph.loi.thongDiep, { cacNut: [{ chu: 'Chọn tệp mẫu', khiBam: () => oTep.click() }], giuLai: true });
      return;
    }
    const kq = this.giaoDien.XuLyPhanHoi(ph);
    if (!kq) return;
    if (kq.canhBao.length) this.giaoDien.thongBao.Hien(kq.canhBao.slice(0, 3).join(' '));
    this.giaoDien.DiToi('TiepNhan', { phienId: kq.phienId });
  }

  async Xuat(loai) {
    const ph = await this.DichVu('dichVuTongHop').XuatTep({ phienTongHopId: this.p.phienTongHopId, loai });
    if (!ph.ok && ph.loi.chiTiet && ph.loi.chiTiet.canTepGoc) {
      const oTep = DungPhanTu.Tao('input', { type: 'file', accept: '.docx', lop: 'an-di', khiDoi: async (e) => {
        const tep = e.target.files[0];
        if (!tep) return;
        const lai = this.giaoDien.XuLyPhanHoi(await this.DichVu('dichVuTongHop').XuatTep({ phienTongHopId: this.p.phienTongHopId, loai, tep }));
        if (lai) this.giaoDien.thongBao.Hien(`Đã lưu ${lai.tenTep}.`);
      } });
      this.goc.append(oTep);
      this.giaoDien.thongBao.Hien(ph.loi.thongDiep, { cacNut: [{ chu: 'Chọn tệp mẫu', khiBam: () => oTep.click() }], giuLai: true });
      return;
    }
    const kq = this.giaoDien.XuLyPhanHoi(ph, { thuLai: () => this.Xuat(loai) });
    if (kq) this.giaoDien.thongBao.Hien(`Đã lưu ${kq.tenTep}.`);
  }
}
