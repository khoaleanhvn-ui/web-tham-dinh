// Phép thử S3 – db: ghi rồi đọc một tài liệu trong vùng riêng data/users/<id>/ (QĐ-17: số đoạn chẵn
// là tài liệu) và đo kích thước tối đa một tài liệu bằng chuỗi 50, 100, 200, 400, 800 KB.
import { MoTaLoi } from './nang-luc.js';

const CAC_KICH_THUOC_KB = [50, 100, 200, 400, 800];

/** Ghi rồi đọc lại data/users/<id>/thu-nghiem-s3. */
export async function ThuGhiDoc(db, id) {
  const duongDan = `data/users/${id}/thu-nghiem-s3`;
  const giaTri = { phienBanLuocDo: 1, chu: 'Thử ghi tiếng Việt có dấu: Thanh Hoà', luc: new Date().toISOString() };
  try {
    await db.doc(duongDan).set(giaTri);
  } catch (loi) {
    return { dat: false, chiTiet: `Ghi lỗi (${MoTaLoi(loi)})`, ma: `ghi-lỗi:${loi && loi.code}` };
  }
  try {
    const anh = await db.doc(duongDan).get();
    const duLieu = anh.exists ? anh.data() : null;
    const dung = duLieu && duLieu.chu === giaTri.chu;
    return { dat: Boolean(dung), chiTiet: dung ? `Ghi rồi đọc lại đúng tại data/users/<id>/thu-nghiem-s3` : 'Đọc lại không khớp', ma: dung ? 'ghi-đọc-được' : 'đọc-sai' };
  } catch (loi) {
    return { dat: false, chiTiet: `Đọc lỗi (${MoTaLoi(loi)})`, ma: `đọc-lỗi:${loi && loi.code}` };
  }
}

/**
 * Ghi lần lượt tài liệu kích thước tăng dần tới khi lỗi; đọc lại để kiểm; xoá sau khi đo.
 * @param {(chu: string) => void} baoTienDo
 */
export async function DoKichThuoc(db, id, baoTienDo) {
  let lonNhatDat = 0;
  let loiDau = '';
  for (const kb of CAC_KICH_THUOC_KB) {
    const duongDan = `data/users/${id}/kich-thuoc-${kb}kb`;
    baoTienDo(`Đang ghi ${kb} KB…`);
    try {
      const chuoi = 'x'.repeat(kb * 1024);
      await db.doc(duongDan).set({ phienBanLuocDo: 1, chuoi });
      const anh = await db.doc(duongDan).get();
      if (!anh.exists || anh.data().chuoi.length !== chuoi.length) { loiDau = `${kb} KB: đọc lại không khớp`; break; }
      lonNhatDat = kb;
    } catch (loi) {
      loiDau = `${kb} KB: ${MoTaLoi(loi)}`;
      break;
    } finally {
      try { await db.doc(duongDan).delete(); } catch { /* có thể chưa ghi được */ }
    }
  }
  return { lonNhatDat, loiDau };
}
