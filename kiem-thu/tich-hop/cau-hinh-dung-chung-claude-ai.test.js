// L-010: bản claude.ai – thông tin đơn vị (`cau-hinh/don-vi`) dùng chung: chủ sở hữu ghi, mọi người đọc (thiết kế 7.1).
// Dữ liệu: db giả trong bộ nhớ, hai người dùng giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UngDung } from '../../loi/UngDung.js';
import { KhoDuLieuClaudeAi } from '../../cong/KhoDuLieuClaudeAi.js';
import { TaiXuongGia } from '../gia/TaiXuongGia.js';

/** db giả theo dáng `db` của claude.ai: bộ sưu tập theo đường dẫn; tài liệu chung chỉ chủ sở hữu ghi. */
function TaoDbGia() {
  const bang = new Map();
  const LaChung = (duongDan) => !duongDan.startsWith('data/users/');
  const Lay = (duongDan) => { if (!bang.has(duongDan)) bang.set(duongDan, new Map()); return bang.get(duongDan); };
  const Anh = (id, duLieu) => ({ id, exists: duLieu !== undefined, data: () => structuredClone(duLieu) });
  return {
    bang,
    ChoNguoi(laChu) {
      return {
        collection: (duongDan) => ({
          doc: (id) => ({
            get: async () => Anh(id, Lay(duongDan).get(id)),
            set: async (duLieu) => {
              if (LaChung(duongDan) && !laChu) throw Object.assign(new Error('khong quyen'), { code: 'invalid_argument' });
              Lay(duongDan).set(id, structuredClone(duLieu));
            },
            delete: async () => {
              if (LaChung(duongDan) && !laChu) throw Object.assign(new Error('khong quyen'), { code: 'invalid_argument' });
              Lay(duongDan).delete(id);
            },
          }),
          limit: () => ({ get: async () => ({ docs: [...Lay(duongDan)].map(([id, d]) => Anh(id, d)) }) }),
        }),
      };
    },
  };
}

function DichVu(db, id, laChu) {
  const boChua = UngDung.TaoBoChua({
    moiTruong: 'ClaudeAi', khoDuLieu: new KhoDuLieuClaudeAi(db.ChoNguoi(laChu), id), taiXuong: new TaiXuongGia(),
    nguoiDung: { LayId: async () => id, LaQuanTri: async () => laChu },
  });
  return boChua.Lay('dichVuCauHinh');
}

test('[L-010] claude.ai: thông tin đơn vị chủ sở hữu lưu thì người khác đọc được; người khác không sửa, không xoá được', async () => {
  const db = TaoDbGia();
  const chu = DichVu(db, 'nguoi-chu', true);
  const khach = DichVu(db, 'nguoi-khach', false);

  const luu = await chu.LuuCauHinh({ cauHinh: { ten_co_quan: 'UBND phường Thử Nghiệm', dia_danh: 'Thử Nghiệm' } });
  assert.equal(luu.ok, true);
  assert.ok(db.bang.get('cau-hinh').has('don-vi'), 'lưu vào tài liệu dùng chung cau-hinh/don-vi');

  const docKhach = await khach.LayCauHinh({});
  assert.equal(docKhach.duLieu.ten_co_quan, 'UBND phường Thử Nghiệm');
  assert.equal(docKhach.duLieu.daDienThongTin, true);

  const sua = await khach.LuuCauHinh({ cauHinh: { ten_co_quan: 'Cơ quan khác' } });
  assert.equal(sua.ok, false);
  assert.equal(sua.loi.ma, 'E_KHONG_CO_QUYEN');

  assert.equal((await khach.XoaDuLieuTrenMay({ xacNhan: true })).ok, true);
  assert.equal((await chu.LayCauHinh({})).duLieu.ten_co_quan, 'UBND phường Thử Nghiệm', 'xoá dữ liệu của người khác không đụng cấu hình chung');
});

test('[L-010] claude.ai: cấu hình cũ chủ sở hữu đã lưu ở chỗ riêng vẫn đọc được cho tới lần lưu kế tiếp', async () => {
  const db = TaoDbGia();
  db.bang.set('data/users/nguoi-chu/danh-sach/cauHinh', new Map([['don-vi', { khoa: 'don-vi', giaTri: { ten_co_quan: 'Cơ quan lưu kiểu cũ' } }]]));
  const chu = DichVu(db, 'nguoi-chu', true);
  assert.equal((await chu.LayCauHinh({})).duLieu.ten_co_quan, 'Cơ quan lưu kiểu cũ');
  await chu.LuuCauHinh({ cauHinh: { ten_co_quan: 'Cơ quan lưu kiểu cũ' } });
  assert.equal((await DichVu(db, 'nguoi-khach', false).LayCauHinh({})).duLieu.ten_co_quan, 'Cơ quan lưu kiểu cũ');
});
