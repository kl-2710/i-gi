/**
 * Trạng thái ứng dụng + các thao tác nghiệp vụ.
 * Mỗi thao tác bám theo quy trình ở PTTKHT mục 2.1 và kịch bản ca sử dụng 2.3.2:
 * kiểm tra điều kiện → cập nhật dữ liệu → gửi thông báo (THONG_BAO) → ghi nhật ký (NHAT_KY_THAO_TAC).
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { addDays, fmtDate, ketThucTiet, nowISO, todayISO } from "./date";
import { MAT_KHAU_MAC_DINH, taoDuLieuMau, type Database } from "./db";
import { docKho, docPhien, ghiKho, ghiPhien } from "./luu-tru";
import { dieuChinhTietChuaGhi, hinhThanh, kiemTraDauVao, type KetQuaHinhThanh } from "./hinh-thanh";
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

type Idx = ReturnType<typeof buildIndex>;

function buildIndex(db: Database) {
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

function viewOf(t: TietDay, ix: Idx): TietView {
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

// ------------------------------------------------------------------ Context
interface Ctx {
  db: Database;
  ix: Idx;
  me: NguoiDung | null;
  role: RoleCode | null;
  can: (p: Permission) => boolean;
  /** Bộ lọc toàn cục: năm học, học kỳ đang xem. */
  maNamHoc: string;
  maHocKy: string;
  setNamHoc: (ma: string) => void;
  setHocKy: (ma: string) => void;
  namHoc: NamHoc;
  hocKy: HocKy | undefined;
  namHocHienTai: NamHoc | undefined;
  view: (t: TietDay) => TietView;
  /** Phạm vi tuần đang bị trả lại / được mở khóa của từng sổ. */
  phamVi: Record<string, string[]>;
  soDuocXem: SoDauBai[];
  lopChuNhiem: Lop | undefined;
  lopGiangDay: Set<string>;
  // Xác thực
  dangNhap: (u: string, p: string) => KetQua & { canDoiMatKhau?: boolean };
  doiMatKhau: (moi: string, xacNhan: string, cu?: string) => KetQua;
  dangXuat: () => void;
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
  themNgayNghi: (f: { ngayNghi: string; lyDo: string; maNamHoc: string }) => KetQua;
  xoaNgayNghi: (ma: string) => KetQua;
  luuLop: (f: {
    maLop?: string | undefined;
    tenLop: string;
    maKhoi: string;
    maNamHoc: string;
    maGiaoVien: string;
  }) => KetQua;
  luuMonHoc: (f: { maMonHoc?: string | undefined; tenMonHoc: string }) => KetQua;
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
  }) => void;
  danhDauDaDoc: (ma: string) => void;
  docTatCa: () => void;
  resetDuLieu: () => void;
  /** Đã nạp xong dữ liệu đã lưu trên trình duyệt. */
  sanSang: boolean;
}

const AppCtx = createContext<Ctx | null>(null);

const MK_HOP_LE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const SDT_HOP_LE = /^0\d{9}$/;

