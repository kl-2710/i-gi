/**
 * Khởi tạo năm học mới từ một năm học nguồn (yêu cầu 12/2026, mục 8).
 * Hàm thuần, dùng chung cho trình khởi tạo (xem trước) và nghiệp vụ `khoiTaoNamHoc` (ghi chính thức),
 * nên bản xem trước và dữ liệu được ghi luôn giống nhau.
 *
 * Quy tắc:
 *  - Lớp khối 6, 7, 8 của năm nguồn lên khối 7, 8, 9 (6A1 → 7A1); khối 9 ra trường.
 *  - Lớp 6 mới: số lượng gợi ý bằng khối 6 năm nguồn, cùng tên (6A1, 6A2…).
 *  - GVCN: theo lớp lên (mặc định) / giữ theo tên lớp / để trống.
 *  - Tuần học tạo tự động theo ngày học kỳ (nối tiếp số tuần qua các học kỳ).
 *  - PPCT chép theo học kỳ (thứ tự) + khối + môn. TKB, ngày nghỉ, sổ đầu bài không chép.
 *  - Dữ liệu năm nguồn không bị sửa.
 */
import { thuCua } from "./date";
import { deXuatTuan, type Database } from "./db";
import type { HocKy, Lop, NamHoc } from "./types";

export type CheDoGVCN = "theo-lop-len" | "theo-ten-lop" | "de-trong";

export const CHE_DO_GVCN: { ma: CheDoGVCN; ten: string; moTa: string }[] = [
  {
    ma: "theo-lop-len",
    ten: "Theo lớp lên",
    moTa: "GVCN của 6A1 năm trước tiếp tục chủ nhiệm 7A1. Lớp 6 mới để trống.",
  },
  {
    ma: "theo-ten-lop",
    ten: "Giữ theo tên lớp",
    moTa: "GVCN của 6A1 năm trước chủ nhiệm 6A1 mới (lứa học sinh mới).",
  },
  { ma: "de-trong", ten: "Để trống tất cả", moTa: "Phân công GVCN ở bước sau hoặc bổ sung sau." },
];

export const TEN_LOP_HOP_LE = /^[6-9][A-Z]\d{1,2}$/;

/** Một lớp của năm học mới (bản nháp). */
export interface LopNhap {
  tenLop: string;
  maKhoi: string;
  maGiaoVien: string | null;
  /** Lớp năm nguồn được kết chuyển lên; trống với lớp 6 mới hoặc lớp thêm tay. */
  maLopTruoc: string | null;
}

export interface HocKyNhap {
  tenHocKy: string;
  ngayBatDau: string;
  ngayKetThuc: string;
}

const soKhoi = (maKhoi: string) => Number(maKhoi.slice(1));

export const soSanhLop = (a: { maKhoi: string; tenLop: string }, b: typeof a) =>
  soKhoi(a.maKhoi) - soKhoi(b.maKhoi) || a.tenLop.localeCompare(b.tenLop, "vi", { numeric: true });

/** Cùng ngày tháng, cộng n năm (29/02 → 28/02). */
export function congNam(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const nam = y + n;
  const nhuan = (nam % 4 === 0 && nam % 100 !== 0) || nam % 400 === 0;
  const ngay = m === 2 && d === 29 && !nhuan ? 28 : d;
  return `${nam}-${String(m).padStart(2, "0")}-${String(ngay).padStart(2, "0")}`;
}

export const hocKyCua = (db: Database, maNamHoc: string) =>
  db.hocKy
    .filter((h) => h.maNamHoc === maNamHoc)
    .sort((a, b) => a.ngayBatDau.localeCompare(b.ngayBatDau));

/** Năm nguồn gợi ý: năm học gần nhất bắt đầu trước năm đích và đã có lớp. */
export function namNguonGoiY(db: Database, truocNgay?: string): NamHoc | undefined {
  return [...db.namHoc]
    .filter(
      (n) =>
        (!truocNgay || n.ngayBatDau < truocNgay) && db.lop.some((l) => l.maNamHoc === n.maNamHoc),
    )
    .sort((a, b) => b.ngayBatDau.localeCompare(a.ngayBatDau))[0];
}

