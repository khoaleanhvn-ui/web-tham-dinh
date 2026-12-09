import { TaiLieuDocx } from './TaiLieuDocx.js';
import { TrinhDungDoan } from './TrinhDungDoan.js';
import { DinhDangND30 } from './DinhDangND30.js';
import { TrinhZip } from '../cong/TrinhZip.js';
import { LoiUngDung } from '../loi/LoiUngDung.js';

/**
 * Dựng tệp .docx dự thảo mới từ dàn ý (U8): phần đầu theo Nghị định 30/2020/NĐ-CP (tên cơ quan, quốc hiệu, số,
 * địa danh ngày), tên loại, trích yếu, nội dung theo đề mục, nơi nhận và chỗ ký. Chỗ chưa có thông tin ghi
 * "[cần bổ sung …]" để bước rà soát (U1) bắt được.
 */
export class TrinhTaoDuThao {
  /**
   * @param {{tenLoaiInHoa:string, kyHieuLoai:string, trichYeu:string, cacDoan:Array<{kieu:string, noiDung:string}>}} duThao
   * @param {object} ch cấu hình đơn vị dạng cau-hinh.json
   * @param {{homNay:Date}} tuyChon
   * @returns {Promise<Uint8Array>}
   */
  static async Tao(duThao, ch, { homNay }) {
    try {
      const co = ch.co_chu_noiDung || 14;
      const zip = TrinhZip.TaoMoi();
      for (const [duongDan, noiDung] of Object.entries(DinhDangND30.KhungTepTrong(co))) zip.file(duongDan, noiDung);
      const taiLieu = await TaiLieuDocx.Mo(await TrinhZip.XuatNhiPhan(zip));
      const tai = taiLieu.tai;
      const than = taiLieu.LayThan();
      const Them = (el) => TrinhDungDoan.ThemVaoThan(than, el);
      const Run = (chu, size = co, dam = false, nghieng = false) => TrinhDungDoan.TaoRun(tai, chu, { co: size, dam, nghieng });
      const Giua = (chu, size, dam = false, nghieng = false, { truoc = 0, sau = 0 } = {}) => TrinhDungDoan.TaoDoan(tai, [Run(chu, size, dam, nghieng)], { canh: 'c', truoc, sau });
      const DuongKe = (daiCm, rongCm) => {
        const le = Math.max((rongCm - daiCm) / 2, 0);
        return TrinhDungDoan.TaoDoan(tai, [Run('', 2)], { truoc: 0, sau: 0, thutTrai: le, thutPhai: le, vienDuoi: true });
      };

      const W_TRAI = 7.0;
      const W_PHAI = 9.5;
      const tenCoQuan = ch.ten_co_quan_in_hoa && ch.ten_co_quan_in_hoa.length ? ch.ten_co_quan_in_hoa : ['[TÊN CƠ QUAN]'];
      const oTrai = tenCoQuan.slice(0, 3).map((dong) => Giua(dong, 13, true));
      oTrai.push(DuongKe(2.2, W_TRAI));
      const kyHieu = [duThao.kyHieuLoai, ch.ky_hieu_co_quan].filter(Boolean).join('-');
      oTrai.push(TrinhDungDoan.TaoDoan(tai, [Run(`Số:       /${kyHieu}`, 13)], { canh: 'c', truoc: 6 }));
      const oPhai = [
        Giua(ch.quy_uoc_dau_thanh === 'cu' ? 'CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM' : 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 12, true),
        Giua('Độc lập - Tự do - Hạnh phúc', 13, true),
        DuongKe(6.0, W_PHAI),
        Giua(DinhDangND30.DinhDangNgay(ch.dia_danh || '[địa danh]', 'auto', homNay), 14, false, true, { truoc: 6 }),
      ];
      Them(TrinhDungDoan.TaoBang(tai, [W_TRAI, W_PHAI], [[oTrai, oPhai]], { vien: false }));

      if (duThao.tenLoaiInHoa) Them(Giua(duThao.tenLoaiInHoa, 14, true, false, { truoc: 18 }));
      Them(Giua(duThao.trichYeu || '[cần bổ sung trích yếu]', 14, true, false, { truoc: duThao.tenLoaiInHoa ? 0 : 18 }));
      Them(DuongKe(4.0, 16.5));
      Them(TrinhDungDoan.TaoDoan(tai, [], { sau: 6 }));

      for (const d of duThao.cacDoan) {
        const laDeMuc = d.kieu === 'TieuDe1' || d.kieu === 'TieuDe2';
        Them(TrinhDungDoan.TaoDoan(tai, [Run(d.noiDung, co, laDeMuc)], { canh: 'j', thutDau: 1.27, truoc: d.kieu === 'TieuDe1' ? 6 : 0, sau: 6, dong: 1.15, giuVoiSau: laDeMuc }));
      }

      const kyMacDinh = (ch.nguoi_ky || {})[ch.nguoi_ky_mac_dinh] || {};
      const trai = [TrinhDungDoan.TaoDoan(tai, [Run('Nơi nhận:', 12, true, true)], { truoc: 6, sau: 0 })];
      for (const dong of ['- [cần bổ sung];', '- Lưu: VT.']) trai.push(TrinhDungDoan.TaoDoan(tai, [Run(dong, 11)], { sau: 0 }));
      const phai = [];
      if (kyMacDinh.quyen_han) phai.push(TrinhDungDoan.TaoDoan(tai, [Run(kyMacDinh.quyen_han, 14, true)], { canh: 'c', truoc: 6, sau: 0 }));
      phai.push(TrinhDungDoan.TaoDoan(tai, [Run(kyMacDinh.chuc_vu || '[CHỨC VỤ NGƯỜI KÝ]', 14, true)], { canh: 'c', truoc: kyMacDinh.quyen_han ? 0 : 6, sau: 0 }));
      for (let k = 0; k < 4; k += 1) phai.push(TrinhDungDoan.TaoDoan(tai, [], { sau: 0 }));
      phai.push(TrinhDungDoan.TaoDoan(tai, [Run('[Họ và tên người ký]', 14, true)], { canh: 'c' }));
      Them(TrinhDungDoan.TaoBang(tai, [7.5, 9.0], [[trai, phai]], { vien: false, canhGiua: false }));

      taiLieu.DanhDauDaSua();
      return await taiLieu.XuatNhiPhan();
    } catch (loi) {
      if (loi instanceof LoiUngDung) throw loi;
      throw new LoiUngDung('E_XUAT_TEP', 'Chưa tạo được tệp dự thảo.', { loai: loi && loi.name ? loi.name : 'Loi' });
    }
  }
}
