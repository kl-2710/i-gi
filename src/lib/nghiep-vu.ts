/**
 * Nghiệp vụ của hệ thống (thuần, không phụ thuộc React): dùng chung cho trình duyệt (cập nhật ngay)
 * và máy chủ (kiểm tra quyền, ghi cơ sở dữ liệu). Mỗi hành động đọc dữ liệu qua `ref.current`
 * và ghi qua `commit`, kèm nhật ký thao tác và thông báo.
 */
import { addDays, fmtDate, ketThucTiet, todayISO, trangThaiTheoNgay } from "./date";
import { MAT_KHAU_MAC_DINH, type Database } from "./db";
import {
  dieuChinhTietChuaGhi,
  hinhThanh,
  kiemTraDauVao,
  soSanhTietChuaGhi,
  thayPPCTDaDung,
  type KetQuaHinhThanh,
} from "./hinh-thanh";
import {
  hocKyCua,
  keHoachPPCT,
  kiemTraHocKy,
  kiemTraNamHoc,
  keHoachTuan,
  kiemTraLop,
  maHocKyMoi,
  soSanhLop,
  type HocKyDich,
  type HocKyNhap,
  type LopNhap,
} from "./khoi-tao-nam-hoc";
import { QUYEN } from "./permissions";
import {
  buildIndex,
  phamViCua,
  viewOf,
  type DuLieuTiet,
  type LoiTaiKhoan,
  type LoiTiet,
  type NguoiDung,
  type TietView,
} from "./chi-muc";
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

export const MK_HOP_LE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const SDT_HOP_LE = /^0\d{9}$/;

/** Số lớn nhất trong các mã dạng <tiền tố><số>. */
export function soLonNhat(ds: string[], tienTo: string) {
  let m = 0;
  for (const x of ds) {
    if (!x.startsWith(tienTo)) continue;
    const n = Number(x.slice(tienTo.length));
    if (Number.isInteger(n) && n > m) m = n;
  }
  return m;
}
/** Mã thứ i (bắt đầu từ 0) tiếp theo sau mã lớn nhất hiện có. */
export function maThu(ds: string[], tienTo: string, rong: number, i: number) {
  return `${tienTo}${String(soLonNhat(ds, tienTo) + 1 + i).padStart(rong, "0")}`;
}
export function maMoi(ds: string[], tienTo: string, rong: number) {
  return maThu(ds, tienTo, rong, 0);
}

export interface HanhDong {
  // Xác thực
  doiMatKhau: (moi: string, xacNhan: string, cu?: string) => KetQua;
  capNhatHoSo: (hoTen: string, soDienThoai: string) => KetQua;
  // Quản trị
  themTaiKhoan: (f: {
    tenDangNhap: string;
    hoTen: string;
    soDienThoai: string;
    matKhau: string;
    xacNhan: string;
    maPhanQuyen: RoleCode;
  }) => KetQua & { loi?: LoiTaiKhoan };
  capNhatTaiKhoan: (
    ma: string,
    f: { hoTen: string; soDienThoai: string; maPhanQuyen: RoleCode },
  ) => KetQua;
  doiTrangThaiTaiKhoan: (ma: string) => KetQua;
  datLaiMatKhau: (ma: string) => KetQua;
  capNhatQuyen: (maPQ: RoleCode, quyen: Permission[]) => KetQua;
  // Thiết lập
  luuNamHoc: (f: {
    maNamHoc?: string | undefined;
    tenNamHoc: string;
    ngayBatDau: string;
    ngayKetThuc: string;
  }) => KetQua;
  luuHocKy: (f: {
    maHocKy?: string | undefined;
    tenHocKy: string;
    ngayBatDau: string;
    ngayKetThuc: string;
    maNamHoc: string;
  }) => KetQua;
  luuTuanHoc: (
    maHocKy: string,
    ds: { soTuan: number; ngayBatDau: string; ngayKetThuc: string }[],
  ) => KetQua;
  /** Thêm một hoặc nhiều ngày nghỉ (cùng lý do) trong một lần lưu. */
  themNgayNghi: (f: { ngays: string[]; lyDo: string; maNamHoc: string }) => KetQua;
  /** Xóa một hoặc một chuỗi ngày nghỉ. */
  xoaNgayNghi: (ma: string[]) => KetQua;
  /** Sửa một đợt nghỉ: thay các ngày cũ (ma) bằng danh sách ngày mới, cùng lý do mới. */
  suaNgayNghi: (f: { ma: string[]; ngays: string[]; lyDo: string; maNamHoc: string }) => KetQua;
  /** Xóa lớp chưa có thời khóa biểu, sổ đầu bài. */
  xoaLop: (maLop: string) => KetQua;
  luuLop: (f: {
    maLop?: string | undefined;
    tenLop: string;
    maKhoi: string;
    maNamHoc: string;
    /** Trống = chưa phân công GVCN (bổ sung sau). */
    maGiaoVien: string | null;
  }) => KetQua;
  /**
   * Khởi tạo năm học mới từ năm nguồn (mục 8): tạo năm học (hoặc dùng năm đã tạo nhưng chưa có lớp),
   * học kỳ, tuần học, lớp (kết chuyển), GVCN, chép PPCT. Ghi tất cả trong một lần; không sửa năm nguồn.
   */
  khoiTaoNamHoc: (f: {
    /** Năm học đã tạo (chưa có lớp); bỏ trống để tạo năm học mới theo tên, ngày bên dưới. */
    maNamHoc?: string | undefined;
    tenNamHoc: string;
    ngayBatDau: string;
    ngayKetThuc: string;
    /** Học kỳ mới (chỉ dùng khi năm học chưa có học kỳ nào). */
    hocKy: HocKyNhap[];
    maNamNguon: string;
    lop: LopNhap[];
    chepPPCT: boolean;
  }) => KetQua & { maNamHoc?: string };
  luuMonHoc: (f: { maMonHoc: string; tenMonHoc: string; moi: boolean }) => KetQua;
  xoaMonHoc: (maMonHoc: string) => KetQua;
  nhapPPCT: (f: {
    maHocKy: string;
    maKhoi: string;
    maMonHoc: string;
    tepPPCT: string;
    dong: { soThuTuTiet: number; noiDungBaiDay: string }[];
  }) => KetQua;
  nhapTKB: (f: {
    maHocKy: string;
    ngayApDung: string;
    tepTKB: string;
    dong: { thu: number; tiet: number; maLop: string; maMonHoc: string; maGiaoVien: string }[];
  }) => KetQua;
  hinhThanhTietDay: (
    maHocKy: string,
  ) => KetQuaHinhThanh | (KetQua & { kiemTra: ReturnType<typeof kiemTraDauVao> });
  // Sổ đầu bài
  luuTietDay: (ma: string, d: DuLieuTiet) => KetQua;
  xacNhanTietDay: (ma: string, d: DuLieuTiet) => KetQua & { loi?: LoiTiet };
  deNghiChinhSua: (ma: string, lyDo: string) => KetQua;
  choPhepChinhSua: (ma: string, lyDo: string) => KetQua;
  khongChapNhan: (ma: string, lyDo: string) => KetQua;
  xacNhanTuan: (maSoTuan: string) => KetQua;
  tuChoiSo: (maSo: string, lyDo: string, tuan: string[], tiet: string[]) => KetQua;
  xacNhanSoNamHoc: (maSo: string) => KetQua;
  khoaSo: (maSo: string) => KetQua;
  moKhoaSo: (maSo: string, lyDo: string, tuan: string[], tiet: string[]) => KetQua;
  kiemTraCapNhatTiet: (t: TietView) => KetQua;
  // Báo cáo, thông báo
  ghiLichSuXuat: (f: {
    loaiBaoCao: string;
    phamViDuLieu: string;
    dinhDangTep: "Excel" | "PDF" | "Word";
    tenTep: string;
  }) => KetQua;
  danhDauDaDoc: (ma: string) => KetQua;
  docTatCa: () => KetQua;
}

export type TenHanhDong = keyof HanhDong;

export interface MoiTruong {
  layDb: () => Database;
  ghiDb: (d: Database) => void;
  /** Tài khoản đang thực hiện. */
  meId: string | null;
  now?: () => number;
}

export function nguoiDungCua(db: Database, meId: string | null): NguoiDung | null {
  if (!meId) return null;
  const tk = db.taiKhoan.find((t) => t.maTaiKhoan === meId);
  const gv = db.giaoVien.find((g) => g.maTaiKhoan === meId);
  if (!tk || !gv) return null;
  return { tk, gv, role: tk.maPhanQuyen, hoTen: gv.tenGiaoVien };
}

/** [1,2,3,7,8] → "tiết 1–3, 7–8". */
function khoangSo(ds: number[]) {
  const out: string[] = [];
  for (let i = 0; i < ds.length;) {
    let j = i;
    while (j + 1 < ds.length && ds[j + 1] === ds[j]! + 1) j++;
    out.push(i === j ? `${ds[i]}` : `${ds[i]}–${ds[j]}`);
    i = j + 1;
  }
  return `tiết ${out.join(", ")}`;
}

const tenGV = (d: Database, ma: string | null | undefined) =>
  (ma && d.giaoVien.find((g) => g.maGiaoVien === ma)?.tenGiaoVien) || "chưa phân công";

/**
 * Đồng bộ phân quyền GVBM ↔ GVCN cho các giáo viên liên quan: giáo viên đang chủ nhiệm một lớp ở năm học
 * hiện tại (maNamHocHienTai, tính theo ngày) dùng "GVCN kiêm GVBM", còn lại dùng "GVBM".
 */
function dongBoVaiTro(
  d: Database,
  lop: Lop[],
  maNamHocHienTai: string,
  lienQuan: (string | null)[],
) {
  const chuNhiem = new Set(
    lop.filter((l) => l.maNamHoc === maNamHocHienTai && l.maGiaoVien).map((l) => l.maGiaoVien),
  );
  const xet = new Set(lienQuan.filter(Boolean));
  return d.taiKhoan.map((t) => {
    if (t.maPhanQuyen !== "GVBM" && t.maPhanQuyen !== "GVCN") return t;
    const gv = d.giaoVien.find((g) => g.maTaiKhoan === t.maTaiKhoan);
    if (!gv || !xet.has(gv.maGiaoVien)) return t;
    const moi = chuNhiem.has(gv.maGiaoVien) ? ("GVCN" as const) : ("GVBM" as const);
    return moi === t.maPhanQuyen ? t : { ...t, maPhanQuyen: moi };
  });
}

