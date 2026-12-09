import { SoThapPhan } from './SoThapPhan.js';
import { MayTinhSo } from './MayTinhSo.js';

/**
 * Tổng hợp số liệu "trong kỳ" và "lũy kế" từ nhiều báo cáo nguồn (sao y `tong_hop_so_lieu.py`):
 * kiểm chéo Lũy kế(n) = Lũy kế(n-1) + Trong kỳ(n), phán đoán số không nhãn, xếp mức tin cậy, sinh mục điền.
 */
export class BoTongHopSoLieu {
  static MUC = new Map([['chac_chan', 'Chắc chắn'], ['kha_chac', 'Khá chắc'], ['nghi_ngo', 'Nghi ngờ']]);

  static THU_BAC = new Map([['chac_chan', 2], ['kha_chac', 1], ['nghi_ngo', 0]]);

  /** @param {{soLe?:number}} [tuyChon] */
  constructor({ soLe = 2 } = {}) {
    this.soLe = soLe;
  }

  static So(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return SoThapPhan.Tu(String(v));
    return MayTinhSo.DocSoVn(String(v));
  }

  Vs(x) {
    return x === null || x === undefined ? '–' : MayTinhSo.VietSoVn(x, this.soLe);
  }

  /** Một dòng số liệu của một chỉ tiêu trong một nguồn. */
  static TaoDong(nguon, gt) {
    const So = (v) => BoTongHopSoLieu.So(v);
    const d = {
      nguon,
      ky: gt ? So(gt.ky_nay) : null,
      lk: gt ? So(gt.luy_ke) : null,
      kr: gt ? So(gt.khong_ro) : null,
      viTri: (gt || {}).vi_tri || '',
      ghiChu: [],
      coMat: gt !== null && gt !== undefined,
    };
    if (gt && gt.so !== null && gt.so !== undefined && d.kr === null && d.ky === null && d.lk === null) d.kr = So(gt.so);
    d.kyTho = d.ky;
    d.lkTho = d.lk;
    return d;
  }

  static Ten(d) {
    return d.nguon.ky || d.nguon.id;
  }

