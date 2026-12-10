import { TroLyAI } from './TroLyAI.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';

/**
 * Gọi AI tự động bằng khoá API của chính người dùng (QĐ-39): trang gửi thẳng gói lệnh tới máy chủ AI
 * (Anthropic, OpenAI, Google) và nhận câu trả lời, không phải sao chép – dán. Cùng văn bản gói như cầu nối.
 * Khoá chỉ nằm trên máy người dùng; trang không có máy chủ trung gian.
 */
export class TroLyQuaApi extends TroLyAI {
  /** Thông tin từng nhà cung cấp: địa chỉ gọi, mô hình mặc định (sửa được), nơi lấy khoá. */
  static NHA_CUNG_CAP = Object.freeze({
    anthropic: {
      ten: 'Claude', diaChi: 'https://api.anthropic.com/v1/messages', moHinh: 'claude-opus-5-5',
      layKhoa: 'https://platform.claude.com/settings/keys', tienToKhoa: 'sk-ant-',
    },
    openai: {
      ten: 'ChatGPT', diaChi: 'https://api.openai.com/v1/responses', moHinh: 'gpt-5',
      layKhoa: 'https://platform.openai.com/api-keys', tienToKhoa: 'sk-',
    },
    google: {
      ten: 'Gemini', diaChi: 'https://generativelanguage.googleapis.com/v1beta/models', moHinh: 'gemini-2.5-pro',
      layKhoa: 'https://aistudio.google.com/apikey', tienToKhoa: '',
    },
  });

  /** Địa chỉ cần mở trong CSP `connect-src` để bản độc lập gọi được. */
  static CAC_NGUON_KET_NOI = ['https://api.anthropic.com', 'https://api.openai.com', 'https://generativelanguage.googleapis.com'];

  /**
   * @param {{nhaCungCap:'anthropic'|'openai'|'google', goiMang?:Function|null, choMs?:(ms:number)=>Promise<void>}} vao
   */
  constructor({ nhaCungCap, goiMang = null, choMs = null }) {
    super();
    if (!TroLyQuaApi.NHA_CUNG_CAP[nhaCungCap]) throw new Error(`Nhà cung cấp lạ: ${nhaCungCap}`);
    this.nhaCungCap = nhaCungCap;
    this.thongTin = TroLyQuaApi.NHA_CUNG_CAP[nhaCungCap];
    this.goiMang = goiMang || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    this.choMs = choMs || ((ms) => new Promise((xong) => { setTimeout(xong, ms); }));
    this.khoa = '';
    this.moHinh = this.thongTin.moHinh;
    this.boHuy = null;
  }

  get Ma() { return `${this.nhaCungCap}-api`; }

  get Ten() { return this.thongTin.ten; }

  get CheDo() { return 'QuaApi'; }

  get diaChi() { return this.thongTin.layKhoa; }

  /** @param {{khoa:string, moHinh?:string}} vao */
  DatKhoa({ khoa, moHinh }) {
    this.khoa = String(khoa || '').trim();
    this.moHinh = String(moHinh || '').trim() || this.thongTin.moHinh;
  }

  /** Khoá rút gọn để hiện (không bao giờ hiện đủ). */
  get KhoaRutGon() {
    return this.khoa ? `${this.khoa.slice(0, Math.min(6, this.thongTin.tienToKhoa.length + 2))}…${this.khoa.slice(-4)}` : '';
  }

  async KiemTraSanSang() {
    if (!this.goiMang) return { sanSang: false, lyDo: 'Trình duyệt này không gọi mạng được.' };
    if (!this.khoa) return { sanSang: false, lyDo: `Cần nhập khoá API ${this.Ten}.` };
    return { sanSang: true, lyDo: '' };
  }

  async LayTomTat() {
    return { ...(await super.LayTomTat()), coKhoa: Boolean(this.khoa), khoaRutGon: this.KhoaRutGon, moHinh: this.moHinh, moHinhMacDinh: this.thongTin.moHinh };
  }

  HuyYeuCau() {
    if (this.boHuy) this.boHuy.abort();
  }

