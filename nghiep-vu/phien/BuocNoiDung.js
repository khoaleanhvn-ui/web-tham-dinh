import { BuocXuLy } from './BuocXuLy.js';

/** Bước 5: kiểm tra nội dung theo loại văn bản – chỉ có phần AI (`NoiDung`). */
export class BuocNoiDung extends BuocXuLy {
  get Ten() { return 'NoiDung'; }

  get PhanViecAI() { return 'NoiDung'; }
}
