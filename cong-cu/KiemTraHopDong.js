/**
 * Kiểm lược đồ trong `hop-dong/` chỉ dùng tập con JSON Schema (thiết kế mục 6.1):
 * `type`, `required`, `properties`, `additionalProperties`, `items`, `enum`, `const`, `pattern`,
 * `minimum`, `maximum`, `minLength`, `maxLength`, `minItems`, `maxItems`, `$ref` nội bộ tệp.
 * Từ khoá chú giải không ảnh hưởng kiểm tra được chấp nhận: `$schema`, `$id`, `$comment`, `title`,
 * `description`, `$defs` (chỗ đặt định nghĩa cho `$ref` nội bộ) – QĐ-23.
 *
 * Chạy: `node cong-cu/KiemTraHopDong.js` (thoát mã 1 nếu có vi phạm).
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TU_KHOA_KIEM = new Set([
  'type', 'required', 'properties', 'additionalProperties', 'items', 'enum', 'const', 'pattern',
  'minimum', 'maximum', 'minLength', 'maxLength', 'minItems', 'maxItems', '$ref',
]);
const TU_KHOA_CHU_GIAI = new Set(['$schema', '$id', '$comment', 'title', 'description', '$defs']);
const KIEU_HOP_LE = new Set(['object', 'array', 'string', 'number', 'integer', 'boolean', 'null']);
const TU_KHOA_SO = ['minimum', 'maximum'];
const TU_KHOA_SO_NGUYEN = ['minLength', 'maxLength', 'minItems', 'maxItems'];

export class KiemTraHopDong {
  /**
   * Kiểm một lược đồ đã đọc.
   * @param {string} tenTep tên hiển thị trong thông báo
   * @param {unknown} luocDo
   * @returns {{tep: string, viTri: string, thongDiep: string}[]} danh sách vi phạm
   */
  static KiemTraLuocDo(tenTep, luocDo) {
    const viPham = [];
    const Bao = (viTri, thongDiep) => viPham.push({ tep: tenTep, viTri: viTri || '#', thongDiep });

    const GiaiRef = (ref) => {
      if (typeof ref !== 'string' || !ref.startsWith('#')) return false;
      if (ref === '#') return true;
      if (!ref.startsWith('#/')) return false;
      let nut = luocDo;
      for (const phan of ref.slice(2).split('/')) {
        const khoa = phan.replace(/~1/g, '/').replace(/~0/g, '~');
        if (!nut || typeof nut !== 'object' || !Object.hasOwn(nut, khoa)) return false;
        nut = nut[khoa];
      }
      return nut !== null && typeof nut === 'object';
    };

    const KiemNut = (nut, viTri) => {
      if (typeof nut === 'boolean') return;
      if (!nut || typeof nut !== 'object' || Array.isArray(nut)) {
        Bao(viTri, 'Lược đồ con phải là đối tượng');
        return;
      }
      for (const [khoa, giaTri] of Object.entries(nut)) {
        const viTriCon = `${viTri}/${khoa}`;
        if (TU_KHOA_CHU_GIAI.has(khoa)) {
          if (khoa === '$defs') {
            if (!giaTri || typeof giaTri !== 'object' || Array.isArray(giaTri)) Bao(viTriCon, '$defs phải là đối tượng');
            else for (const [ten, con] of Object.entries(giaTri)) KiemNut(con, `${viTriCon}/${ten}`);
          } else if (typeof giaTri !== 'string') {
            Bao(viTriCon, `${khoa} phải là chuỗi`);
          }
          continue;
        }
        if (!TU_KHOA_KIEM.has(khoa)) {
          Bao(viTriCon, `Từ khoá "${khoa}" ngoài tập con JSON Schema cho phép (thiết kế mục 6.1)`);
          continue;
        }
        switch (khoa) {
          case 'type': {
            const cacKieu = Array.isArray(giaTri) ? giaTri : [giaTri];
            if (!cacKieu.length || cacKieu.some((k) => !KIEU_HOP_LE.has(k))) Bao(viTriCon, `Kiểu không hợp lệ: ${JSON.stringify(giaTri)}`);
            break;
          }
          case 'required':
            if (!Array.isArray(giaTri) || giaTri.some((k) => typeof k !== 'string') || new Set(giaTri).size !== giaTri.length) {
              Bao(viTriCon, 'required phải là mảng tên trường không trùng');
            }
            break;
          case 'properties':
            if (!giaTri || typeof giaTri !== 'object' || Array.isArray(giaTri)) Bao(viTriCon, 'properties phải là đối tượng');
            else for (const [ten, con] of Object.entries(giaTri)) KiemNut(con, `${viTriCon}/${ten}`);
            break;
          case 'additionalProperties':
          case 'items':
            if (Array.isArray(giaTri)) Bao(viTriCon, `${khoa} phải là một lược đồ (không dùng dạng mảng)`);
            else KiemNut(giaTri, viTriCon);
            break;
          case 'enum':
            if (!Array.isArray(giaTri) || giaTri.length === 0) Bao(viTriCon, 'enum phải là mảng không rỗng');
            break;
          case 'const':
            break;
          case 'pattern':
            try {
              if (typeof giaTri !== 'string') throw new Error('không phải chuỗi');
              new RegExp(giaTri, 'u');
            } catch (loi) {
              Bao(viTriCon, `pattern không hợp lệ với cờ u: ${loi.message}`);
            }
            break;
          case '$ref':
            if (!GiaiRef(giaTri)) Bao(viTriCon, `$ref chỉ được trỏ nội bộ tệp và phải tồn tại: ${JSON.stringify(giaTri)}`);
            break;
          default:
            if (TU_KHOA_SO.includes(khoa) && typeof giaTri !== 'number') Bao(viTriCon, `${khoa} phải là số`);
            if (TU_KHOA_SO_NGUYEN.includes(khoa) && !(Number.isInteger(giaTri) && giaTri >= 0)) Bao(viTriCon, `${khoa} phải là số nguyên không âm`);
        }
      }
      if (Array.isArray(nut.required) && nut.properties && typeof nut.properties === 'object') {
        for (const ten of nut.required) {
          if (!Object.hasOwn(nut.properties, ten) && nut.additionalProperties === false) {
            Bao(`${viTri}/required`, `Trường bắt buộc "${ten}" không có trong properties`);
          }
        }
      }
    };

    KiemNut(luocDo, '#');
    return viPham;
  }

  /**
   * Kiểm mọi tệp `*.schema.json` trong `hop-dong/`.
   * @param {string} thuMucGoc
   * @returns {{tep: string, viTri: string, thongDiep: string}[]}
   */
  static KiemTraKho(thuMucGoc) {
    const viPham = [];
    const LietKe = (thuMuc) => {
      if (!existsSync(thuMuc)) return [];
      const ds = [];
      for (const ten of readdirSync(thuMuc)) {
        const duongDan = join(thuMuc, ten);
        if (statSync(duongDan).isDirectory()) ds.push(...LietKe(duongDan));
        else if (ten.endsWith('.json')) ds.push(duongDan);
      }
      return ds.sort();
    };
    for (const tep of LietKe(join(thuMucGoc, 'hop-dong'))) {
      const tenTep = relative(thuMucGoc, tep).split(sep).join('/');
      if (!tenTep.endsWith('.schema.json')) {
        viPham.push({ tep: tenTep, viTri: '', thongDiep: 'Tệp trong hop-dong/ phải có đuôi .schema.json' });
        continue;
      }
      let luocDo;
      try {
        luocDo = JSON.parse(readFileSync(tep, 'utf8'));
      } catch (loi) {
        viPham.push({ tep: tenTep, viTri: '', thongDiep: `JSON hỏng: ${loi.message}` });
        continue;
      }
      viPham.push(...KiemTraHopDong.KiemTraLuocDo(tenTep, luocDo));
    }
    return viPham;
  }

  /**
   * Chạy từ dòng lệnh.
   * @param {string} thuMucGoc
   * @returns {number} mã thoát
   */
  static Chay(thuMucGoc) {
    const viPham = KiemTraHopDong.KiemTraKho(thuMucGoc);
    for (const v of viPham) console.error(`${v.tep} ${v.viTri}: ${v.thongDiep}`);
    console.log(`KiemTraHopDong: ${viPham.length} vi phạm.`);
    return viPham.length ? 1 : 0;
  }
}

const tepNay = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === tepNay) {
  process.exitCode = KiemTraHopDong.Chay(join(dirname(tepNay), '..'));
}
