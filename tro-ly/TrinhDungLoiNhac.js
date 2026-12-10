/**
 * Dựng văn bản gói lệnh từ `YeuCauAI` + `loi-nhac/*.md` (định dạng gói v0, QĐ-27), chia gói theo giới hạn ký tự.
 */
export class TrinhDungLoiNhac {
  static PHAN_VIEC = Object.freeze({
    LamSach: { ten: 'Làm sạch chữ', khoa: ['sua_doi', 'de_xuat'], tep: 'lam-sach.md', toanVan: true },
    TrichPhepTinh: { ten: 'Trích phép tính', khoa: ['phep_tinh'], tep: 'trich-phep-tinh.md', toanVan: true },
    NoiDung: { ten: 'Kiểm tra nội dung', khoa: ['de_xuat'], tep: 'kiem-tra-noi-dung.md', toanVan: false },
    PhapLy: { ten: 'Thẩm định pháp lý', khoa: ['de_xuat'], tep: 'tham-dinh-phap-ly.md', toanVan: false },
    LapBangSoLieu: { ten: 'Lập bảng số liệu', khoa: ['so_lieu'], tep: 'lap-bang-so-lieu.md', toanVan: false },
    SoanDanY: { ten: 'Soạn dự thảo theo mẫu', khoa: ['duThao'], tep: 'soan-dan-y.md', toanVan: false },
  });

  static CAC_TEP = ['khung-goi.md', 'lam-sach.md', 'trich-phep-tinh.md', 'kiem-tra-noi-dung.md', 'tham-dinh-phap-ly.md', 'lap-bang-so-lieu.md', 'soan-dan-y.md', 'sua-ket-qua.md'];

  static XUONG_DONG = '↵';

  static boNhoMau = null;

  /**
   * Nạp các tệp lời nhắc (trình duyệt: fetch cùng nguồn; Node: đọc tệp).
   * @param {Record<string,string>} [mauSan] truyền sẵn (kiểm thử)
   * @returns {Promise<Record<string,string>>}
   */
  static async NapMau(mauSan = null) {
    if (mauSan) return mauSan;
    if (TrinhDungLoiNhac.boNhoMau) return TrinhDungLoiNhac.boNhoMau;
    const ra = {};
    for (const ten of TrinhDungLoiNhac.CAC_TEP) {
      const diaChi = new URL(`../loi-nhac/${ten}`, import.meta.url);
      if (diaChi.protocol === 'file:') {
        const { readFile } = await import('node:fs/promises');
        ra[ten] = await readFile(diaChi, 'utf8');
      } else {
        const phanHoi = await fetch(diaChi);
        if (!phanHoi.ok) throw new Error(`Không nạp được lời nhắc ${ten}`);
        ra[ten] = await phanHoi.text();
      }
    }
    TrinhDungLoiNhac.boNhoMau = ra;
    return ra;
  }

  /** Bỏ dòng chú thích HTML, thay {{KHOA}} bằng giá trị. */
  static DienMau(mau, giaTri) {
    let ketQua = String(mau).split(/\r?\n/u).filter((dong) => !/^\s*<!--.*-->\s*$/u.test(dong)).join('\n');
    for (const [khoa, gt] of Object.entries(giaTri)) ketQua = ketQua.split(`{{${khoa}}}`).join(gt);
    return ketQua.trim();
  }

  static DongDoan(d) {
    return `[${d.doan}] ${String(d.text).replace(/\r?\n/gu, TrinhDungLoiNhac.XUONG_DONG)}`;
  }

  /** Số đoạn ở đầu dòng "[12] …" hoặc null. */
  static SoDoanCuaDong(dong) {
    const m = /^\[(\p{Nd}+)\]/u.exec(dong);
    return m ? Number(m[1]) : null;
  }

  static CacKhoa(cacPhanViec) {
    return [...new Set(cacPhanViec.flatMap((pv) => TrinhDungLoiNhac.PHAN_VIEC[pv].khoa))];
  }

