/**
 * Truy cập cơ sở dữ liệu (Lovable Cloud – PostgreSQL) bằng khóa service_role, chỉ chạy trên máy chủ.
 * - docDuLieu: đọc toàn bộ dữ liệu (có bộ nhớ đệm theo số phiên bản).
 * - ghiThayDoi: ghi một gói thay đổi, kiểm tra phiên bản để không ghi đè thao tác của người khác.
 * - locTheoVaiTro: chỉ trả về phần dữ liệu người dùng được phép xem.
 */
import { trangThaiTheoNgay } from "@/lib/date";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/lib/db";
import {
  COT,
  KHOA,
  KHOA_QUYEN,
  MA_QUYEN,
  THU_TU_BANG,
  sangCot,
  type TenBang,
  type ThayDoi,
} from "@/lib/dong-bo";
import type { Permission, RoleCode } from "@/lib/types";
import { bamMatKhau, laBam } from "./mat-khau";

type LoiRpc = { message: string; code?: string } | null;
type Rpc = (
  fn: string,
  args?: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: LoiRpc }>;

async function goi<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await (supabaseAdmin as unknown as { rpc: Rpc }).rpc(fn, args);
  if (error) {
    if (error.code === "40001" || error.message.includes("XUNG_DOT")) throw new XungDot();
    throw new Error(`Lỗi cơ sở dữ liệu (${fn}): ${error.message}`);
  }
  return data as T;
}

/** Dữ liệu đã bị người khác thay đổi giữa lúc đọc và lúc ghi. */
export class XungDot extends Error {
  constructor() {
    super("XUNG_DOT");
  }
}

// ------------------------------------------------------------------ Đọc
type Bo = { phienBan: number; db: Database };
let dem: Bo | undefined;

const COT_THOI_DIEM = new Set([
  "thoiDiem",
  "thoiDiemGui",
  "thoiDiemXuat",
  "thoiDiemXacNhan",
  "thoiDiemDeNghiSua",
  "thoiDiemXacNhanGVCN",
  "thoiDiemXacNhanBGH",
]);

function chuanHoa(raw: Record<string, unknown>): Bo {
  const db = {} as Record<TenBang, unknown[]>;
  for (const b of THU_TU_BANG) {
    const ds = (raw[b] ?? []) as Record<string, unknown>[];
    db[b] = ds.map((r) => {
      for (const k of Object.keys(r)) {
        const v = r[k];
        if (COT_THOI_DIEM.has(k) && typeof v === "string") r[k] = new Date(v).toISOString();
        else if (k === "diemTietDay" && typeof v === "string") r[k] = Number(v);
      }
      if (b === "phanQuyen")
        r["quyen"] = ((r["quyen"] ?? []) as string[]).map((m) => KHOA_QUYEN[m]).filter(Boolean);
      // Trạng thái năm học, học kỳ luôn tính theo ngày hôm nay (giá trị lưu trong CSDL có thể đã cũ).
      if ((b === "namHoc" || b === "hocKy") && r["ngayBatDau"] && r["ngayKetThuc"])
        r["trangThai"] = trangThaiTheoNgay(String(r["ngayBatDau"]), String(r["ngayKetThuc"]));
      return r;
    });
  }
  return { phienBan: Number(raw["phienBan"] ?? 0), db: db as unknown as Database };
}

/** Toàn bộ dữ liệu hiện tại (mật khẩu để trống). Dùng chung bộ nhớ đệm nếu phiên bản chưa đổi. */
export async function docDuLieu(): Promise<Bo> {
  if (dem) {
    const pb = Number(await goi<number>("phien_ban"));
    if (pb === dem.phienBan) return dem;
  }
  dem = chuanHoa(await goi<Record<string, unknown>>("tai_du_lieu"));
  return dem;
}

export function boDem() {
  dem = undefined;
}

/** Mật khẩu đã băm của một tài khoản (tìm theo tên đăng nhập hoặc mã tài khoản). */
export async function layMatKhau(ten: string) {
  const ds = await goi<{ ma_tai_khoan: string; mat_khau: string; trang_thai: string }[]>(
    "lay_mat_khau",
    { p_ten: ten },
  );
  return ds[0] ?? null;
}

// ------------------------------------------------------------------ Ghi
const CO_GOI = 4000;

/**
 * Ghi thay đổi trong một giao dịch. Gói rất lớn (nạp dữ liệu mẫu, hình thành tiết dạy cả học kỳ) được chia
 * thành nhiều phần (đúng thứ tự cha → con) để không vượt giới hạn kích thước một yêu cầu, gửi vào bảng tạm
 * rồi áp dụng tất cả cùng lúc.
 * Trả về số phiên bản mới.
 */
