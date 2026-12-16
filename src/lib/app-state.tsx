/**
 * Trạng thái ứng dụng phía trình duyệt.
 * - Dữ liệu được nạp từ máy chủ (Lovable Cloud – PostgreSQL) theo phạm vi của người đăng nhập.
 * - Mỗi thao tác nghiệp vụ (src/lib/nghiep-vu.ts) chạy ngay trên trình duyệt để giao diện phản hồi tức thì,
 *   đồng thời được gửi lên máy chủ; máy chủ kiểm tra quyền, chạy lại, ghi CSDL và trả về kết quả chính thức.
 * - Định kỳ (và khi quay lại cửa sổ) hỏi máy chủ xem dữ liệu đã đổi chưa để cập nhật thao tác của người khác.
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
import { toast } from "sonner";
import { addDays, todayISO } from "./date";
import type { Database } from "./db";
import { apDung, laThayDoiRong } from "./dong-bo";
import { buildIndex, phamViCua, viewOf, type Idx, type NguoiDung, type TietView } from "./chi-muc";
import { nguoiDungCua, taoNghiepVu, type HanhDong, type TenHanhDong } from "./nghiep-vu";
import type { HocKy, KetQua, Lop, NamHoc, Permission, RoleCode, SoDauBai, TietDay } from "./types";
import {
  dangNhap as dangNhapMayChu,
  dangXuat as dangXuatMayChu,
  doiMatKhau as doiMatKhauMayChu,
  layDuLieu,
  napDuLieuMau as napDuLieuMauMayChu,
  thucHien,
  type DongBo,
  type KetQuaDangNhap,
  type PhanHoi,
  type PhienDangNhap,
} from "./he-thong.functions";

export type { TietView, NguoiDung, LoiTiet, LoiTaiKhoan, DuLieuTiet } from "./chi-muc";

const DB_RONG: Database = {
  taiKhoan: [],
  giaoVien: [],
  phanQuyen: [],
  nhatKy: [],
  thongBao: [],
  lichSuXuat: [],
  namHoc: [],
  hocKy: [],
  tuanHoc: [],
  ngayNghi: [],
  khoi: [],
  lop: [],
  monHoc: [],
  ppct: [],
  chiTietPPCT: [],
  tkb: [],
  chiTietTKB: [],
  tietDay: [],
  soDauBai: [],
  soDauBaiTuan: [],
  phamViChinhSua: [],
};

const NAM_HOC_RONG: NamHoc = {
  maNamHoc: "",
  tenNamHoc: "—",
  ngayBatDau: "",
  ngayKetThuc: "",
  trangThai: "Chưa bắt đầu",
};

/** Các thao tác chạy qua máy chủ (trừ đổi mật khẩu và kiểm tra quyền sửa tiết). */
type ThaoTac = Omit<HanhDong, "doiMatKhau" | "kiemTraCapNhatTiet">;

interface Ctx extends ThaoTac {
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
  // Xác thực (gọi máy chủ)
  dangNhap: (u: string, p: string) => Promise<KetQua & { canDoiMatKhau?: boolean }>;
  doiMatKhau: (moi: string, xacNhan: string, cu?: string) => Promise<KetQua>;
  dangXuat: () => void;
  kiemTraCapNhatTiet: HanhDong["kiemTraCapNhatTiet"];
  /** Nạp bộ dữ liệu mẫu vào CSDL trống (chỉ Quản trị viên). */
  napDuLieuMau: () => Promise<KetQua>;
  /** Đã nạp xong phiên đăng nhập và dữ liệu từ máy chủ. */
  sanSang: boolean;
}

const AppCtx = createContext<Ctx | null>(null);