  TongHopDongChay(ct, moc, dongs) {
    const Vs = (x) => this.Vs(x);
    const Ten = (d) => BoTongHopSoLieu.Ten(d);
    const canhBao = [];
    const phanDoan = [];
    let moHo = [];
    let mocLk = moc ? moc.lk : null;
    if (mocLk === null && ct.moc_bang_0) mocLk = SoThapPhan.KHONG;
    if (moc === null || (moc.lk === null && !ct.moc_bang_0)) canhBao.push('Không có lũy kế của báo cáo kỳ trước (mốc) – chỉ tính được một cách');
    for (const d of dongs) if (!d.coMat) canhBao.push(`Không có số liệu ở ${Ten(d)}`);

    dongs.forEach((d, i) => {
      const prevLk = i === 0 ? mocLk : dongs[i - 1].lk;
      if (d.kr !== null && d.ky === null && d.lk === null) {
        const v = d.kr;
        const sau = i + 1 < dongs.length ? dongs[i + 1] : null;
        const lkSuyTuSau = sau && sau.lkTho !== null && sau.kyTho !== null ? sau.lkTho.Tru(sau.kyTho) : null;
        let lyDo = '';
        let chon = null;
        if (lkSuyTuSau !== null && v.Bang(lkSuyTuSau)) {
          chon = 'lk';
          lyDo = `bằng lũy kế suy từ kỳ sau (${Vs(sau.lkTho)} − ${Vs(sau.kyTho)})`;
        } else if (lkSuyTuSau !== null && prevLk !== null && prevLk.Cong(v).Bang(lkSuyTuSau)) {
          chon = 'ky';
          lyDo = `lũy kế trước ${Vs(prevLk)} + ${Vs(v)} = lũy kế suy từ kỳ sau ${Vs(lkSuyTuSau)}`;
        } else if (prevLk !== null && v.SoSanh(prevLk) < 0) {
          chon = 'ky';
          lyDo = `nhỏ hơn lũy kế kỳ trước (${Vs(prevLk)}) nên không thể là lũy kế`;
        }
        if (chon === 'lk') d.lk = v;
        else if (chon === 'ky') d.ky = v;
        if (chon) {
          phanDoan.push(`${Ten(d)}: số ${Vs(v)} không ghi nhãn → xác định là ${chon === 'lk' ? 'LŨY KẾ' : 'SỐ TRONG KỲ'} vì ${lyDo}`);
        } else {
          const ph1 = prevLk !== null ? `nếu là số trong kỳ thì lũy kế = ${Vs(prevLk.Cong(v))}` : 'nếu là số trong kỳ';
          const ph2 = prevLk !== null ? `nếu là lũy kế thì số trong kỳ = ${Vs(v.Tru(prevLk))}` : 'nếu là lũy kế';
          moHo.push(`${Ten(d)}: số ${Vs(v)} không ghi nhãn, không phân định được (${ph1}; ${ph2})`);
        }
      }
      if (d.ky !== null && d.lk !== null && prevLk !== null && !prevLk.Cong(d.ky).Bang(d.lk)) {
        canhBao.push(`Lệch lũy kế ở ${Ten(d)}: ${Vs(prevLk)} + ${Vs(d.ky)} = ${Vs(prevLk.Cong(d.ky))} ≠ ${Vs(d.lk)} (ghi trong nguồn)`);
      }
      if (d.ky === null && d.lk !== null && prevLk !== null) {
        d.ky = d.lk.Tru(prevLk);
        d.ghiChu.push(`số trong kỳ suy ra = ${Vs(d.lk)} − ${Vs(prevLk)}`);
      }
      if (d.lk === null && d.ky !== null && prevLk !== null) {
        d.lk = prevLk.Cong(d.ky);
        d.ghiChu.push(`lũy kế suy ra = ${Vs(prevLk)} + ${Vs(d.ky)}`);
      }
      if (d.lk !== null && prevLk !== null && d.lk.SoSanh(prevLk) < 0) canhBao.push(`Lũy kế giảm ở ${Ten(d)} (${Vs(prevLk)} → ${Vs(d.lk)})`);
      if (d.ky !== null && d.ky.LaAm()) canhBao.push(`Số trong kỳ âm ở ${Ten(d)} (${Vs(d.ky)})`);
      if (i > 0) {
        const t = dongs[i - 1];
        if (d.kyTho !== null && t.kyTho !== null && d.kyTho.Bang(t.kyTho) && d.lkTho !== null && t.lkTho !== null && d.lkTho.Bang(t.lkTho)) {
          canhBao.push(`${Ten(d)} có số trong kỳ và lũy kế giống hệt ${Ten(t)} – nghi chép lại, chưa cập nhật`);
        }
      }
    });

    const c1 = dongs.length && dongs.every((d) => d.ky !== null) ? dongs.reduce((a, d) => a.Cong(d.ky), SoThapPhan.KHONG) : null;
    const lkCuoi = dongs.length ? dongs[dongs.length - 1].lk : null;
    const c2 = lkCuoi !== null && mocLk !== null ? lkCuoi.Tru(mocLk) : null;
    const kyNay = c1 !== null ? c1 : c2;
    let luyKe = null;
    if (lkCuoi !== null) luyKe = lkCuoi;
    else if (mocLk !== null && c1 !== null) luyKe = mocLk.Cong(c1);
    const docLap = dongs.every((d) => d.kyTho !== null) && dongs.length > 0 && dongs[dongs.length - 1].lkTho !== null
      && ((moc !== null && moc.lkTho !== null) || Boolean(ct.moc_bang_0));
    if (c1 !== null && c2 !== null && !c1.Bang(c2)) canhBao.push(`Hai cách tính lệch nhau: cộng số trong kỳ = ${Vs(c1)}; chênh lệch lũy kế = ${Vs(c2)}`);
    if (moHo.length && c1 === null && c2 !== null && !canhBao.some((c) => !c.startsWith('Không có lũy kế'))) {
      phanDoan.push(...moHo);
      phanDoan.push('Số trong kỳ lấy theo chênh lệch lũy kế (cách 2) nên không phụ thuộc số chưa rõ nhãn');
      moHo = [];
    }
    canhBao.push(...moHo);
    let muc;
    if (kyNay === null || luyKe === null) {
      muc = 'nghi_ngo';
      canhBao.push(`Không đủ dữ liệu để tính ${kyNay === null ? 'số trong kỳ' : 'lũy kế'}`);
    } else if (canhBao.length && canhBao.some((c) => !c.startsWith('Không có lũy kế của báo cáo kỳ trước'))) {
      muc = 'nghi_ngo';
    } else if (docLap && c1 !== null && c2 !== null && c1.Bang(c2) && !phanDoan.length) {
      muc = 'chac_chan';
    } else {
      muc = 'kha_chac';
    }
    if (muc === 'kha_chac' && !phanDoan.length) {
      const suy = dongs.filter((d) => d.ghiChu.length).map((d) => `${Ten(d)}: ${d.ghiChu.join('; ')}`);
      if (suy.length) phanDoan.push(`Có số suy ra từ đẳng thức lũy kế (${suy.join('; ')}), hai cách tính chưa độc lập hoàn toàn`);
      else if (c2 === null) phanDoan.push('Thiếu lũy kế mốc kỳ trước nên chỉ tính được một cách');
    }
    const cach = [];
    if (c1 !== null) cach.push(`Cách 1: ${dongs.map((d) => Vs(d.ky)).join(' + ')} = ${Vs(c1)}`);
    if (c2 !== null) cach.push(`Cách 2: ${Vs(lkCuoi)} − ${Vs(mocLk)} (lũy kế mốc) = ${Vs(c2)}`);
    return { ky_nay: kyNay, luy_ke: luyKe, cach_tinh: cach.join('; '), muc, canh_bao: canhBao, phanDoan };
  }