  /** Thân yêu cầu theo từng nhà cung cấp; `luot` là các lượt [{vaiTro:'user'|'assistant', chu}]. */
  TaoYeuCau(luot, coTraCuu) {
    const k = this.khoa;
    if (this.nhaCungCap === 'anthropic') {
      const than = {
        model: this.moHinh,
        'max_tokens': 16000,
        'output_config': { effort: 'high' },
        messages: luot.map((l) => ({ role: l.vaiTro, content: l.chu })),
      };
      if (coTraCuu) than.tools = [{ type: 'web_search_20260318', name: 'web_search', 'max_uses': 8 }];
      // Mô hình bị bộ lọc an toàn từ chối: máy chủ tự chạy lại bằng mô hình dự phòng
      if (/^claude-(opus-5|sonnet-5-5|fable-5)/u.test(this.moHinh)) than.fallbacks = 'default';
      return {
        diaChi: this.thongTin.diaChi,
        dau: {
          'content-type': 'application/json',
          'x-api-key': k,
          'anthropic-version': '2026-10-21',
          'anthropic-beta': 'server-side-fallback-2026-07-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        than,
      };
    }
    if (this.nhaCungCap === 'openai') {
      const than = { model: this.moHinh, input: luot.map((l) => ({ role: l.vaiTro, content: l.chu })) };
      if (coTraCuu) than.tools = [{ type: 'web_search' }];
      return { diaChi: this.thongTin.diaChi, dau: { 'content-type': 'application/json', authorization: `Bearer ${k}` }, than };
    }
    const than = { contents: luot.map((l) => ({ role: l.vaiTro === 'assistant' ? 'model' : 'user', parts: [{ text: l.chu }] })) };
    if (coTraCuu) than.tools = [{ 'google_search': {} }];
    return {
      diaChi: `${this.thongTin.diaChi}/${encodeURIComponent(this.moHinh)}:generateContent`,
      dau: { 'content-type': 'application/json', 'x-goog-api-key': k },
      than,
    };
  }

  /**
   * Chữ trả lời từ thân phản hồi; `tiepTuc` khi Claude tạm dừng giữa chừng tra cứu (pause_turn).
   * @returns {{chu:string, tiepTuc?:object[], tuChoi?:boolean}}
   */
  DocTraLoi(json) {
    if (this.nhaCungCap === 'anthropic') {
      const khoi = Array.isArray(json.content) ? json.content : [];
      const chu = khoi.filter((b) => b && b.type === 'text').map((b) => b.text).join('');
      if (json.stop_reason === 'pause_turn') return { chu, tiepTuc: khoi };
      return { chu, tuChoi: json.stop_reason === 'refusal' };
    }
    if (this.nhaCungCap === 'openai') {
      if (typeof json.output_text === 'string') return { chu: json.output_text };
      const chu = (json.output || []).filter((o) => o && o.type === 'message')
        .flatMap((o) => o.content || []).filter((c) => c && c.type === 'output_text').map((c) => c.text).join('');
      return { chu, tuChoi: (json.output || []).some((o) => o && Array.isArray(o.content) && o.content.some((c) => c.type === 'refusal')) };
    }
    const ung = (json.candidates || [])[0];
    const chu = ung && ung.content ? (ung.content.parts || []).map((p) => p.text || '').join('') : '';
    return { chu, tuChoi: Boolean(json.promptFeedback && json.promptFeedback.blockReason) || (ung && ung.finishReason === 'SAFETY') };
  }

  /** Lỗi HTTP → mã lỗi của ứng dụng, lời nhắn không thuật ngữ kỹ thuật. */
  LoiTheoTrangThai(trangThai) {
    const ten = this.Ten;
    if (trangThai === 401 || trangThai === 403) return new LoiUngDung('E_TRO_LY_KHONG_KHA_DUNG', `Khoá API ${ten} không đúng hoặc đã bị thu hồi. Kiểm tra lại khoá.`, { canKhoa: true });
    if (trangThai === 402) return new LoiUngDung('E_TRO_LY_KHONG_KHA_DUNG', `Tài khoản API ${ten} đã hết tiền hoặc chưa thanh toán.`, { canKhoa: true });
    if (trangThai === 404 || trangThai === 400) return new LoiUngDung('E_TRO_LY_KHONG_KHA_DUNG', `${ten} không nhận yêu cầu (mô hình “${this.moHinh}” có thể không có với khoá này). Thử để trống ô mô hình.`, { canKhoa: true });
    if (trangThai === 413) return new LoiUngDung('E_TRO_LY_KHONG_KHA_DUNG', 'Gói quá lớn với AI này. Tắt “Đọc soát toàn văn” để giảm cỡ gói.');
    if (trangThai === 429 || trangThai === 529) return new LoiUngDung('E_GIOI_HAN_CLAUDE', `${ten} đang quá tải hoặc tạm hết hạn mức của khoá. Đợi ít phút rồi thử lại.`);
    return new LoiUngDung('E_CLAUDE_TU_CHOI', `${ten} chưa trả lời được lần này. Thử lại sau ít phút.`);
  }

  /**
   * Gửi một gói (có thể kèm các lượt trước để nhờ bổ sung), trả chữ câu trả lời.
   * @param {{noiDung:string, cacPhanViec?:string[]}} goi
   * @param {{lichSu?:Array<{vaiTro:string, chu:string}>}} [tuyChon]
   * @returns {Promise<string>}
   * @throws {LoiUngDung} E_TRO_LY_KHONG_KHA_DUNG, E_GIOI_HAN_CLAUDE, E_CLAUDE_TU_CHOI
   */
  async HoiTrucTiep(goi, { lichSu = [] } = {}) {
    const tt = await this.KiemTraSanSang();
    if (!tt.sanSang) throw new LoiUngDung('E_TRO_LY_KHONG_KHA_DUNG', tt.lyDo, { canKhoa: true });
    const coTraCuu = (goi.cacPhanViec || []).includes('PhapLy');
    const luot = [...lichSu, { vaiTro: 'user', chu: goi.noiDung }];
    let chuDaCo = '';
    for (let lan = 0, tiep = 0; ; lan += 1) {
      const yc = this.TaoYeuCau(luot, coTraCuu);
      this.boHuy = new AbortController();
      let phanHoi;
      try {
        phanHoi = await this.goiMang(yc.diaChi, { method: 'POST', headers: yc.dau, body: JSON.stringify(yc.than), signal: this.boHuy.signal });
      } catch (loi) {
        if (loi && loi.name === 'AbortError') throw new LoiUngDung('E_CLAUDE_TU_CHOI', 'Đã dừng gửi cho AI.');
        throw new LoiUngDung('E_CLAUDE_TU_CHOI', `Không kết nối được tới ${this.Ten}. Kiểm tra mạng rồi thử lại.`);
      } finally {
        this.boHuy = null;
      }
      if (!phanHoi.ok) {
        if ([429, 500, 502, 503, 529].includes(phanHoi.status) && lan < 2) { await this.choMs(3000 * 2 ** lan); continue; }
        throw this.LoiTheoTrangThai(phanHoi.status);
      }
      let json;
      try { json = await phanHoi.json(); } catch { throw new LoiUngDung('E_CLAUDE_TU_CHOI', `${this.Ten} trả lời không đọc được. Thử lại.`); }
      const tl = this.DocTraLoi(json);
      chuDaCo += tl.chu;
      if (tl.tiepTuc && tiep < 4) {
        // Claude tạm dừng giữa lúc tra cứu: gửi lại đúng phần đã có để Claude làm tiếp
        luot.push({ vaiTro: 'assistant', chu: tl.tiepTuc });
        tiep += 1;
        continue;
      }
      if (tl.tuChoi && !chuDaCo.trim()) throw new LoiUngDung('E_CLAUDE_TU_CHOI', `${this.Ten} từ chối xử lý gói này. Dùng cách thủ công hoặc AI khác.`);
      if (!chuDaCo.trim()) throw new LoiUngDung('E_CLAUDE_TU_CHOI', `${this.Ten} chưa trả lời. Thử lại sau ít phút.`);
      return chuDaCo;
    }
  }
}