/** Phạm vi trả lại của dữ liệu mẫu: các tuần có tiết "Chờ chỉnh sửa" của sổ "Yêu cầu chỉnh sửa". */
function phamViMau(db: Database) {
  const out: Record<string, string[]> = {};
  for (const s of db.soDauBai.filter((x) => x.trangThai === "Yêu cầu chỉnh sửa")) {
    const tuans = db.soDauBaiTuan.filter((t) => t.maSoDauBai === s.maSoDauBai);
    out[s.maSoDauBai] = tuans
      .filter((t) =>
        db.tietDay.some(
          (x) => x.maSoDauBaiTuan === t.maSoDauBaiTuan && x.trangThai === "Chờ chỉnh sửa",
        ),
      )
      .map((t) => t.maSoDauBaiTuan);
  }
  return out;
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database>(() => taoDuLieuMau());
  const ref = useRef(db);
  ref.current = db;
  const seq = useRef({ n: 900000 });
  const [meId, setMeId] = useState<string | null>(null);
  const [phamVi, setPhamVi] = useState<Record<string, string[]>>(() => phamViMau(db));
  const namHienTai = db.namHoc.find((n) => n.trangThai === "Đang diễn ra") ?? db.namHoc.at(-1)!;
  const [maNamHoc, setMaNamHoc] = useState(namHienTai.maNamHoc);
  const hkMacDinh = (maNH: string, d = ref.current) =>
    d.hocKy.find((h) => h.maNamHoc === maNH && h.trangThai === "Đang diễn ra")?.maHocKy ??
    d.hocKy.filter((h) => h.maNamHoc === maNH).at(-1)?.maHocKy ??
    "";
  const [maHocKy, setMaHocKy] = useState(() => hkMacDinh(namHienTai.maNamHoc, db));

  // Nạp dữ liệu đã lưu (IndexedDB) và phiên đăng nhập (sessionStorage) sau khi hiển thị lần đầu.
  const [sanSang, setSanSang] = useState(false);
  useEffect(() => {
    let huy = false;
    void docKho<{ db: Database; phamVi: Record<string, string[]> }>("du-lieu").then((luu) => {
      if (huy) return;
      if (luu?.db?.tietDay) {
        ref.current = luu.db;
        setDb(luu.db);
        setPhamVi(luu.phamVi ?? {});
      }
      const id = docPhien();
      if (
        id &&
        ref.current.taiKhoan.some((t) => t.maTaiKhoan === id && t.trangThai === "Hoạt động")
      )
        setMeId(id);
      setSanSang(true);
    });
    return () => {
      huy = true;
    };
  }, []);
  useEffect(() => {
    if (!sanSang) return;
    const t = setTimeout(() => void ghiKho("du-lieu", { db, phamVi }), 400);
    return () => clearTimeout(t);
  }, [db, phamVi, sanSang]);
  useEffect(() => {
    if (sanSang) ghiPhien(meId);
  }, [meId, sanSang]);

  const ix = useMemo(() => buildIndex(db), [db]);
  const view = useCallback((t: TietDay) => viewOf(t, ix), [ix]);

  const me = useMemo<NguoiDung | null>(() => {
    if (!meId) return null;
    const tk = ix.tk.get(meId);
    if (!tk) return null;
    const gv = ix.gvByTk.get(tk.maTaiKhoan)!;
    return { tk, gv, role: tk.maPhanQuyen, hoTen: gv.tenGiaoVien };
  }, [ix, meId]);
  const role = me?.role ?? null;
  const quyen = useMemo(
    () => new Set(db.phanQuyen.find((p) => p.maPhanQuyen === role)?.quyen ?? []),
    [db.phanQuyen, role],
  );
  const can = useCallback((p: Permission) => quyen.has(p), [quyen]);

  const namHoc = ix.nam.get(maNamHoc) ?? namHienTai;
  const hocKy = ix.hk.get(maHocKy);

  // Phạm vi dữ liệu của giáo viên
  const lopChuNhiem = useMemo(
    () =>
      me
        ? db.lop.find((l) => l.maGiaoVien === me.gv.maGiaoVien && l.maNamHoc === maNamHoc)
        : undefined,
    [db.lop, me, maNamHoc],
  );
  const lopGiangDay = useMemo(() => {
    const s = new Set<string>();
    if (!me) return s;
    for (const c of db.chiTietTKB) if (c.maGiaoVien === me.gv.maGiaoVien) s.add(c.maLop);
    for (const t of db.tietDay)
      if (t.maGiaoVien === me.gv.maGiaoVien) s.add(ix.ctTKB.get(t.maChiTietTKB)!.maLop);
    return s;
  }, [db.chiTietTKB, db.tietDay, ix, me]);
  const soDuocXem = useMemo(() => {
    const cuaNam = db.soDauBai.filter((s) => ix.lop.get(s.maLop)?.maNamHoc === maNamHoc);
    if (can("sodaubai.xem.toantruong")) return cuaNam;
    if (can("sodaubai.xem.phancong"))
      return cuaNam.filter((s) => lopGiangDay.has(s.maLop) || s.maLop === lopChuNhiem?.maLop);
    return [];
  }, [can, db.soDauBai, ix, lopChuNhiem, lopGiangDay, maNamHoc]);

  // -------------------------------------------------------------- tiện ích ghi dữ liệu
  const commit = useCallback(
    (
      next: Database,
      log?: { hanhDong: string; doiTuong: string; maDoiTuong: string; noiDung: string },
      tb?: { maTaiKhoan: string; tieuDe: string; noiDung: string; lienKet?: string }[],
    ) => {
      const actor = meId ?? "TK001";
      const t = nowISO();
      if (log) {
        next = {
          ...next,
          nhatKy: [
            {
              maNhatKy: `NK${Date.now()}${Math.floor(Math.random() * 1000)}`,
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
              maThongBao: `TB${Date.now()}${i}`,
              thoiDiemGui: t,
              daDoc: false,
              ...x,
            })),
            ...next.thongBao,
          ],
        };
      }
      ref.current = next;
      setDb(next);
    },
    [meId],
  );

  const tkCuaGV = (maGV: string) =>
    ref.current.giaoVien.find((g) => g.maGiaoVien === maGV)?.maTaiKhoan;
  const ixNow = () => buildIndex(ref.current);

  // -------------------------------------------------------------- Xác thực
  const dangNhap = useCallback((u: string, p: string) => {
    const tk = ref.current.taiKhoan.find((t) => t.tenDangNhap === u.trim().toLowerCase());
    if (!tk || tk.matKhau !== p)
      return { ok: false, message: "Tên đăng nhập hoặc mật khẩu không đúng." };
    if (tk.trangThai !== "Hoạt động")
      return {
        ok: false,
        message: "Tài khoản đang ngừng hoạt động. Vui lòng liên hệ Quản trị viên.",
      };
    setMeId(tk.maTaiKhoan);
    const nh =
      ref.current.namHoc.find((n) => n.trangThai === "Đang diễn ra") ?? ref.current.namHoc.at(-1)!;
    setMaNamHoc(nh.maNamHoc);
    setMaHocKy(hkMacDinh(nh.maNamHoc));
    return { ok: true, message: "Đăng nhập thành công.", canDoiMatKhau: tk.yeuCauDoiMatKhau };
  }, []);

  const doiMatKhau = useCallback(
    (moi: string, xacNhan: string, cu?: string) => {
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
    },
    [commit, meId],
  );

  const dangXuat = useCallback(() => setMeId(null), []);

  const capNhatHoSo = useCallback(
    (hoTen: string, sdt: string) => {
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
    },
    [commit, meId],
  );

  // -------------------------------------------------------------- Quản trị tài khoản (2.1.1)
  const themTaiKhoan: Ctx["themTaiKhoan"] = useCallback(
    (f) => {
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
    },
    [commit],
  );

  const capNhatTaiKhoan: Ctx["capNhatTaiKhoan"] = useCallback(
    (ma, f) => {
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
    },
    [commit],
  );

  const doiTrangThaiTaiKhoan = useCallback(
    (ma: string) => {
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
    },
    [commit, meId],
  );

  const datLaiMatKhau = useCallback(
    (ma: string) => {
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
    },
    [commit],
  );

  const capNhatQuyen = useCallback(
    (maPQ: RoleCode, q: Permission[]) => {
      const d = ref.current;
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
    },
    [commit],
  );

  // -------------------------------------------------------------- Năm học, học kỳ (2.1.2 HĐ1–HĐ8)
  const luuNamHoc: Ctx["luuNamHoc"] = useCallback(
    (f) => {
      const d = ref.current;
      if (!/^\d{4}-\d{4}$/.test(f.tenNamHoc))
        return { ok: false, message: "Tên năm học theo dạng yyyy-yyyy." };
      const [a, b] = f.tenNamHoc.split("-").map(Number);
      if (b !== a! + 1)
        return { ok: false, message: "Năm kết thúc phải lớn hơn năm bắt đầu 1 năm." };
      if (!f.ngayBatDau || !f.ngayKetThuc || f.ngayKetThuc <= f.ngayBatDau)
        return { ok: false, message: "Ngày kết thúc phải sau ngày bắt đầu." };
      if (d.namHoc.some((n) => n.tenNamHoc === f.tenNamHoc && n.maNamHoc !== f.maNamHoc))
        return { ok: false, message: "Năm học đã tồn tại." };
      if (
        d.namHoc.some(
          (n) =>
            n.maNamHoc !== f.maNamHoc &&
            !(f.ngayKetThuc < n.ngayBatDau || f.ngayBatDau > n.ngayKetThuc),
        )
      )
        return { ok: false, message: "Thời gian trùng với năm học khác." };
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
    },
    [commit],
  );

  const luuHocKy: Ctx["luuHocKy"] = useCallback(
    (f) => {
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
    },
    [commit],
  );

  // -------------------------------------------------------------- Tuần học (HĐ9–HĐ15)
  const luuTuanHoc: Ctx["luuTuanHoc"] = useCallback(
    (maHK, ds) => {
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
        if (t.soTuan < 1 || t.soTuan > 52)
          return { ok: false, message: "Số tuần phải từ 1 đến 52." };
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
    },
    [commit],
  );

  // -------------------------------------------------------------- Ngày nghỉ (HĐ16–HĐ21)
  const capNhatSauThayDoi = (next: Database, maNH: string) => {
    let out = next;
    let dieuChinh = false;
    for (const hk of next.hocKy.filter((h) => h.maNamHoc === maNH)) {
      const r = dieuChinhTietChuaGhi(out, hk.maHocKy, seq.current);
      out = r.db;
      dieuChinh ||= r.daDieuChinh;
    }
    return { db: out, dieuChinh };
  };

  const themNgayNghi: Ctx["themNgayNghi"] = useCallback(
    (f) => {
      const d = ref.current;
      const nh = d.namHoc.find((n) => n.maNamHoc === f.maNamHoc);
      if (!nh) return { ok: false, message: "Chưa chọn năm học." };
      if (!f.ngayNghi) return { ok: false, message: "Chưa chọn ngày nghỉ." };
      if (!f.lyDo.trim()) return { ok: false, message: "Chưa nhập lý do nghỉ." };
      if (f.ngayNghi < nh.ngayBatDau || f.ngayNghi > nh.ngayKetThuc)
        return { ok: false, message: "Ngày nghỉ phải nằm trong năm học." };
      if (d.ngayNghi.some((n) => n.ngayNghi === f.ngayNghi))
        return { ok: false, message: "Ngày nghỉ đã có trong danh sách." };
      const ma = `NN${Date.now()}`;
      const { db: next, dieuChinh } = capNhatSauThayDoi(
        {
          ...d,
          ngayNghi: [
            ...d.ngayNghi,
            { maNgayNghi: ma, ngayNghi: f.ngayNghi, lyDo: f.lyDo.trim(), maNamHoc: f.maNamHoc },
          ],
        },
        f.maNamHoc,
      );
      commit(next, {
        hanhDong: "Thêm ngày nghỉ",
        doiTuong: "NGAY_NGHI",
        maDoiTuong: ma,
        noiDung: `${fmtDate(f.ngayNghi)} – ${f.lyDo.trim()}`,
      });
      return {
        ok: true,
        message: dieuChinh
          ? 'Đã thêm ngày nghỉ và điều chỉnh các tiết "Chưa ghi" bị ảnh hưởng.'
          : "Đã thêm ngày nghỉ.",
      };
    },
    [commit],
  );

  const xoaNgayNghi = useCallback(
    (ma: string) => {
      const d = ref.current;
      const n = d.ngayNghi.find((x) => x.maNgayNghi === ma);
      if (!n) return { ok: false, message: "Không tìm thấy ngày nghỉ." };
      const { db: next } = capNhatSauThayDoi(
        { ...d, ngayNghi: d.ngayNghi.filter((x) => x.maNgayNghi !== ma) },
        n.maNamHoc,
      );
      commit(next, {
        hanhDong: "Xóa ngày nghỉ",
        doiTuong: "NGAY_NGHI",
        maDoiTuong: ma,
        noiDung: `${fmtDate(n.ngayNghi)} – ${n.lyDo}`,
      });
      return { ok: true, message: "Đã xóa ngày nghỉ." };
    },
    [commit],
  );

  // -------------------------------------------------------------- Danh mục
  const luuLop: Ctx["luuLop"] = useCallback(
    (f) => {
      const d = ref.current;
      const ten = f.tenLop.trim().toUpperCase();
      if (!/^[6-9][A-Z]\d{1,2}$/.test(ten))
        return { ok: false, message: "Tên lớp theo dạng 6A1, 7A2…" };
      if (ten[0] !== f.maKhoi.slice(1))
        return { ok: false, message: "Tên lớp không khớp với khối đã chọn." };
      if (d.lop.some((l) => l.tenLop === ten && l.maNamHoc === f.maNamHoc && l.maLop !== f.maLop))
        return { ok: false, message: "Lớp đã tồn tại trong năm học." };
      if (!f.maGiaoVien) return { ok: false, message: "Chưa chọn giáo viên chủ nhiệm." };
      const trung = d.lop.find(
        (l) => l.maGiaoVien === f.maGiaoVien && l.maNamHoc === f.maNamHoc && l.maLop !== f.maLop,
      );
      if (trung)
        return {
          ok: false,
          message: `Giáo viên đã chủ nhiệm lớp ${trung.tenLop} trong năm học này.`,
        };
      const ma = f.maLop ?? `${ten}-${f.maNamHoc.slice(2)}`;
      const row: Lop = {
        maLop: ma,
        tenLop: ten,
        maKhoi: f.maKhoi,
        maNamHoc: f.maNamHoc,
        maGiaoVien: f.maGiaoVien,
      };
      let lop = f.maLop ? d.lop.map((l) => (l.maLop === ma ? row : l)) : [...d.lop, row];
      // Đồng bộ phân quyền: giáo viên đang chủ nhiệm ở năm học hiện tại dùng phân quyền GVCN kiêm GVBM.
      const nhHT = d.namHoc.find((n) => n.trangThai === "Đang diễn ra")?.maNamHoc;
      const chuNhiem = new Set(lop.filter((l) => l.maNamHoc === nhHT).map((l) => l.maGiaoVien));
      const taiKhoan = d.taiKhoan.map((t) => {
        if (t.maPhanQuyen !== "GVBM" && t.maPhanQuyen !== "GVCN") return t;
        const gv = d.giaoVien.find((g) => g.maTaiKhoan === t.maTaiKhoan)!;
        return {
          ...t,
          maPhanQuyen: chuNhiem.has(gv.maGiaoVien) ? ("GVCN" as const) : ("GVBM" as const),
        };
      });
      lop = lop.sort(
        (a, b) => a.maNamHoc.localeCompare(b.maNamHoc) || a.tenLop.localeCompare(b.tenLop),
      );
      commit(
        { ...d, lop, taiKhoan },
        {
          hanhDong: f.maLop ? "Cập nhật lớp" : "Thêm lớp",
          doiTuong: "LOP",
          maDoiTuong: ma,
          noiDung: `${ten} – GVCN ${d.giaoVien.find((g) => g.maGiaoVien === f.maGiaoVien)?.tenGiaoVien}`,
        },
      );
      return { ok: true, message: `Đã lưu lớp ${ten}.` };
    },
    [commit],
  );

  const luuMonHoc: Ctx["luuMonHoc"] = useCallback(
    (f) => {
      const d = ref.current;
      const ten = f.tenMonHoc.trim();
      if (!ten) return { ok: false, message: "Tên môn học không được để trống." };
      if (
        d.monHoc.some(
          (m) => m.tenMonHoc.toLowerCase() === ten.toLowerCase() && m.maMonHoc !== f.maMonHoc,
        )
      )
        return { ok: false, message: "Môn học đã tồn tại." };
      const ma = f.maMonHoc ?? `MH${String(d.monHoc.length + 1).padStart(2, "0")}`;
      commit(
        {
          ...d,
          monHoc: f.maMonHoc
            ? d.monHoc.map((m) => (m.maMonHoc === ma ? { ...m, tenMonHoc: ten } : m))
            : [...d.monHoc, { maMonHoc: ma, tenMonHoc: ten }],
        },
        {
          hanhDong: f.maMonHoc ? "Cập nhật môn học" : "Thêm môn học",
          doiTuong: "MON_HOC",
          maDoiTuong: ma,
          noiDung: ten,
        },
      );
      return { ok: true, message: `Đã lưu môn ${ten}.` };
    },
    [commit],
  );

  // -------------------------------------------------------------- PPCT, TKB (HĐ22–HĐ37)
  const nhapPPCT: Ctx["nhapPPCT"] = useCallback(
    (f) => {
      const d = ref.current;
      if (!f.dong.length) return { ok: false, message: "Tệp không có dữ liệu." };
      const cu = d.ppct.find(
        (p) => p.maHocKy === f.maHocKy && p.maKhoi === f.maKhoi && p.maMonHoc === f.maMonHoc,
      );
      if (cu && d.tietDay.some((t) => ix.ctPPCT.get(t.maChiTietPPCT)?.maPPCT === cu.maPPCT))
        return {
          ok: false,
          message: "PPCT này đã được dùng để hình thành tiết dạy, không thể thay thế.",
        };
      const maPPCT = cu?.maPPCT ?? `PPCT${Date.now()}`;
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
    },
    [commit, ix],
  );

  const nhapTKB: Ctx["nhapTKB"] = useCallback(
    (f) => {
      const d = ref.current;
      const hk = d.hocKy.find((h) => h.maHocKy === f.maHocKy);
      if (!hk) return { ok: false, message: "Chưa chọn học kỳ." };
      if (f.ngayApDung < hk.ngayBatDau || f.ngayApDung > hk.ngayKetThuc)
        return { ok: false, message: "Ngày áp dụng phải nằm trong học kỳ." };
      if (d.tkb.some((t) => t.maHocKy === f.maHocKy && t.ngayApDung === f.ngayApDung))
        return { ok: false, message: "Đã có TKB áp dụng từ ngày này." };
      const maTKB = `TKB${Date.now()}`;
      const ct: ChiTietTKB[] = f.dong.map((r, i) => ({
        maChiTietTKB: `${maTKB}-${i + 1}`,
        ...r,
        maTKB,
      }));
      const row: TKB = { maTKB, tepTKB: f.tepTKB, ngayApDung: f.ngayApDung, maHocKy: f.maHocKy };
      let next: Database = { ...d, tkb: [...d.tkb, row], chiTietTKB: [...d.chiTietTKB, ...ct] };
      const r = dieuChinhTietChuaGhi(next, f.maHocKy, seq.current);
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
    },
    [commit],
  );

  const hinhThanhTietDay: Ctx["hinhThanhTietDay"] = useCallback(
    (maHK) => {
      const d = ref.current;
      const kt = kiemTraDauVao(d, maHK);
      if (kt.thieu.length) return { ok: false, message: "Còn thiếu dữ liệu đầu vào.", kiemTra: kt };
      if (kt.khongKhop.length) return { ok: false, message: "PPCT và TKB chưa khớp.", kiemTra: kt };
      const { db: next, kq } = hinhThanh(d, maHK, seq.current);
      const hk = d.hocKy.find((h) => h.maHocKy === maHK)!;
      commit(next, {
        hanhDong: "Hình thành tiết dạy",
        doiTuong: "HOC_KY",
        maDoiTuong: maHK,
        noiDung: `${hk.tenHocKy}: ${kq.soTiet} tiết, ${kq.soSo} sổ mới, ${kq.soSoTuan} sổ tuần`,
      });
      return kq;
    },
    [commit],
  );

  // -------------------------------------------------------------- Tiết dạy (2.1.3)
  const coTheSuaSo = (so: SoDauBai) =>
    so.trangThai !== "BGH đã xác nhận" && so.trangThai !== "Đã khóa";

  const kiemTraCapNhatTiet = useCallback(
    (t: TietView): KetQua => {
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
    },
    [me],
  );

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

  const luuTietDay: Ctx["luuTietDay"] = useCallback(
    (ma, d) => {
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
    },
    [commit, kiemTraCapNhatTiet],
  );

  const xacNhanTietDay: Ctx["xacNhanTietDay"] = useCallback(
    (ma, d) => {
      const t = ref.current.tietDay.find((x) => x.maTietDay === ma);
      if (!t) return { ok: false, message: "Không tìm thấy tiết dạy." };
      const v = viewOf(t, ixNow());
      const ok = kiemTraCapNhatTiet(v);
      if (!ok.ok) return ok;
      if (ketThucTiet(v.ngayDay, v.tiet) > new Date())
        return { ok: false, message: "Tiết dạy chưa kết thúc, chưa thể xác nhận." };
      const loi = kiemTraDuLieu(d, true);
      if (Object.keys(loi).length)
        return { ok: false, message: "Còn thiếu thông tin bắt buộc.", loi };
      commit(
        ghiTiet(ma, {
          ...d,
          nhanXet: d.nhanXet.trim(),
          trangThai: "GVBM đã xác nhận",
          thoiDiemXacNhan: nowISO(),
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
    },
    [commit, kiemTraCapNhatTiet],
  );

  const deNghiChinhSua: Ctx["deNghiChinhSua"] = useCallback(
    (ma, lyDo) => {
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
          thoiDiemDeNghiSua: nowISO(),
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
                lienKet: `/so-dau-bai/${v.so.maSoDauBai}?tuan=${v.tuan.maTuanHoc}`,
              },
            ]
          : [],
      );
      return { ok: true, message: "Đã gửi đề nghị chỉnh sửa tới GVCN." };
    },
    [commit, me],
  );

  const laGVCN = (v: TietView) =>
    !!me && v.lop.maGiaoVien === me.gv.maGiaoVien && can("tietday.chophep");

  const choPhepChinhSua: Ctx["choPhepChinhSua"] = useCallback(
    (ma, lyDo) => {
      const t = ref.current.tietDay.find((x) => x.maTietDay === ma);
      if (!t || !me) return { ok: false, message: "Không tìm thấy tiết dạy." };
      const v = viewOf(t, ixNow());
      if (!laGVCN(v)) return { ok: false, message: "Chỉ GVCN của lớp được cho phép chỉnh sửa." };
      if (lyDo.trim().length < 5) return { ok: false, message: "Vui lòng nhập lý do." };
      if (v.trangThai !== "GVBM đã xác nhận")
        return { ok: false, message: 'Tiết dạy phải ở trạng thái "GVBM đã xác nhận".' };
      const so = v.so.trangThai;
      if (so === "Đã mở khóa") {
        if (!(phamVi[v.so.maSoDauBai] ?? []).includes(v.soTuan.maSoDauBaiTuan))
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
                lienKet: `/so-dau-bai/${v.so.maSoDauBai}?tuan=${v.tuan.maTuanHoc}`,
              },
            ]
          : [],
      );
      return { ok: true, message: 'Đã cho phép chỉnh sửa. Tiết chuyển sang "Chờ chỉnh sửa".' };
    },
    [can, commit, me, phamVi],
  );

  const khongChapNhan: Ctx["khongChapNhan"] = useCallback(
    (ma, lyDo) => {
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
                lienKet: `/so-dau-bai/${v.so.maSoDauBai}?tuan=${v.tuan.maTuanHoc}`,
              },
            ]
          : [],
      );
      return { ok: true, message: "Đã không chấp nhận đề nghị và thông báo tới GVBM." };
    },
    [can, commit, me],
  );

  // -------------------------------------------------------------- Sổ tuần, sổ đầu bài (2.1.4)
  const xacNhanTuan = useCallback(
    (maST: string) => {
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
      if (cuoi > Date.now()) loi.push("tiết cuối cùng của tuần chưa kết thúc");
      const chua = tiets.filter((t) => t.trangThai !== "GVBM đã xác nhận");
      if (chua.length) loi.push(`${chua.length} tiết chưa được GVBM xác nhận`);
      const dn = tiets.filter((t) => t.coDeNghiChinhSua);
      if (dn.length) loi.push(`${dn.length} đề nghị chỉnh sửa chưa xử lý`);
      if (loi.length) return { ok: false, message: `Chưa thể xác nhận tuần: ${loi.join("; ")}.` };
      let next: Database = {
        ...d,
        soDauBaiTuan: d.soDauBaiTuan.map((s) =>
          s.maSoDauBaiTuan === maST
            ? { ...s, trangThai: "GVCN đã xác nhận", thoiDiemXacNhanGVCN: nowISO() }
            : s,
        ),
      };
      let them = "";
      if (so.trangThai === "Yêu cầu chỉnh sửa") {
        const pv = phamVi[so.maSoDauBai] ?? [];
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
          };
          setPhamVi((p) => ({ ...p, [so.maSoDauBai]: [] }));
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
    },
    [can, commit, me, phamVi],
  );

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
    };
    setPhamVi((p) => ({ ...p, [maSo]: Array.from(new Set([...(p[maSo] ?? []), ...tuan])) }));
    const gvbm = new Set(
      d.tietDay.filter((t) => tietSet.has(t.maTietDay)).map((t) => t.maGiaoVien),
    );
    const nhan = [lop.maGiaoVien, ...gvbm].map(tkCuaGV).filter(Boolean) as string[];
    const lienKet = `/so-dau-bai/${maSo}`;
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

  const tuChoiSo: Ctx["tuChoiSo"] = useCallback(
    (maSo, lyDo, tuan, tiet) => {
      if (!can("sodaubai.tuchoi")) return { ok: false, message: "Bạn không có quyền từ chối sổ." };
      return traLai(maSo, lyDo, tuan, tiet, "tuchoi");
    },
    [can, commit, me, role],
  );

  const moKhoaSo: Ctx["moKhoaSo"] = useCallback(
    (maSo, lyDo, tuan, tiet) => {
      if (!can("sodaubai.mokhoa")) return { ok: false, message: "Bạn không có quyền mở khóa sổ." };
      return traLai(maSo, lyDo, tuan, tiet, "mokhoa");
    },
    [can, commit, me, role],
  );

  const xacNhanSoNamHoc = useCallback(
    (maSo: string) => {
      const d = ref.current;
      const x = ixNow();
      const so = x.so.get(maSo);
      if (!so || !me || !can("sodaubai.xacnhan"))
        return { ok: false, message: "Bạn không có quyền xác nhận sổ." };
      const lop = x.lop.get(so.maLop)!;
      const nh = x.nam.get(lop.maNamHoc)!;
      const loi: string[] = [];
      if (todayISO() <= nh.ngayKetThuc)
        loi.push(`năm học kết thúc ngày ${fmtDate(nh.ngayKetThuc)}`);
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
                  thoiDiemXacNhanBGH: nowISO(),
                  maTaiKhoan: me.tk.maTaiKhoan,
                }
              : s,
          ),
        },
        {
          hanhDong: "Xác nhận sổ đầu bài năm học",
          doiTuong: "SO_DAU_BAI",
          maDoiTuong: maSo,
          noiDung: `Lớp ${lop.tenLop} năm học ${nh.tenNamHoc}`,
        },
      );
      setPhamVi((p) => ({ ...p, [maSo]: [] }));
      return { ok: true, message: `Đã xác nhận sổ đầu bài lớp ${lop.tenLop}.` };
    },
    [can, commit, me],
  );

  const khoaSo = useCallback(
    (maSo: string) => {
      const d = ref.current;
      const x = ixNow();
      const so = x.so.get(maSo);
      if (!so || !can("sodaubai.khoa"))
        return { ok: false, message: "Bạn không có quyền khóa sổ." };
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
    },
    [can, commit],
  );

  // -------------------------------------------------------------- Báo cáo, thông báo
  const ghiLichSuXuat: Ctx["ghiLichSuXuat"] = useCallback(
    (f) => {
      const d = ref.current;
      const ma = `LS${Date.now()}`;
      commit(
        {
          ...d,
          lichSuXuat: [
            { maLichSu: ma, thoiDiemXuat: nowISO(), maTaiKhoan: meId ?? "", ...f },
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
    },
    [commit, meId],
  );

  const danhDauDaDoc = useCallback((ma: string) => {
    const d = ref.current;
    const next = {
      ...d,
      thongBao: d.thongBao.map((t) => (t.maThongBao === ma ? { ...t, daDoc: true } : t)),
    };
    ref.current = next;
    setDb(next);
  }, []);

  const docTatCa = useCallback(() => {
    const d = ref.current;
    const next = {
      ...d,
      thongBao: d.thongBao.map((t) => (t.maTaiKhoan === meId ? { ...t, daDoc: true } : t)),
    };
    ref.current = next;
    setDb(next);
  }, [meId]);

  const resetDuLieu = useCallback(() => {
    const d = taoDuLieuMau();
    ref.current = d;
    setDb(d);
    setPhamVi(phamViMau(d));
    setMeId(null);
  }, []);

  const setNamHoc = useCallback((ma: string) => {
    setMaNamHoc(ma);
    setMaHocKy(hkMacDinh(ma));
  }, []);

  const value: Ctx = {
    db,
    ix,
    me,
    role,
    can,
    maNamHoc,
    maHocKy,
    setNamHoc,
    setHocKy: setMaHocKy,
    namHoc,
    hocKy,
    namHocHienTai: db.namHoc.find((n) => n.trangThai === "Đang diễn ra"),
    view,
    phamVi,
    soDuocXem,
    lopChuNhiem,
    lopGiangDay,
    dangNhap,
    doiMatKhau,
    dangXuat,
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
    luuLop,
    luuMonHoc,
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
    resetDuLieu,
    sanSang,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used inside AppStateProvider");
  return ctx;
}

export { addDays };