  static MauTraLoi(maGoi, phan, cacKhoa) {
    const ketQua = {};
    for (const k of ['sua_doi', 'de_xuat', 'phep_tinh']) if (cacKhoa.includes(k)) ketQua[k] = [];
    if (cacKhoa.includes('so_lieu')) ketQua.so_lieu = { ky_bao_cao: '', luy_ke_tu: '', nguon: [], chi_tieu: [], gia_tri: [] };
    if (cacKhoa.includes('duThao')) ketQua.duThao = { tieuDe: '', doan: [] };
    return JSON.stringify({ maGoi, phan, ketQua });
  }

  /**
   * Dựng văn bản một phần.
   * @returns {string}
   */
  static DungPhan(mau, yeuCau, { maGoi, phan, cacPhanViec, cacDong, phuLuc }) {
    const cacViec = cacPhanViec.map((pv, k) => TrinhDungLoiNhac.DienMau(mau[TrinhDungLoiNhac.PHAN_VIEC[pv].tep], {
      STT: String(k + 1),
      LOAI_VAN_BAN: yeuCau.thamSo.LOAI_VAN_BAN || '',
      DANH_MUC_KIEM_TRA: yeuCau.thamSo.DANH_MUC_KIEM_TRA || '',
      NGUON_HOP_LE: yeuCau.thamSo.NGUON_HOP_LE || '',
    }));
    return TrinhDungLoiNhac.DienMau(mau['khung-goi.md'], {
      MA_GOI: maGoi,
      PHAN: phan,
      SO_VIEC: String(cacViec.length),
      CAC_VIEC: cacViec.join('\n\n'),
      DU_LIEU: [...cacDong, ...(phuLuc.length ? ['', ...phuLuc] : [])].join('\n'),
      MAU_TRA_LOI: TrinhDungLoiNhac.MauTraLoi(maGoi, phan, TrinhDungLoiNhac.CacKhoa(cacPhanViec)),
    });
  }

  /** Các dòng phụ lục theo phần việc, lọc theo tập đoạn (null: không lọc). */
  static PhuLuc(yeuCau, cacPhanViec, tapDoan = null) {
    const pl = yeuCau.phuLuc || {};
    const Loc = (ds) => (ds || []).filter((d) => tapDoan === null || tapDoan.has(TrinhDungLoiNhac.SoDoanCuaDong(d)));
    const ra = [];
    if (cacPhanViec.includes('LamSach')) {
      ra.push('# MÁY ĐÃ SỬA (không lặp lại)', ...Loc(pl.mayDaSua));
      ra.push('# PHÁT HIỆN MÁY CHƯA CHẮC CHẮN (bạn phân xử)', ...Loc(pl.phatHienChuaChac));
    }
    if (cacPhanViec.includes('PhapLy')) ra.push('# VĂN BẢN VIỆN DẪN MÁY TRÍCH', ...(pl.vanBanVienDan || []));
    if (cacPhanViec.includes('LapBangSoLieu')) {
      ra.push('# NGUỒN', ...(pl.nguon || []), '# ỨNG VIÊN SỐ', ...(pl.ungVienSo || []), '# CHỖ TRỐNG TRONG MẪU', ...(pl.choTrong || []));
    }
    if (cacPhanViec.includes('SoanDanY')) {
      ra.push('# YÊU CẦU SOẠN', ...(pl.yeuCauSoan || []), '# KHUNG MẪU (đề mục và câu đầu các đoạn trong mẫu của đơn vị)', ...(pl.khungMau || []), ...(pl.viDu || []));
    }
    return ra;
  }