  TongHopTon(ct, moc, dongs) {
    const canhBao = [];
    const co = dongs.filter((d) => d.coMat && [d.ky, d.lk, d.kr].some((x) => x !== null));
    if (!co.length) return { ky_nay: null, luy_ke: null, cach_tinh: '', muc: 'nghi_ngo', canh_bao: ['Không có số liệu trong các nguồn kỳ này'], phanDoan: [] };
    const d = co[co.length - 1];
    const v = [d.lk, d.ky, d.kr].find((x) => x !== null);
    let muc = 'chac_chan';
    if (moc !== null) {
      const vm = [moc.lk, moc.ky, moc.kr].find((x) => x !== null);
      if (vm !== undefined && vm.Bang(v)) {
        muc = 'kha_chac';
        canhBao.push(`Bằng đúng số kỳ trước (${this.Vs(vm)}) – kiểm tra đã cập nhật chưa`);
      }
    }
    return {
      ky_nay: v, luy_ke: v, cach_tinh: `Lấy số tại thời điểm mới nhất: ${BoTongHopSoLieu.Ten(d)} = ${this.Vs(v)} (chỉ tiêu trạng thái, không cộng dồn)`,
      muc, canh_bao: canhBao, phanDoan: [],
    };
  }

  /**
   * @param {{ky_bao_cao?:string, luy_ke_tu?:string, nguon:object[], chi_tieu:object[], gia_tri:object[]}} dl bảng số liệu đã gán nhãn (so-lieu.json)
   * @returns {{ketQua:Object<string,object>, sua_doi:object[], de_xuat:object[], tong_hop_so_lieu:object, chiTiet:string[][], banIn:string}}
   */
  TongHop(dl) {
    const B = BoTongHopSoLieu;
    const Vs = (x) => this.Vs(x);
    const mocN = dl.nguon.find((n) => n.la_moc) || null;
    const hien = dl.nguon.filter((n) => !n.la_moc).map((n, k) => [n, k])
      .sort((a, b) => (a[0].thu_tu || 0) - (b[0].thu_tu || 0) || a[1] - b[1]).map((x) => x[0]);
    const gt = new Map();
    for (const g of dl.gia_tri) gt.set(`${g.ma}\u0000${g.nguon}`, g);
    const kq = {};
    const chiTiet = [];
    for (const ct of dl.chi_tieu) {
      if (ct.loai === 'ty_le') continue;
      const khoaMoc = mocN ? `${ct.ma}\u0000${mocN.id}` : null;
      const moc = khoaMoc && gt.has(khoaMoc) ? B.TaoDong(mocN, gt.get(khoaMoc)) : null;
      const dongs = hien.map((n) => B.TaoDong(n, gt.get(`${ct.ma}\u0000${n.id}`) ?? null));
      kq[ct.ma] = ct.loai === 'ton' ? this.TongHopTon(ct, moc, dongs) : this.TongHopDongChay(ct, moc, dongs);
      for (const d of (moc ? [moc] : []).concat(dongs)) {
        chiTiet.push([ct.ma, ct.ten, `${B.Ten(d)}${d === moc ? ' – MỐC' : ''} (${d.nguon.file || ''})`, d.viTri,
          Vs(d.kyTho), Vs(d.lkTho), Vs(d.kr), Vs(d.ky), Vs(d.lk), d.ghiChu.join('; ')]);
      }
    }
    for (const ct of dl.chi_tieu) {
      if (ct.loai !== 'ty_le') continue;
      const coSo = ct.co_so || 'ky_nay';
      const tu = kq[ct.tu_so];
      const mau = kq[ct.mau_so];
      if (!tu || !mau || tu[coSo] === null || mau[coSo] === null || mau[coSo].LaKhong()) {
        kq[ct.ma] = { ky_nay: null, luy_ke: null, cach_tinh: '', muc: 'nghi_ngo', canh_bao: ['Thiếu tử số hoặc mẫu số'], phanDoan: [] };
        continue;
      }
      const v = MayTinhSo.LamTron(tu[coSo].Chia(mau[coSo]).Nhan(SoThapPhan.Tu(100)), this.soLe);
      const muc = B.THU_BAC.get(mau.muc) < B.THU_BAC.get(tu.muc) ? mau.muc : tu.muc;
      kq[ct.ma] = {
        ky_nay: v, luy_ke: v, cach_tinh: `${Vs(tu[coSo])} / ${Vs(mau[coSo])} × 100 = ${Vs(v)}%`,
        muc, canh_bao: muc !== 'chac_chan' ? ['Tử số hoặc mẫu số chưa chắc chắn'] : [], phanDoan: [],
      };
    }

    const dongIn = [`KỲ BÁO CÁO: ${dl.ky_bao_cao || ''}   (lũy kế tính từ: ${dl.luy_ke_tu ?? '?'})`];
    for (const ct of dl.chi_tieu) {
      const r = kq[ct.ma];
      dongIn.push('', `[${ct.ma}] ${ct.ten} (${ct.don_vi || ''}) – ${B.MUC.get(r.muc).toUpperCase()}`);
      dongIn.push(`   Trong kỳ: ${Vs(r.ky_nay)}   Lũy kế: ${Vs(r.luy_ke)}`);
      if (r.cach_tinh) dongIn.push(`   ${r.cach_tinh}`);
      for (const x of r.phanDoan) dongIn.push(`   Phán đoán: ${x}`);
      for (const x of r.canh_bao) dongIn.push(`   ⚠ ${x}`);
    }

    const sua = [];
    const dx = [];
    let n = 0;
    const tenNguon = (mocN ? [mocN] : []).concat(hien).map((x) => `${x.ky || x.id} (${x.file || ''})`).join('; ');
    for (const ct of dl.chi_tieu) {
      const r = kq[ct.ma];
      const daDien = [];
      for (const dv of ct.dien_vao || []) {
        n += 1;
        const truong = dv.truong || 'ky_nay';
        const val = r[truong] ?? null;
        let tenTruong = truong === 'ky_nay' ? 'trong kỳ' : 'lũy kế';
        if (ct.loai === 'ton' || ct.loai === 'ty_le') tenTruong = 'giá trị';
        const chu = val === null ? null : `${dv.tien_to || ''}${MayTinhSo.VietSoVn(val, this.soLe)}${dv.hau_to || ''}`;
        if (r.muc !== 'nghi_ngo' && chu !== null) {
          sua.push({
            id: `TH${n}`, doan: dv.doan, cu: dv.cu, lan: dv.lan ?? 1, moi: chu, nhom: 'Tổng hợp số liệu',
            ly_do: `${ct.ten} (${tenTruong}) – ${B.MUC.get(r.muc)}; cách tính tại mục Số liệu tổng hợp của phiếu trình`,
          });
          daDien.push(`${tenTruong} ${chu}`);
        }
      }
      if (r.muc !== 'chac_chan' && (ct.dien_vao || []).length) {
        const dv = ct.dien_vao[0];
        dx.push({
          id: `TH-D${ct.ma}`, doan: dv.doan, neo: dv.cu, lan: dv.lan ?? 1, nhom: 'Số liệu',
          muc_do: r.muc === 'kha_chac' ? 'Cần xác minh' : 'Chưa rõ',
          van_de: (daDien.length ? `${ct.ten}: đã điền ${daDien.join(', ')} nhưng cần kiểm tra – ` : `${ct.ten}: CHƯA ĐIỀN – `)
            + r.canh_bao.concat(r.phanDoan).join('; '),
          de_xuat: `Xác minh với bộ phận cung cấp số liệu rồi ${daDien.length ? 'xác nhận.' : 'điền.'} Cách tính đối chiếu: mục Số liệu tổng hợp, Bảng tổng hợp số liệu (Excel).`,
          noi_dung_goc: dv.cu || '(ô trống)',
        });
      }
    }
    const tom = dl.chi_tieu.map((ct) => ({
      ma: ct.ma, ten: ct.ten, don_vi: ct.don_vi || '', ky_nay: Vs(kq[ct.ma].ky_nay),
      luy_ke: ct.loai === 'dong_chay' ? Vs(kq[ct.ma].luy_ke) : '',
      cach_tinh: kq[ct.ma].cach_tinh, muc: B.MUC.get(kq[ct.ma].muc),
      canh_bao: kq[ct.ma].canh_bao.concat(kq[ct.ma].phanDoan).join('; '),
    }));
    dongIn.push('', `==> ${sua.length} chỗ được điền; ${dx.length} chú thích ĐỀ XUẤT về số liệu.`);
    return {
      ketQua: kq,
      sua_doi: sua,
      de_xuat: dx,
      tong_hop_so_lieu: { ky_bao_cao: dl.ky_bao_cao || '', luy_ke_tu: dl.luy_ke_tu || '', nguon: tenNguon, chi_tieu: tom },
      chiTiet,
      banIn: dongIn.join('\n'),
      // Cảnh báo (thiết kế 4.5): thiếu báo cáo kỳ trước thì chỉ tính được một cách, mức cao nhất "Khá chắc"
      cacMaLoi: mocN ? [] : [{ ma: 'E_THIEU_MOC_LUY_KE' }],
    };
  }

  /**
   * Gộp kết quả tổng hợp vào kết quả rà soát: thay các mục TH* cũ, đánh dấu đã đối chiếu nguồn.
   * @param {object|null} ketQuaRaSoat
   * @param {{sua_doi:object[], de_xuat:object[], tong_hop_so_lieu:object}} tongHop
   * @returns {object} bản mới (không sửa đối số)
   */
  static GopVao(ketQuaRaSoat, tongHop) {
    const kq = structuredClone(ketQuaRaSoat || { van_ban: {}, sua_doi: [], de_xuat: [] });
    const KhongPhaiTh = (x) => !String(x.id || '').startsWith('TH');
    kq.sua_doi = (kq.sua_doi || []).filter(KhongPhaiTh).concat(tongHop.sua_doi);
    kq.de_xuat = (kq.de_xuat || []).filter(KhongPhaiTh).concat(tongHop.de_xuat);
    kq.tong_hop_so_lieu = tongHop.tong_hop_so_lieu;
    kq.van_ban = kq.van_ban || {};
    kq.van_ban.doi_chieu_nguon = true;
    return kq;
  }
}
