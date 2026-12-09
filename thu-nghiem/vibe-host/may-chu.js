/**
 * Máy chủ nhỏ cho Vibe Host (Mắt Bão) – chỉ dùng cho phép thử S1, phương án "Node".
 * Vibe Host chạy ứng dụng trong container và chưa có tài liệu về cách đặt header riêng cho trang
 * tĩnh, nên phương án này tự phục vụ các tệp trong thư mục của nó và tự gắn header CSP lấy từ
 * tệp `_headers` cùng thư mục. Không ghi nhật ký, không nhận dữ liệu gửi lên.
 * Cổng: biến môi trường PORT (nếu Vibe Host cấp), mặc định 3000.
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { join, resolve, extname, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = dirname(fileURLToPath(import.meta.url));
const CONG = Number(process.env.PORT) || 3000;
const KHONG_PHUC_VU = new Set(['/may-chu.js', '/package.json', '/_headers', '/.htaccess', '/web.config']);
const KIEU_NOI_DUNG = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

/** Lấy giá trị Content-Security-Policy trong `_headers`. */
function LayCsp() {
  const dong = readFileSync(join(GOC, '_headers'), 'utf8').split(/\r?\n/).find((d) => /^\s+Content-Security-Policy:/i.test(d));
  return dong.slice(dong.indexOf(':') + 1).trim();
}

const HEADER_CHUNG = {
  'Content-Security-Policy': LayCsp(),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

createServer((yeuCau, phanHoi) => {
  try {
    if (yeuCau.method !== 'GET' && yeuCau.method !== 'HEAD') {
      phanHoi.writeHead(405, HEADER_CHUNG).end();
      return;
    }
    let duongDan = decodeURIComponent(new URL(yeuCau.url, 'http://localhost').pathname);
    if (duongDan.endsWith('/')) duongDan += 'index.html';
    const tep = resolve(join(GOC, duongDan));
    if (KHONG_PHUC_VU.has(duongDan) || !tep.startsWith(GOC + sep) || !existsSync(tep) || !statSync(tep).isFile()) {
      phanHoi.writeHead(404, { ...HEADER_CHUNG, 'Content-Type': 'text/plain; charset=utf-8' }).end('Không có tệp');
      return;
    }
    phanHoi.writeHead(200, { ...HEADER_CHUNG, 'Content-Type': KIEU_NOI_DUNG[extname(tep).toLowerCase()] || 'application/octet-stream' });
    if (yeuCau.method === 'HEAD') phanHoi.end();
    else createReadStream(tep).pipe(phanHoi);
  } catch {
    phanHoi.writeHead(500, HEADER_CHUNG).end();
  }
}).listen(CONG, '0.0.0.0', () => console.log(`Trang thử S1 đang chạy ở cổng ${CONG}`));