  /**
   * Dựng và chia gói.
   * @param {object} yeuCau YeuCauAI
   * @param {{maGoi:string, gioiHan:number, mau?:Record<string,string>}} tuyChon
   * @returns {Promise<Array<{phan:{so:number,tong:number}, cacPhanViec:string[], cacKhoa:string[], cacDoan:number[], dauDoan:number|null, cuoiDoan:number|null, noiDung:string, soKyTu:number}>>}
   */
  static async Dung(yeuCau, { maGoi, gioiHan, mau: mauSan = null }) {
    const mau = await TrinhDungLoiNhac.NapMau(mauSan);
    const D = TrinhDungLoiNhac;
    const cacDongDoan = yeuCau.cacDoan.map((d) => ({ doan: d.doan, dong: D.DongDoan(d) }));
    const cacDongDanY = (yeuCau.danY || []).map((d) => ({ doan: d.doan, dong: D.DongDoan(d) }));
    const Goi = (cacPhanViec, dongs, phuLuc, laDanY = false) => ({
      cacPhanViec,
      dongs: laDanY && dongs.length ? ['# DÀN Ý (đề mục và câu đầu mỗi đoạn; toàn văn ở các phần trước hoặc không gửi)', ...dongs.map((x) => x.dong)] : dongs.map((x) => x.dong),
      cacDoan: dongs.map((x) => x.doan),
      phuLuc,
    });
    const DoDai = (g, phan) => D.DungPhan(mau, yeuCau, { maGoi, phan, cacPhanViec: g.cacPhanViec, cacDong: g.dongs, phuLuc: g.phuLuc }).length;

    const tatCa = yeuCau.cacPhanViec;
    const motGoi = [Goi(tatCa, cacDongDoan, D.PhuLuc(yeuCau, tatCa))];
    let cacGoi = motGoi;
    if (DoDai(motGoi[0], '1/1') > gioiHan) {
      const toanVan = tatCa.filter((pv) => D.PHAN_VIEC[pv].toanVan);
      const danY = tatCa.filter((pv) => !D.PHAN_VIEC[pv].toanVan);
      cacGoi = [];
      if (toanVan.length) {
        let hienTai = [];
        const Xa = () => {
          if (!hienTai.length) return;
          const tap = new Set(hienTai.map((x) => x.doan));
          cacGoi.push(Goi(toanVan, hienTai, D.PhuLuc(yeuCau, toanVan, tap)));
          hienTai = [];
        };
        for (const dd of cacDongDoan) {
          const thu = [...hienTai, dd];
          const tap = new Set(thu.map((x) => x.doan));
          if (hienTai.length && DoDai(Goi(toanVan, thu, D.PhuLuc(yeuCau, toanVan, tap)), '99/99') > gioiHan) Xa();
          hienTai.push(dd);
        }
        Xa();
      }
      if (danY.length) cacGoi.push(Goi(danY, cacDongDanY, D.PhuLuc(yeuCau, danY), true));
    }
    const tong = cacGoi.length;
    return cacGoi.map((g, k) => {
      const phan = `${k + 1}/${tong}`;
      const noiDung = D.DungPhan(mau, yeuCau, { maGoi, phan, cacPhanViec: g.cacPhanViec, cacDong: g.dongs, phuLuc: g.phuLuc });
      return {
        phan: { so: k + 1, tong },
        cacPhanViec: g.cacPhanViec,
        cacKhoa: D.CacKhoa(g.cacPhanViec),
        cacDoan: g.cacDoan,
        dauDoan: g.cacDoan.length ? Math.min(...g.cacDoan) : null,
        cuoiDoan: g.cacDoan.length ? Math.max(...g.cacDoan) : null,
        noiDung,
        soKyTu: noiDung.length,
      };
    });
  }

  /** Câu nhắc sửa khi câu trả lời không dùng được. */
  static async TaoCauNhacSua(goi, cacLoi, mauSan = null, { chiMucLoi = false } = {}) {
    const mau = await TrinhDungLoiNhac.NapMau(mauSan);
    return TrinhDungLoiNhac.DienMau(mau['sua-ket-qua.md'], {
      MA_GOI: goi.maGoi, PHAN: `${goi.phan.so}/${goi.phan.tong}`, CAC_LOI: cacLoi.slice(0, 30).map((l) => `- ${l}`).join('\n'),
      // Đã nhận các mục đúng (L-007): chỉ xin lại các mục lỗi, tránh nhân đôi
      CACH_TRA_LOI: chiMucLoi
        ? 'Các mục khác đã nhận. CHỈ trả lời các mục bị nêu ở trên (đã sửa đủ trường), không lặp lại các mục đã đúng.'
        : 'Các mục đúng thì giữ nguyên, chỉ sửa các mục bị nêu ở trên.',
    });
  }
}