/** Thông tin gợi ý cho năm học mới: năm kế tiếp năm nguồn, ngày giữ nguyên ngày tháng của năm nguồn. */
export function goiYNamMoi(db: Database, nguon: NamHoc) {
  const nam = Number(nguon.tenNamHoc.slice(5));
  return {
    tenNamHoc: `${nam}-${nam + 1}`,
    ngayBatDau: congNam(nguon.ngayBatDau, 1),
    ngayKetThuc: congNam(nguon.ngayKetThuc, 1),
    hocKy: hocKyCua(db, nguon.maNamHoc).map<HocKyNhap>((h) => ({
      tenHocKy: h.tenHocKy,
      ngayBatDau: congNam(h.ngayBatDau, 1),
      ngayKetThuc: congNam(h.ngayKetThuc, 1),
    })),
  };
}

/** Kiểm tra tên, thời gian năm học (dùng cho Năm học – Học kỳ và Khởi tạo năm học). */
export function kiemTraNamHoc(
  d: Pick<Database, "namHoc">,
  f: { maNamHoc?: string | undefined; tenNamHoc: string; ngayBatDau: string; ngayKetThuc: string },
): string | null {
  if (!/^\d{4}-\d{4}$/.test(f.tenNamHoc)) return "Tên năm học theo dạng yyyy-yyyy.";
  const [a, b] = f.tenNamHoc.split("-").map(Number);
  if (b !== a! + 1) return "Năm kết thúc phải lớn hơn năm bắt đầu 1 năm.";
  if (!f.ngayBatDau || !f.ngayKetThuc || f.ngayKetThuc <= f.ngayBatDau)
    return "Ngày kết thúc phải sau ngày bắt đầu.";
  if (d.namHoc.some((n) => n.tenNamHoc === f.tenNamHoc && n.maNamHoc !== f.maNamHoc))
    return "Năm học đã tồn tại.";
  if (
    d.namHoc.some(
      (n) =>
        n.maNamHoc !== f.maNamHoc &&
        !(f.ngayKetThuc < n.ngayBatDau || f.ngayBatDau > n.ngayKetThuc),
    )
  )
    return "Thời gian trùng với năm học khác.";
  return null;
}

/** Kiểm tra danh sách học kỳ của một năm học: tên, nằm trong năm, không chồng lấn. */
export function kiemTraHocKy(nam: { ngayBatDau: string; ngayKetThuc: string }, ds: HocKyNhap[]) {
  if (!ds.length) return "Năm học cần ít nhất một học kỳ.";
  const sx = [...ds].sort((x, y) => x.ngayBatDau.localeCompare(y.ngayBatDau));
  for (const [i, h] of sx.entries()) {
    if (!h.tenHocKy.trim()) return "Tên học kỳ không được để trống.";
    if (!h.ngayBatDau || !h.ngayKetThuc || h.ngayKetThuc <= h.ngayBatDau)
      return `${h.tenHocKy}: ngày kết thúc phải sau ngày bắt đầu.`;
    if (h.ngayBatDau < nam.ngayBatDau || h.ngayKetThuc > nam.ngayKetThuc)
      return `${h.tenHocKy} phải nằm trong thời gian của năm học.`;
    const sau = sx[i + 1];
    if (sau && sau.ngayBatDau <= h.ngayKetThuc)
      return `${h.tenHocKy} và ${sau.tenHocKy} bị chồng lấn.`;
  }
  if (new Set(ds.map((h) => h.tenHocKy.trim())).size !== ds.length) return "Tên học kỳ bị trùng.";
  return null;
}

/** Giáo viên có thể làm GVCN: tài khoản GVBM/GVCN đang hoạt động. */
export function giaoVienHopLe(db: Database) {
  const tk = new Map(db.taiKhoan.map((t) => [t.maTaiKhoan, t]));
  return db.giaoVien.filter((g) => {
    const t = tk.get(g.maTaiKhoan);
    return (
      t && (t.maPhanQuyen === "GVBM" || t.maPhanQuyen === "GVCN") && t.trangThai === "Hoạt động"
    );
  });
}

/**
 * GVCN gợi ý cho một lớp mới theo chế độ: theo lớp lên = GVCN của lớp năm trước; giữ theo tên lớp =
 * GVCN của lớp cùng tên năm trước; để trống = không gợi ý. Bỏ qua giáo viên đã ngừng hoạt động.
 */
