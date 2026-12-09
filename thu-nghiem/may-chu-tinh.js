/**
 * Máy chủ tĩnh cục bộ cho trang phép thử (chặng 1A). Chỉ dùng node:http, không gói ngoài.
 * Chỉ nghe 127.0.0.1. Mỗi thư mục con cấp 1 của thư mục gốc được coi là một "trang" như khi
 * kéo thả lên Netlify: nếu trong đó có tệp `_headers` (định dạng Netlify) thì áp các header khớp.
 *
 * Chạy: node thu-nghiem/may-chu-tinh.js [--goc <thư mục>] [--cong <cổng>]
 * Mặc định: --goc phat-hanh/thu-nghiem --cong 4173
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { join, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIEU_NOI_DUNG = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

function DocThamSo(danhSach) {
  const thamSo = { goc: 'phat-hanh/thu-nghiem', cong: 4173 };
  for (let i = 0; i < danhSach.length; i++) {
    if (danhSach[i] === '--goc') thamSo.goc = danhSach[++i];
    else if (danhSach[i] === '--cong') thamSo.cong = Number(danhSach[++i]);
  }
  return thamSo;
}

/** Đọc tệp _headers kiểu Netlify: dòng mẫu đường dẫn ở cột 0, dòng header thụt lề "Ten: giá trị". */
function DocTepHeaders(duongDan) {
  const quyTac = [];
  let hienTai = null;
  for (const dong of readFileSync(duongDan, 'utf8').split(/\r?\n/)) {
    if (!dong.trim() || dong.trim().startsWith('#')) continue;
    if (!/^\s/.test(dong)) {
      hienTai = { mau: dong.trim(), headers: [] };
      quyTac.push(hienTai);
    } else if (hienTai) {
      const viTri = dong.indexOf(':');
      if (viTri > 0) hienTai.headers.push([dong.slice(0, viTri).trim(), dong.slice(viTri + 1).trim()]);
    }
  }
  return quyTac;
}

function KhopMau(mau, duongDan) {
  if (mau.endsWith('*')) return duongDan.startsWith(mau.slice(0, -1));
  return mau === duongDan;
}

export function TaoMayChu(thuMucGoc) {
  const goc = resolve(thuMucGoc);
  return createServer((yeuCau, phanHoi) => {
    try {
      const url = new URL(yeuCau.url, 'http://127.0.0.1');
      let duongDan = decodeURIComponent(url.pathname);
      let tep = resolve(join(goc, duongDan));
      if (tep !== goc && !tep.startsWith(goc + sep)) {
        phanHoi.writeHead(403).end('Cấm');
        return;
      }
      if (existsSync(tep) && statSync(tep).isDirectory()) {
        if (!duongDan.endsWith('/')) {
          phanHoi.writeHead(301, { Location: `${duongDan}/` }).end();
          return;
        }
        tep = join(tep, 'index.html');
        duongDan += 'index.html';
      }
      // header theo _headers của "trang" (thư mục con cấp 1)
      const headers = {};
      const phan = duongDan.split('/').filter(Boolean);
      if (phan.length > 1) {
        const tepHeaders = join(goc, phan[0], '_headers');
        if (existsSync(tepHeaders)) {
          const duongDanTrongTrang = `/${phan.slice(1).join('/')}`;
          for (const quyTac of DocTepHeaders(tepHeaders)) {
            const mau = quyTac.mau;
            if (KhopMau(mau, duongDanTrongTrang) || (duongDanTrongTrang.endsWith('/index.html') && KhopMau(mau, duongDanTrongTrang.slice(0, -10)))) {
              for (const [ten, giaTri] of quyTac.headers) headers[ten] = giaTri;
            }
          }
        }
      }
      if (!existsSync(tep) || !statSync(tep).isFile()) {
        phanHoi.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...headers }).end('Không có tệp');
        return;
      }
      phanHoi.writeHead(200, {
        'Content-Type': KIEU_NOI_DUNG[extname(tep).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',
        ...headers,
      });
      createReadStream(tep).pipe(phanHoi);
    } catch (loi) {
      phanHoi.writeHead(500).end('Lỗi máy chủ');
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { goc, cong } = DocThamSo(process.argv.slice(2));
  TaoMayChu(goc).listen(cong, '127.0.0.1', () => {
    console.log(`Máy chủ tĩnh: http://127.0.0.1:${cong}/ (gốc: ${resolve(goc)})`);
  });
}
