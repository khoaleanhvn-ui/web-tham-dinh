/**
 * Đóng gói phát hành (thiết kế mục 8.3, 11): tạo `phat-hanh/doc-lap/` (bản độc lập, kèm header CSP cho máy chủ),
 * `phat-hanh/claude-ai/` (bản đăng trên claude.ai) và tệp nén `phat-hanh/trolyvanban-doc-lap.zip`.
 * Chỉ chép mã chạy trong sản phẩm; không có gói dev, kiểm thử, tài liệu.
 *
 * Chạy: `npm run dong-goi` (hoặc `node cong-cu/DongGoiPhatHanh.js`).
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname, relative, extname, sep, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const THU_MUC_CHAY = ['giao-dien', 'dich-vu', 'nghiep-vu', 'van-ban', 'loi', 'cong', 'tro-ly', 'thu-vien-ngoai', 'du-lieu', 'loi-nhac', 'hop-dong', 'kho-tinh'];
const DUOI_CHO_PHEP = new Set(['.js', '.css', '.json', '.md', '.html', '.woff2', '.docx', '.txt', '.markdown', '']);
const TEP_BO_QUA = new Set(['package.json']);
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'";
const CAC_HEADER = [
  ['Content-Security-Policy', CSP],
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'no-referrer'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'],
  ['X-Frame-Options', 'DENY'],
];
/** Dấu hiệu tải tài nguyên ngoài – có thì dừng đóng gói. */
const MAU_CAM = [/fonts\.googleapis/u, /fonts\.gstatic/u, /cdn\.jsdelivr/u, /unpkg\.com/u, /cdnjs\./u, /@xmldom\/xmldom['"]\s*\)/u];

export class DongGoiPhatHanh {
  static LietKe(thuMuc) {
    const ra = [];
    for (const ten of readdirSync(thuMuc)) {
      const duongDan = join(thuMuc, ten);
      if (statSync(duongDan).isDirectory()) ra.push(...DongGoiPhatHanh.LietKe(duongDan));
      else ra.push(duongDan);
    }
    return ra;
  }

  static CacTepChay() {
    const ra = [join(GOC, 'index.html')];
    for (const tm of THU_MUC_CHAY) {
      for (const tep of DongGoiPhatHanh.LietKe(join(GOC, tm))) {
        const ten = tep.split(sep).pop();
        if (TEP_BO_QUA.has(ten) || ten.startsWith('.') || !DUOI_CHO_PHEP.has(extname(ten).toLowerCase())) continue;
        ra.push(tep);
      }
    }
    return ra;
  }

  static TepHeaders() {
    return `# Header cho máy chủ đọc định dạng _headers (máy chủ thử cục bộ, Netlify, Cloudflare Pages).\n/*\n${CAC_HEADER.map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n`;
  }

  static TepHtaccess() {
    return `# Apache, LiteSpeed\n<IfModule mod_headers.c>\n${CAC_HEADER.map(([k, v]) => `  Header always set ${k} "${v}"`).join('\n')}\n</IfModule>\n<IfModule mod_mime.c>\n  AddType font/woff2 .woff2\n  AddType text/javascript .js\n  AddType text/markdown .md\n  AddType application/json .json\n</IfModule>\nOptions -Indexes\n`;
  }

  static TepWebConfig() {
    const dong = CAC_HEADER.map(([k, v]) => `        <add name="${k}" value="${v.replace(/"/gu, '&quot;')}" />`).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<configuration>\n  <system.webServer>\n    <httpProtocol>\n      <customHeaders>\n${dong}\n      </customHeaders>\n    </httpProtocol>\n    <staticContent>\n      <remove fileExtension=".woff2" /><mimeMap fileExtension=".woff2" mimeType="font/woff2" />\n      <remove fileExtension=".md" /><mimeMap fileExtension=".md" mimeType="text/markdown" />\n      <remove fileExtension=".json" /><mimeMap fileExtension=".json" mimeType="application/json" />\n    </staticContent>\n    <directoryBrowse enabled="false" />\n  </system.webServer>\n</configuration>\n`;
  }

  /**
   * Gắn thẻ meta nhận biết bản độc lập vào `index.html` của gói (QĐ-36): trang tự từ chối chạy khi bị nhúng khung,
   * vì Vibe Host không gửi được header `frame-ancestors`.
   * @param {string} thuMuc
   */
  static GanDauBanDocLap(thuMuc) {
    const tep = join(thuMuc, 'index.html');
    const chu = readFileSync(tep, 'utf8');
    const moc = '<meta name="referrer" content="no-referrer">';
    if (!chu.includes(moc)) throw new Error('index.html thiếu thẻ referrer để gắn dấu bản độc lập');
    writeFileSync(tep, chu.replace(moc, `${moc}\n<meta name="ban-phat-hanh" content="doc-lap">`));
  }

  static MaCommit() {
    try { return execSync('git rev-parse --short HEAD', { cwd: GOC }).toString().trim(); } catch { return ''; }
  }

  /** Chép mã chạy vào thư mục đích; trả danh sách tệp (đường dẫn tương đối). */
  static Chep(dich) {
    rmSync(dich, { recursive: true, force: true });
    const cacTep = [];
    for (const tep of DongGoiPhatHanh.CacTepChay()) {
      const tuongDoi = relative(GOC, tep).split(sep).join('/');
      const noiDung = readFileSync(tep);
      if (/\.(js|html|css)$/u.test(tuongDoi)) {
        const chu = noiDung.toString('utf8');
        for (const mau of MAU_CAM) if (mau.test(chu) && !tuongDoi.startsWith('cong/TrinhXml')) throw new Error(`${tuongDoi} có tài nguyên ngoài (${mau})`);
      }
      mkdirSync(dirname(join(dich, tuongDoi)), { recursive: true });
      copyFileSync(tep, join(dich, tuongDoi));
      cacTep.push(tuongDoi);
    }
    return cacTep;
  }

  static GhiTongKiem(dich, cacTep) {
    const dong = cacTep.sort().map((t) => `${createHash('sha256').update(readFileSync(join(dich, t))).digest('hex')}  ${t}`);
    writeFileSync(join(dich, 'SHA256SUMS'), `${dong.join('\n')}\n`);
  }

  static async NenZip(thuMuc, tepZip) {
    const lopZip = createRequire(import.meta.url)('../thu-vien-ngoai/jszip/jszip.min.js');
    const zip = new lopZip();
    for (const tep of DongGoiPhatHanh.LietKe(thuMuc)) {
      zip.file(relative(thuMuc, tep).split(sep).join('/'), readFileSync(tep), { date: new Date('2026-01-01T00:00:00Z') });
    }
    writeFileSync(tepZip, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } }));
  }

  /**
   * Bản claude.ai (QĐ-44): máy chủ artifact không phục vụ `.woff2`, `.docx` như tệp trang.
   * (1) Phông đã tải lên làm tài sản artifact (`cong-cu/tai-san-claude-ai.json`): đổi `url('./X.woff2')` trong
   * `phong-chu.css` sang địa chỉ `/_blob/…` cùng nguồn; mã băm tệp phông phải trùng lúc tải lên.
   * (2) Văn bản thử: thêm `to-trinh-thu.docx.json` {tenTep, base64} để `TrinhDocTep.DocTuDiaChi` đọc thay.
   * @returns {string[]} tệp đã thêm
   */
  static GanTaiSanClaudeAi(thuMuc) {
    const taiSan = JSON.parse(readFileSync(join(GOC, 'cong-cu', 'tai-san-claude-ai.json'), 'utf8'));
    const tepCss = join(thuMuc, 'thu-vien-ngoai', 'phong-chu', 'phong-chu.css');
    let css = readFileSync(tepCss, 'utf8');
    for (const [ten, { diaChi, sha256 }] of Object.entries(taiSan.phongChu)) {
      const bam = createHash('sha256').update(readFileSync(join(GOC, 'thu-vien-ngoai', 'phong-chu', ten))).digest('hex');
      if (bam !== sha256) throw new Error(`Phông ${ten} khác bản đã tải lên artifact – tải lại tài sản, cập nhật tai-san-claude-ai.json`);
      if (!/^\/_blob\/[0-9a-f]+$/u.test(diaChi)) throw new Error(`Địa chỉ tài sản không hợp lệ: ${diaChi}`);
      const cu = `url('./${ten}')`;
      if (!css.includes(cu)) throw new Error(`phong-chu.css không có ${cu}`);
      css = css.split(cu).join(`url('${diaChi}')`);
    }
    if (/url\('\.\//u.test(css)) throw new Error('phong-chu.css còn phông chưa có tài sản artifact');
    writeFileSync(tepCss, css);
    const tepMau = 'du-lieu/van-ban-thu/to-trinh-thu.docx';
    writeFileSync(join(thuMuc, `${tepMau}.json`), `${JSON.stringify({ tenTep: 'to-trinh-thu.docx', base64: readFileSync(join(GOC, tepMau)).toString('base64') })}\n`);
    return [`${tepMau}.json`];
  }

  static async Chay() {
    const goi = JSON.parse(readFileSync(join(GOC, 'package.json'), 'utf8'));
    const phatHanh = join(GOC, 'phat-hanh');
    const thongTin = { phienBan: goi.version, maCommit: DongGoiPhatHanh.MaCommit(), ngayDongGoi: new Date().toISOString().slice(0, 10) };

    const docLap = join(phatHanh, 'doc-lap');
    const tepDocLap = DongGoiPhatHanh.Chep(docLap);
    DongGoiPhatHanh.GanDauBanDocLap(docLap);
    writeFileSync(join(docLap, '_headers'), DongGoiPhatHanh.TepHeaders());
    writeFileSync(join(docLap, '.htaccess'), DongGoiPhatHanh.TepHtaccess());
    writeFileSync(join(docLap, 'web.config'), DongGoiPhatHanh.TepWebConfig());
    writeFileSync(join(docLap, 'phien-ban.json'), `${JSON.stringify({ ...thongTin, banPhatHanh: 'doc-lap' }, null, 1)}\n`);
    writeFileSync(join(docLap, 'robots.txt'), 'User-agent: *\nDisallow:\n');
    DongGoiPhatHanh.GhiTongKiem(docLap, [...tepDocLap, 'phien-ban.json']);
    const tepZip = join(phatHanh, 'trolyvanban-doc-lap.zip');
    await DongGoiPhatHanh.NenZip(docLap, tepZip);

    const claudeAi = join(phatHanh, 'claude-ai');
    const tepClaude = DongGoiPhatHanh.Chep(claudeAi);
    tepClaude.push(...DongGoiPhatHanh.GanTaiSanClaudeAi(claudeAi));
    writeFileSync(join(claudeAi, 'phien-ban.json'), `${JSON.stringify({ ...thongTin, banPhatHanh: 'claude-ai' }, null, 1)}\n`);
    DongGoiPhatHanh.GhiTongKiem(claudeAi, [...tepClaude, 'phien-ban.json']);

    if (existsSync(join(docLap, 'kiem-thu')) || existsSync(join(docLap, 'node_modules'))) throw new Error('Gói phát hành lẫn tệp kiểm thử hoặc gói dev');
    console.log(`Đã đóng gói ${thongTin.phienBan} (${thongTin.maCommit || 'chưa commit'}): ${tepDocLap.length} tệp`);
    console.log(`  Bản độc lập:   ${docLap}`);
    console.log(`  Tệp nén:       ${tepZip} (${Math.round(statSync(tepZip).size / 1024)} KB)`);
    console.log(`  Bản claude.ai: ${claudeAi}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  DongGoiPhatHanh.Chay().catch((loi) => {
    console.error(`Đóng gói thất bại: ${loi.message}`);
    process.exit(1);
  });
}
