import { ManHinhCoSo } from './ManHinhCoSo.js';
import { DungPhanTu } from '../thanh-phan/DungPhanTu.js';
import { ThanhPhanHopThoai } from '../thanh-phan/ThanhPhanHopThoai.js';
import { ThanhPhanXemTruocGoi } from '../thanh-phan/ThanhPhanXemTruocGoi.js';
import { ThanhPhanTienDo } from '../thanh-phan/ThanhPhanTienDo.js';

/**
 * Cầu nối sao chép – dán (thiết kế 4.4) và gọi Claude trực tiếp trên claude.ai.
 * Mở trang AI bằng liên kết thường (chỉ địa chỉ trang chủ, không kèm dữ liệu).
 */
export class ManHinhCauNoi extends ManHinhCoSo {
  get TieuDe() { return 'Cầu nối AI'; }

  get ChiMayTinh() { return true; }

  constructor(giaoDien, thamSo) {
    super(giaoDien, thamSo);
    this.tuyChon = { gomLamSach: true, cheDuLieuCaNhan: true };
    this.ketQuaGanNhat = null;
  }

  get LaTongHop() { return Boolean(this.thamSo.phienTongHopId); }

  get LaSoanThao() { return Boolean(this.thamSo.phienSoanThaoId); }

  get DoiTuong() {
    if (this.LaSoanThao) return { phienSoanThaoId: this.thamSo.phienSoanThaoId };
    return this.LaTongHop ? { phienTongHopId: this.thamSo.phienTongHopId } : { phienId: this.thamSo.phienId };
  }

  async NapPhien() {
    if (this.LaSoanThao) {
      const st = await this.Goi(this.DichVu('dichVuSoanThao').LayPhienSoanThao({ phienSoanThaoId: this.thamSo.phienSoanThaoId }));
      return st ? { goi: st.goi, xacNhanPhamVi: st.xacNhanPhamVi, tenTep: `Soạn “${st.chuDe}” theo mẫu ${st.tenMau}`, trangThaiBuoc: null, duThao: st.duThao } : null;
    }
    if (this.LaTongHop) {
      const p = await this.Goi(this.DichVu('dichVuTongHop').LayPhienTongHop({ phienTongHopId: this.thamSo.phienTongHopId }));
      return p ? { goi: p.goi, xacNhanPhamVi: true, tenTep: 'Tổng hợp số liệu', trangThaiBuoc: null } : null;
    }
    const kq = await this.Goi(this.DichVu('dichVuRaSoat').LayKetQua({ phienId: this.thamSo.phienId }));
    return kq ? { goi: kq.goi, xacNhanPhamVi: kq.xacNhanPhamVi, tenTep: kq.tomTat.tenTep, trangThaiBuoc: kq.trangThaiBuoc } : null;
  }

