/** Chỉ mục tra cứu nhanh trên dữ liệu và các kiểu hiển thị dùng chung cho trình duyệt và máy chủ. */
import type { Database } from "./db";
import type {
  ChiTietPPCT,
  ChiTietTKB,
  GiaoVien,
  HocKy,
  KetQua,
  Lop,
  MonHoc,
  NamHoc,
  Permission,
  PPCT,
  RoleCode,
  SoDauBai,
  SoDauBaiTuan,
  TaiKhoan,
  TietDay,
  TKB,
  TuanHoc,
  XepLoai,
} from "./types";

// ------------------------------------------------------------------ Kiểu hiển thị
/** Tiết dạy đã ghép thông tin từ TKB, PPCT, lớp, môn, giáo viên (để hiển thị). */
export interface TietView extends TietDay {
  thu: number;
  tiet: number;
  lop: Lop;
  mon: MonHoc;
  gv: GiaoVien | undefined;
  soThuTuTiet: number;
  noiDungBaiDay: string;
  tuan: TuanHoc;
  soTuan: SoDauBaiTuan;
  so: SoDauBai;
}

export interface NguoiDung {
  tk: TaiKhoan;
  gv: GiaoVien;
  role: RoleCode;
  hoTen: string;
}

export type LoiTiet = Partial<
  Record<"soVangCoPhep" | "soVangKhongPhep" | "nhanXet" | "diemTietDay" | "xepLoai", string>
>;
export type LoiTaiKhoan = Partial<
  Record<"tenDangNhap" | "hoTen" | "soDienThoai" | "matKhau" | "xacNhan", string>
>;

export interface DuLieuTiet {
  soVangCoPhep: number | null;
  soVangKhongPhep: number | null;
  nhanXet: string;
  diemTietDay: number | null;
  xepLoai: XepLoai | null;
}

export type Idx = ReturnType<typeof buildIndex>;

export function buildIndex(db: Database) {
  const by = <T, K extends keyof T>(arr: T[], key: K) =>
    new Map(arr.map((x) => [x[key] as unknown as string, x]));
  const tietBySoTuan = new Map<string, TietDay[]>();
  for (const t of db.tietDay) {
    const a = tietBySoTuan.get(t.maSoDauBaiTuan);
    if (a) a.push(t);
    else tietBySoTuan.set(t.maSoDauBaiTuan, [t]);
  }
  const soTuanBySo = new Map<string, SoDauBaiTuan[]>();
  for (const s of db.soDauBaiTuan) {
    const a = soTuanBySo.get(s.maSoDauBai);
    if (a) a.push(s);
    else soTuanBySo.set(s.maSoDauBai, [s]);
  }
  return {
    tk: by(db.taiKhoan, "maTaiKhoan"),
    gv: by(db.giaoVien, "maGiaoVien"),
    gvByTk: new Map(db.giaoVien.map((g) => [g.maTaiKhoan, g])),
    lop: by(db.lop, "maLop"),
    mon: by(db.monHoc, "maMonHoc"),
    khoi: by(db.khoi, "maKhoi"),
    nam: by(db.namHoc, "maNamHoc"),
    hk: by(db.hocKy, "maHocKy"),
    tuan: by(db.tuanHoc, "maTuanHoc"),
    ctTKB: by(db.chiTietTKB, "maChiTietTKB"),
    ctPPCT: by(db.chiTietPPCT, "maChiTietPPCT"),
    so: by(db.soDauBai, "maSoDauBai"),
    soByLop: new Map(db.soDauBai.map((s) => [s.maLop, s])),
    soTuan: by(db.soDauBaiTuan, "maSoDauBaiTuan"),
    tietBySoTuan,
    soTuanBySo,
  };
}

export function viewOf(t: TietDay, ix: Idx): TietView {
  const c = ix.ctTKB.get(t.maChiTietTKB)!;
  const p = ix.ctPPCT.get(t.maChiTietPPCT);
  const st = ix.soTuan.get(t.maSoDauBaiTuan)!;
  return {
    ...t,
    thu: c.thu,
    tiet: c.tiet,
    lop: ix.lop.get(c.maLop)!,
    mon: ix.mon.get(c.maMonHoc)!,
    gv: ix.gv.get(t.maGiaoVien),
    soThuTuTiet: p?.soThuTuTiet ?? 0,
    noiDungBaiDay: p?.noiDungBaiDay ?? "",
    tuan: ix.tuan.get(st.maTuanHoc)!,
    soTuan: st,
    so: ix.so.get(st.maSoDauBai)!,
  };
}

/**
 * Phạm vi chỉnh sửa của một sổ đang "Yêu cầu chỉnh sửa" hoặc "Đã mở khóa":
 * các sổ tuần chưa được GVCN xác nhận của những tuần đã bắt đầu.
 */
export function phamViCua(db: Database, maSo: string, homNay: string): string[] {
  const tuan = new Map(db.tuanHoc.map((t) => [t.maTuanHoc, t]));
  return db.soDauBaiTuan
    .filter(
      (s) =>
        s.maSoDauBai === maSo &&
        s.trangThai === "Chưa xác nhận" &&
        (tuan.get(s.maTuanHoc)?.ngayBatDau ?? "9999") <= homNay,
    )
    .map((s) => s.maSoDauBaiTuan);
}