const doc = <T,>(s: string) => JSON.parse(s) as T;
const CHU_KY_DONG_BO = 30_000;

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database>(DB_RONG);
  const ref = useRef(db);
  ref.current = db;
  /** Bản dữ liệu đã được máy chủ xác nhận và số phiên bản tương ứng. */
  const goc = useRef<Database>(DB_RONG);
  const phienBan = useRef(-1);
  /** Số thao tác đã gửi nhưng chưa có kết quả từ máy chủ. */
  const dangCho = useRef(0);
  const hangDoi = useRef<Promise<void>>(Promise.resolve());

  const [meId, setMeId] = useState<string | null>(null);
  const meRef = useRef(meId);
  meRef.current = meId;
  const [sanSang, setSanSang] = useState(false);
  const [maNamHoc, setMaNamHoc] = useState("");
  const [maHocKy, setMaHocKy] = useState("");

  // Học kỳ mặc định của một năm học: học kỳ đang diễn ra; năm chưa bắt đầu thì học kỳ đầu tiên;
  // năm đã qua thì học kỳ cuối.
  const hkMacDinh = (maNH: string, d: Database) => {
    const ds = d.hocKy
      .filter((h) => h.maNamHoc === maNH)
      .sort((x, y) => x.ngayBatDau.localeCompare(y.ngayBatDau));
    const homNay = todayISO();
    return (
      ds.find((h) => h.ngayBatDau <= homNay && homNay <= h.ngayKetThuc)?.maHocKy ??
      ds.find((h) => h.ngayBatDau > homNay)?.maHocKy ??
      ds.at(-1)?.maHocKy ??
      ""
    );
  };
  const chonNamMacDinh = useCallback((d: Database) => {
    const nh = d.namHoc.find((n) => n.trangThai === "Đang diễn ra") ?? d.namHoc.at(-1);
    setMaNamHoc(nh?.maNamHoc ?? "");
    setMaHocKy(nh ? hkMacDinh(nh.maNamHoc, d) : "");
  }, []);

  /** Nhận dữ liệu chính thức từ máy chủ. Chỉ thay dữ liệu đang hiển thị khi không còn thao tác chờ. */
  const nhan = useCallback((r: DongBo) => {
    if (r.db) goc.current = r.db;
    else if (r.thayDoi && !laThayDoiRong(r.thayDoi)) goc.current = apDung(goc.current, r.thayDoi);
    phienBan.current = r.phienBan;
    if (dangCho.current === 0 && ref.current !== goc.current) {
      ref.current = goc.current;
      setDb(goc.current);
    }
  }, []);

  const roiPhien = useCallback((thongBao?: string) => {
    if (thongBao) toast.error(thongBao);
    setMeId(null);
    goc.current = DB_RONG;
    ref.current = DB_RONG;
    phienBan.current = -1;
    setDb(DB_RONG);
  }, []);

  // Nạp phiên đăng nhập + dữ liệu khi mở ứng dụng.
  useEffect(() => {
    let huy = false;
    layDuLieu({ data: { phienBan: -1 } })
      .then((s) => {
        if (huy) return;
        const r = doc<PhienDangNhap>(s);
        if (r.maTaiKhoan && r.db) {
          nhan(r);
          chonNamMacDinh(r.db);
          setMeId(r.maTaiKhoan);
        }
      })
      .catch((e: unknown) => {
        console.error(e);
        toast.error("Không kết nối được máy chủ. Vui lòng tải lại trang.");
      })
      .finally(() => !huy && setSanSang(true));
    return () => {
      huy = true;
    };
  }, [nhan, chonNamMacDinh]);

  // Đồng bộ định kỳ và khi quay lại cửa sổ.
  const dongBo = useCallback(async () => {
    if (!meRef.current || dangCho.current > 0 || document.hidden) return;
    try {
      const r = doc<PhienDangNhap>(await layDuLieu({ data: { phienBan: phienBan.current } }));
      if (dangCho.current > 0) return;
      if (!r.maTaiKhoan) roiPhien("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
      else nhan(r);
    } catch {
      /* mạng chập chờn: thử lại ở lượt sau */
    }
  }, [nhan, roiPhien]);
  useEffect(() => {
    if (!meId) return;
    const t = setInterval(() => void dongBo(), CHU_KY_DONG_BO);
    const f = () => void dongBo();
    window.addEventListener("focus", f);
    document.addEventListener("visibilitychange", f);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", f);
      document.removeEventListener("visibilitychange", f);
    };
  }, [meId, dongBo]);

  /** Gửi một thao tác lên máy chủ (tuần tự, đúng thứ tự người dùng thực hiện). */
  const gui = useCallback(
    (ten: TenHanhDong, args: unknown[], kqCucBo: KetQua) => {
      dangCho.current++;
      hangDoi.current = hangDoi.current.then(async () => {
        try {
          const r = doc<PhanHoi>(
            await thucHien({ data: { ten, args, phienBan: phienBan.current } }),
          );
          dangCho.current--;
          if (r.hetPhien) {
            dangCho.current = 0;
            roiPhien(r.kq.message);
            return;
          }
          nhan(r);
          if (kqCucBo.ok && !r.kq.ok) toast.error(r.kq.message);
        } catch (e) {
          console.error(e);
          dangCho.current--;
          toast.error("Không lưu được thay đổi lên máy chủ. Dữ liệu sẽ được tải lại.");
          phienBan.current = -1;
          if (dangCho.current === 0) {
            ref.current = goc.current;
            setDb(goc.current);
            void dongBo();
          }
        }
      });
    },
    [nhan, roiPhien, dongBo],
  );

  /** Chạy thao tác trên dữ liệu đang hiển thị; nếu dữ liệu thay đổi thì gửi lên máy chủ. */
  const chay = useCallback(
    (ten: TenHanhDong, thamSo: unknown[]) => {
      let sau = ref.current;
      const nv = taoNghiepVu({
        layDb: () => sau,
        ghiDb: (d) => void (sau = d),
        meId: meRef.current,
      });
      const fn = nv[ten] as (...x: unknown[]) => KetQua;
      // Bỏ tham số thừa (vd. sự kiện click khi viết onClick={docTatCa}).
      const args = thamSo.slice(0, fn.length);
      const kq = fn(...args);
      if (sau !== ref.current) {
        ref.current = sau;
        setDb(sau);
        gui(ten, args, kq);
      }
      return kq;
    },
    [gui],
  );

  const thaoTac = useMemo(() => {
    const tao =
      <K extends keyof ThaoTac>(ten: K) =>
      (...args: Parameters<ThaoTac[K]>) =>
        chay(ten, args) as ReturnType<ThaoTac[K]>;
    return {
      capNhatHoSo: tao("capNhatHoSo"),
      themTaiKhoan: tao("themTaiKhoan"),
      capNhatTaiKhoan: tao("capNhatTaiKhoan"),
      doiTrangThaiTaiKhoan: tao("doiTrangThaiTaiKhoan"),
      datLaiMatKhau: tao("datLaiMatKhau"),
      capNhatQuyen: tao("capNhatQuyen"),
      luuNamHoc: tao("luuNamHoc"),
      luuHocKy: tao("luuHocKy"),
      luuTuanHoc: tao("luuTuanHoc"),
      themNgayNghi: tao("themNgayNghi"),
      xoaNgayNghi: tao("xoaNgayNghi"),
      luuLop: tao("luuLop"),
      xoaLop: tao("xoaLop"),
      suaNgayNghi: tao("suaNgayNghi"),
      khoiTaoNamHoc: tao("khoiTaoNamHoc"),
      luuMonHoc: tao("luuMonHoc"),
      xoaMonHoc: tao("xoaMonHoc"),
      nhapPPCT: tao("nhapPPCT"),
      nhapTKB: tao("nhapTKB"),
      hinhThanhTietDay: tao("hinhThanhTietDay"),
      luuTietDay: tao("luuTietDay"),
      xacNhanTietDay: tao("xacNhanTietDay"),
      deNghiChinhSua: tao("deNghiChinhSua"),
      choPhepChinhSua: tao("choPhepChinhSua"),
      khongChapNhan: tao("khongChapNhan"),
      xacNhanTuan: tao("xacNhanTuan"),
      tuChoiSo: tao("tuChoiSo"),
      xacNhanSoNamHoc: tao("xacNhanSoNamHoc"),
      khoaSo: tao("khoaSo"),
      moKhoaSo: tao("moKhoaSo"),
      ghiLichSuXuat: tao("ghiLichSuXuat"),
      danhDauDaDoc: tao("danhDauDaDoc"),
      docTatCa: tao("docTatCa"),
    } satisfies ThaoTac;
  }, [chay]);

  const kiemTraCapNhatTiet = useCallback(
    (t: TietView) =>
      taoNghiepVu({
        layDb: () => ref.current,
        ghiDb: () => {},
        meId: meRef.current,
      }).kiemTraCapNhatTiet(t),
    [],
  );

  // -------------------------------------------------------------- Xác thực
  const dangNhap = useCallback(
    async (u: string, p: string) => {
      try {
        const r = doc<KetQuaDangNhap>(await dangNhapMayChu({ data: { u, p } }));
        if (!r.ok) return r;
        dangCho.current = 0;
        nhan(r);
        if (r.db) chonNamMacDinh(r.db);
        setMeId(r.maTaiKhoan);
        return { ok: true, message: r.message, canDoiMatKhau: r.canDoiMatKhau };
      } catch (e) {
        console.error(e);
        return { ok: false, message: "Không kết nối được máy chủ. Vui lòng thử lại." };
      }
    },
    [nhan, chonNamMacDinh],
  );

  const dangXuat = useCallback(() => {
    void dangXuatMayChu().catch(() => {});
    roiPhien();
  }, [roiPhien]);

  const doiMatKhau = useCallback(
    async (moi: string, xacNhan: string, cu?: string) => {
      await hangDoi.current;
      try {
        const r = doc<PhanHoi>(
          await doiMatKhauMayChu({ data: { moi, xacNhan, cu, phienBan: phienBan.current } }),
        );
        if (r.hetPhien) {
          roiPhien(r.kq.message);
          return r.kq;
        }
        nhan(r);
        return r.kq;
      } catch (e) {
        console.error(e);
        return { ok: false, message: "Không kết nối được máy chủ. Vui lòng thử lại." };
      }
    },
    [nhan, roiPhien],
  );

  const napDuLieuMau = useCallback(async () => {
    await hangDoi.current;
    try {
      const r = doc<PhanHoi>(await napDuLieuMauMayChu());
      nhan(r);
      if (r.db) chonNamMacDinh(r.db);
      return r.kq;
    } catch (e) {
      console.error(e);
      return { ok: false, message: "Nạp dữ liệu mẫu không thành công. Vui lòng thử lại." };
    }
  }, [nhan, chonNamMacDinh]);

  // -------------------------------------------------------------- Dữ liệu dẫn xuất
  const ix = useMemo(() => buildIndex(db), [db]);
  const view = useCallback((t: TietDay) => viewOf(t, ix), [ix]);

  const me = useMemo<NguoiDung | null>(() => nguoiDungCua(db, meId), [db, meId]);
  const role = me?.role ?? null;
  const quyen = useMemo(
    () => new Set(db.phanQuyen.find((p) => p.maPhanQuyen === role)?.quyen ?? []),
    [db.phanQuyen, role],
  );
  const can = useCallback((p: Permission) => quyen.has(p), [quyen]);

  // Năm học đang chọn bị xóa / chưa có → chọn lại mặc định.
  useEffect(() => {
    if (maNamHoc ? !ix.nam.has(maNamHoc) : db.namHoc.length > 0) chonNamMacDinh(db);
  }, [db, ix, maNamHoc, chonNamMacDinh]);

  const namHienTai = db.namHoc.find((n) => n.trangThai === "Đang diễn ra");
  const namHoc = ix.nam.get(maNamHoc) ?? namHienTai ?? db.namHoc.at(-1) ?? NAM_HOC_RONG;
  const hocKy = ix.hk.get(maHocKy);

  const phamVi = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const s of db.soDauBai)
      if (s.trangThai === "Yêu cầu chỉnh sửa" || s.trangThai === "Đã mở khóa")
        out[s.maSoDauBai] = phamViCua(db, s.maSoDauBai);
    return out;
  }, [db]);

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
      if (t.maGiaoVien === me.gv.maGiaoVien) {
        const c = ix.ctTKB.get(t.maChiTietTKB);
        if (c) s.add(c.maLop);
      }
    return s;
  }, [db.chiTietTKB, db.tietDay, ix, me]);
  const soDuocXem = useMemo(() => {
    const cuaNam = db.soDauBai.filter((s) => ix.lop.get(s.maLop)?.maNamHoc === maNamHoc);
    if (can("sodaubai.xem.toantruong")) return cuaNam;
    if (can("sodaubai.xem.phancong"))
      return cuaNam.filter((s) => lopGiangDay.has(s.maLop) || s.maLop === lopChuNhiem?.maLop);
    return [];
  }, [can, db.soDauBai, ix, lopChuNhiem, lopGiangDay, maNamHoc]);

  const setNamHoc = useCallback((ma: string) => {
    setMaNamHoc(ma);
    setMaHocKy(hkMacDinh(ma, ref.current));
  }, []);
  const setHocKy = useCallback((ma: string) => {
    const hk = ref.current.hocKy.find((h) => h.maHocKy === ma);
    if (hk) setMaNamHoc(hk.maNamHoc);
    setMaHocKy(ma);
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
    setHocKy,
    namHoc,
    hocKy,
    namHocHienTai: namHienTai,
    view,
    phamVi,
    soDuocXem,
    lopChuNhiem,
    lopGiangDay,
    dangNhap,
    doiMatKhau,
    dangXuat,
    kiemTraCapNhatTiet,
    napDuLieuMau,
    ...thaoTac,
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
