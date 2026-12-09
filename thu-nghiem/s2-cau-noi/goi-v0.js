// Phép thử S2 – dựng gói lệnh mẫu v0 (thiết kế mục 6.4) từ dữ liệu giả ca-01. Mô-đun thuần,
// không chạm DOM: chạy được cả trong trình duyệt lẫn Node (để đo số ký tự).

/** Phần việc → khoá kết quả và tệp lời nhắc. */
export const PHAN_VIEC = {
  LamSach: { ten: 'Làm sạch chữ', khoa: ['sua_doi', 'de_xuat'], tep: 'lam-sach.md' },
  TrichPhepTinh: { ten: 'Trích phép tính', khoa: ['phep_tinh'], tep: 'trich-phep-tinh.md' },
  NoiDung: { ten: 'Kiểm tra nội dung', khoa: ['de_xuat'], tep: 'kiem-tra-noi-dung.md' },
  PhapLy: { ten: 'Thẩm định pháp lý', khoa: ['de_xuat'], tep: 'tham-dinh-phap-ly.md' },
};

const KY_TU_BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const KY_HIEU_XUONG_DONG = '↵';

/** Mã gói "G-" + 8 ký tự base32. */
export function TaoMaGoi() {
  const so = new Uint8Array(8);
  crypto.getRandomValues(so);
  return `G-${[...so].map((b) => KY_TU_BASE32[b % 32]).join('')}`;
}

/** Bỏ dòng chú thích HTML, thay {{KHOA}} bằng giá trị. */
export function DienMau(mau, giaTri) {
  let ketQua = mau.split(/\r?\n/).filter((dong) => !/^\s*<!--.*-->\s*$/.test(dong)).join('\n');
  for (const [khoa, gt] of Object.entries(giaTri)) ketQua = ketQua.split(`{{${khoa}}}`).join(gt);
  return ketQua.trim();
}