  async Ve() {
    const p = await this.NapPhien();
    if (!p) return DungPhanTu.Tao('p', null, 'Không mở được phiên.');
    const ds = await this.Goi(this.DichVu('dichVuTroLy').DanhSachTroLy({}));
    const troLy = (ds || []).find((t) => t.dangChon) || { ten: 'AI khác', cheDo: 'CauNoi', diaChi: null };
    const dangCho = p.goi.filter((g) => g.trangThai === 'Cho');
    const maGoi = dangCho.length ? dangCho[0].maGoi : null;
    const cacPhan = maGoi ? p.goi.filter((g) => g.maGoi === maGoi) : [];
    const choAI = p.trangThaiBuoc ? Object.entries(p.trangThaiBuoc).filter(([, v]) => v === 'ChoAI').map(([k]) => k) : [];
    let xongHet = !dangCho.length && (this.LaTongHop ? p.goi.some((g) => g.trangThai === 'DaNhan') : !choAI.length);
    if (this.LaSoanThao) xongHet = !dangCho.length && Boolean(p.duThao && p.duThao.doan.length);
    let tieuDe = 'Ba thao tác để AI của bạn rà soát tiếp';
    if (this.LaTongHop) tieuDe = 'Nhờ AI lập bảng số liệu';
    if (this.LaSoanThao) tieuDe = 'Nhờ AI soạn dự thảo theo mẫu';

    return [
      DungPhanTu.Tao('div', { lop: 'truong' },
        DungPhanTu.Tao('h1', { lop: 'tieu-de' }, tieuDe),
        DungPhanTu.Tao('p', { lop: 'chu-phu' }, `${p.tenTep} · Trợ lý: ${troLy.ten}${maGoi ? ` · mã gói ${maGoi}` : ''} · `,
          DungPhanTu.Nut('đổi trợ lý', () => this.giaoDien.DiToi('ChonTroLy', this.thamSo), { lop: 'lien-ket' }))),
      this.ketQuaGanNhat,
      xongHet ? this.VeXong(p) : null,
      !xongHet && !maGoi ? this.VeTruocKhiTao(p, troLy) : null,
      !xongHet && maGoi ? this.VeCacPhan(cacPhan, troLy) : null,
      this.LaSoanThao && !xongHet ? DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Không dùng AI: tạo khung theo đề mục của mẫu', () => this.TaoDuThao(true), { lop: 'nut nut-nho' })) : null,
      !this.LaTongHop && !this.LaSoanThao && choAI.length ? DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Không dùng AI nữa: bỏ phần AI, giữ kết quả của máy', async () => {
          for (const buoc of choAI) await this.Goi(this.DichVu('dichVuTroLy').BoPhanAI({ phienId: this.thamSo.phienId, buoc }));
          this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId });
        }, { lop: 'nut nut-nho' }),
        DungPhanTu.Nut('Xem kết quả đã có', () => this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId }), { lop: 'nut nut-nho' })) : null,
    ];
  }

  VeXong(p) {
    if (this.LaSoanThao) {
      return DungPhanTu.Tao('div', { lop: 'hop hop-tot', role: 'status' },
        DungPhanTu.Tao('strong', null, `✓ Đã nhận dự thảo của AI: ${p.duThao.doan.length} đoạn.`),
        DungPhanTu.Tao('details', null, DungPhanTu.Tao('summary', null, 'Xem nhanh dự thảo'),
          DungPhanTu.Tao('p', null, DungPhanTu.Tao('strong', null, p.duThao.tieuDe || '')),
          p.duThao.doan.slice(0, 80).map((d) => DungPhanTu.Tao('p', { lop: d.kieu === 'Doan' ? null : 'chu-dam' }, d.noiDung))),
        DungPhanTu.Tao('div', { lop: 'hang-nut' },
          DungPhanTu.Nut('Tạo tệp dự thảo và rà soát', () => this.TaoDuThao(false), { lop: 'nut nut-nhan' })));
    }
    return DungPhanTu.Tao('div', { lop: 'hop hop-tot', role: 'status' },
      DungPhanTu.Tao('strong', null, '✓ Đã nhận đủ kết quả của AI.'),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        this.LaTongHop
          ? DungPhanTu.Nut('Xem lại bảng số liệu', () => this.giaoDien.DiToi('XemLaiNhan', { phienTongHopId: this.thamSo.phienTongHopId, phienId: this.thamSo.phienId }), { lop: 'nut nut-nhan' })
          : DungPhanTu.Nut('Duyệt kết quả', () => this.giaoDien.DiToi('KetQua', { phienId: this.thamSo.phienId }), { lop: 'nut nut-nhan' })));
  }

  async TaoDuThao(khongDungAI) {
    const kq = await this.Goi(this.DichVu('dichVuSoanThao').TaoDuThao({ phienSoanThaoId: this.thamSo.phienSoanThaoId, khongDungAI }));
    if (kq) this.giaoDien.DiToi('TiepNhan', { phienId: kq.phienId });
  }

  VeTruocKhiTao(p, troLy) {
    const daXacNhan = { gt: Boolean(p.xacNhanPhamVi) };
    const uocLuong = DungPhanTu.Tao('p', { lop: 'chu-phu', ariaLive: 'polite' }, 'Đang ước lượng…');
    const CapNhatUocLuong = async () => {
      const u = await this.Goi(this.DichVu('dichVuTroLy').UocLuongGoi({ ...this.DoiTuong, tuyChon: this.tuyChon }));
      if (u) uocLuong.textContent = `Dự kiến ${u.soGoi} gói · ${DungPhanTu.So(u.soKyTu)} ký tự${u.soDuLieuCaNhan ? ` · che ${u.soDuLieuCaNhan} dữ liệu cá nhân` : ''}.`;
    };
    setTimeout(CapNhatUocLuong, 0);
    const nutTao = DungPhanTu.Nut(troLy.cheDo === 'TrucTiep' ? 'Gửi cho Claude' : 'Tạo gói lệnh', () => this.TaoGoi(troLy, daXacNhan.gt), { lop: 'nut nut-nhan', tatDi: !daXacNhan.gt });
    return DungPhanTu.Tao('section', { lop: 'hop' },
      DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Trước khi tạo gói'),
      !this.LaTongHop && !this.LaSoanThao ? DungPhanTu.HopKiem('Đọc soát toàn văn bằng AI (chính tả, số liệu) – tắt để giảm số gói', this.tuyChon.gomLamSach,
        (gt) => { this.tuyChon.gomLamSach = gt; CapNhatUocLuong(); }, 'cn-toan-van') : null,
      DungPhanTu.HopKiem('Che dữ liệu cá nhân (số điện thoại, số định danh, thư điện tử, họ tên)', this.tuyChon.cheDuLieuCaNhan,
        (gt) => { this.tuyChon.cheDuLieuCaNhan = gt; CapNhatUocLuong(); }, 'cn-che'),
      !this.LaTongHop && !p.xacNhanPhamVi ? DungPhanTu.HopKiem(this.LaSoanThao ? 'Tôi xác nhận mẫu, văn bản ví dụ và yêu cầu soạn không chứa bí mật nhà nước, được phép gửi cho AI.' : 'Tôi xác nhận văn bản này không chứa bí mật nhà nước và được phép gửi cho AI.', false,
        (gt) => { daXacNhan.gt = gt; nutTao.disabled = !gt; }, 'cn-xac-nhan') : null,
      uocLuong,
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        nutTao,
        DungPhanTu.Nut('Xem trước nội dung gửi đi', () => this.XemTruoc(), { lop: 'nut' })));
  }

  async XemTruoc() {
    const xt = await this.Goi(this.DichVu('dichVuTroLy').XemTruocGoi({ ...this.DoiTuong, tuyChon: this.tuyChon }));
    if (!xt) return;
    await ThanhPhanHopThoai.Mo({ tieuDe: `Nội dung sẽ rời máy (${xt.cacPhan.length} gói)`, noiDung: ThanhPhanXemTruocGoi.Ve(xt), rong: true });
  }

  async TaoGoi(troLy, daXacNhan) {
    if (!this.LaTongHop && daXacNhan) {
      const xn = await this.Goi(this.DichVu('dichVuTroLy').XacNhanPhamVi({ ...this.DoiTuong, khongPhaiVanBanMat: true }));
      if (!xn) return;
    }
    if (troLy.cheDo === 'TrucTiep') {
      this.ketQuaGanNhat = DungPhanTu.Tao('div', { lop: 'hop hop-nhat', role: 'status' }, 'Đang gửi cho Claude và chờ trả lời… (có thể mất một vài phút)');
      await this.VeLai();
      const ph = await this.DichVu('dichVuTroLy').HoiTrucTiep({ ...this.DoiTuong, tuyChon: this.tuyChon });
      if (ph.ok) this.ketQuaGanNhat = this.VeKetQuaNhap(ph.duLieu);
      else {
        this.ketQuaGanNhat = DungPhanTu.Tao('div', { lop: 'hop hop-loi', role: 'alert' },
          DungPhanTu.Tao('p', null, ph.loi.thongDiep),
          DungPhanTu.Tao('div', { lop: 'hang-nut' },
            DungPhanTu.Nut('Dùng cách sao chép – dán', async () => {
              await this.Goi(this.DichVu('dichVuTroLy').ChonTroLy({ ma: 'claude' }));
              this.ketQuaGanNhat = null;
              this.VeLai();
            }, { lop: 'nut nut-nho' }),
            ph.loi.coTheThuLai ? DungPhanTu.Nut('Thử lại', () => this.TaoGoi(troLy, false), { lop: 'nut nut-nho' }) : null));
      }
      await this.VeLai();
      return;
    }
    const goi = await this.Goi(this.DichVu('dichVuTroLy').TaoGoiLenh({ ...this.DoiTuong, tuyChon: this.tuyChon }));
    if (goi) await this.VeLai();
  }

  VeCacPhan(cacPhan, troLy) {
    const daNhan = cacPhan.filter((g) => g.trangThai === 'DaNhan').length;
    const phanCho = cacPhan.find((g) => g.trangThai === 'Cho');
    const tong = cacPhan.length;
    const nhan = tong > 1 ? ` phần ${phanCho.phan.so}/${tong}` : '';
    const oDan = DungPhanTu.Tao('textarea', { lop: 'o-chu', id: 'cn-dan', placeholder: 'Dán toàn bộ câu trả lời của AI vào đây…' });
    const Nhap = async () => {
      const chu = oDan.value;
      if (!chu.trim()) return;
      const ph = await this.DichVu('dichVuTroLy').NhapKetQua({ ...this.DoiTuong, vanBanDan: chu });
      if (ph.ok) {
        this.ketQuaGanNhat = this.VeKetQuaNhap(ph.duLieu);
        await this.VeLai();
        const dau = this.goc.querySelector('[role="status"]');
        if (dau) dau.setAttribute('tabindex', '-1');
      } else {
        this.ketQuaGanNhat = this.VeLoiNhap(ph.loi);
        await this.VeLai();
      }
    };
    oDan.addEventListener('paste', () => setTimeout(Nhap, 0));
    const cacAI = [['ChatGPT', 'https://chatgpt.com/'], ['Gemini', 'https://gemini.google.com/app'], ['Claude', 'https://claude.ai/new']];
    if (troLy.diaChi && !cacAI.some(([, d]) => d === troLy.diaChi)) cacAI.unshift([troLy.ten, troLy.diaChi]);
    return [
      tong > 1 ? ThanhPhanTienDo.Ve(daNhan, tong, 'Gói đã nhận') : null,
      DungPhanTu.Tao('div', { lop: 'luoi-ba' },
        DungPhanTu.Tao('section', { lop: 'hop buoc-cau-noi' },
          DungPhanTu.Tao('span', { lop: 'so-lon', ariaHidden: 'true' }, '1'),
          DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, `Sao chép gói lệnh${nhan}`),
          DungPhanTu.Tao('p', { lop: 'chu-phu' }, `${DungPhanTu.So(phanCho.soKyTu)} ký tự · đoạn ${phanCho.dauDoan ?? '–'}–${phanCho.cuoiDoan ?? '–'}`),
          DungPhanTu.Nut(`Sao chép gói${nhan}`, () => this.giaoDien.SaoChep(phanCho.noiDung, `gói lệnh${nhan}`), { lop: 'nut nut-chinh' })),
        DungPhanTu.Tao('section', { lop: 'hop buoc-cau-noi' },
          DungPhanTu.Tao('span', { lop: 'so-lon', ariaHidden: 'true' }, '2'),
          DungPhanTu.Tao('h2', { lop: 'tieu-de-nho' }, 'Dán vào AI của bạn'),
          DungPhanTu.Tao('p', { lop: 'chu-phu' }, 'Mở cuộc trò chuyện mới (nên dùng chế độ tạm thời), dán gói lệnh và gửi. Đợi AI trả lời xong, kể cả phần tra cứu.'),
          DungPhanTu.Tao('div', { lop: 'hang-nut' }, cacAI.map(([ten, diaChi]) => DungPhanTu.Tao('a', { lop: 'nut nut-nho', href: diaChi, target: '_blank', rel: 'noopener noreferrer' }, `Mở ${ten} ↗`)))),
        DungPhanTu.Tao('section', { lop: 'hop buoc-cau-noi' },
          DungPhanTu.Tao('span', { lop: 'so-lon', ariaHidden: 'true' }, '3'),
          DungPhanTu.Tao('label', { lop: 'tieu-de-nho', htmlFor: 'cn-dan' }, 'Dán câu trả lời của AI'),
          oDan,
          DungPhanTu.Nut('Nhận kết quả', Nhap, { lop: 'nut nut-nhan' }))),
      DungPhanTu.Tao('div', { lop: 'hang-nut' },
        DungPhanTu.Nut('Tạo lại gói (huỷ gói đang chờ)', async () => {
          const dongY = await ThanhPhanHopThoai.XacNhan('Tạo lại gói?', 'Câu trả lời của gói cũ sẽ không nhận được nữa.', 'Tạo lại');
          if (!dongY) return;
          await this.Goi(this.DichVu('dichVuTroLy').HuyGoi({ ...this.DoiTuong, maGoi: phanCho.maGoi }));
          this.VeLai();
        }, { lop: 'nut nut-nho' })),
    ];
  }

  VeKetQuaNhap(r) {
    const cau = [];
    if (r.soSuaDoi) cau.push(`${r.soSuaDoi} chỗ sửa`);
    if (r.soDeXuat) cau.push(`${r.soDeXuat} đề xuất`);
    let chinh = r.coBangSoLieu !== undefined
      ? (r.coBangSoLieu ? 'Đã nhận bảng số liệu của AI.' : 'Câu trả lời chưa có bảng số liệu.')
      : `Nhận được ${cau.length ? cau.join(', ') : 'không có mục mới'}${r.soMucChuyenDeXuat ? `; ${r.soMucChuyenDeXuat} chỗ sửa không khớp văn bản đã chuyển thành đề xuất` : ''}.`;
    if (r.coDuThao !== undefined) chinh = r.coDuThao ? `Đã nhận dự thảo của AI (${r.soDoanDuThao} đoạn).` : 'Câu trả lời chưa có dự thảo.';
    return DungPhanTu.Tao('div', { lop: ['hop', r.canhBao.length ? 'hop-canh-bao' : 'hop-tot'], role: 'status' },
      DungPhanTu.Tao('strong', null, `✓ ${chinh}`),
      r.canhBao.length ? DungPhanTu.Tao('ul', { lop: 'ds-gach' }, r.canhBao.slice(0, 12).map((c) => DungPhanTu.Tao('li', null, c))) : null,
      r.cauNhacSua ? DungPhanTu.Nut('Sao chép câu nhắc sửa (cho phần bị bỏ qua)', () => this.giaoDien.SaoChep(r.cauNhacSua, 'câu nhắc sửa'), { lop: 'nut nut-nho' }) : null);
  }

  VeLoiNhap(loi) {
    const cacLoi = loi.chiTiet && Array.isArray(loi.chiTiet.cacLoi) ? loi.chiTiet.cacLoi : [];
    const cauNhac = loi.chiTiet && loi.chiTiet.cauNhacSua;
    return DungPhanTu.Tao('div', { lop: 'hop hop-loi', role: 'alert' },
      DungPhanTu.Tao('strong', null, loi.thongDiep),
      cacLoi.length ? DungPhanTu.Tao('ul', { lop: 'ds-gach' }, cacLoi.slice(0, 8).map((c) => DungPhanTu.Tao('li', null, c))) : null,
      cauNhac ? DungPhanTu.Nut('Sao chép câu nhắc sửa', () => this.giaoDien.SaoChep(cauNhac, 'câu nhắc sửa'), { lop: 'nut nut-nho' }) : null);
  }
}
