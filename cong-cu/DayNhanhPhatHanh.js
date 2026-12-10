/**
 * Đẩy gói `phat-hanh/doc-lap/` lên nhánh `phat-hanh` của kho GitHub (QĐ-37) để Vibe Host triển khai từ Git.
 * Nhánh chỉ chứa gói, không có mã nguồn, kiểm thử, tài liệu. Mỗi lần đẩy là một commit nối tiếp commit cũ
 * của nhánh. Không đụng nhánh đang làm việc và thư mục làm việc (dùng chỉ mục git tạm).
 * Chạy: `npm run dong-goi` rồi `npm run day-phat-hanh`.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
const TEN_NHANH = 'phat-hanh';
const THU_MUC_GOI = join(GOC, 'phat-hanh', 'doc-lap');

export class DayNhanhPhatHanh {
  static Git(thamSo, moiTruongThem = {}) {
    return execFileSync('git', thamSo, { cwd: GOC, env: { ...process.env, ...moiTruongThem } }).toString().trim();
  }

  static CommitCuCuaNhanh() {
    try {
      const dong = DayNhanhPhatHanh.Git(['ls-remote', '--heads', 'origin', TEN_NHANH]);
      return dong ? dong.split(/\s+/u)[0] : '';
    } catch {
      return '';
    }
  }

  static Chay() {
    if (!existsSync(join(THU_MUC_GOI, 'index.html'))) throw new Error('Chưa có phat-hanh/doc-lap: chạy npm run dong-goi trước');
    if (DayNhanhPhatHanh.Git(['status', '--porcelain', '--untracked-files=no'])) throw new Error('Còn thay đổi chưa commit: commit trước rồi đóng gói lại');
    const thongTin = JSON.parse(readFileSync(join(THU_MUC_GOI, 'phien-ban.json'), 'utf8'));
    const maHienTai = DayNhanhPhatHanh.Git(['rev-parse', '--short', 'HEAD']);
    if (thongTin.maCommit !== maHienTai) throw new Error(`Gói đóng từ ${thongTin.maCommit}, HEAD là ${maHienTai}: chạy lại npm run dong-goi`);

    const chiMucTam = join(tmpdir(), `chi-muc-phat-hanh-${process.pid}`);
    rmSync(chiMucTam, { force: true });
    try {
      const moiTruong = { GIT_INDEX_FILE: chiMucTam };
      DayNhanhPhatHanh.Git([`--work-tree=${THU_MUC_GOI}`, '-c', 'core.autocrlf=false', 'add', '-A', '-f', '.'], moiTruong);
      const cay = DayNhanhPhatHanh.Git(['write-tree'], moiTruong);
      const cu = DayNhanhPhatHanh.CommitCuCuaNhanh();
      if (cu) {
        DayNhanhPhatHanh.Git(['fetch', '-q', 'origin', TEN_NHANH]);
        if (DayNhanhPhatHanh.Git(['rev-parse', `${cu}^{tree}`]) === cay) {
          console.log(`Nhánh ${TEN_NHANH} đã đúng gói ${thongTin.maCommit}, không cần đẩy.`);
          return;
        }
      }
      const thongDiep = `phat-hanh: ban doc lap ${thongTin.phienBan} tu ${thongTin.maCommit} (npm run dong-goi)`;
      const thamSo = ['commit-tree', cay, '-m', thongDiep, ...(cu ? ['-p', cu] : [])];
      const commit = DayNhanhPhatHanh.Git(thamSo);
      DayNhanhPhatHanh.Git(['push', '-q', 'origin', `${commit}:refs/heads/${TEN_NHANH}`]);
      console.log(`Đã đẩy gói ${thongTin.maCommit} lên nhánh ${TEN_NHANH} (commit ${commit.slice(0, 7)}).`);
      console.log('Vibe Host: bấm Triển khai lại để lấy bản mới.');
    } finally {
      rmSync(chiMucTam, { force: true });
    }
  }
}

DayNhanhPhatHanh.Chay();