export function gvcnTheoCheDo(
  db: Database,
  maNamNguon: string,
  cheDo: CheDoGVCN,
  l: Pick<LopNhap, "tenLop" | "maLopTruoc">,
): string | null {
  let ma: string | null | undefined = null;
  if (cheDo === "theo-lop-len" && l.maLopTruoc)
    ma = db.lop.find((x) => x.maLop === l.maLopTruoc)?.maGiaoVien;
  else if (cheDo === "theo-ten-lop")
    ma = db.lop.find((x) => x.maNamHoc === maNamNguon && x.tenLop === l.tenLop)?.maGiaoVien;
  return ma && giaoVienHopLe(db).some((g) => g.maGiaoVien === ma) ? ma : null;
}

/** Bảng kết chuyển lớp từ năm nguồn sang năm mới, kèm GVCN theo chế độ đã chọn. */
export function ketChuyenLop(db: Database, maNamNguon: string, cheDo: CheDoGVCN): LopNhap[] {
  const cu = db.lop.filter((l) => l.maNamHoc === maNamNguon).sort(soSanhLop);
  const out: LopNhap[] = [];
  for (const l of cu) {
    const k = soKhoi(l.maKhoi);
    if (k < 6 || k > 8) continue; // khối 9 ra trường
    out.push({
      tenLop: `${k + 1}${l.tenLop.slice(1)}`,
      maKhoi: `K${k + 1}`,
      maGiaoVien: null,
      maLopTruoc: l.maLop,
    });
  }
  for (const l of cu.filter((x) => x.maKhoi === "K6"))
    out.push({ tenLop: l.tenLop, maKhoi: "K6", maGiaoVien: null, maLopTruoc: null });
  for (const l of out) l.maGiaoVien = gvcnTheoCheDo(db, maNamNguon, cheDo, l);
  return out.sort(soSanhLop);
}

/** Lỗi của một dòng lớp nháp: lỗi về lớp (tên, khối, lớp năm trước) và lỗi về GVCN. */
export type LoiLop = { lop?: string; gv?: string };

/** Kiểm tra danh sách lớp nháp; trả về lỗi theo chỉ số dòng. */
export function kiemTraLop(db: Database, maNamNguon: string | null, ds: LopNhap[]) {
  const loi = new Map<number, LoiLop>();
  const dat = (i: number, k: keyof LoiLop, m: string) => loi.set(i, { ...loi.get(i), [k]: m });
  const ten = new Map<string, number>();
  const gvDung = new Map<string, number>();
  const truocDung = new Map<string, number>();
  const hopLe = new Set(giaoVienHopLe(db).map((g) => g.maGiaoVien));
  ds.forEach((l, i) => {
    const t = l.tenLop.trim().toUpperCase();
    if (!TEN_LOP_HOP_LE.test(t)) dat(i, "lop", "Tên lớp theo dạng 6A1, 7A2…");
    else if (t[0] !== l.maKhoi.slice(1)) dat(i, "lop", "Tên lớp không khớp với khối.");
    else if (ten.has(t)) dat(i, "lop", `Trùng tên với lớp ở dòng ${ten.get(t)! + 1}.`);
    else ten.set(t, i);
    if (l.maLopTruoc) {
      const truoc = db.lop.find((x) => x.maLop === l.maLopTruoc);
      if (!truoc || truoc.maNamHoc !== maNamNguon) dat(i, "lop", "Lớp năm trước không hợp lệ.");
      else if (soKhoi(truoc.maKhoi) + 1 !== soKhoi(l.maKhoi))
        dat(i, "lop", `Lớp ${truoc.tenLop} chỉ lên được khối ${soKhoi(truoc.maKhoi) + 1}.`);
      else if (truocDung.has(l.maLopTruoc))
        dat(
          i,
          "lop",
          `Lớp ${truoc.tenLop} đã được kết chuyển ở dòng ${truocDung.get(l.maLopTruoc)! + 1}.`,
        );
      else truocDung.set(l.maLopTruoc, i);
    }
    if (l.maGiaoVien) {
      if (!hopLe.has(l.maGiaoVien)) dat(i, "gv", "Giáo viên không còn hoạt động.");
      else if (gvDung.has(l.maGiaoVien))
        dat(i, "gv", `Giáo viên đã chủ nhiệm lớp ${ds[gvDung.get(l.maGiaoVien)!]!.tenLop}.`);
      else gvDung.set(l.maGiaoVien, i);
    }
  });
  return loi;
}

