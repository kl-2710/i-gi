/**
 * Thuật toán hình thành tiết dạy và sổ đầu bài (PTTKHT – 2.1.2, HĐ40–HĐ46).
 * Dùng chung cho dữ liệu mẫu và cho thao tác "Hình thành tiết dạy" của Ban Giám hiệu.
 */
import { addDays, thuCua } from "./date";
import type { Database } from "./db";
import type { ChiTietTKB, KetQua, SoDauBai, SoDauBaiTuan, TietDay } from "./types";

export interface KiemTraDauVao {
  thieu: { muc: "namhoc" | "tuanhoc" | "ppct" | "tkb"; noiDung: string }[];
  khongKhop: { lop: string; mon: string; lyDo: string }[];
}

/** HĐ40 + HĐ42: kiểm tra đủ dữ liệu đầu vào và đối soát PPCT với TKB. */
export function kiemTraDauVao(db: Database, maHocKy: string): KiemTraDauVao {
  const hk = db.hocKy.find((h) => h.maHocKy === maHocKy);
  const kq: KiemTraDauVao = { thieu: [], khongKhop: [] };
  if (!hk) {
    kq.thieu.push({ muc: "namhoc", noiDung: "Chưa có học kỳ" });
    return kq;
  }
  if (!db.tuanHoc.some((t) => t.maHocKy === maHocKy))
    kq.thieu.push({ muc: "tuanhoc", noiDung: "Chưa thiết lập tuần học" });
  const ppcts = db.ppct.filter((p) => p.maHocKy === maHocKy);
  if (ppcts.length === 0) kq.thieu.push({ muc: "ppct", noiDung: "Chưa nhập PPCT" });
  const tkbs = db.tkb.filter((t) => t.maHocKy === maHocKy);
  if (tkbs.length === 0) kq.thieu.push({ muc: "tkb", noiDung: "Chưa nhập TKB" });
  if (kq.thieu.length) return kq;

  const tkbIds = new Set(tkbs.map((t) => t.maTKB));
  const rows = db.chiTietTKB.filter((r) => tkbIds.has(r.maTKB));
  const seen = new Set<string>();
  for (const r of rows) {
    const lop = db.lop.find((l) => l.maLop === r.maLop);
    if (!lop) continue;
    const key = `${lop.maLop}|${r.maMonHoc}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const ok = ppcts.some((p) => p.maKhoi === lop.maKhoi && p.maMonHoc === r.maMonHoc);
    if (!ok) {
      const mon = db.monHoc.find((m) => m.maMonHoc === r.maMonHoc)?.tenMonHoc ?? r.maMonHoc;
      kq.khongKhop.push({ lop: lop.tenLop, mon, lyDo: "Có trong TKB nhưng chưa có PPCT của khối" });
    }
  }
  return kq;
}

/** TKB đang áp dụng tại một ngày: bản có ngày áp dụng gần nhất không sau ngày đó. */
function tkbApDung(db: Database, maHocKy: string, ngay: string) {
  return db.tkb
    .filter((t) => t.maHocKy === maHocKy && t.ngayApDung <= ngay)
    .sort((a, b) => b.ngayApDung.localeCompare(a.ngayApDung))[0];
}

export interface KetQuaHinhThanh extends KetQua {
  soTiet: number;
  soSo: number;
  soSoTuan: number;
}

/**
 * HĐ44–HĐ46: xác định ngày dạy từ TKB + tuần học (bỏ ngày nghỉ), ghép nội dung PPCT,
 * tạo tiết dạy "Chưa ghi", sổ đầu bài "Đang thực hiện" và sổ tuần "Chưa xác nhận".
 * Trả về db mới (không sửa db cũ).
 */
export function hinhThanh(
  db: Database,
  maHocKy: string,
  seq: { n: number },
): { db: Database; kq: KetQuaHinhThanh } {
  const hk = db.hocKy.find((h) => h.maHocKy === maHocKy)!;
  const nghi = new Set(
    db.ngayNghi.filter((n) => n.maNamHoc === hk.maNamHoc).map((n) => n.ngayNghi),
  );
  const tuans = db.tuanHoc.filter((t) => t.maHocKy === maHocKy).sort((a, b) => a.soTuan - b.soTuan);
  const ppcts = db.ppct.filter((p) => p.maHocKy === maHocKy);
  const ctPPCT = new Map<string, { ma: string; stt: number }[]>();
  for (const p of ppcts) {
    const list = db.chiTietPPCT
      .filter((c) => c.maPPCT === p.maPPCT)
      .sort((a, b) => a.soThuTuTiet - b.soThuTuTiet)
      .map((c) => ({ ma: c.maChiTietPPCT, stt: c.soThuTuTiet }));
    ctPPCT.set(`${p.maKhoi}|${p.maMonHoc}`, list);
  }
  const lopMap = new Map(db.lop.map((l) => [l.maLop, l]));
  const ctTKBByTKB = new Map<string, ChiTietTKB[]>();
  for (const r of db.chiTietTKB) {
    const arr = ctTKBByTKB.get(r.maTKB) ?? [];
    arr.push(r);
    ctTKBByTKB.set(r.maTKB, arr);
  }

  // Bỏ các tiết "Chưa ghi" cũ của học kỳ (nếu hình thành lại); giữ tiết đã ghi/đã xác nhận.
  const tuanIds = new Set(tuans.map((t) => t.maTuanHoc));
  const soTuanCuaHK = new Set(
    db.soDauBaiTuan.filter((s) => tuanIds.has(s.maTuanHoc)).map((s) => s.maSoDauBaiTuan),
  );
  const giuLai = db.tietDay.filter(
    (t) => !soTuanCuaHK.has(t.maSoDauBaiTuan) || t.trangThai !== "Chưa ghi",
  );
  const ctTKBById = new Map(db.chiTietTKB.map((c) => [c.maChiTietTKB, c]));
  const daCo = new Set(
    giuLai
      .filter((t) => soTuanCuaHK.has(t.maSoDauBaiTuan))
      .map((t) => {
        const c = ctTKBById.get(t.maChiTietTKB);
        return `${t.ngayDay}|${c?.maLop}|${c?.tiet}`;
      }),
  );

  // Tiết "Chưa ghi" cũ ở cùng ngày – lớp – tiết được dùng lại mã để hạn chế thay đổi dữ liệu.
  const maCu = new Map<string, string>();
  for (const t of db.tietDay) {
    if (!soTuanCuaHK.has(t.maSoDauBaiTuan) || t.trangThai !== "Chưa ghi") continue;
    const c = ctTKBById.get(t.maChiTietTKB);
    maCu.set(`${t.ngayDay}|${c?.maLop}|${c?.tiet}`, t.maTietDay);
  }
  for (const t of db.tietDay) {
    const n = Number(t.maTietDay.slice(2));
    if (t.maTietDay.startsWith("TD") && n > seq.n) seq.n = n;
  }

  const soDauBai: SoDauBai[] = [...db.soDauBai];
  const soTuan: SoDauBaiTuan[] = [...db.soDauBaiTuan];
  const moi: TietDay[] = [];
  const demPPCT = new Map<string, number>(); // lop|mon -> số tiết đã ghép
  let soMoi = 0;
  let soTuanMoi = 0;

  for (const tuan of tuans) {
    for (let i = 0; i < 5; i++) {
      const ngay = addDays(tuan.ngayBatDau, i);
      if (ngay > tuan.ngayKetThuc || nghi.has(ngay)) continue;
      const tkb = tkbApDung(db, maHocKy, ngay);
      if (!tkb) continue;
      const thu = thuCua(ngay);
      const rows = (ctTKBByTKB.get(tkb.maTKB) ?? [])
        .filter((r) => r.thu === thu)
        .sort((a, b) => a.tiet - b.tiet || a.maLop.localeCompare(b.maLop));
      for (const r of rows) {
        const lop = lopMap.get(r.maLop);
        if (!lop) continue;
        const keyLM = `${lop.maLop}|${r.maMonHoc}`;
        const n = (demPPCT.get(keyLM) ?? 0) + 1;
        demPPCT.set(keyLM, n);
        if (daCo.has(`${ngay}|${r.maLop}|${r.tiet}`)) continue;

        let so = soDauBai.find((s) => s.maLop === lop.maLop);
        if (!so) {
          so = {
            maSoDauBai: `SDB-${lop.maLop}`,
            trangThai: "Đang thực hiện",
            lyDo: null,
            thoiDiemXacNhanBGH: null,
            maLop: lop.maLop,
            maTaiKhoan: null,
          };
          soDauBai.push(so);
        }
        const maST = `ST-${lop.maLop}-${String(tuan.soTuan).padStart(2, "0")}`;
        if (!soTuan.some((s) => s.maSoDauBaiTuan === maST)) {
          soTuan.push({
            maSoDauBaiTuan: maST,
            trangThai: "Chưa xác nhận",
            thoiDiemXacNhanGVCN: null,
            maSoDauBai: so.maSoDauBai,
            maTuanHoc: tuan.maTuanHoc,
          });
          soTuanMoi++;
        }
        const list = ctPPCT.get(`${lop.maKhoi}|${r.maMonHoc}`) ?? [];
        const ct = list[Math.min(n, list.length) - 1];
        if (!ct) continue;
        const maTD =
          maCu.get(`${ngay}|${r.maLop}|${r.tiet}`) ?? `TD${String(++seq.n).padStart(6, "0")}`;
        moi.push({
          maTietDay: maTD,
          ngayDay: ngay,
          soVangCoPhep: null,
          soVangKhongPhep: null,
          nhanXet: null,
          diemTietDay: null,
          xepLoai: null,
          trangThai: "Chưa ghi",
          thoiDiemXacNhan: null,
          coDeNghiChinhSua: false,
          lyDoDeNghiSua: null,
          thoiDiemDeNghiSua: null,
          lyDoChinhSua: null,
          maChiTietTKB: r.maChiTietTKB,
          maChiTietPPCT: ct.ma,
          maGiaoVien: r.maGiaoVien,
          maSoDauBaiTuan: maST,
        });
        soMoi++;
      }
    }
  }
  const soCu = new Set(db.soDauBai.map((s) => s.maSoDauBai));
  return {
    db: { ...db, tietDay: [...giuLai, ...moi], soDauBai, soDauBaiTuan: soTuan },
    kq: {
      ok: true,
      message: `Đã hình thành ${soMoi} tiết dạy.`,
      soTiet: soMoi,
      soSo: soDauBai.filter((s) => !soCu.has(s.maSoDauBai)).length,
      soSoTuan: soTuanMoi,
    },
  };
}

/**
 * Điều chỉnh các tiết "Chưa ghi" khi ngày nghỉ hoặc TKB thay đổi (HĐ21, HĐ37):
 * hình thành lại phần "Chưa ghi" của học kỳ, giữ nguyên các tiết đã ghi hoặc đã xác nhận.
 */
export function dieuChinhTietChuaGhi(db: Database, maHocKy: string, seq: { n: number }) {
  const tuans = new Set(db.tuanHoc.filter((t) => t.maHocKy === maHocKy).map((t) => t.maTuanHoc));
  const daHinhThanh = db.soDauBaiTuan.some((s) => tuans.has(s.maTuanHoc));
  if (!daHinhThanh) return { db, daDieuChinh: false };
  return { db: hinhThanh(db, maHocKy, seq).db, daDieuChinh: true };
}
