import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanBang } from '../thanh-phan/ThanhPhanBang.js';
import { ThanhPhanBuocTongHop } from '../thanh-phan/ThanhPhanBuocTongHop.js';

/**
 * Tổng hợp số liệu – bước 2 và 3 (QĐ-48). Bước 2: kỳ báo cáo, chỉ tiêu, gán từng con số (câu gốc tô con số,
 * dòng đã gán ghi rõ gán vào đâu, lọc theo tệp, chỉ số chưa gán), chỗ điền trong mẫu. Bước 3: thẻ kết quả từng
 * chỉ tiêu kèm chuỗi lũy kế theo kỳ (lấy từ `chiTiet` của bộ tổng hợp, giao diện không tự tính), mức tin cậy, cảnh báo.
 */
export class ManHinhXemLaiNhan extends ManHinhCoSo {
  get TieuDe() { return 'Xem lại nhãn số liệu'; }


  static LOAI = [['dong_chay', 'Cộng dồn theo kỳ'], ['ton', 'Số tại thời điểm'], ['ty_le', 'Tỷ lệ (%)']];

  static MUC_TIN_CAY = new Map([['Chắc chắn', ['✓', 'tc-chac']], ['Khá chắc', ['◐', 'tc-kha']], ['Nghi ngờ', ['!', 'tc-nghi']]]);

  static TEN_O = Object.freeze({ ky_nay: 'Trong kỳ', luy_ke: 'Lũy kế', khong_ro: 'Không rõ' });

  /** Câu gốc với con số được tô (lần xuất hiện đầu tiên); không thấy thì để nguyên câu. */
  static CauToSo(cau, so) {
    const i = so ? cau.indexOf(so) : -1;
    if (i < 0) return cau;
    return DungPhanTu.Tao('span', null, cau.slice(0, i), DungPhanTu.Tao('mark', { lop: 'so-to' }, so), cau.slice(i + so.length));
  }

  /** Bảng tra “nguồn|số” → các chỗ đã gán (vd. “HS · Lũy kế”), để mỗi dòng con số cho biết đã gán chưa. */
  static BangDaGan(giaTri) {
    const bang = new Map();
    for (const g of giaTri) {
      for (const truong of ['ky_nay', 'luy_ke', 'khong_ro']) {
        if (g[truong] === null || g[truong] === undefined || g[truong] === '') continue;
        const khoa = `${g.nguon}|${g[truong]}`;
        if (!bang.has(khoa)) bang.set(khoa, []);
        bang.get(khoa).push(`${g.ma} · ${ManHinhXemLaiNhan.TEN_O[truong]}`);
      }
    }
    return bang;
  }

  /** Ô số trong `chiTiet` có giá trị (bộ tổng hợp ghi “–” khi trống). */
  static CoSo(x) {
    return Boolean(x) && x !== '–';
  }

  /** Tách chuỗi cảnh báo nối bằng “; ” thành từng ý, không cắt trong ngoặc đơn. */
  static TachCanhBao(chuoi) {
    const ket = [];
    let sau = 0;
    let tam = '';
    const chu = String(chuoi || '');
    for (let i = 0; i < chu.length; i += 1) {
      const c = chu[i];
      if (c === '(') sau += 1;
      else if (c === ')') sau = Math.max(0, sau - 1);
      if (c === ';' && chu[i + 1] === ' ' && sau === 0) { ket.push(tam.trim()); tam = ''; i += 1; continue; }
      tam += c;
    }
    ket.push(tam.trim());
    return ket.filter(Boolean);
  }