export function taoNghiepVu(env: MoiTruong): HanhDong {
  const ref = {
    get current() {
      return env.layDb();
    },
    set current(v: Database) {
      env.ghiDb(v);
    },
  };
  const ghi = (d: Database) => env.ghiDb(d);
  const now = env.now ?? (() => Date.now());
  const meId = env.meId;
  const me = nguoiDungCua(env.layDb(), meId);
  const role: RoleCode | null = me?.role ?? null;
  const quyen = new Set(env.layDb().phanQuyen.find((p) => p.maPhanQuyen === role)?.quyen ?? []);
  const can = (p: Permission) => quyen.has(p);

  // -------------------------------------------------------------- tiện ích ghi dữ liệu
  const commit = (
    next: Database,
    log?: { hanhDong: string; doiTuong: string; maDoiTuong: string; noiDung: string },
    tb?: { maTaiKhoan: string; tieuDe: string; noiDung: string; lienKet?: string | null }[],
  ) => {
    const actor = meId ?? "TK001";
    const t = new Date(now()).toISOString();
    const cat = (x: string, n: number) => (x.length > n ? `${x.slice(0, n - 1)}…` : x);
    if (log) {
      log = {
        hanhDong: cat(log.hanhDong, 100),
        doiTuong: cat(log.doiTuong, 50),
        maDoiTuong: cat(log.maDoiTuong, 20),
        noiDung: cat(log.noiDung, 500),
      };
      next = {
        ...next,
        nhatKy: [
          {
            maNhatKy: maMoi(
              next.nhatKy.map((x) => x.maNhatKy),
              "NK",
              6,
            ),
            thoiDiem: t,
            maTaiKhoan: actor,
            ...log,
          },
          ...next.nhatKy,
        ],
      };
    }
    if (tb?.length) {
      const seen = new Set<string>();
      const list = tb.filter(
        (x) => x.maTaiKhoan !== actor && !seen.has(x.maTaiKhoan) && seen.add(x.maTaiKhoan),
      );
      next = {
        ...next,
        thongBao: [
          ...list.map((x, i) => ({
            maThongBao: maThu(
              next.thongBao.map((x) => x.maThongBao),
              "TB",
              6,
              i,
            ),
            thoiDiemGui: t,
            daDoc: false,
            ...x,
            tieuDe: cat(x.tieuDe, 200),
            noiDung: cat(x.noiDung, 500),
          })),
          ...next.thongBao,
        ],
      };
    }
    ghi(next);
  };

  const tkCuaGV = (maGV: string | null) =>
    maGV ? ref.current.giaoVien.find((g) => g.maGiaoVien === maGV)?.maTaiKhoan : undefined;
  const ixNow = () => buildIndex(ref.current);

  // -------------------------------------------------------------- Xác thực
  const doiMatKhau = (moi: string, xacNhan: string, cu?: string) => {
    const tk = ref.current.taiKhoan.find((t) => t.maTaiKhoan === meId);
    if (!tk) return { ok: false, message: "Chưa đăng nhập." };
    if (cu !== undefined && cu !== tk.matKhau)
      return { ok: false, message: "Mật khẩu hiện tại không đúng." };
    if (moi === MAT_KHAU_MAC_DINH || moi === tk.matKhau)
      return {
        ok: false,
        message: "Mật khẩu mới phải khác mật khẩu mặc định và mật khẩu hiện tại.",
      };
    if (!MK_HOP_LE.test(moi))
      return { ok: false, message: "Mật khẩu tối thiểu 8 ký tự, gồm cả chữ và số." };
    if (moi !== xacNhan) return { ok: false, message: "Xác nhận mật khẩu không trùng khớp." };
    commit(
      {
        ...ref.current,
        taiKhoan: ref.current.taiKhoan.map((t) =>
          t.maTaiKhoan === tk.maTaiKhoan ? { ...t, matKhau: moi, yeuCauDoiMatKhau: false } : t,
        ),
      },
      {
        hanhDong: tk.yeuCauDoiMatKhau ? "Đổi mật khẩu lần đầu" : "Đổi mật khẩu",
        doiTuong: "TAI_KHOAN",
        maDoiTuong: tk.maTaiKhoan,
        noiDung: tk.tenDangNhap,
      },
    );
    return { ok: true, message: "Đã đổi mật khẩu." };
  };

  const capNhatHoSo = (hoTen: string, sdt: string) => {
    if (!meId) return { ok: false, message: "Chưa đăng nhập." };
    if (!hoTen.trim()) return { ok: false, message: "Họ tên không được để trống." };
    if (!SDT_HOP_LE.test(sdt))
      return { ok: false, message: "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0." };
    if (ref.current.taiKhoan.some((t) => t.soDienThoai === sdt && t.maTaiKhoan !== meId))
      return { ok: false, message: "Số điện thoại đã được dùng cho tài khoản khác." };
    const d = ref.current;
    commit(
      {
        ...d,
        taiKhoan: d.taiKhoan.map((t) => (t.maTaiKhoan === meId ? { ...t, soDienThoai: sdt } : t)),
        giaoVien: d.giaoVien.map((g) =>
          g.maTaiKhoan === meId ? { ...g, tenGiaoVien: hoTen.trim() } : g,
        ),
      },
      {
        hanhDong: "Cập nhật thông tin cá nhân",
        doiTuong: "TAI_KHOAN",
        maDoiTuong: meId,
        noiDung: hoTen.trim(),
      },
    );
    return { ok: true, message: "Đã cập nhật thông tin cá nhân." };
  };

  // -------------------------------------------------------------- Quản trị tài khoản (2.1.1)
  const themTaiKhoan: HanhDong["themTaiKhoan"] = (f) => {
    const d = ref.current;
    const loi: LoiTaiKhoan = {};
    const un = f.tenDangNhap.trim().toLowerCase();
    if (!un) loi.tenDangNhap = "Bắt buộc nhập.";
    else if (!/^[a-z0-9._]{3,50}$/.test(un))
      loi.tenDangNhap = "3–50 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới.";
    else if (d.taiKhoan.some((t) => t.tenDangNhap === un))
      loi.tenDangNhap = "Tên đăng nhập đã tồn tại.";
    if (!f.hoTen.trim()) loi.hoTen = "Bắt buộc nhập.";
    if (!SDT_HOP_LE.test(f.soDienThoai)) loi.soDienThoai = "Gồm 10 chữ số, bắt đầu bằng 0.";
    else if (d.taiKhoan.some((t) => t.soDienThoai === f.soDienThoai))
      loi.soDienThoai = "Số điện thoại đã tồn tại.";
    if (!f.matKhau) loi.matKhau = "Bắt buộc nhập.";
    if (f.matKhau !== f.xacNhan) loi.xacNhan = "Không trùng khớp với mật khẩu.";
    if (Object.keys(loi).length) return { ok: false, message: "Thông tin chưa hợp lệ.", loi };
    const n = d.taiKhoan.length + 1;
    let maTK = `TK${String(n).padStart(3, "0")}`;
    while (d.taiKhoan.some((t) => t.maTaiKhoan === maTK))
      maTK = `TK${String(Number(maTK.slice(2)) + 1).padStart(3, "0")}`;
    const maGV = `GV${maTK.slice(2)}`;
    commit(
      {
        ...d,
        taiKhoan: [
          ...d.taiKhoan,
          {
            maTaiKhoan: maTK,
            tenDangNhap: un,
            matKhau: f.matKhau,
            soDienThoai: f.soDienThoai,
            trangThai: "Hoạt động",
            yeuCauDoiMatKhau: true,
            maPhanQuyen: f.maPhanQuyen,
          },
        ],
        giaoVien: [
          ...d.giaoVien,
          { maGiaoVien: maGV, tenGiaoVien: f.hoTen.trim(), maTaiKhoan: maTK },
        ],
      },
      {
        hanhDong: "Tạo tài khoản",
        doiTuong: "TAI_KHOAN",
        maDoiTuong: maTK,
        noiDung: `${un} – ${f.hoTen.trim()}`,
      },
    );
    return { ok: true, message: `Đã tạo tài khoản ${un}.` };
  };

  const capNhatTaiKhoan: HanhDong["capNhatTaiKhoan"] = (ma, f) => {
    const d = ref.current;
    if (!f.hoTen.trim()) return { ok: false, message: "Họ tên không được để trống." };
    if (!SDT_HOP_LE.test(f.soDienThoai))
      return { ok: false, message: "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0." };
    if (d.taiKhoan.some((t) => t.soDienThoai === f.soDienThoai && t.maTaiKhoan !== ma))
      return { ok: false, message: "Số điện thoại đã tồn tại." };
    commit(
      {
        ...d,
        taiKhoan: d.taiKhoan.map((t) =>
          t.maTaiKhoan === ma
            ? { ...t, soDienThoai: f.soDienThoai, maPhanQuyen: f.maPhanQuyen }
            : t,
        ),
        giaoVien: d.giaoVien.map((g) =>
          g.maTaiKhoan === ma ? { ...g, tenGiaoVien: f.hoTen.trim() } : g,
        ),
      },
      {
        hanhDong: "Cập nhật tài khoản",
        doiTuong: "TAI_KHOAN",
        maDoiTuong: ma,
        noiDung: f.hoTen.trim(),
      },
    );
    return { ok: true, message: "Đã cập nhật tài khoản." };
  };

  const doiTrangThaiTaiKhoan = (ma: string) => {
    const d = ref.current;
    const tk = d.taiKhoan.find((t) => t.maTaiKhoan === ma);
    if (!tk) return { ok: false, message: "Không tìm thấy tài khoản." };
    if (ma === meId)
      return { ok: false, message: "Không thể ngừng hoạt động tài khoản đang đăng nhập." };
    const moi = tk.trangThai === "Hoạt động" ? "Ngừng hoạt động" : "Hoạt động";
    commit(
      {
        ...d,
        taiKhoan: d.taiKhoan.map((t) => (t.maTaiKhoan === ma ? { ...t, trangThai: moi } : t)),
      },
      {
        hanhDong: "Đổi trạng thái tài khoản",
        doiTuong: "TAI_KHOAN",
        maDoiTuong: ma,
        noiDung: `${tk.tenDangNhap}: ${moi}`,
      },
    );
    return { ok: true, message: `Tài khoản ${tk.tenDangNhap} chuyển sang "${moi}".` };
  };

  const datLaiMatKhau = (ma: string) => {
    const d = ref.current;
    const tk = d.taiKhoan.find((t) => t.maTaiKhoan === ma);
    if (!tk) return { ok: false, message: "Không tìm thấy tài khoản." };
    commit(
      {
        ...d,
        taiKhoan: d.taiKhoan.map((t) =>
          t.maTaiKhoan === ma ? { ...t, matKhau: MAT_KHAU_MAC_DINH, yeuCauDoiMatKhau: true } : t,
        ),
      },
      {
        hanhDong: "Đặt lại mật khẩu",
        doiTuong: "TAI_KHOAN",
        maDoiTuong: ma,
        noiDung: tk.tenDangNhap,
      },
    );
    return {
      ok: true,
      message: `Đã đặt lại mật khẩu mặc định cho ${tk.tenDangNhap}. Người dùng phải đổi mật khẩu ở lần đăng nhập tiếp theo.`,
    };
  };

  const capNhatQuyen = (maPQ: RoleCode, ds: Permission[]) => {
    const d = ref.current;
    const hopLe = new Set(QUYEN.map((x) => x.maQuyen));
    const q = [...new Set(ds)].filter((x) => hopLe.has(x));
    if (!d.phanQuyen.some((p) => p.maPhanQuyen === maPQ))
      return { ok: false, message: "Không tìm thấy phân quyền." };
    if (maPQ === "QTV" && !(q.includes("phanquyen.quanly") && q.includes("taikhoan.quanly")))
      return {
        ok: false,
        message: "Không thể bỏ quyền quản lý tài khoản, phân quyền của Quản trị viên.",
      };
    commit(
      {
        ...d,
        phanQuyen: d.phanQuyen.map((p) => (p.maPhanQuyen === maPQ ? { ...p, quyen: q } : p)),
      },
      {
        hanhDong: "Cập nhật quyền của phân quyền",
        doiTuong: "PQ_QUYEN",
        maDoiTuong: maPQ,
        noiDung: `${q.length} quyền`,
      },
    );
    return { ok: true, message: "Đã lưu quyền của phân quyền." };
  };

  // -------------------------------------------------------------- Năm học, học kỳ (2.1.2 HĐ1–HĐ8)
  const luuNamHoc: HanhDong["luuNamHoc"] = (f) => {
    const d = ref.current;
    const loiNam = kiemTraNamHoc(d, f);
    if (loiNam) return { ok: false, message: loiNam };
    const today = todayISO();
    const tt =
      today < f.ngayBatDau
        ? "Chưa bắt đầu"
        : today > f.ngayKetThuc
          ? "Đã kết thúc"
          : "Đang diễn ra";
    const ma = f.maNamHoc ?? `NH${f.tenNamHoc.slice(2, 4)}${f.tenNamHoc.slice(7, 9)}`;
    const row: NamHoc = {
      maNamHoc: ma,
      tenNamHoc: f.tenNamHoc,
      ngayBatDau: f.ngayBatDau,
      ngayKetThuc: f.ngayKetThuc,
      trangThai: tt,
    };
    commit(
      {
        ...d,
        namHoc: f.maNamHoc
          ? d.namHoc.map((n) => (n.maNamHoc === ma ? row : n))
          : [...d.namHoc, row],
      },
      {
        hanhDong: f.maNamHoc ? "Cập nhật năm học" : "Thêm năm học",
        doiTuong: "NAM_HOC",
        maDoiTuong: ma,
        noiDung: `${f.tenNamHoc} (${fmtDate(f.ngayBatDau)} – ${fmtDate(f.ngayKetThuc)})`,
      },
    );
    return { ok: true, message: `Đã lưu năm học ${f.tenNamHoc}.` };
  };

  const luuHocKy: HanhDong["luuHocKy"] = (f) => {
    const d = ref.current;
    const nh = d.namHoc.find((n) => n.maNamHoc === f.maNamHoc);
    if (!nh) return { ok: false, message: "Chưa chọn năm học." };
    if (!f.tenHocKy.trim()) return { ok: false, message: "Tên học kỳ không được để trống." };
    if (!f.ngayBatDau || !f.ngayKetThuc || f.ngayKetThuc <= f.ngayBatDau)
      return { ok: false, message: "Ngày kết thúc phải sau ngày bắt đầu." };
    if (f.ngayBatDau < nh.ngayBatDau || f.ngayKetThuc > nh.ngayKetThuc)
      return { ok: false, message: "Học kỳ phải nằm trong thời gian của năm học." };
    if (
      d.hocKy.some(
        (h) =>
          h.maNamHoc === f.maNamHoc &&
          h.maHocKy !== f.maHocKy &&
          !(f.ngayKetThuc < h.ngayBatDau || f.ngayBatDau > h.ngayKetThuc),
      )
    )
      return { ok: false, message: "Thời gian trùng với học kỳ khác của năm học." };
    const today = todayISO();
    const tt =
      today < f.ngayBatDau
        ? "Chưa bắt đầu"
        : today > f.ngayKetThuc
          ? "Đã kết thúc"
          : "Đang diễn ra";
    const ma =
      f.maHocKy ??
      `HK${d.hocKy.filter((h) => h.maNamHoc === f.maNamHoc).length + 1}-${f.maNamHoc.slice(2)}`;
    const row: HocKy = {
      maHocKy: ma,
      tenHocKy: f.tenHocKy.trim(),
      ngayBatDau: f.ngayBatDau,
      ngayKetThuc: f.ngayKetThuc,
      trangThai: tt,
      maNamHoc: f.maNamHoc,
    };
    commit(
      {
        ...d,
        hocKy: f.maHocKy ? d.hocKy.map((h) => (h.maHocKy === ma ? row : h)) : [...d.hocKy, row],
      },
      {
        hanhDong: f.maHocKy ? "Cập nhật học kỳ" : "Thêm học kỳ",
        doiTuong: "HOC_KY",
        maDoiTuong: ma,
        noiDung: `${row.tenHocKy} năm học ${nh.tenNamHoc}`,
      },
    );
    return { ok: true, message: `Đã lưu ${row.tenHocKy}.` };
  };

  // -------------------------------------------------------------- Tuần học (HĐ9–HĐ15)
  const luuTuanHoc: HanhDong["luuTuanHoc"] = (maHK, ds) => {
    const d = ref.current;
    const hk = d.hocKy.find((h) => h.maHocKy === maHK);
    if (!hk) return { ok: false, message: "Chưa chọn học kỳ." };
    if (ds.length === 0) return { ok: false, message: "Danh sách tuần học đang trống." };
    const sorted = [...ds].sort((a, b) => a.ngayBatDau.localeCompare(b.ngayBatDau));
    for (const [i, t] of sorted.entries()) {
      if (!t.ngayBatDau || !t.ngayKetThuc || t.ngayKetThuc < t.ngayBatDau)
        return { ok: false, message: `Tuần ${t.soTuan}: ngày kết thúc phải sau ngày bắt đầu.` };
      if (t.ngayBatDau < hk.ngayBatDau || t.ngayKetThuc > hk.ngayKetThuc)
        return { ok: false, message: `Tuần ${t.soTuan} nằm ngoài thời gian học kỳ.` };
      if (t.soTuan < 1 || t.soTuan > 52) return { ok: false, message: "Số tuần phải từ 1 đến 52." };
      const sau = sorted[i + 1];
      if (sau && sau.ngayBatDau <= t.ngayKetThuc)
        return { ok: false, message: `Tuần ${t.soTuan} và tuần ${sau.soTuan} bị chồng lấn.` };
    }
    if (new Set(ds.map((t) => t.soTuan)).size !== ds.length)
      return { ok: false, message: "Số tuần bị trùng." };
    const daHinhThanh = d.soDauBaiTuan.some(
      (s) => d.tuanHoc.find((t) => t.maTuanHoc === s.maTuanHoc)?.maHocKy === maHK,
    );
    if (daHinhThanh)
      return {
        ok: false,
        message: "Học kỳ đã hình thành tiết dạy, không thể thay đổi danh sách tuần.",
      };
    const tuan: TuanHoc[] = sorted.map((t) => ({
      ...t,
      maTuanHoc: `T${hk.maNamHoc.slice(2)}-${String(t.soTuan).padStart(2, "0")}`,
      maHocKy: maHK,
    }));
    commit(
      { ...d, tuanHoc: [...d.tuanHoc.filter((t) => t.maHocKy !== maHK), ...tuan] },
      {
        hanhDong: "Thiết lập tuần học",
        doiTuong: "HOC_KY",
        maDoiTuong: maHK,
        noiDung: `Lưu ${tuan.length} tuần học`,
      },
    );
    return { ok: true, message: `Đã lưu ${tuan.length} tuần học.` };
  };

  // -------------------------------------------------------------- Ngày nghỉ (HĐ16–HĐ21)
  const capNhatSauThayDoi = (next: Database, maNH: string) => {
    let out = next;
    let dieuChinh = false;
    for (const hk of next.hocKy.filter((h) => h.maNamHoc === maNH)) {
      const r = dieuChinhTietChuaGhi(out, hk.maHocKy, { n: 0 });
      out = r.db;
      dieuChinh ||= r.daDieuChinh;
    }
    return { db: out, dieuChinh };
  };

  const themNgayNghi: HanhDong["themNgayNghi"] = (f) => {
    const d = ref.current;
    const nh = d.namHoc.find((n) => n.maNamHoc === f.maNamHoc);
    if (!nh) return { ok: false, message: "Chưa chọn năm học." };
    const ngays = [...new Set(f.ngays.filter(Boolean))].sort();
    if (!ngays.length) return { ok: false, message: "Chưa chọn ngày nghỉ." };
    const lyDo = f.lyDo.trim();
    if (!lyDo) return { ok: false, message: "Chưa nhập lý do nghỉ." };
    if (ngays.some((x) => x < nh.ngayBatDau || x > nh.ngayKetThuc))
      return { ok: false, message: "Ngày nghỉ phải nằm trong năm học." };
    const trung = ngays.filter((x) => d.ngayNghi.some((n) => n.ngayNghi === x));
    if (trung.length)
      return {
        ok: false,
        message: `Đã có trong danh sách: ${trung.map((x) => fmtDate(x)).join(", ")}.`,
      };
    const dsMa = d.ngayNghi.map((x) => x.maNgayNghi);
    const moi = ngays.map((x, i) => ({
      maNgayNghi: maThu(dsMa, "NN", 4, i),
      ngayNghi: x,
      lyDo,
      maNamHoc: f.maNamHoc,
    }));
    const { db: next, dieuChinh } = capNhatSauThayDoi(
      { ...d, ngayNghi: [...d.ngayNghi, ...moi] },
      f.maNamHoc,
    );
    const khoang =
      ngays.length === 1
        ? fmtDate(ngays[0])
        : `${fmtDate(ngays[0])} – ${fmtDate(ngays.at(-1))} (${ngays.length} ngày)`;
    commit(next, {
      hanhDong: "Thêm ngày nghỉ",
      doiTuong: "NGAY_NGHI",
      maDoiTuong:
        moi.length === 1 ? moi[0]!.maNgayNghi : `${moi[0]!.maNgayNghi}…${moi.at(-1)!.maNgayNghi}`,
      noiDung: `${khoang} – ${lyDo}`,
    });
    const dau = ngays.length === 1 ? "Đã thêm ngày nghỉ" : `Đã thêm ${ngays.length} ngày nghỉ`;
    return {
      ok: true,
      message: dieuChinh ? `${dau} và điều chỉnh các tiết "Chưa ghi" bị ảnh hưởng.` : `${dau}.`,
    };
  };

  const xoaNgayNghi: HanhDong["xoaNgayNghi"] = (mas) => {
    const d = ref.current;
    const ds = d.ngayNghi
      .filter((x) => mas.includes(x.maNgayNghi))
      .sort((x, y) => x.ngayNghi.localeCompare(y.ngayNghi));
    if (!ds.length) return { ok: false, message: "Không tìm thấy ngày nghỉ." };
    const { db: next } = capNhatSauThayDoi(
      { ...d, ngayNghi: d.ngayNghi.filter((x) => !mas.includes(x.maNgayNghi)) },
      ds[0]!.maNamHoc,
    );
    const khoang =
      ds.length === 1
        ? fmtDate(ds[0]!.ngayNghi)
        : `${fmtDate(ds[0]!.ngayNghi)} – ${fmtDate(ds.at(-1)!.ngayNghi)} (${ds.length} ngày)`;
    commit(next, {
      hanhDong: "Xóa ngày nghỉ",
      doiTuong: "NGAY_NGHI",
      maDoiTuong:
        ds.length === 1 ? ds[0]!.maNgayNghi : `${ds[0]!.maNgayNghi}…${ds.at(-1)!.maNgayNghi}`,
      noiDung: `${khoang} – ${ds[0]!.lyDo}`,
    });
    return {
      ok: true,
      message: ds.length === 1 ? "Đã xóa ngày nghỉ." : `Đã xóa ${ds.length} ngày nghỉ.`,
    };
  };

  const suaNgayNghi: HanhDong["suaNgayNghi"] = (f) => {
    const d = ref.current;
    const nh = d.namHoc.find((n) => n.maNamHoc === f.maNamHoc);
    if (!nh) return { ok: false, message: "Chưa chọn năm học." };
    const cu = d.ngayNghi
      .filter((x) => f.ma.includes(x.maNgayNghi))
      .sort((x, y) => x.ngayNghi.localeCompare(y.ngayNghi));
    if (!cu.length || cu.length !== new Set(f.ma).size)
      return { ok: false, message: "Không tìm thấy ngày nghỉ cần sửa." };
    const ngays = [...new Set(f.ngays.filter(Boolean))].sort();
    if (!ngays.length) return { ok: false, message: "Chưa chọn ngày nghỉ." };
    const lyDo = f.lyDo.trim();
    if (!lyDo) return { ok: false, message: "Chưa nhập lý do nghỉ." };
    if (ngays.some((x) => x < nh.ngayBatDau || x > nh.ngayKetThuc))
      return { ok: false, message: "Ngày nghỉ phải nằm trong năm học." };
    const conLai = d.ngayNghi.filter((x) => !f.ma.includes(x.maNgayNghi));
    const trung = ngays.filter((x) => conLai.some((n) => n.ngayNghi === x));
    if (trung.length)
      return {
        ok: false,
        message: `Đã có trong danh sách: ${trung.map((x) => fmtDate(x)).join(", ")}.`,
      };
    if (
      cu.length === ngays.length &&
      cu.every((x, i) => x.ngayNghi === ngays[i]) &&
      cu[0]!.lyDo === lyDo
    )
      return { ok: true, message: "Không có thay đổi." };
    // Giữ mã của các ngày cũ theo thứ tự, ngày thêm ra lấy mã mới.
    const dsMa = d.ngayNghi.map((x) => x.maNgayNghi);
    let them = 0;
    const moi = ngays.map((x, i) => ({
      maNgayNghi: cu[i]?.maNgayNghi ?? maThu(dsMa, "NN", 4, them++),
      ngayNghi: x,
      lyDo,
      maNamHoc: f.maNamHoc,
    }));
    const { db: next, dieuChinh } = capNhatSauThayDoi(
      { ...d, ngayNghi: [...conLai, ...moi] },
      f.maNamHoc,
    );
    const khoang = (ds: string[]) =>
      ds.length === 1
        ? fmtDate(ds[0])
        : `${fmtDate(ds[0])} – ${fmtDate(ds.at(-1))} (${ds.length} ngày)`;
    commit(next, {
      hanhDong: "Sửa ngày nghỉ",
      doiTuong: "NGAY_NGHI",
      maDoiTuong:
        moi.length === 1 ? moi[0]!.maNgayNghi : `${moi[0]!.maNgayNghi}…${moi.at(-1)!.maNgayNghi}`,
      noiDung: `${khoang(cu.map((x) => x.ngayNghi))} – ${cu[0]!.lyDo} → ${khoang(ngays)} – ${lyDo}`,
    });
    return {
      ok: true,
      message: dieuChinh
        ? 'Đã sửa ngày nghỉ và điều chỉnh các tiết "Chưa ghi" bị ảnh hưởng.'
        : "Đã sửa ngày nghỉ.",
    };
  };

  // -------------------------------------------------------------- Danh mục
  const xoaLop: HanhDong["xoaLop"] = (maLop) => {
    const d = ref.current;
    const l = d.lop.find((x) => x.maLop === maLop);
    if (!l) return { ok: false, message: "Không tìm thấy lớp." };
    const nh = d.namHoc.find((n) => n.maNamHoc === l.maNamHoc);
    if (nh && nh.ngayKetThuc < todayISO())
      return { ok: false, message: `Năm học ${nh.tenNamHoc} đã kết thúc, không xóa lớp được.` };
    if (d.soDauBai.some((s) => s.maLop === maLop))
      return {
        ok: false,
        message: `Không xóa được: lớp ${l.tenLop} đã có sổ đầu bài (đã hình thành tiết dạy).`,
      };
    const soTKB = d.chiTietTKB.filter((c) => c.maLop === maLop).length;
    if (soTKB)
      return {
        ok: false,
        message: `Không xóa được: lớp ${l.tenLop} có ${soTKB} tiết trong thời khóa biểu. Nhập lại TKB không có lớp này trước.`,
      };
    const lop = d.lop
      .filter((x) => x.maLop !== maLop)
      .map((x) => (x.maLopTruoc === maLop ? { ...x, maLopTruoc: null } : x));
    const homNay = todayISO();
    const nhHT =
      d.namHoc.find((n) => n.ngayBatDau <= homNay && homNay <= n.ngayKetThuc)?.maNamHoc ??
      l.maNamHoc;
    commit(
      { ...d, lop, taiKhoan: dongBoVaiTro(d, lop, nhHT, [l.maGiaoVien]) },
      {
        hanhDong: "Xóa lớp",
        doiTuong: "LOP",
        maDoiTuong: maLop,
        noiDung: `${l.tenLop} năm học ${nh?.tenNamHoc ?? ""} – GVCN ${tenGV(d, l.maGiaoVien)}`,
      },
    );
    return { ok: true, message: `Đã xóa lớp ${l.tenLop}.` };
  };

  const luuLop: HanhDong["luuLop"] = (f) => {
    const d = ref.current;
    const ten = f.tenLop.trim().toUpperCase();
    if (!/^[6-9][A-Z]\d{1,2}$/.test(ten))
      return { ok: false, message: "Tên lớp theo dạng 6A1, 7A2…" };
    if (ten[0] !== f.maKhoi.slice(1))
      return { ok: false, message: "Tên lớp không khớp với khối đã chọn." };
    if (d.lop.some((l) => l.tenLop === ten && l.maNamHoc === f.maNamHoc && l.maLop !== f.maLop))
      return { ok: false, message: "Lớp đã tồn tại trong năm học." };
    const maGV = f.maGiaoVien || null;
    const trung =
      maGV &&
      d.lop.find((l) => l.maGiaoVien === maGV && l.maNamHoc === f.maNamHoc && l.maLop !== f.maLop);
    if (trung)
      return {
        ok: false,
        message: `Giáo viên đã chủ nhiệm lớp ${trung.tenLop} trong năm học này.`,
      };
    const nhLop = d.namHoc.find((n) => n.maNamHoc === f.maNamHoc);
    if (nhLop && nhLop.ngayKetThuc < todayISO())
      return { ok: false, message: `Năm học ${nhLop.tenNamHoc} đã kết thúc, không sửa lớp được.` };
    const ma = f.maLop ?? `${ten}-${f.maNamHoc.slice(2)}`;
    const cu = f.maLop ? d.lop.find((l) => l.maLop === f.maLop) : undefined;
    const row: Lop = {
      ...cu,
      maLop: ma,
      tenLop: ten,
      maKhoi: f.maKhoi,
      maNamHoc: f.maNamHoc,
      maGiaoVien: maGV,
    };
    let lop = f.maLop ? d.lop.map((l) => (l.maLop === ma ? row : l)) : [...d.lop, row];
    // Đồng bộ phân quyền: chỉ xét GVCN cũ và GVCN mới của lớp này. Giáo viên đang chủ nhiệm một lớp ở
    // năm học hiện tại (tính theo ngày, không theo trạng thái đã lưu) dùng phân quyền GVCN kiêm GVBM.
    const homNay = todayISO();
    const nhHT =
      d.namHoc.find((n) => n.ngayBatDau <= homNay && homNay <= n.ngayKetThuc)?.maNamHoc ??
      f.maNamHoc;
    const taiKhoan = dongBoVaiTro(d, lop, nhHT, [maGV, cu?.maGiaoVien ?? null]);
    lop = lop.sort(
      (a, b) => a.maNamHoc.localeCompare(b.maNamHoc) || a.tenLop.localeCompare(b.tenLop),
    );
    commit(
      { ...d, lop, taiKhoan },
      {
        hanhDong: f.maLop ? "Cập nhật lớp" : "Thêm lớp",
        doiTuong: "LOP",
        maDoiTuong: ma,
        noiDung:
          cu && cu.maGiaoVien !== maGV
            ? `${ten} – đổi GVCN: ${tenGV(d, cu.maGiaoVien)} → ${tenGV(d, maGV)}`
            : `${ten} – GVCN ${tenGV(d, maGV)}`,
      },
    );
    return { ok: true, message: `Đã lưu lớp ${ten}.` };
  };

  // -------------------------------------------------------------- Khởi tạo năm học mới (mục 8)
  const khoiTaoNamHoc: HanhDong["khoiTaoNamHoc"] = (f) => {
    const d = ref.current;
    const nguon = d.namHoc.find((n) => n.maNamHoc === f.maNamNguon);
    if (!nguon) return { ok: false, message: "Chưa chọn năm học nguồn." };

    // 1. Năm học đích: năm đã tạo (chưa có lớp) hoặc năm mới
    let nam: NamHoc;
    const moi = !f.maNamHoc;
    if (f.maNamHoc) {
      const x = d.namHoc.find((n) => n.maNamHoc === f.maNamHoc);
      if (!x) return { ok: false, message: "Không tìm thấy năm học." };
      nam = x;
    } else {
      const loiNam = kiemTraNamHoc(d, f);
      if (loiNam) return { ok: false, message: loiNam };
      const ma = `NH${f.tenNamHoc.slice(2, 4)}${f.tenNamHoc.slice(7, 9)}`;
      if (d.namHoc.some((n) => n.maNamHoc === ma))
        return { ok: false, message: `Mã năm học ${ma} đã tồn tại.` };
      nam = {
        maNamHoc: ma,
        tenNamHoc: f.tenNamHoc,
        ngayBatDau: f.ngayBatDau,
        ngayKetThuc: f.ngayKetThuc,
        trangThai: trangThaiTheoNgay(f.ngayBatDau, f.ngayKetThuc),
      };
    }
    if (nam.maNamHoc === nguon.maNamHoc || nam.ngayBatDau <= nguon.ngayBatDau)
      return { ok: false, message: "Năm học nguồn phải là năm học trước năm học mới." };
    if (d.lop.some((l) => l.maNamHoc === nam.maNamHoc))
      return {
        ok: false,
        message: `Năm học ${nam.tenNamHoc} đã có lớp. Thêm, sửa lớp ở màn hình Khối – Lớp.`,
      };

    // 2. Học kỳ: giữ học kỳ đã có; năm chưa có học kỳ thì tạo theo danh sách nhập
    const hkCoSan = hocKyCua(d, nam.maNamHoc);
    let hkMoi: HocKy[] = [];
    if (!hkCoSan.length) {
      const loiHK = kiemTraHocKy(nam, f.hocKy);
      if (loiHK) return { ok: false, message: loiHK };
      hkMoi = [...f.hocKy]
        .sort((x, y) => x.ngayBatDau.localeCompare(y.ngayBatDau))
        .map((h, i) => ({
          maHocKy: maHocKyMoi(nam.maNamHoc, i),
          tenHocKy: h.tenHocKy.trim(),
          ngayBatDau: h.ngayBatDau,
          ngayKetThuc: h.ngayKetThuc,
          trangThai: trangThaiTheoNgay(h.ngayBatDau, h.ngayKetThuc),
          maNamHoc: nam.maNamHoc,
        }));
      if (hkMoi.some((h) => d.hocKy.some((x) => x.maHocKy === h.maHocKy)))
        return { ok: false, message: "Mã học kỳ bị trùng với dữ liệu hiện có." };
    }
    const hkDich: HocKyDich[] = hkCoSan.length ? hkCoSan : hkMoi;

    // 3. Lớp
    if (!f.lop.length) return { ok: false, message: "Năm học mới chưa có lớp nào." };
    const dsLop = f.lop.map((l) => ({ ...l, tenLop: l.tenLop.trim().toUpperCase() }));
    const loiLop = kiemTraLop(d, nguon.maNamHoc, dsLop);
    if (loiLop.size) {
      const [i, m] = [...loiLop.entries()][0]!;
      return {
        ok: false,
        message: `Lớp ${dsLop[i]!.tenLop || `dòng ${i + 1}`}: ${m.lop ?? m.gv}`,
      };
    }
    const lopMoi: Lop[] = dsLop.sort(soSanhLop).map((l) => ({
      maLop: `${l.tenLop}-${nam.maNamHoc.slice(2)}`,
      tenLop: l.tenLop,
      maKhoi: l.maKhoi,
      maNamHoc: nam.maNamHoc,
      maGiaoVien: l.maGiaoVien || null,
      maLopTruoc: l.maLopTruoc || null,
    }));
    if (lopMoi.some((l) => d.lop.some((x) => x.maLop === l.maLop)))
      return { ok: false, message: "Mã lớp bị trùng với dữ liệu hiện có." };

    // 4. Tuần học tự động cho học kỳ chưa có tuần
    const tuanMoi = keHoachTuan(d, nam.maNamHoc, hkDich)
      .filter((x) => !x.coSan)
      .flatMap((x) => x.tuan);
    if (tuanMoi.some((t) => t.soTuan > 52))
      return { ok: false, message: "Năm học dài quá 52 tuần, kiểm tra lại ngày học kỳ." };

    // 5. PPCT: chép theo học kỳ + khối + môn
    const ppctMoi: PPCT[] = [];
    const ctMoi: ChiTietPPCT[] = [];
    if (f.chepPPCT) {
      const dsMa = d.ppct.map((p) => p.maPPCT);
      const theoPPCT = new Map<string, ChiTietPPCT[]>();
      for (const c of d.chiTietPPCT) theoPPCT.set(c.maPPCT, [...(theoPPCT.get(c.maPPCT) ?? []), c]);
      keHoachPPCT(d, nguon.maNamHoc, hkDich).forEach((k, i) => {
        const maPPCT = maThu(dsMa, "PPCT", 4, i);
        ppctMoi.push({ ...k.ppct, maPPCT, maHocKy: k.maHocKyDich });
        for (const [j, c] of [...(theoPPCT.get(k.ppct.maPPCT) ?? [])]
          .sort((x, y) => x.soThuTuTiet - y.soThuTuTiet)
          .entries())
          ctMoi.push({ ...c, maChiTietPPCT: `${maPPCT}-${j + 1}`, maPPCT });
      });
    }

    // 6. Ghi một lần. Năm nguồn chỉ được đọc; phân quyền GVCN/GVBM đồng bộ theo năm học hiện tại.
    const lop = [...d.lop, ...lopMoi];
    const homNay = todayISO();
    const namTheoNgay = [...d.namHoc, ...(moi ? [nam] : [])].find(
      (n) => n.ngayBatDau <= homNay && homNay <= n.ngayKetThuc,
    );
    const taiKhoan = namTheoNgay
      ? dongBoVaiTro(
          d,
          lop,
          namTheoNgay.maNamHoc,
          lopMoi.map((l) => l.maGiaoVien),
        )
      : d.taiKhoan;
    const coGVCN = lopMoi.filter((l) => l.maGiaoVien);
    commit(
      {
        ...d,
        namHoc: moi ? [...d.namHoc, nam] : d.namHoc,
        hocKy: [...d.hocKy, ...hkMoi],
        tuanHoc: [...d.tuanHoc, ...tuanMoi],
        lop,
        ppct: [...d.ppct, ...ppctMoi],
        chiTietPPCT: [...d.chiTietPPCT, ...ctMoi],
        taiKhoan,
      },
      {
        hanhDong: "Khởi tạo năm học",
        doiTuong: "NAM_HOC",
        maDoiTuong: nam.maNamHoc,
        noiDung:
          `${nam.tenNamHoc} từ ${nguon.tenNamHoc}: ${lopMoi.length} lớp ` +
          `(${lopMoi.filter((l) => l.maLopTruoc).length} lớp lên, ${lopMoi.filter((l) => !l.maLopTruoc).length} lớp mới), ` +
          `${coGVCN.length} GVCN, ${hkMoi.length} học kỳ mới, ${tuanMoi.length} tuần, ${ppctMoi.length} PPCT`,
      },
      coGVCN.flatMap((l) => {
        const tk = tkCuaGV(l.maGiaoVien);
        return tk
          ? [
              {
                maTaiKhoan: tk,
                tieuDe: `Phân công chủ nhiệm lớp ${l.tenLop}`,
                noiDung: `Bạn được phân công chủ nhiệm lớp ${l.tenLop} năm học ${nam.tenNamHoc}.`,
                lienKet: "/so-dau-bai",
              },
            ]
          : [];
      }),
    );
    return {
      ok: true,
      message: `Đã khởi tạo năm học ${nam.tenNamHoc}: ${lopMoi.length} lớp, ${tuanMoi.length} tuần học, ${ppctMoi.length} PPCT.`,
      maNamHoc: nam.maNamHoc,
    };
  };

  // -------------------------------------------------------------- Môn học (BGH)
  const luuMonHoc: HanhDong["luuMonHoc"] = (f) => {
    const d = ref.current;
    const ma = f.maMonHoc.trim().toUpperCase();
    const ten = f.tenMonHoc.trim().replace(/\s+/g, " ");
    if (!/^[A-Z0-9_]{1,10}$/.test(ma))
      return {
        ok: false,
        message: "Mã môn gồm chữ in hoa không dấu, số, tối đa 10 ký tự (vd. TOAN).",
      };
    if (ten.length < 2 || ten.length > 100)
      return { ok: false, message: "Tên môn học từ 2 đến 100 ký tự." };
    const cu = d.monHoc.find((m) => m.maMonHoc === ma);
    if (f.moi && cu) return { ok: false, message: `Mã môn ${ma} đã tồn tại (${cu.tenMonHoc}).` };
    if (!f.moi && !cu) return { ok: false, message: "Không tìm thấy môn học." };
    const trungTen = d.monHoc.find(
      (m) => m.maMonHoc !== ma && m.tenMonHoc.toLowerCase() === ten.toLowerCase(),
    );
    if (trungTen) return { ok: false, message: `Tên môn đã dùng cho mã ${trungTen.maMonHoc}.` };
    if (cu && cu.tenMonHoc === ten) return { ok: true, message: "Không có thay đổi." };
    const row = { maMonHoc: ma, tenMonHoc: ten };
    const monHoc = (cu ? d.monHoc.map((m) => (m.maMonHoc === ma ? row : m)) : [...d.monHoc, row])
      .slice()
      .sort((a, b) => a.maMonHoc.localeCompare(b.maMonHoc));
    commit(
      { ...d, monHoc },
      {
        hanhDong: cu ? "Cập nhật môn học" : "Thêm môn học",
        doiTuong: "MON_HOC",
        maDoiTuong: ma,
        noiDung: cu ? `${ma}: ${cu.tenMonHoc} → ${ten}` : `${ma} – ${ten}`,
      },
    );
    return { ok: true, message: cu ? `Đã cập nhật môn ${ten}.` : `Đã thêm môn ${ten}.` };
  };

  const xoaMonHoc: HanhDong["xoaMonHoc"] = (ma) => {
    const d = ref.current;
    const m = d.monHoc.find((x) => x.maMonHoc === ma);
    if (!m) return { ok: false, message: "Không tìm thấy môn học." };
    const soPPCT = d.ppct.filter((p) => p.maMonHoc === ma).length;
    const soTKB = d.chiTietTKB.filter((c) => c.maMonHoc === ma).length;
    if (soPPCT || soTKB)
      return {
        ok: false,
        message: `Không xóa được: môn ${m.tenMonHoc} đã có ${soPPCT} PPCT và ${soTKB} tiết trong thời khóa biểu.`,
      };
    commit(
      { ...d, monHoc: d.monHoc.filter((x) => x.maMonHoc !== ma) },
      {
        hanhDong: "Xóa môn học",
        doiTuong: "MON_HOC",
        maDoiTuong: ma,
        noiDung: `${ma} – ${m.tenMonHoc}`,
      },
    );
    return { ok: true, message: `Đã xóa môn ${m.tenMonHoc}.` };
  };

  // -------------------------------------------------------------- PPCT, TKB (HĐ22–HĐ37)
  const nhapPPCT: HanhDong["nhapPPCT"] = (f) => {
    const d = ref.current;
    if (!f.dong.length) return { ok: false, message: "Tệp không có dữ liệu." };
    const cu = d.ppct.find(
      (p) => p.maHocKy === f.maHocKy && p.maKhoi === f.maKhoi && p.maMonHoc === f.maMonHoc,
    );
    const ctMap = new Map(d.chiTietPPCT.map((c) => [c.maChiTietPPCT, c.maPPCT]));
    if (cu && d.tietDay.some((t) => ctMap.get(t.maChiTietPPCT) === cu.maPPCT)) {
      // PPCT đã dùng để hình thành tiết dạy: giữ tiết PPCT đã dạy, cập nhật phần còn lại và các tiết "Chưa ghi".
      const { chiTietPPCT, giuCu } = thayPPCTDaDung(d, cu.maPPCT, f.dong);
      let next: Database = {
        ...d,
        ppct: d.ppct.map((p) => (p.maPPCT === cu.maPPCT ? { ...p, tepPPCT: f.tepPPCT } : p)),
        chiTietPPCT,
      };
      next = dieuChinhTietChuaGhi(next, f.maHocKy, { n: 0 }).db;
      const ss = soSanhTietChuaGhi(d, next, f.maHocKy);
      const daDay = giuCu.length
        ? ` Giữ nội dung cũ cho ${giuCu.length} tiết PPCT đã dạy (${khoangSo(giuCu)}).`
        : "";
      commit(next, {
        hanhDong: "Thay PPCT đã hình thành tiết dạy",
        doiTuong: "PPCT",
        maDoiTuong: cu.maPPCT,
        noiDung: `${f.tepPPCT}: ${f.dong.length} tiết; cập nhật ${ss.tong} tiết chưa ghi; giữ ${giuCu.length} tiết PPCT đã dạy`,
      });
      return {
        ok: true,
        message: `Đã thay PPCT (${f.dong.length} tiết) và cập nhật ${ss.tong} tiết chưa ghi.${daDay}`,
      };
    }
    const maPPCT =
      cu?.maPPCT ??
      maMoi(
        d.ppct.map((x) => x.maPPCT),
        "PPCT",
        4,
      );
    const ct: ChiTietPPCT[] = f.dong.map((r, i) => ({
      maChiTietPPCT: `${maPPCT}-${i + 1}`,
      soThuTuTiet: r.soThuTuTiet,
      noiDungBaiDay: r.noiDungBaiDay,
      maPPCT,
    }));
    const row: PPCT = {
      maPPCT,
      tepPPCT: f.tepPPCT,
      maHocKy: f.maHocKy,
      maKhoi: f.maKhoi,
      maMonHoc: f.maMonHoc,
    };
    commit(
      {
        ...d,
        ppct: [...d.ppct.filter((p) => p.maPPCT !== maPPCT), row],
        chiTietPPCT: [...d.chiTietPPCT.filter((c) => c.maPPCT !== maPPCT), ...ct],
      },
      {
        hanhDong: "Nhập PPCT",
        doiTuong: "PPCT",
        maDoiTuong: maPPCT,
        noiDung: `${f.tepPPCT}: ${ct.length} tiết`,
      },
    );
    return { ok: true, message: `Đã lưu PPCT gồm ${ct.length} tiết.` };
  };

  const nhapTKB: HanhDong["nhapTKB"] = (f) => {
    const d = ref.current;
    const hk = d.hocKy.find((h) => h.maHocKy === f.maHocKy);
    if (!hk) return { ok: false, message: "Chưa chọn học kỳ." };
    if (f.ngayApDung < hk.ngayBatDau || f.ngayApDung > hk.ngayKetThuc)
      return { ok: false, message: "Ngày áp dụng phải nằm trong học kỳ." };
    if (d.tkb.some((t) => t.maHocKy === f.maHocKy && t.ngayApDung === f.ngayApDung))
      return { ok: false, message: "Đã có TKB áp dụng từ ngày này." };
    const maTKB = maMoi(
      ref.current.tkb.map((x) => x.maTKB),
      "TKB",
      3,
    );
    const ct: ChiTietTKB[] = f.dong.map((r, i) => ({
      maChiTietTKB: `${maTKB}-${i + 1}`,
      ...r,
      maTKB,
    }));
    const row: TKB = { maTKB, tepTKB: f.tepTKB, ngayApDung: f.ngayApDung, maHocKy: f.maHocKy };
    let next: Database = { ...d, tkb: [...d.tkb, row], chiTietTKB: [...d.chiTietTKB, ...ct] };
    const r = dieuChinhTietChuaGhi(next, f.maHocKy, { n: 0 });
    next = r.db;
    commit(next, {
      hanhDong: "Nhập TKB",
      doiTuong: "TKB",
      maDoiTuong: maTKB,
      noiDung: `${f.tepTKB}: ${ct.length} dòng, áp dụng từ ${fmtDate(f.ngayApDung)}`,
    });
    return {
      ok: true,
      message: r.daDieuChinh
        ? 'Đã lưu TKB và điều chỉnh các tiết "Chưa ghi" từ ngày áp dụng.'
        : `Đã lưu TKB gồm ${ct.length} dòng.`,
    };
  };

  const hinhThanhTietDay: HanhDong["hinhThanhTietDay"] = (maHK) => {
    const d = ref.current;
    const kt = kiemTraDauVao(d, maHK);
    if (kt.thieu.length) return { ok: false, message: "Còn thiếu dữ liệu đầu vào.", kiemTra: kt };
    if (kt.khongKhop.length) return { ok: false, message: "PPCT và TKB chưa khớp.", kiemTra: kt };
    const { db: next, kq } = hinhThanh(d, maHK, { n: 0 });
    const hk = d.hocKy.find((h) => h.maHocKy === maHK)!;
    const tuanHK = new Set(d.tuanHoc.filter((t) => t.maHocKy === maHK).map((t) => t.maTuanHoc));
    const capNhat = d.soDauBaiTuan.some((s) => tuanHK.has(s.maTuanHoc));
    if (capNhat) {
      // Học kỳ đã hình thành: chỉ cập nhật các tiết "Chưa ghi" theo dữ liệu hiện tại.
      const ss = soSanhTietChuaGhi(d, next, maHK);
      commit(next, {
        hanhDong: "Cập nhật tiết chưa ghi",
        doiTuong: "HOC_KY",
        maDoiTuong: maHK,
        noiDung: `${hk.tenHocKy}: thêm ${ss.them}, bỏ ${ss.bo}, đổi ${ss.doi} tiết chưa ghi; ${kq.soSo} sổ mới`,
      });
      return { ...kq, message: `Đã cập nhật ${ss.tong} tiết chưa ghi.` };
    }
    commit(next, {
      hanhDong: "Hình thành tiết dạy",
      doiTuong: "HOC_KY",
      maDoiTuong: maHK,
      noiDung: `${hk.tenHocKy}: ${kq.soTiet} tiết, ${kq.soSo} sổ mới, ${kq.soSoTuan} sổ tuần`,
    });
    return kq;
  };

  // -------------------------------------------------------------- Tiết dạy (2.1.3)
  const coTheSuaSo = (so: SoDauBai) =>
    so.trangThai !== "BGH đã xác nhận" && so.trangThai !== "Đã khóa";

  const kiemTraCapNhatTiet = (t: TietView): KetQua => {
    if (!me) return { ok: false, message: "Chưa đăng nhập." };
    if (t.maGiaoVien !== me.gv.maGiaoVien)
      return { ok: false, message: "Bạn không được phân công tiết dạy này." };
    if (todayISO() < t.ngayDay) return { ok: false, message: "Chưa đến ngày dạy." };
    if (!coTheSuaSo(t.so))
      return { ok: false, message: `Sổ đầu bài đã ở trạng thái "${t.so.trangThai}".` };
    if (t.trangThai === "GVBM đã xác nhận")
      return {
        ok: false,
        message: "Tiết đã xác nhận. Gửi đề nghị chỉnh sửa tới GVCN nếu cần sửa.",
      };
    if (t.so.trangThai === "Đã mở khóa" && t.trangThai !== "Chờ chỉnh sửa")
      return {
        ok: false,
        message: "Sổ đang mở khóa: chỉ được sửa các tiết trong phạm vi mở khóa.",
      };
    return { ok: true, message: "" };
  };

  const kiemTraDuLieu = (d: DuLieuTiet, batBuoc: boolean) => {
    const loi: LoiTiet = {};
    const so = (v: number | null, k: "soVangCoPhep" | "soVangKhongPhep") => {
      if (v !== null && (!Number.isInteger(v) || v < 0)) loi[k] = "Số nguyên không âm.";
      else if (batBuoc && v === null) loi[k] = "Bắt buộc nhập.";
    };
    so(d.soVangCoPhep, "soVangCoPhep");
    so(d.soVangKhongPhep, "soVangKhongPhep");
    if (d.diemTietDay !== null && (d.diemTietDay < 0 || d.diemTietDay > 10))
      loi.diemTietDay = "Điểm từ 0 đến 10.";
    if (batBuoc) {
      if (d.diemTietDay === null) loi.diemTietDay = "Bắt buộc nhập.";
      if (!d.xepLoai) loi.xepLoai = "Bắt buộc chọn.";
      if (!d.nhanXet.trim()) loi.nhanXet = "Bắt buộc nhập.";
    }
    return loi;
  };

  const ghiTiet = (ma: string, patch: Partial<TietDay>) => ({
    ...ref.current,
    tietDay: ref.current.tietDay.map((t) => (t.maTietDay === ma ? { ...t, ...patch } : t)),
  });

  const luuTietDay: HanhDong["luuTietDay"] = (ma, d) => {
    const t = ref.current.tietDay.find((x) => x.maTietDay === ma);
    if (!t) return { ok: false, message: "Không tìm thấy tiết dạy." };
    const v = viewOf(t, ixNow());
    const ok = kiemTraCapNhatTiet(v);
    if (!ok.ok) return ok;
    const loi = kiemTraDuLieu(d, false);
    if (Object.keys(loi).length) return { ok: false, message: Object.values(loi)[0]! };
    commit(
      ghiTiet(ma, {
        ...d,
        nhanXet: d.nhanXet.trim() || null,
        trangThai: t.trangThai === "Chưa ghi" ? "Đã ghi" : t.trangThai,
      }),
      {
        hanhDong: "Cập nhật tiết dạy",
        doiTuong: "TIET_DAY",
        maDoiTuong: ma,
        noiDung: `${v.lop.tenLop} – ${v.mon.tenMonHoc} – Tiết ${v.tiet} ngày ${fmtDate(v.ngayDay)}`,
      },
    );
    return { ok: true, message: "Đã lưu thông tin tiết dạy." };
  };

  const xacNhanTietDay: HanhDong["xacNhanTietDay"] = (ma, d) => {
    const t = ref.current.tietDay.find((x) => x.maTietDay === ma);
    if (!t) return { ok: false, message: "Không tìm thấy tiết dạy." };
    const v = viewOf(t, ixNow());
    const ok = kiemTraCapNhatTiet(v);
    if (!ok.ok) return ok;
    if (ketThucTiet(v.ngayDay, v.tiet).getTime() > now())
      return { ok: false, message: "Tiết dạy chưa kết thúc, chưa thể xác nhận." };
    const loi = kiemTraDuLieu(d, true);
    if (Object.keys(loi).length)
      return { ok: false, message: "Còn thiếu thông tin bắt buộc.", loi };
    commit(
      ghiTiet(ma, {
        ...d,
        nhanXet: d.nhanXet.trim(),
        trangThai: "GVBM đã xác nhận",
        thoiDiemXacNhan: new Date(now()).toISOString(),
        coDeNghiChinhSua: false,
      }),
      {
        hanhDong: "Xác nhận tiết dạy",
        doiTuong: "TIET_DAY",
        maDoiTuong: ma,
        noiDung: `${v.lop.tenLop} – ${v.mon.tenMonHoc} – Tiết ${v.tiet} ngày ${fmtDate(v.ngayDay)}`,
      },
    );
    return { ok: true, message: "Đã xác nhận tiết dạy." };
  };

  const deNghiChinhSua: HanhDong["deNghiChinhSua"] = (ma, lyDo) => {
    const t = ref.current.tietDay.find((x) => x.maTietDay === ma);
    if (!t || !me) return { ok: false, message: "Không tìm thấy tiết dạy." };
    const v = viewOf(t, ixNow());
    if (v.maGiaoVien !== me.gv.maGiaoVien)
      return { ok: false, message: "Bạn không được phân công tiết dạy này." };
    if (v.trangThai !== "GVBM đã xác nhận")
      return { ok: false, message: "Chỉ gửi đề nghị cho tiết đã xác nhận." };
    if (v.coDeNghiChinhSua) return { ok: false, message: "Tiết đã có đề nghị đang chờ xử lý." };
    if (lyDo.trim().length < 5) return { ok: false, message: "Vui lòng nhập lý do đề nghị." };
    if (!coTheSuaSo(v.so))
      return {
        ok: false,
        message: "Sổ đã được BGH xác nhận hoặc đã khóa. Vui lòng liên hệ Ban Giám hiệu.",
      };
    const gvcn = tkCuaGV(v.lop.maGiaoVien);
    commit(
      ghiTiet(ma, {
        coDeNghiChinhSua: true,
        lyDoDeNghiSua: lyDo.trim(),
        thoiDiemDeNghiSua: new Date(now()).toISOString(),
      }),
      {
        hanhDong: "Đề nghị chỉnh sửa tiết dạy",
        doiTuong: "TIET_DAY",
        maDoiTuong: ma,
        noiDung: `${v.lop.tenLop} – ${v.mon.tenMonHoc} ngày ${fmtDate(v.ngayDay)}: ${lyDo.trim()}`,
      },
      gvcn
        ? [
            {
              maTaiKhoan: gvcn,
              tieuDe: "Có đề nghị chỉnh sửa tiết dạy",
              noiDung: `${me.hoTen} đề nghị sửa tiết ${v.mon.tenMonHoc} lớp ${v.lop.tenLop} ngày ${fmtDate(v.ngayDay)}: ${lyDo.trim()}`,
              lienKet: `/so-dau-bai/${v.so.maSoDauBai}?tuan=${v.tuan.maTuanHoc}&tiet=${v.maTietDay}`,
            },
          ]
        : [],
    );
    return { ok: true, message: "Đã gửi đề nghị chỉnh sửa tới GVCN." };
  };

  const laGVCN = (v: TietView) =>
    !!me && v.lop.maGiaoVien === me.gv.maGiaoVien && can("tietday.chophep");

  const choPhepChinhSua: HanhDong["choPhepChinhSua"] = (ma, lyDo) => {
    const t = ref.current.tietDay.find((x) => x.maTietDay === ma);
    if (!t || !me) return { ok: false, message: "Không tìm thấy tiết dạy." };
    const v = viewOf(t, ixNow());
    if (!laGVCN(v)) return { ok: false, message: "Chỉ GVCN của lớp được cho phép chỉnh sửa." };
    if (lyDo.trim().length < 5) return { ok: false, message: "Vui lòng nhập lý do." };
    if (v.trangThai !== "GVBM đã xác nhận")
      return { ok: false, message: 'Tiết dạy phải ở trạng thái "GVBM đã xác nhận".' };
    const so = v.so.trangThai;
    if (so === "Đã mở khóa") {
      if (!phamViCua(ref.current, v.so.maSoDauBai).includes(v.soTuan.maSoDauBaiTuan))
        return { ok: false, message: "Tiết không thuộc phạm vi đã được mở khóa." };
    } else if (so !== "Đang thực hiện" && so !== "Yêu cầu chỉnh sửa")
      return { ok: false, message: `Sổ đầu bài đang ở trạng thái "${so}".` };
    let next = ghiTiet(ma, {
      trangThai: "Chờ chỉnh sửa",
      lyDoChinhSua: lyDo.trim(),
      coDeNghiChinhSua: false,
    });
    if (v.soTuan.trangThai === "GVCN đã xác nhận")
      next = {
        ...next,
        soDauBaiTuan: next.soDauBaiTuan.map((s) =>
          s.maSoDauBaiTuan === v.soTuan.maSoDauBaiTuan
            ? { ...s, trangThai: "Chưa xác nhận", thoiDiemXacNhanGVCN: null }
            : s,
        ),
      };
    const gvbm = tkCuaGV(v.maGiaoVien);
    commit(
      next,
      {
        hanhDong: "Cho phép chỉnh sửa tiết dạy",
        doiTuong: "TIET_DAY",
        maDoiTuong: ma,
        noiDung: `${v.lop.tenLop} – ${v.mon.tenMonHoc} ngày ${fmtDate(v.ngayDay)}: ${lyDo.trim()}`,
      },
      gvbm
        ? [
            {
              maTaiKhoan: gvbm,
              tieuDe: "Tiết dạy được mở để chỉnh sửa",
              noiDung: `GVCN lớp ${v.lop.tenLop} cho phép sửa tiết ${v.mon.tenMonHoc} ngày ${fmtDate(v.ngayDay)}. Lý do: ${lyDo.trim()}`,
              lienKet: `/so-dau-bai/${v.so.maSoDauBai}?tuan=${v.tuan.maTuanHoc}&tiet=${v.maTietDay}`,
            },
          ]
        : [],
    );
    return { ok: true, message: 'Đã cho phép chỉnh sửa. Tiết chuyển sang "Chờ chỉnh sửa".' };
  };

  const khongChapNhan: HanhDong["khongChapNhan"] = (ma, lyDo) => {
    const t = ref.current.tietDay.find((x) => x.maTietDay === ma);
    if (!t || !me) return { ok: false, message: "Không tìm thấy tiết dạy." };
    const v = viewOf(t, ixNow());
    if (!laGVCN(v)) return { ok: false, message: "Chỉ GVCN của lớp được xử lý đề nghị." };
    if (!v.coDeNghiChinhSua) return { ok: false, message: "Tiết không có đề nghị chỉnh sửa." };
    if (lyDo.trim().length < 5)
      return { ok: false, message: "Vui lòng nhập lý do không chấp nhận." };
    const gvbm = tkCuaGV(v.maGiaoVien);
    commit(
      ghiTiet(ma, { coDeNghiChinhSua: false }),
      {
        hanhDong: "Không chấp nhận đề nghị chỉnh sửa",
        doiTuong: "TIET_DAY",
        maDoiTuong: ma,
        noiDung: `${v.lop.tenLop} – ${v.mon.tenMonHoc}: ${lyDo.trim()}`,
      },
      gvbm
        ? [
            {
              maTaiKhoan: gvbm,
              tieuDe: "Đề nghị chỉnh sửa không được chấp nhận",
              noiDung: `Tiết ${v.mon.tenMonHoc} lớp ${v.lop.tenLop} ngày ${fmtDate(v.ngayDay)}. Lý do: ${lyDo.trim()}`,
              lienKet: `/so-dau-bai/${v.so.maSoDauBai}?tuan=${v.tuan.maTuanHoc}&tiet=${v.maTietDay}`,
            },
          ]
        : [],
    );
    return { ok: true, message: "Đã không chấp nhận đề nghị và thông báo tới GVBM." };
  };

  // -------------------------------------------------------------- Sổ tuần, sổ đầu bài (2.1.4)
  const xacNhanTuan = (maST: string) => {
    const d = ref.current;
    const x = ixNow();
    const st = x.soTuan.get(maST);
    if (!st || !me) return { ok: false, message: "Không tìm thấy sổ tuần." };
    const so = x.so.get(st.maSoDauBai)!;
    const lop = x.lop.get(so.maLop)!;
    if (lop.maGiaoVien !== me.gv.maGiaoVien || !can("sotuan.xacnhan"))
      return { ok: false, message: "Chỉ GVCN của lớp được xác nhận sổ tuần." };
    if (!coTheSuaSo(so))
      return { ok: false, message: `Sổ đầu bài đang ở trạng thái "${so.trangThai}".` };
    if (st.trangThai === "GVCN đã xác nhận")
      return { ok: false, message: "Tuần đã được xác nhận." };
    const tiets = (x.tietBySoTuan.get(maST) ?? []).map((t) => viewOf(t, x));
    const cuoi = tiets.reduce((m, t) => Math.max(m, ketThucTiet(t.ngayDay, t.tiet).getTime()), 0);
    const loi: string[] = [];
    if (cuoi > now()) loi.push("tiết cuối cùng của tuần chưa kết thúc");
    const chua = tiets.filter((t) => t.trangThai !== "GVBM đã xác nhận");
    if (chua.length) loi.push(`${chua.length} tiết chưa được GVBM xác nhận`);
    const dn = tiets.filter((t) => t.coDeNghiChinhSua);
    if (dn.length) loi.push(`${dn.length} đề nghị chỉnh sửa chưa xử lý`);
    if (loi.length) return { ok: false, message: `Chưa thể xác nhận tuần: ${loi.join("; ")}.` };
    let next: Database = {
      ...d,
      soDauBaiTuan: d.soDauBaiTuan.map((s) =>
        s.maSoDauBaiTuan === maST
          ? {
              ...s,
              trangThai: "GVCN đã xác nhận",
              thoiDiemXacNhanGVCN: new Date(now()).toISOString(),
            }
          : s,
      ),
    };
    let them = "";
    if (so.trangThai === "Yêu cầu chỉnh sửa") {
      const pv = phamViCua(d, so.maSoDauBai);
      const conLai = pv.filter(
        (m) =>
          m !== maST &&
          next.soDauBaiTuan.find((s) => s.maSoDauBaiTuan === m)?.trangThai !== "GVCN đã xác nhận",
      );
      if (conLai.length === 0) {
        next = {
          ...next,
          soDauBai: next.soDauBai.map((s) =>
            s.maSoDauBai === so.maSoDauBai ? { ...s, trangThai: "Đang thực hiện" } : s,
          ),
          phamViChinhSua: next.phamViChinhSua.filter((p) => p.maSoDauBai !== so.maSoDauBai),
        };
        them = ' Các tuần bị trả lại đã được xác nhận lại, sổ chuyển về "Đang thực hiện".';
      }
    }
    const tuan = x.tuan.get(st.maTuanHoc)!;
    commit(next, {
      hanhDong: "Xác nhận sổ tuần",
      doiTuong: "SO_DAU_BAI_TUAN",
      maDoiTuong: maST,
      noiDung: `Lớp ${lop.tenLop} – Tuần ${tuan.soTuan}`,
    });
    return { ok: true, message: `Đã xác nhận sổ đầu bài tuần ${tuan.soTuan}.${them}` };
  };

  const traLai = (
    maSo: string,
    lyDo: string,
    tuan: string[],
    tiet: string[],
    kieu: "tuchoi" | "mokhoa",
  ): KetQua => {
    const d = ref.current;
    const x = ixNow();
    const so = x.so.get(maSo);
    if (!so || !me) return { ok: false, message: "Không tìm thấy sổ đầu bài." };
    if (lyDo.trim().length < 5) return { ok: false, message: "Vui lòng nhập lý do." };
    if (!tuan.length || !tiet.length)
      return { ok: false, message: "Chọn ít nhất một tuần và một tiết dạy cần chỉnh sửa." };
    if (kieu === "tuchoi" && so.trangThai === "Đã khóa")
      return { ok: false, message: "Sổ đã khóa, cần mở khóa trước." };
    if (kieu === "mokhoa" && so.trangThai !== "Đã khóa")
      return { ok: false, message: 'Chỉ mở khóa sổ đang ở trạng thái "Đã khóa".' };
    const lop = x.lop.get(so.maLop)!;
    const trangThai =
      kieu === "mokhoa"
        ? "Đã mở khóa"
        : so.trangThai === "Đã mở khóa"
          ? "Đã mở khóa"
          : "Yêu cầu chỉnh sửa";
    const xoaBGH = so.trangThai === "BGH đã xác nhận";
    const tietSet = new Set(tiet);
    const next: Database = {
      ...d,
      soDauBai: d.soDauBai.map((s) =>
        s.maSoDauBai === maSo
          ? {
              ...s,
              trangThai,
              lyDo: lyDo.trim(),
              ...(xoaBGH || kieu === "mokhoa"
                ? { thoiDiemXacNhanBGH: null, maTaiKhoan: null }
                : {}),
            }
          : s,
      ),
      soDauBaiTuan: d.soDauBaiTuan.map((s) =>
        tuan.includes(s.maSoDauBaiTuan)
          ? { ...s, trangThai: "Chưa xác nhận", thoiDiemXacNhanGVCN: null }
          : s,
      ),
      tietDay: d.tietDay.map((t) =>
        tietSet.has(t.maTietDay)
          ? { ...t, trangThai: "Chờ chỉnh sửa", lyDoChinhSua: lyDo.trim(), coDeNghiChinhSua: false }
          : t,
      ),
      // Ghi nhận phạm vi trả lại / mở khóa (gộp với phạm vi đang có của sổ).
      phamViChinhSua: [
        ...d.phamViChinhSua.filter(
          (p) => p.maSoDauBai !== maSo || !tuan.includes(p.maSoDauBaiTuan),
        ),
        ...tuan.map((m) => ({ maPhamVi: `${maSo}|${m}`, maSoDauBai: maSo, maSoDauBaiTuan: m })),
      ],
    };
    const gvbm = new Set(
      d.tietDay.filter((t) => tietSet.has(t.maTietDay)).map((t) => t.maGiaoVien),
    );
    const nhan = [lop.maGiaoVien, ...gvbm].map(tkCuaGV).filter(Boolean) as string[];
    // Mở sổ và lọc sẵn các tiết chờ chỉnh sửa.
    const lienKet = `/so-dau-bai/${maSo}?loc=choSua`;
    const tieuDe =
      kieu === "tuchoi"
        ? `Sổ đầu bài lớp ${lop.tenLop} bị trả lại`
        : `Sổ đầu bài lớp ${lop.tenLop} được mở khóa`;
    const noiDung = `${tuan.length} tuần, ${tiet.length} tiết cần chỉnh sửa và xác nhận lại. Lý do: ${lyDo.trim()}`;
    const tb = nhan.map((m) => ({ maTaiKhoan: m, tieuDe, noiDung, lienKet }));
    if (kieu === "mokhoa" && role === "QTV")
      for (const t of d.taiKhoan.filter((t) => t.maPhanQuyen === "BGH"))
        tb.push({
          maTaiKhoan: t.maTaiKhoan,
          tieuDe: `Quản trị viên mở khóa sổ lớp ${lop.tenLop}`,
          noiDung,
          lienKet,
        });
    commit(
      next,
      {
        hanhDong: kieu === "tuchoi" ? "Từ chối sổ đầu bài" : "Mở khóa sổ đầu bài",
        doiTuong: "SO_DAU_BAI",
        maDoiTuong: maSo,
        noiDung: `Lớp ${lop.tenLop}: ${tuan.length} tuần, ${tiet.length} tiết. ${kieu === "mokhoa" && role === "QTV" ? "(Quản trị viên thực hiện khẩn cấp) " : ""}Lý do: ${lyDo.trim()}`,
      },
      tb,
    );
    return {
      ok: true,
      message:
        kieu === "tuchoi"
          ? `Đã trả lại sổ đầu bài lớp ${lop.tenLop}.`
          : `Đã mở khóa sổ đầu bài lớp ${lop.tenLop} trong phạm vi được chọn.`,
    };
  };

  const tuChoiSo: HanhDong["tuChoiSo"] = (maSo, lyDo, tuan, tiet) => {
    if (!can("sodaubai.tuchoi")) return { ok: false, message: "Bạn không có quyền từ chối sổ." };
    return traLai(maSo, lyDo, tuan, tiet, "tuchoi");
  };

  const moKhoaSo: HanhDong["moKhoaSo"] = (maSo, lyDo, tuan, tiet) => {
    if (!can("sodaubai.mokhoa")) return { ok: false, message: "Bạn không có quyền mở khóa sổ." };
    return traLai(maSo, lyDo, tuan, tiet, "mokhoa");
  };

  const xacNhanSoNamHoc = (maSo: string) => {
    const d = ref.current;
    const x = ixNow();
    const so = x.so.get(maSo);
    if (!so || !me || !can("sodaubai.xacnhan"))
      return { ok: false, message: "Bạn không có quyền xác nhận sổ." };
    const lop = x.lop.get(so.maLop)!;
    const nh = x.nam.get(lop.maNamHoc)!;
    const loi: string[] = [];
    if (todayISO() <= nh.ngayKetThuc) loi.push(`năm học kết thúc ngày ${fmtDate(nh.ngayKetThuc)}`);
    const chua = (x.soTuanBySo.get(maSo) ?? []).filter((s) => s.trangThai !== "GVCN đã xác nhận");
    if (chua.length) loi.push(`còn ${chua.length} tuần chưa được GVCN xác nhận`);
    if (so.trangThai !== "Đang thực hiện" && so.trangThai !== "Đã mở khóa")
      loi.push(`sổ đang ở trạng thái "${so.trangThai}"`);
    if (loi.length) return { ok: false, message: `Chưa thể xác nhận sổ: ${loi.join("; ")}.` };
    commit(
      {
        ...d,
        soDauBai: d.soDauBai.map((s) =>
          s.maSoDauBai === maSo
            ? {
                ...s,
                trangThai: "BGH đã xác nhận",
                thoiDiemXacNhanBGH: new Date(now()).toISOString(),
                maTaiKhoan: me.tk.maTaiKhoan,
              }
            : s,
        ),
        phamViChinhSua: d.phamViChinhSua.filter((p) => p.maSoDauBai !== maSo),
      },
      {
        hanhDong: "Xác nhận sổ đầu bài năm học",
        doiTuong: "SO_DAU_BAI",
        maDoiTuong: maSo,
        noiDung: `Lớp ${lop.tenLop} năm học ${nh.tenNamHoc}`,
      },
    );
    return { ok: true, message: `Đã xác nhận sổ đầu bài lớp ${lop.tenLop}.` };
  };

  const khoaSo = (maSo: string) => {
    const d = ref.current;
    const x = ixNow();
    const so = x.so.get(maSo);
    if (!so || !can("sodaubai.khoa")) return { ok: false, message: "Bạn không có quyền khóa sổ." };
    if (so.trangThai !== "BGH đã xác nhận")
      return { ok: false, message: "Chỉ khóa sổ đã được BGH xác nhận." };
    const lop = x.lop.get(so.maLop)!;
    commit(
      {
        ...d,
        soDauBai: d.soDauBai.map((s) =>
          s.maSoDauBai === maSo ? { ...s, trangThai: "Đã khóa" } : s,
        ),
      },
      {
        hanhDong: "Khóa sổ đầu bài",
        doiTuong: "SO_DAU_BAI",
        maDoiTuong: maSo,
        noiDung: `Lớp ${lop.tenLop}`,
      },
    );
    return { ok: true, message: `Đã khóa sổ đầu bài lớp ${lop.tenLop}.` };
  };

  // -------------------------------------------------------------- Báo cáo, thông báo
  const ghiLichSuXuat: HanhDong["ghiLichSuXuat"] = (f) => {
    const d = ref.current;
    const ma = maMoi(
      ref.current.lichSuXuat.map((x) => x.maLichSu),
      "LS",
      5,
    );
    commit(
      {
        ...d,
        lichSuXuat: [
          {
            maLichSu: ma,
            thoiDiemXuat: new Date(now()).toISOString(),
            maTaiKhoan: meId ?? "",
            ...f,
          },
          ...d.lichSuXuat,
        ],
      },
      {
        hanhDong: "Xuất báo cáo",
        doiTuong: "LICH_SU_XUAT_BAO_CAO",
        maDoiTuong: ma,
        noiDung: `${f.loaiBaoCao} (${f.dinhDangTep})`,
      },
    );
    return { ok: true, message: "" };
  };

  const danhDauDaDoc = (ma: string) => {
    const d = ref.current;
    const next = {
      ...d,
      thongBao: d.thongBao.map((t) =>
        t.maThongBao === ma && t.maTaiKhoan === meId ? { ...t, daDoc: true } : t,
      ),
    };
    ghi(next);
    return { ok: true, message: "" };
  };

  const docTatCa = () => {
    const d = ref.current;
    const next = {
      ...d,
      thongBao: d.thongBao.map((t) => (t.maTaiKhoan === meId ? { ...t, daDoc: true } : t)),
    };
    ghi(next);
    return { ok: true, message: "" };
  };

  return {
    doiMatKhau,
    capNhatHoSo,
    themTaiKhoan,
    capNhatTaiKhoan,
    doiTrangThaiTaiKhoan,
    datLaiMatKhau,
    capNhatQuyen,
    luuNamHoc,
    luuHocKy,
    luuTuanHoc,
    themNgayNghi,
    xoaNgayNghi,
    suaNgayNghi,
    luuLop,
    xoaLop,
    khoiTaoNamHoc,
    luuMonHoc,
    xoaMonHoc,
    nhapPPCT,
    nhapTKB,
    hinhThanhTietDay,
    luuTietDay,
    xacNhanTietDay,
    deNghiChinhSua,
    choPhepChinhSua,
    khongChapNhan,
    xacNhanTuan,
    tuChoiSo,
    xacNhanSoNamHoc,
    khoaSo,
    moKhoaSo,
    kiemTraCapNhatTiet,
    ghiLichSuXuat,
    danhDauDaDoc,
    docTatCa,
  };
}
