// Kiểm thử cong-cu/KiemTraHopDong.js: lược đồ ngoài tập con JSON Schema phải bị bắt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { KiemTraHopDong } from '../../../cong-cu/KiemTraHopDong.js';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

const LUOC_DO_HOP_LE = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'YeuCauMoPhien',
  title: 'Yêu cầu mở phiên',
  type: 'object',
  required: ['phienId', 'soDoan'],
  additionalProperties: false,
  properties: {
    phienId: { type: 'string', pattern: '^P-[\\p{L}\\p{N}]{8}$', minLength: 10, maxLength: 10 },
    soDoan: { type: 'integer', minimum: 0, maximum: 100000 },
    cheDo: { enum: ['TrucTiep', 'CauNoi'] },
    phienBanApi: { const: '1.0' },
    cacDoan: { type: 'array', items: { $ref: '#/$defs/Doan' }, minItems: 0, maxItems: 5000 },
    ghiChu: { type: ['string', 'null'] },
  },
  $defs: {
    Doan: { type: 'object', properties: { so: { type: 'integer' } }, additionalProperties: true },
  },
};

test('lược đồ đúng tập con: không có vi phạm', () => {
  assert.deepEqual(KiemTraHopDong.KiemTraLuocDo('a.schema.json', LUOC_DO_HOP_LE), []);
});

test('kho hiện tại: 0 vi phạm', () => {
  assert.deepEqual(KiemTraHopDong.KiemTraKho(GOC), []);
});

test('bắt từ khoá ngoài tập con (oneOf, format, anyOf, if, patternProperties)', () => {
  const luocDo = {
    type: 'object',
    properties: {
      a: { oneOf: [{ type: 'string' }] },
      b: { type: 'string', format: 'email' },
      c: { anyOf: [] },
      d: { if: {}, then: {} },
    },
    patternProperties: {},
  };
  const vp = KiemTraHopDong.KiemTraLuocDo('x', luocDo).map((v) => v.viTri);
  assert.deepEqual(vp.sort(), ['#/patternProperties', '#/properties/a/oneOf', '#/properties/b/format', '#/properties/c/anyOf', '#/properties/d/if', '#/properties/d/then'].sort());
});

test('bắt $ref ra ngoài tệp hoặc trỏ tới chỗ không có', () => {
  const vp = KiemTraHopDong.KiemTraLuocDo('x', {
    properties: { a: { $ref: 'khac.schema.json#/x' }, b: { $ref: '#/$defs/KhongCo' }, c: { $ref: 'https://x.vn/a' } },
  });
  assert.equal(vp.length, 3);
});

test('bắt giá trị sai kiểu của từ khoá', () => {
  const vp = KiemTraHopDong.KiemTraLuocDo('x', {
    type: 'chuoi',
    required: 'a',
    properties: { a: { minLength: -1, maximum: '5', pattern: '[' }, b: { items: [{}], enum: [] } },
  });
  assert.equal(vp.length, 7);
});

test('bắt tệp không đúng đuôi và JSON hỏng trong hop-dong/', () => {
  const goc = mkdtempSync(join(tmpdir(), 'hop-dong-'));
  try {
    mkdirSync(join(goc, 'hop-dong', 'v1'), { recursive: true });
    writeFileSync(join(goc, 'hop-dong', 'v1', 'A.schema.json'), '{ "type": ');
    writeFileSync(join(goc, 'hop-dong', 'v1', 'B.json'), '{}');
    writeFileSync(join(goc, 'hop-dong', 'v1', 'C.schema.json'), JSON.stringify({ type: 'object', allOf: [] }));
    const vp = KiemTraHopDong.KiemTraKho(goc);
    assert.equal(vp.length, 3);
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
});