  /** Tiêu đề mục có số thứ tự và lời dẫn ngắn. */
  static TieuDeMuc(so, ten, dan) {
    return DungPhanTu.Tao('div', { lop: 'khoi-dau' },
      DungPhanTu.Tao('h2', { lop: 'tieu-de-muc' }, DungPhanTu.Tao('span', { lop: 'so-muc', ariaHidden: 'true' }, String(so)), ten),
      dan ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, dan) : null);
  }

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
    if (!this.locUngVien) this.locUngVien = { tep: '', chuaGan: false };
    const loc = this.locUngVien;
    const daGan = ManHinhXemLaiNhan.BangDaGan(sl.gia_tri);
    const GanCua = (u) => daGan.get(`${nguonTheoTep.get(u.file)}|${u.so}`) || [];
    const soDaGan = p.ungVienSo.filter((u) => GanCua(u).length).length;
    const ungVienHien = p.ungVienSo.filter((u) => (!loc.tep || u.file === loc.tep) && (!loc.chuaGan || !GanCua(u).length));
    const cacTep = [...new Set(p.ungVienSo.map((u) => u.file))];
    const bangUngVien = ThanhPhanBang.Ve({
      nhan: 'Con số máy trích được', cot: [{ ten: 'Tệp · vị trí' }, { ten: 'Số', so: true }, { ten: 'Câu gốc' }, { ten: 'Gợi ý · đã gán' }, { ten: 'Gán' }],
      hang: ungVienHien.map((u) => {
        const ganVao = GanCua(u);
        return [`${u.file} · ${u.vi_tri}`, `${u.so} ${u.don_vi || ''}`, ManHinhXemLaiNhan.CauToSo(u.cau, u.so),
          DungPhanTu.Tao('span', { lop: 'o-goi-y' },
            DungPhanTu.Tao('span', { lop: 'chu-nho' }, `Gợi ý: ${u.nhan_goi_y === 'luy_ke' ? 'Lũy kế' : u.nhan_goi_y === 'ky_nay' ? 'Trong kỳ' : 'Không rõ'}`),
            ganVao.length ? DungPhanTu.Tao('span', { lop: 'nhan tc-chac' }, `✓ ${ganVao.join(', ')}`) : null),
          DungPhanTu.Nut('Gán', () => {
            if (!truongGan.ma) { this.giaoDien.thongBao.Hien('Thêm chỉ tiêu trước khi gán số.'); return; }
            const nguon = nguonTheoTep.get(u.file);
            let g = sl.gia_tri.find((x) => x.ma === truongGan.ma && x.nguon === nguon);
            if (!g) { g = { ma: truongGan.ma, nguon, ky_nay: null, luy_ke: null, khong_ro: null, vi_tri: u.vi_tri }; sl.gia_tri.push(g); }
            const truong = truongGan.truong === 'goiY' ? (u.nhan_goi_y === 'luy_ke' ? 'luy_ke' : u.nhan_goi_y === 'ky_nay' ? 'ky_nay' : 'khong_ro') : truongGan.truong;
            g[truong] = u.so;
            Ve();
          }, { lop: ganVao.length ? 'nut nut-nho' : 'nut nut-nho nut-chinh', ariaLabel: `Gán số ${u.so}` })];
      }),
    });
    // Tô cả dòng con số đã gán
    bangUngVien.querySelectorAll('tbody tr').forEach((tr, k) => { if (GanCua(ungVienHien[k]).length) tr.classList.add('da-gan'); });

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

    const nhoAI = DungPhanTu.Nut('Nhờ AI lập bảng', () => this.giaoDien.DiToi('CauNoi', { phienTongHopId: p.phienTongHopId, phienId: this.thamSo.phienId }), { lop: 'nut' });
    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, 'Xem lại nhãn số liệu'),
        DungPhanTu.Tao('p', { lop: 'dan-nhap' }, `${p.ungVienSo.length} con số từ ${sl.nguon.length} báo cáo. Gán từng số vào chỉ tiêu, hoặc nhờ AI lập bảng rồi xem lại.`),
        p.tenMau ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, `Soạn từ mẫu “${p.tenMau}”${sl.chi_tieu.length ? ` · ${sl.chi_tieu.length} chỉ tiêu` : ''}. Sau khi tổng hợp, bấm “Tạo dự thảo từ mẫu đã điền và rà soát”.`) : null),
      ThanhPhanBuocTongHop.Ve(this.vungKetQua ? 3 : 2),
      DungPhanTu.Tao('ul', { lop: 'ds-chi-so', ariaLabel: 'Tình hình gán nhãn' },
        DungPhanTu.Tao('li', null, DungPhanTu.Tao('strong', null, String(sl.nguon.length)), ' báo cáo'),
        DungPhanTu.Tao('li', null, DungPhanTu.Tao('strong', null, String(sl.chi_tieu.length)), ' chỉ tiêu'),
        DungPhanTu.Tao('li', { lop: soDaGan ? null : 'chi-so-cho' }, DungPhanTu.Tao('strong', null, `${soDaGan}/${p.ungVienSo.length}`), ' con số đã gán'),
        p.choTrong.length ? DungPhanTu.Tao('li', null, DungPhanTu.Tao('strong', null, String(p.choTrong.length)), ' chỗ cần điền trong mẫu') : null),
      this.vungKetQua || null,
      DungPhanTu.Tao('section', { lop: 'hop', id: 'xn-nhan' },
        ManHinhXemLaiNhan.TieuDeMuc(1, 'Kỳ báo cáo và nguồn', 'Đặt tên kỳ cho từng báo cáo; đánh dấu báo cáo kỳ trước là mốc lũy kế.'),
        DungPhanTu.Tao('div', { lop: 'luoi-truong' },
          DungPhanTu.TruongNhap('Kỳ báo cáo', sl.ky_bao_cao, (gt) => { sl.ky_bao_cao = gt; }, 'xn-ky', { goiY: 'vd. Tháng 11/2026' }),
          DungPhanTu.TruongNhap('Lũy kế tính từ', sl.luy_ke_tu, (gt) => { sl.luy_ke_tu = gt; }, 'xn-luy-ke', { goiY: 'vd. đầu năm 2026' })),
        bangNguon),
      DungPhanTu.Tao('section', { lop: 'hop' },
        ManHinhXemLaiNhan.TieuDeMuc(2, 'Chỉ tiêu', 'Mỗi chỉ tiêu một dòng: “Cộng dồn theo kỳ” (số hồ sơ, tin bài…), “Số tại thời điểm” (tồn), hoặc tỷ lệ từ hai chỉ tiêu.'),
        sl.chi_tieu.length ? bangChiTieu : DungPhanTu.Tao('div', { lop: 'hop-trong' },
          DungPhanTu.Tao('p', null, DungPhanTu.Tao('strong', null, 'Chưa có chỉ tiêu. '), 'Thêm từng chỉ tiêu cần tổng hợp, hoặc để AI đọc báo cáo và lập sẵn bảng.'),
          nhoAI),
        DungPhanTu.Nut('Thêm chỉ tiêu', () => {
          sl.chi_tieu.push({ ma: `CT${sl.chi_tieu.length + 1}`, ten: 'Chỉ tiêu mới', don_vi: '', loai: 'dong_chay', dien_vao: [] });
          Ve();
        }, { lop: 'nut nut-nho' })),
      DungPhanTu.Tao('section', { lop: 'hop' },
        ManHinhXemLaiNhan.TieuDeMuc(3, 'Gán con số', 'Chọn chỉ tiêu và ô ở thanh dưới đây, rồi bấm “Gán” ở dòng con số. Thanh này luôn hiện khi cuộn.'),
        DungPhanTu.Tao('div', { lop: 'thanh-gan', role: 'group', ariaLabel: 'Gán vào' },
          DungPhanTu.Tao('span', { lop: 'chu-dam' }, 'Gán vào'),
          this.ChonMa(cacMa, truongGan.ma, (gt) => { truongGan.ma = gt; }, 'Gán vào chỉ tiêu'),
          DungPhanTu.Tao('select', { lop: 'o-chon', ariaLabel: 'Gán vào ô', khiDoi: (e) => { truongGan.truong = e.target.value; } },
            [['ky_nay', 'Trong kỳ'], ['luy_ke', 'Lũy kế'], ['khong_ro', 'Không rõ'], ['goiY', 'Theo gợi ý của máy']].map(([gt, chu]) => DungPhanTu.Tao('option', { value: gt, selected: gt === truongGan.truong }, chu))),
          DungPhanTu.Tao('span', { lop: 'thanh-gan-loc' },
            DungPhanTu.Tao('select', { lop: 'o-chon', ariaLabel: 'Lọc theo tệp', khiDoi: (e) => { loc.tep = e.target.value; Ve(); } },
              [['', 'Mọi tệp'], ...cacTep.map((t) => [t, t])].map(([gt, chu]) => DungPhanTu.Tao('option', { value: gt, selected: gt === loc.tep }, chu))),
            DungPhanTu.HopKiem('Chỉ số chưa gán', loc.chuaGan, (gt) => { loc.chuaGan = gt; Ve(); }, 'xn-chua-gan'))),
        ungVienHien.length ? bangUngVien : DungPhanTu.Tao('p', { lop: 'chu-phu' }, p.ungVienSo.length ? 'Không còn con số nào theo bộ lọc.' : 'Máy không trích được con số nào từ các báo cáo.')),
      DungPhanTu.Tao('section', { lop: 'hop' }, ManHinhXemLaiNhan.TieuDeMuc(4, 'Giá trị đã gán', 'Sửa trực tiếp nếu cần; mỗi dòng là một chỉ tiêu của một báo cáo.'), bangGiaTri),
      DungPhanTu.Tao('section', { lop: 'hop' }, ManHinhXemLaiNhan.TieuDeMuc(5, 'Chỗ điền trong mẫu', p.choTrong.length ? 'Chọn chỉ tiêu và số (trong kỳ hay lũy kế) cho từng chỗ trống “…”.' : ''), bangChoTrong),
      DungPhanTu.Tao('div', { lop: 'thanh-luu thanh-hanh-dong' },
        DungPhanTu.Tao('div', { lop: 'hang-nut' },
          DungPhanTu.Nut('Tổng hợp', () => this.TongHop(), { lop: 'nut nut-nhan nut-lon' }),
          DungPhanTu.Nut('Lưu bảng nhãn', () => this.Luu(), { lop: 'nut' }),
          sl.chi_tieu.length ? DungPhanTu.Nut('Nhờ AI lập bảng', () => this.giaoDien.DiToi('CauNoi', { phienTongHopId: p.phienTongHopId, phienId: this.thamSo.phienId }), { lop: 'nut' }) : null),
        DungPhanTu.Tao('span', { lop: 'chu-phu', role: 'status' }, sl.chi_tieu.length
          ? `${soDaGan}/${p.ungVienSo.length} con số đã gán · “Tổng hợp” tự lưu bảng nhãn rồi tính.`
          : 'Thêm chỉ tiêu hoặc nhờ AI lập bảng trước khi tổng hợp.')),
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
    this.vungKetQua = this.VeKetQua(th, id);
    await this.VeLai();
    this.vungKetQua.scrollIntoView({ block: 'start' });
  }

  /**
   * Bước 3: thẻ từng chỉ tiêu – số trong kỳ, lũy kế, mức tin cậy; chuỗi theo kỳ từ `chiTiet`
   * ([mã, tên, kỳ, vị trí, trong kỳ thô, lũy kế thô, không rõ, trong kỳ, lũy kế, ghi chú]); cách tính và cảnh báo.
   */
  VeKetQua(th, id) {
    const soTheoMuc = new Map();
    for (const c of th.chiTieu) soTheoMuc.set(c.muc, (soTheoMuc.get(c.muc) || 0) + 1);
    const TheChiTieu = (c) => {
      const [kh, lop] = ManHinhXemLaiNhan.MUC_TIN_CAY.get(c.muc) || ['?', 'tc-kha'];
      const chuoi = (th.chiTiet || []).filter((r) => r[0] === c.ma);
      const canhBao = Array.isArray(c.canh_bao) ? c.canh_bao : ManHinhXemLaiNhan.TachCanhBao(c.canh_bao);
      return DungPhanTu.Tao('li', { lop: ['the-chi-tieu', `the-${lop}`] },
        DungPhanTu.Tao('div', { lop: 'the-chi-tieu-dau' },
          DungPhanTu.Tao('strong', null, `${c.ma} · ${c.ten}`, c.don_vi ? DungPhanTu.Tao('span', { lop: 'chu-phu' }, ` (${c.don_vi})`) : null),
          DungPhanTu.Tao('span', { lop: ['nhan', lop] }, `${kh} ${c.muc}`)),
        DungPhanTu.Tao('dl', { lop: 'so-chi-tieu' },
          DungPhanTu.Tao('div', null, DungPhanTu.Tao('dt', null, 'Trong kỳ'), DungPhanTu.Tao('dd', null, c.ky_nay ?? '–')),
          DungPhanTu.Tao('div', null, DungPhanTu.Tao('dt', null, 'Lũy kế'), DungPhanTu.Tao('dd', null, c.luy_ke ?? '–'))),
        chuoi.length ? DungPhanTu.Tao('ol', { lop: 'chuoi-luy-ke', ariaLabel: `Chuỗi lũy kế của ${c.ten}` }, chuoi.map((r) => {
          const laMoc = r[2].includes(' – MỐC');
          const ten = r[2].replace(/ \([^()]*\)$/u, '').replace(' – MỐC', '');
          return DungPhanTu.Tao('li', { lop: ['mat-xich', laMoc && 'mat-xich-moc', r[9] && 'co-ghi'], title: r[9] || null },
            DungPhanTu.Tao('span', { lop: 'mat-xich-ten' }, laMoc ? `${ten} · mốc` : ten),
            DungPhanTu.Tao('span', { lop: 'mat-xich-lk' }, ManHinhXemLaiNhan.CoSo(r[8]) ? r[8] : '–'),
            DungPhanTu.Tao('span', { lop: ['mat-xich-ky', !laMoc && !ManHinhXemLaiNhan.CoSo(r[7]) && 'mat-xich-trong'] },
              laMoc ? 'lũy kế mốc' : ManHinhXemLaiNhan.CoSo(r[7]) ? `+${r[7]} trong kỳ` : 'chưa có số trong kỳ'),
            r[9] ? DungPhanTu.Tao('span', { lop: 'mat-xich-ghi' }, `⚠ ${r[9]}`) : null);
        })) : null,
        c.cach_tinh ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, c.cach_tinh) : null,
        canhBao.length ? DungPhanTu.Tao('ul', { lop: 'ds-canh-bao' }, canhBao.map((cb) => DungPhanTu.Tao('li', null, cb))) : null);
    };
    const coMau = Boolean(this.p.tenTepMau);
    const coPhien = Boolean(this.thamSo.phienId);
    return DungPhanTu.Tao('section', { lop: 'hop hop-ket-qua', role: 'status', id: 'xn-ket-qua' },
      DungPhanTu.Tao('div', { lop: 'khoi-dau' },
        DungPhanTu.Tao('h2', { lop: 'tieu-de-muc' }, 'Kết quả tổng hợp'),
        DungPhanTu.Tao('ul', { lop: 'ds-muc-tin-cay', ariaLabel: 'Số chỉ tiêu theo mức tin cậy' },
          [...ManHinhXemLaiNhan.MUC_TIN_CAY].filter(([muc]) => soTheoMuc.get(muc)).map(([muc, [kh, lop]]) =>
            DungPhanTu.Tao('li', { lop: ['nhan', lop] }, `${kh} ${soTheoMuc.get(muc)} ${muc.toLowerCase()}`)))),
      th.thieuMocLuyKe ? DungPhanTu.Tao('p', { lop: 'hop-canh-bao hop-dong' }, '! Thiếu báo cáo kỳ trước (mốc lũy kế): mức tin cậy cao nhất là “Khá chắc”.') : null,
      soTheoMuc.get('Nghi ngờ') ? DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Chỉ tiêu “Nghi ngờ” không được điền thẳng vào mẫu mà thành chú thích ĐỀ XUẤT; hỏi lại đơn vị báo cáo hoặc sửa nhãn rồi tổng hợp lại.') : null,
      DungPhanTu.Tao('ul', { lop: 'luoi-chi-tieu' }, th.chiTieu.map(TheChiTieu)),
      DungPhanTu.Tao('p', { lop: 'chu-phu' }, `${th.suaDoi.length} chỗ được điền; ${th.deXuat.length} chú thích ĐỀ XUẤT về số liệu.`),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        coPhien ? DungPhanTu.Nut('Áp vào dự thảo đang rà soát', async () => {
          const ap = await this.Goi(this.DichVu('dichVuTongHop').ApVaoPhien({ phienId: this.thamSo.phienId, phienTongHopId: id }));
          if (ap) {
            if (ap.canhBao.length) this.giaoDien.thongBao.Hien(ap.canhBao.slice(0, 3).join(' '));
            this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId });
          }
        }, { lop: 'nut nut-nhan' }) : null,
        coMau ? DungPhanTu.Nut('Tạo dự thảo từ mẫu đã điền và rà soát', () => this.TaoDuThao(), { lop: coPhien ? 'nut nut-chinh' : 'nut nut-nhan' }) : null,
        coMau ? DungPhanTu.Nut('Tải mẫu đã điền số (.docx)', () => this.Xuat('MauDaDien'), { lop: 'nut' }) : null,
        DungPhanTu.Nut('Tải bảng tổng hợp (.xlsx)', () => this.Xuat('BangTongHop'), { lop: 'nut' }),
        DungPhanTu.Nut('Sửa nhãn', () => { const el = this.goc.querySelector('#xn-nhan'); if (el) el.scrollIntoView({ block: 'start' }); }, { lop: 'nut nut-phang', bieuTuong: false })));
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