export async function ghiThayDoi(
  td: ThayDoi,
  phienBan: number,
  sau: Database,
  bamSan?: Map<string, string>,
): Promise<number> {
  const goiTin: Record<string, { ghi: Record<string, unknown>[]; xoa: string[] }>[] = [{}];
  let dem0 = 0;
  for (const b of THU_TU_BANG) {
    const t = td[b];
    if (!t) continue;
    const dong: Record<string, unknown>[] = [];
    for (const r of t.ghi) {
      const o: Record<string, unknown> = {};
      for (const c of COT[b]) o[sangCot(c)] = r[c] ?? null;
      if (b === "taiKhoan") {
        const mk = String(r["matKhau"] ?? "");
        o["mat_khau"] = !mk || laBam(mk) ? mk : (bamSan?.get(mk) ?? (await bamMatKhau(mk)));
      }
      if (b === "phanQuyen")
        o["quyen"] = ((r["quyen"] ?? []) as Permission[]).map((q) => MA_QUYEN[q]);
      dong.push(o);
    }
    goiTin[0]![b] = { ghi: [], xoa: t.xoa };
    for (let i = 0; i < dong.length; i += CO_GOI) {
      const phan = dong.slice(i, i + CO_GOI);
      if (dem0 + phan.length > CO_GOI && dem0 > 0) {
        goiTin.push({});
        dem0 = 0;
      }
      const cuoi = goiTin.at(-1)!;
      (cuoi[b] ??= { ghi: [], xoa: [] }).ghi.push(...phan);
      dem0 += phan.length;
    }
  }
  let pb: number;
  if (goiTin.length === 1) {
    pb = Number(await goi<number>("ap_dung_thay_doi", { p: goiTin[0], p_phien_ban: phienBan }));
  } else {
    // Gửi từng phần vào bảng tạm rồi áp dụng tất cả trong một giao dịch.
    const ma = crypto.randomUUID();
    for (const [i, p] of goiTin.entries())
      await goi("ghi_goi_tam", { p_ma_goi: ma, p_thu_tu: i, p });
    pb = Number(await goi<number>("ap_dung_goi_tam", { p_ma_goi: ma, p_phien_ban: phienBan }));
  }

  // Cập nhật bộ nhớ đệm bằng dữ liệu vừa ghi (không giữ mật khẩu).
  const doi = new Set((td.taiKhoan?.ghi ?? []).map((r) => r[KHOA.taiKhoan] as string));
  dem = {
    phienBan: pb,
    db: doi.size
      ? {
          ...sau,
          taiKhoan: sau.taiKhoan.map((t) => (doi.has(t.maTaiKhoan) ? { ...t, matKhau: "" } : t)),
        }
      : sau,
  };
  return pb;
}

// ------------------------------------------------------------------ Phạm vi xem dữ liệu
export interface NguoiThucHien {
  maTaiKhoan: string;
  maGiaoVien: string;
  role: RoleCode;
  quyen: Set<Permission>;
}

export function nguoiThucHien(db: Database, maTaiKhoan: string | null): NguoiThucHien | null {
  if (!maTaiKhoan) return null;
  const tk = db.taiKhoan.find((t) => t.maTaiKhoan === maTaiKhoan);
  if (!tk || tk.trangThai !== "Hoạt động") return null;
  const gv = db.giaoVien.find((g) => g.maTaiKhoan === maTaiKhoan);
  return {
    maTaiKhoan,
    maGiaoVien: gv?.maGiaoVien ?? "",
    role: tk.maPhanQuyen,
    quyen: new Set(db.phanQuyen.find((p) => p.maPhanQuyen === tk.maPhanQuyen)?.quyen ?? []),
  };
}

/** Phần dữ liệu người dùng được xem (PTTKHT: giáo viên chỉ xem sổ của lớp chủ nhiệm / lớp được phân công). */
export function locTheoVaiTro(db: Database, a: NguoiThucHien): Database {
  const out: Database = {
    ...db,
    taiKhoan: db.taiKhoan.map((t) => (t.matKhau ? { ...t, matKhau: "" } : t)),
    nhatKy: a.quyen.has("nhatky.xem") ? db.nhatKy : [],
    thongBao: db.thongBao.filter((t) => t.maTaiKhoan === a.maTaiKhoan),
    lichSuXuat:
      a.role === "QTV" || a.role === "BGH"
        ? db.lichSuXuat
        : db.lichSuXuat.filter((l) => l.maTaiKhoan === a.maTaiKhoan),
  };
  if (a.role !== "GVBM" && a.role !== "GVCN") return out;

  const lopTheoCt = new Map(db.chiTietTKB.map((c) => [c.maChiTietTKB, c.maLop]));
  const lop = new Set<string>();
  for (const l of db.lop) if (l.maGiaoVien === a.maGiaoVien) lop.add(l.maLop);
  for (const c of db.chiTietTKB) if (c.maGiaoVien === a.maGiaoVien) lop.add(c.maLop);
  for (const t of db.tietDay)
    if (t.maGiaoVien === a.maGiaoVien) {
      const m = lopTheoCt.get(t.maChiTietTKB);
      if (m) lop.add(m);
    }
  const so = db.soDauBai.filter((s) => lop.has(s.maLop));
  const maSo = new Set(so.map((s) => s.maSoDauBai));
  const soTuan = db.soDauBaiTuan.filter((s) => maSo.has(s.maSoDauBai));
  const maSoTuan = new Set(soTuan.map((s) => s.maSoDauBaiTuan));
  return {
    ...out,
    soDauBai: so,
    soDauBaiTuan: soTuan,
    phamViChinhSua: db.phamViChinhSua.filter((p) => maSo.has(p.maSoDauBai)),
    tietDay: db.tietDay.filter((t) => maSoTuan.has(t.maSoDauBaiTuan)),
  };
}
