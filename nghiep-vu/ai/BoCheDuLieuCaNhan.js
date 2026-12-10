/**
 * Dò, che, khôi phục dữ liệu cá nhân trước khi gửi AI (thư điện tử, số điện thoại, số định danh, họ tên sau danh xưng).
 * Bảng thay thế chỉ lưu trên máy; gói gửi đi chỉ có mã [DL1], [DL2]…
 */
export class BoCheDuLieuCaNhan {
  static CAC_MAU = [
    { loai: 'Thư điện tử', mau: /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu },
    // Dấu chấm, phẩy chỉ loại khi nằm giữa hai chữ số (số tiền, số thập phân); làm dấu câu thì vẫn che (L-004)
    { loai: 'Số điện thoại', mau: /(?<![\p{N}/]|\p{N}[.,])(?:\+84|0)(?:[ .]?\p{Nd}){9,10}(?![\p{N}/]|[.,]\p{N})/gu },
    { loai: 'Số định danh', mau: /(?<![\p{N}/]|\p{N}[.,])(?:\p{Nd}{12}|\p{Nd}{9})(?![\p{N}/]|[.,]\p{N})/gu },
    { loai: 'Họ tên', mau: /(?<=(?:[Ôô]ng|[Bb]à|[Aa]nh|[Cc]hị|[Đđ]ồng chí|[Đđ]\/c)\s)(?:\p{Lu}\p{Ll}*\s){1,4}\p{Lu}\p{Ll}*/gu },
  ];

  constructor() {
    /** @type {Map<string,string>} gốc → mã */
    this.theoGoc = new Map();
    /** @type {Array<{ma:string, goc:string, loai:string}>} */
    this.bangThay = [];
  }

  /**
   * Che một chuỗi.
   * @param {string} chu
   * @returns {{chu:string, viTri:Array<{dau:number, cuoi:number, loai:string}>}}
   */
  Che(chu) {
    const khop = [];
    for (const { loai, mau } of BoCheDuLieuCaNhan.CAC_MAU) {
      for (const m of String(chu).matchAll(mau)) {
        const dau = m.index;
        const cuoi = dau + m[0].length;
        if (khop.some((k) => dau < k.cuoi && k.dau < cuoi)) continue;
        khop.push({ dau, cuoi, loai, goc: m[0] });
      }
    }
    khop.sort((a, b) => a.dau - b.dau);
    let ra = '';
    let truoc = 0;
    const viTri = [];
    for (const k of khop) {
      let ma = this.theoGoc.get(k.goc);
      if (!ma) {
        ma = `[DL${this.bangThay.length + 1}]`;
        this.theoGoc.set(k.goc, ma);
        this.bangThay.push({ ma, goc: k.goc, loai: k.loai });
      }
      ra += chu.slice(truoc, k.dau);
      viTri.push({ dau: ra.length, cuoi: ra.length + ma.length, loai: k.loai });
      ra += ma;
      truoc = k.cuoi;
    }
    ra += chu.slice(truoc);
    return { chu: ra, viTri };
  }

  /**
   * Khôi phục mọi chuỗi trong một giá trị JSON theo bảng thay thế.
   * @param {*} giaTri
   * @param {Array<{ma:string, goc:string}>} bangThay
   */
  static KhoiPhuc(giaTri, bangThay) {
    if (!bangThay || !bangThay.length) return giaTri;
    if (typeof giaTri === 'string') {
      return giaTri.replace(/\[DL(\p{Nd}+)\]/gu, (m) => (bangThay.find((x) => x.ma === m) || { goc: m }).goc);
    }
    if (Array.isArray(giaTri)) return giaTri.map((x) => BoCheDuLieuCaNhan.KhoiPhuc(x, bangThay));
    if (giaTri && typeof giaTri === 'object') {
      const ra = {};
      for (const [k, v] of Object.entries(giaTri)) ra[k] = BoCheDuLieuCaNhan.KhoiPhuc(v, bangThay);
      return ra;
    }
    return giaTri;
  }
}
