import luocDoYeuCau from '../hop-dong/v1/yeu-cau.schema.json' with { type: 'json' };
import luocDoDuLieu from '../hop-dong/v1/du-lieu.schema.json' with { type: 'json' };
import { LoiUngDung } from '../loi/LoiUngDung.js';

/**
 * Kiểm YeuCau theo lược đồ `hop-dong/v1/` (tập con JSON Schema, thiết kế mục 6.1). Sai → E_DAU_VAO.
 */
export class TrinhKiemTraHopDong {
  static KieuCua(gt) {
    if (gt === null) return 'null';
    if (Array.isArray(gt)) return 'array';
    if (Number.isInteger(gt)) return 'integer';
    return typeof gt;
  }

  static KhopKieu(gt, kieu) {
    const thuc = TrinhKiemTraHopDong.KieuCua(gt);
    const ds = Array.isArray(kieu) ? kieu : [kieu];
    return ds.some((k) => k === thuc || (k === 'number' && thuc === 'integer'));
  }

  /**
   * @param {object} luocDo
   * @param {*} gt
   * @param {string} duongDan
   * @param {object} goc lược đồ gốc (cho $ref)
   * @param {string[]} loi
   */
  static Kiem(luocDo, gt, duongDan, goc, loi) {
    if (!luocDo || typeof luocDo !== 'object') return;
    if (luocDo.$ref) {
      const nut = luocDo.$ref.slice(2).split('/').reduce((n, p) => (n ? n[p] : undefined), goc);
      TrinhKiemTraHopDong.Kiem(nut, gt, duongDan, goc, loi);
      return;
    }
    if (luocDo.type && !TrinhKiemTraHopDong.KhopKieu(gt, luocDo.type)) {
      loi.push(`${duongDan}: phải là ${[].concat(luocDo.type).join(' hoặc ')}`);
      return;
    }
    if ('const' in luocDo && gt !== luocDo.const) loi.push(`${duongDan}: phải bằng ${JSON.stringify(luocDo.const)}`);
    if (luocDo.enum && !luocDo.enum.includes(gt)) loi.push(`${duongDan}: phải là một trong ${luocDo.enum.join(', ')}`);
    if (typeof gt === 'string') {
      if (luocDo.minLength !== undefined && gt.length < luocDo.minLength) loi.push(`${duongDan}: quá ngắn`);
      if (luocDo.maxLength !== undefined && gt.length > luocDo.maxLength) loi.push(`${duongDan}: quá dài`);
      if (luocDo.pattern && !new RegExp(luocDo.pattern, 'u').test(gt)) loi.push(`${duongDan}: sai định dạng`);
    }
    if (typeof gt === 'number') {
      if (luocDo.minimum !== undefined && gt < luocDo.minimum) loi.push(`${duongDan}: nhỏ hơn ${luocDo.minimum}`);
      if (luocDo.maximum !== undefined && gt > luocDo.maximum) loi.push(`${duongDan}: lớn hơn ${luocDo.maximum}`);
    }
    if (Array.isArray(gt)) {
      if (luocDo.minItems !== undefined && gt.length < luocDo.minItems) loi.push(`${duongDan}: cần ít nhất ${luocDo.minItems} phần tử`);
      if (luocDo.maxItems !== undefined && gt.length > luocDo.maxItems) loi.push(`${duongDan}: tối đa ${luocDo.maxItems} phần tử`);
      if (luocDo.items) gt.forEach((x, k) => TrinhKiemTraHopDong.Kiem(luocDo.items, x, `${duongDan}[${k}]`, goc, loi));
    }
    if (gt && typeof gt === 'object' && !Array.isArray(gt) && (luocDo.properties || luocDo.required || luocDo.additionalProperties !== undefined)) {
      for (const k of luocDo.required || []) if (gt[k] === undefined) loi.push(`${duongDan}.${k}: bắt buộc`);
      const props = luocDo.properties || {};
      for (const [k, v] of Object.entries(gt)) {
        if (v === undefined) continue;
        if (props[k]) TrinhKiemTraHopDong.Kiem(props[k], v, `${duongDan}.${k}`, goc, loi);
        else if (luocDo.additionalProperties === false) loi.push(`${duongDan}.${k}: trường không có trong hợp đồng`);
      }
    }
  }

  /**
   * @param {string} tenLuocDo "DichVu.PhuongThuc"
   * @param {object} duLieu
   * @throws {LoiUngDung} E_DAU_VAO
   */
  static KiemTra(tenLuocDo, duLieu) {
    const luocDo = luocDoYeuCau.$defs[tenLuocDo];
    if (!luocDo) return;
    const loi = [];
    TrinhKiemTraHopDong.Kiem(luocDo, duLieu ?? {}, 'yeuCau', luocDoYeuCau, loi);
    if (loi.length) throw new LoiUngDung('E_DAU_VAO', 'Yêu cầu không hợp lệ.', { cacLoi: loi.slice(0, 20) });
  }

  /**
   * Kiểm dữ liệu kho tĩnh theo `hop-dong/v1/du-lieu.schema.json`.
   * @param {'VanBanPhapLuat'|'MauVanBan'|'ChiMucVanBan'|'ChiMucMau'} tenLuocDo
   * @param {*} duLieu
   * @returns {string[]} danh sách lỗi (rỗng = đúng lược đồ)
   */
  static KiemDuLieu(tenLuocDo, duLieu) {
    const loi = [];
    TrinhKiemTraHopDong.Kiem(luocDoDuLieu.$defs[tenLuocDo], duLieu, tenLuocDo, luocDoDuLieu, loi);
    return loi;
  }
}