/** Lấy các mục cần kiểm cho loại văn bản từ references/loai-van-ban.md (theo tiêu đề "## "). */
export function LayDanhMucKiemTra(loaiVanBanMd, cacTieuDe) {
  const cacPhan = loaiVanBanMd.split(/\n(?=## )/);
  return cacPhan
    .filter((phan) => cacTieuDe.some((td) => phan.startsWith(`## ${td}`)))
    .map((phan) => phan.trim()
      .replace(/^## (.*)$/m, '$1:')
      .replace(/\s*\(script[^)]*\)/g, '')
      .replace(/script `[^`]*`/g, 'máy')
      .replace(/\n\n+/g, '\n'))
    .join('\n');
}

/** Dòng dữ liệu một đoạn: "[12] chữ", xuống dòng trong đoạn thay bằng ↵. */
function DongDoan(doan) {
  return `[${doan.doan}] ${doan.text.replace(/\r?\n/g, KY_HIEU_XUONG_DONG)}`;
}

/**
 * Dựng gói.
 * @param {object} vao
 * @param {{doan:number,text:string}[]} vao.cacDoan đoạn của dự thảo (định dạng trich_van_ban.py --json)
 * @param {object} vao.tuDong kết quả kiem_tra_tu_dong.py --json (phat_hien, sua_doi_de_nghi, van_ban_vien_dan)
 * @param {object} vao.cauHinh cấu hình (nguon_tra_cuu)
 * @param {Record<string,string>} vao.loiNhac nội dung các tệp loi-nhac/*.md theo tên tệp
 * @param {string} vao.danhMucKiemTra
 * @param {string} vao.loaiVanBan
 * @param {string[]} vao.cacPhanViec
 * @param {string} vao.maGoi
 * @param {number} [vao.soKyTuMucTieu] độn thêm bản sao đoạn (dữ liệu giả) tới khoảng số ký tự này
 */
export function DungGoi(vao) {
  const phan = '1/1';
  const cacViec = vao.cacPhanViec.map((ma, viTri) => DienMau(vao.loiNhac[PHAN_VIEC[ma].tep], {
    STT: String(viTri + 1),
    LOAI_VAN_BAN: vao.loaiVanBan,
    DANH_MUC_KIEM_TRA: vao.danhMucKiemTra,
    NGUON_HOP_LE: vao.cauHinh.nguon_tra_cuu
      .filter((n) => n.mien.length)
      .map((n) => `  ${n.thu_tu}. ${n.ten}: ${n.mien.join(', ')}`)
      .join('\n'),
  }));

  const cacKhoa = [...new Set(vao.cacPhanViec.flatMap((ma) => PHAN_VIEC[ma].khoa))];
  const ketQuaRong = {};
  for (const khoa of ['sua_doi', 'de_xuat', 'phep_tinh']) if (cacKhoa.includes(khoa)) ketQuaRong[khoa] = [];
  const mauTraLoi = JSON.stringify({ maGoi: vao.maGoi, phan, ketQua: ketQuaRong });

  // phần phụ của dữ liệu: kết quả máy cho các phần việc
  const phanPhu = [];
  if (vao.cacPhanViec.includes('LamSach')) {
    phanPhu.push('# MÁY ĐÃ SỬA (không lặp lại)');
    for (const s of vao.tuDong.sua_doi_de_nghi || []) phanPhu.push(`[${s.doan}] "${s.cu}" → "${s.moi}" (${s.nhom})`);
    phanPhu.push('# PHÁT HIỆN MÁY CHƯA CHẮC CHẮN (bạn phân xử)');
    for (const p of (vao.tuDong.phat_hien || []).filter((x) => x.chac_chan === false)) {
      phanPhu.push(`[${p.doan}] "${p.cu}"${p.moi ? ` → "${p.moi}"` : ''} (${p.nhom}): ${p.ly_do}`);
    }
  }
  if (vao.cacPhanViec.includes('PhapLy')) {
    phanPhu.push('# VĂN BẢN VIỆN DẪN MÁY TRÍCH');
    for (const v of vao.tuDong.van_ban_vien_dan || []) {
      phanPhu.push(`[${v.doan}] ${v.loai}${v.so_hieu ? ` số ${v.so_hieu}` : ' (chưa ghi số)'}${v.ngay ? ` ngày ${v.ngay}` : ''}: "${v.ngu_canh}"`);
    }
  }

  const DungVoi = (cacDoan) => DienMau(vao.loiNhac['khung-goi.md'], {
    MA_GOI: vao.maGoi,
    PHAN: phan,
    SO_VIEC: String(cacViec.length),
    CAC_VIEC: cacViec.join('\n\n'),
    DU_LIEU: [...cacDoan.filter((d) => d.text.trim()).map(DongDoan), '', ...phanPhu].join('\n'),
    MAU_TRA_LOI: mauTraLoi,
  });

  let cacDoan = vao.cacDoan.map((d) => ({ doan: d.doan, text: d.text }));
  let noiDung = DungVoi(cacDoan);
  if (vao.soKyTuMucTieu && noiDung.length < vao.soKyTuMucTieu) {
    // độn bằng bản sao các đoạn thân văn bản (dữ liệu giả), đánh số tiếp
    const mauDon = vao.cacDoan.filter((d) => d.doan >= 4 && d.text.trim() && !d.text.includes('\n'));
    let soTiep = Math.max(...cacDoan.map((d) => d.doan)) + 1;
    let viTri = 0;
    let doDai = noiDung.length;
    while (doDai < vao.soKyTuMucTieu) {
      const doan = { doan: soTiep++, text: mauDon[viTri++ % mauDon.length].text };
      cacDoan.push(doan);
      doDai += DongDoan(doan).length + 1;
    }
    noiDung = DungVoi(cacDoan);
  }
  return { maGoi: vao.maGoi, phan, cacPhanViec: vao.cacPhanViec, cacKhoa, cacDoan, noiDung, soKyTu: noiDung.length };
}

/** Mã băm đoạn: 8 ký tự hex đầu SHA-256 của chữ đoạn (UTF-8). */
export async function TinhMaBamDoan(cacDoan) {
  const bang = {};
  for (const d of cacDoan) {
    const bam = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(d.text));
    bang[d.doan] = [...new Uint8Array(bam)].slice(0, 4).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return bang;
}
