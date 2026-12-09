// Phép thử S3 – lấy khả năng qua claude.use(ten) với thời gian chờ 10 giây (thiết kế mục 5.2),
// nhưng vẫn tiếp tục chờ tới 90 giây để ghi được thời điểm trả lời thật.

export const CHO_TOI_DA_MS = 10000;
const CHO_TIEP_MS = 90000;

export function CoClaudeUse() {
  return Boolean(window.claude) && typeof window.claude.use === 'function';
}

/**
 * @param {string} ten
 * @param {(ketQua: {trangThai: 'co'|'null'|'qua-han'|'loi', giaTri?: any, giay: number, loi?: string, muon?: boolean}) => void} baoKetQua
 *   gọi lần đầu sau tối đa 10 giây; gọi lần nữa (muon = true) nếu trả lời đến sau 10 giây
 */
export function LayNangLuc(ten, baoKetQua) {
  const batDau = performance.now();
  const Giay = () => Math.round((performance.now() - batDau) / 100) / 10;
  if (!CoClaudeUse()) {
    baoKetQua({ trangThai: 'null', giay: 0, loi: 'không có window.claude.use' });
    return;
  }
  let daBao = false;
  const hen = setTimeout(() => { daBao = true; baoKetQua({ trangThai: 'qua-han', giay: Giay() }); }, CHO_TOI_DA_MS);
  const henCuoi = new Promise((xong) => setTimeout(() => xong('__het_gio__'), CHO_TIEP_MS));
  Promise.race([window.claude.use(ten), henCuoi]).then((giaTri) => {
    clearTimeout(hen);
    const kq = giaTri === '__het_gio__'
      ? { trangThai: 'qua-han', giay: Giay() }
      : { trangThai: giaTri ? 'co' : 'null', giaTri, giay: Giay() };
    baoKetQua({ ...kq, muon: daBao });
    daBao = true;
  }, (loi) => {
    clearTimeout(hen);
    baoKetQua({ trangThai: 'loi', giay: Giay(), loi: `${loi && (loi.code || loi.name)}: ${loi && loi.message}`, muon: daBao });
    daBao = true;
  });
}

/** Mô tả lỗi của nền tảng (có code) ngắn gọn. */
export function MoTaLoi(loi) {
  if (!loi) return 'lỗi không rõ';
  return [loi.code, loi.name !== 'Error' ? loi.name : '', loi.message].filter(Boolean).join(': ');
}
