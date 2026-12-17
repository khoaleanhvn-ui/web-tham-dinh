// QĐ-44: TrinhDocTep.DocTuDiaChi đọc bản <tệp>.json {base64} khi máy chủ không phục vụ đuôi tệp gốc.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrinhDocTep } from '../../cong/TrinhDocTep.js';

const BYTE = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0xff, 0x00, 0x7f]);

async function VoiFetchGia(xuLy, viec) {
  const cu = globalThis.fetch;
  const cacDiaChi = [];
  globalThis.fetch = async (diaChi) => { cacDiaChi.push(String(diaChi)); return xuLy(String(diaChi)); };
  try { return await viec(cacDiaChi); } finally { globalThis.fetch = cu; }
}

test('QĐ-44: tệp gốc đọc được thì không hỏi bản .json', async () => {
  await VoiFetchGia(() => new Response(BYTE), async (cacDiaChi) => {
    assert.deepEqual(await TrinhDocTep.DocTuDiaChi(new URL('https://a.test/du-lieu/van-ban-thu/mau.docx')), BYTE);
    assert.equal(cacDiaChi.length, 1);
  });
});

test('QĐ-44: tệp gốc 404 → đọc mau.docx.json cùng thư mục, giải base64 đúng từng byte', async () => {
  const json = JSON.stringify({ tenTep: 'mau.docx', base64: Buffer.from(BYTE).toString('base64') });
  await VoiFetchGia((d) => (d.endsWith('.json') ? new Response(json) : new Response('', { status: 404 })), async (cacDiaChi) => {
    assert.deepEqual(await TrinhDocTep.DocTuDiaChi(new URL('https://a.test/du-lieu/van-ban-thu/mau.docx')), BYTE);
    assert.deepEqual(cacDiaChi, ['https://a.test/du-lieu/van-ban-thu/mau.docx', 'https://a.test/du-lieu/van-ban-thu/mau.docx.json']);
  });
});

test('QĐ-44: cả hai đều không có → E_DAU_VAO', async () => {
  await VoiFetchGia(() => new Response('', { status: 404 }), async () => {
    await assert.rejects(TrinhDocTep.DocTuDiaChi(new URL('https://a.test/mau.docx')), { ma: 'E_DAU_VAO' });
  });
});
