import { TroLyCauNoi } from './TroLyCauNoi.js';
import { TroLyClaudeTrenClaudeAi } from './TroLyClaudeTrenClaudeAi.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';

/** Danh sách trợ lý theo môi trường; nhớ lựa chọn. */
export class BoChonTroLy {
  /**
   * @param {{moiTruong:'DocLap'|'ClaudeAi', sample?:Function|null, maDaChon?:string|null}} vao
   */
  constructor({ moiTruong, sample = null, maDaChon = null }) {
    this.cacTroLy = [];
    if (moiTruong === 'ClaudeAi') this.cacTroLy.push(new TroLyClaudeTrenClaudeAi(sample));
    this.cacTroLy.push(
      new TroLyCauNoi({ ma: 'chatgpt', ten: 'ChatGPT', diaChi: 'https://chatgpt.com/' }),
      new TroLyCauNoi({ ma: 'gemini', ten: 'Gemini', diaChi: 'https://gemini.google.com/app' }),
      new TroLyCauNoi({ ma: 'claude', ten: 'Claude', diaChi: 'https://claude.ai/new' }),
      new TroLyCauNoi({ ma: 'khac', ten: 'AI khác (sao chép – dán)', diaChi: null }),
    );
    this.maHienTai = this.cacTroLy.some((t) => t.Ma === maDaChon) ? maDaChon : this.cacTroLy[0].Ma;
  }

  /** @returns {Promise<object[]>} TroLyTomTat[] */
  async LayDanhSachKhaDung() {
    return Promise.all(this.cacTroLy.map((t) => t.LayTomTat()));
  }

  /** @throws {LoiUngDung} E_TRO_LY_KHONG_KHA_DUNG */
  async ChonTroLy(ma) {
    const t = this.cacTroLy.find((x) => x.Ma === ma);
    if (!t) throw new LoiUngDung('E_TRO_LY_KHONG_KHA_DUNG', 'Trợ lý này không dùng được ở đây.', { ma });
    const tt = await t.KiemTraSanSang();
    if (!tt.sanSang) throw new LoiUngDung('E_TRO_LY_KHONG_KHA_DUNG', tt.lyDo || 'Trợ lý này chưa sẵn sàng.', { ma });
    this.maHienTai = ma;
    return t;
  }

  LayTroLyHienTai() {
    return this.cacTroLy.find((x) => x.Ma === this.maHienTai);
  }

  /** Trợ lý cầu nối (dựng gói) – trợ lý trực tiếp cũng dùng cùng văn bản gói. */
  LayTroLyDungGoi() {
    const t = this.LayTroLyHienTai();
    return t.CheDo === 'CauNoi' ? t : this.cacTroLy.find((x) => x.CheDo === 'CauNoi');
  }

  LayTroLyTrucTiep() {
    return this.cacTroLy.find((x) => x.CheDo === 'TrucTiep') || null;
  }
}