/** Học kỳ đích: có sẵn (năm học đã tạo) hoặc mới (nhập trong trình khởi tạo). */
export type HocKyDich = HocKyNhap & { maHocKy: string };

/** Mã học kỳ thứ i (0, 1…) của năm học, theo cách đặt mã của màn hình Năm học – Học kỳ. */
export const maHocKyMoi = (maNamHoc: string, i: number) => `HK${i + 1}-${maNamHoc.slice(2)}`;

/**
 * Tuần học của các học kỳ đích: giữ tuần đã có, học kỳ chưa có tuần thì tạo theo ngày học kỳ.
 * Số tuần nối tiếp qua các học kỳ; bỏ phần lẻ 1 ngày rơi vào cuối tuần, gộp phần lẻ 1 ngày cuối học kỳ
 * vào tuần trước (CSDL yêu cầu ngày kết thúc sau ngày bắt đầu).
 */
export function keHoachTuan(db: Database, maNamHoc: string, hk: HocKyDich[]) {
  let tiep = 1;
  return hk.map((h) => {
    const coSan = db.tuanHoc
      .filter((t) => t.maHocKy === h.maHocKy)
      .sort((a, b) => a.soTuan - b.soTuan);
    if (coSan.length) {
      tiep = coSan.at(-1)!.soTuan + 1;
      return { maHocKy: h.maHocKy, coSan: true, tuan: coSan };
    }
    const ds = deXuatTuan(h.ngayBatDau, h.ngayKetThuc, 1).filter(
      (t) => !(t.ngayBatDau === t.ngayKetThuc && thuCua(t.ngayBatDau) >= 7),
    );
    const gon: typeof ds = [];
    for (const t of ds) {
      if (t.ngayBatDau === t.ngayKetThuc && gon.length) gon.at(-1)!.ngayKetThuc = t.ngayKetThuc;
      else if (t.ngayBatDau < t.ngayKetThuc) gon.push({ ...t });
    }
    const tuan = gon.map((t) => {
      const so = tiep++;
      return {
        maTuanHoc: `T${maNamHoc.slice(2)}-${String(so).padStart(2, "0")}`,
        soTuan: so,
        ngayBatDau: t.ngayBatDau,
        ngayKetThuc: t.ngayKetThuc,
        maHocKy: h.maHocKy,
      };
    });
    return { maHocKy: h.maHocKy, coSan: false, tuan };
  });
}

/** PPCT sẽ chép: học kỳ thứ i của năm nguồn → học kỳ thứ i của năm đích, cùng khối + môn, chưa có ở đích. */
export function keHoachPPCT(db: Database, maNamNguon: string, hk: { maHocKy: string }[]) {
  const nguon = hocKyCua(db, maNamNguon);
  const soDong = new Map<string, number>();
  for (const c of db.chiTietPPCT) soDong.set(c.maPPCT, (soDong.get(c.maPPCT) ?? 0) + 1);
  const out: { ppct: Database["ppct"][number]; maHocKyDich: string; soTiet: number }[] = [];
  hk.forEach((h, i) => {
    const hkNguon: HocKy | undefined = nguon[i];
    if (!hkNguon) return;
    for (const p of db.ppct.filter((x) => x.maHocKy === hkNguon.maHocKy)) {
      const daCo = db.ppct.some(
        (x) => x.maHocKy === h.maHocKy && x.maKhoi === p.maKhoi && x.maMonHoc === p.maMonHoc,
      );
      if (!daCo) out.push({ ppct: p, maHocKyDich: h.maHocKy, soTiet: soDong.get(p.maPPCT) ?? 0 });
    }
  });
  return out;
}

/** Năm học có thể làm năm đích: đã tạo nhưng chưa có lớp. */
export const namChuaCoLop = (db: Database) =>
  db.namHoc.filter((n) => !db.lop.some((l: Lop) => l.maNamHoc === n.maNamHoc));
