// Cấu hình Playwright (npm run kiem-thu-trinh-duyet). Dùng Chrome và Edge đã cài trên máy
// (kênh "chrome", "msedge") để không phải tải trình duyệt riêng. Đặt biến môi trường
// KENH_TRINH_DUYET=chrome hoặc msedge để chỉ chạy một trình duyệt.
import { defineConfig } from '@playwright/test';

const CONG = 4173;
const cacKenh = process.env.KENH_TRINH_DUYET ? [process.env.KENH_TRINH_DUYET] : ['chrome', 'msedge'];

export default defineConfig({
  testDir: './kiem-thu/trinh-duyet',
  testMatch: '**/*.spec.js',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${CONG}`,
  },
  projects: cacKenh.map((kenh) => ({ name: kenh, use: { channel: kenh } })),
  webServer: [{
    command: `node thu-nghiem/dong-goi-thu-nghiem.js && node thu-nghiem/may-chu-tinh.js --goc phat-hanh/thu-nghiem --cong ${CONG}`,
    url: `http://127.0.0.1:${CONG}/s1-csp/`,
    reuseExistingServer: false,
    timeout: 30000,
  }, {
    command: 'node cong-cu/DongGoiPhatHanh.js && node thu-nghiem/may-chu-tinh.js --goc phat-hanh --cong 4182',
    url: 'http://127.0.0.1:4182/doc-lap/',
    reuseExistingServer: false,
    timeout: 60000,
  }],
});
