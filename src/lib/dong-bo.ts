/**
 * Đồng bộ dữ liệu giữa trình duyệt và máy chủ: mô tả các bảng, so sánh hai bản dữ liệu
 * thành "thay đổi" (thêm/sửa, xóa theo khóa chính) và áp thay đổi vào một bản dữ liệu.
 * Dùng chung cho cả hai phía nên không được import mã chỉ chạy trên máy chủ.
 */
import type { Database } from "./db";
import { QUYEN } from "./permissions";
import type { Permission } from "./types";

/** Tên các danh sách trong Database, theo thứ tự cha trước – con sau (để ghi đúng khóa ngoại). */
export const THU_TU_BANG = [
  "phanQuyen",
  "taiKhoan",
  "giaoVien",
  "nhatKy",
  "thongBao",
  "lichSuXuat",
  "namHoc",
  "hocKy",
  "tuanHoc",
  "ngayNghi",
  "khoi",
  "lop",
  "monHoc",
  "ppct",
  "chiTietPPCT",
  "tkb",
  "chiTietTKB",
  "soDauBai",
  "soDauBaiTuan",
  "tietDay",
  "phamViChinhSua",
] as const satisfies readonly (keyof Database)[];

export type TenBang = (typeof THU_TU_BANG)[number];

/** Khóa chính của từng danh sách. */
export const KHOA: Record<TenBang, string> = {
  phanQuyen: "maPhanQuyen",
  taiKhoan: "maTaiKhoan",
  giaoVien: "maGiaoVien",
  nhatKy: "maNhatKy",
  thongBao: "maThongBao",
  lichSuXuat: "maLichSu",
  namHoc: "maNamHoc",
  hocKy: "maHocKy",
  tuanHoc: "maTuanHoc",
  ngayNghi: "maNgayNghi",
  khoi: "maKhoi",
  lop: "maLop",
  monHoc: "maMonHoc",
  ppct: "maPPCT",
  chiTietPPCT: "maChiTietPPCT",
  tkb: "maTKB",
  chiTietTKB: "maChiTietTKB",
  soDauBai: "maSoDauBai",
  soDauBaiTuan: "maSoDauBaiTuan",
  tietDay: "maTietDay",
  phamViChinhSua: "maPhamVi",
};

/** Tên bảng trong cơ sở dữ liệu (theo PTTKHT mục 3.3, viết thường). */
export const TEN_BANG_CSDL: Record<TenBang, string> = {
  phanQuyen: "pq",
  taiKhoan: "tai_khoan",
  giaoVien: "giao_vien",
  nhatKy: "nhat_ky_thao_tac",
  thongBao: "thong_bao",
  lichSuXuat: "lich_su_xuat_bao_cao",
  namHoc: "nam_hoc",
  hocKy: "hoc_ky",
  tuanHoc: "tuan_hoc",
  ngayNghi: "ngay_nghi",
  khoi: "khoi",
  lop: "lop",
  monHoc: "mon_hoc",
  ppct: "ppct",
  chiTietPPCT: "chi_tiet_ppct",
  tkb: "tkb",
  chiTietTKB: "chi_tiet_tkb",
  soDauBai: "so_dau_bai",
  soDauBaiTuan: "so_dau_bai_tuan",
  tietDay: "tiet_day",
  phamViChinhSua: "pham_vi_chinh_sua",
};

/** Các cột của từng bảng (tên thuộc tính trong ứng dụng). */
export const COT: Record<TenBang, string[]> = {
  phanQuyen: ["maPhanQuyen", "tenPhanQuyen"],
  taiKhoan: [
    "maTaiKhoan",
    "tenDangNhap",
    "matKhau",
    "soDienThoai",
    "trangThai",
    "yeuCauDoiMatKhau",
    "maPhanQuyen",
  ],
  giaoVien: ["maGiaoVien", "tenGiaoVien", "maTaiKhoan"],
  nhatKy: ["maNhatKy", "thoiDiem", "hanhDong", "doiTuong", "maDoiTuong", "noiDung", "maTaiKhoan"],
  thongBao: ["maThongBao", "tieuDe", "noiDung", "thoiDiemGui", "daDoc", "lienKet", "maTaiKhoan"],
  lichSuXuat: [
    "maLichSu",
    "loaiBaoCao",
    "phamViDuLieu",
    "dinhDangTep",
    "tenTep",
    "thoiDiemXuat",
    "maTaiKhoan",
  ],
  namHoc: ["maNamHoc", "tenNamHoc", "ngayBatDau", "ngayKetThuc", "trangThai"],
  hocKy: ["maHocKy", "tenHocKy", "ngayBatDau", "ngayKetThuc", "trangThai", "maNamHoc"],
  tuanHoc: ["maTuanHoc", "soTuan", "ngayBatDau", "ngayKetThuc", "maHocKy"],
  ngayNghi: ["maNgayNghi", "ngayNghi", "lyDo", "maNamHoc"],
  khoi: ["maKhoi", "tenKhoi"],
  lop: ["maLop", "tenLop", "maKhoi", "maNamHoc", "maGiaoVien", "maLopTruoc"],
  monHoc: ["maMonHoc", "tenMonHoc"],
  ppct: ["maPPCT", "tepPPCT", "maHocKy", "maKhoi", "maMonHoc"],
  chiTietPPCT: ["maChiTietPPCT", "soThuTuTiet", "noiDungBaiDay", "maPPCT"],
  tkb: ["maTKB", "tepTKB", "ngayApDung", "maHocKy"],
  chiTietTKB: ["maChiTietTKB", "thu", "tiet", "maTKB", "maLop", "maMonHoc", "maGiaoVien"],
  soDauBai: ["maSoDauBai", "trangThai", "lyDo", "thoiDiemXacNhanBGH", "maLop", "maTaiKhoan"],
  soDauBaiTuan: ["maSoDauBaiTuan", "trangThai", "thoiDiemXacNhanGVCN", "maSoDauBai", "maTuanHoc"],
  tietDay: [
    "maTietDay",
    "ngayDay",
    "soVangCoPhep",
    "soVangKhongPhep",
    "nhanXet",
    "diemTietDay",
    "xepLoai",
    "trangThai",
    "thoiDiemXacNhan",
    "coDeNghiChinhSua",
    "lyDoDeNghiSua",
    "thoiDiemDeNghiSua",
    "lyDoChinhSua",
    "maChiTietTKB",
    "maChiTietPPCT",
    "maGiaoVien",
    "maSoDauBaiTuan",
  ],
  phamViChinhSua: ["maPhamVi", "maSoDauBai", "maSoDauBaiTuan"],
};

/** maTaiKhoan → ma_tai_khoan; maPPCT → ma_ppct; thoiDiemXacNhanBGH → thoi_diem_xac_nhan_bgh. */
export const sangCot = (s: string) => s.replace(/[A-Z]+/g, (m) => `_${m.toLowerCase()}`);

/** Mã quyền trong CSDL (VARCHAR(10)) ↔ khóa quyền dùng trong ứng dụng. */
export const MA_QUYEN: Record<Permission, string> = Object.fromEntries(
  QUYEN.map((q, i) => [q.maQuyen, `Q${String(i + 1).padStart(2, "0")}`]),
) as Record<Permission, string>;
export const KHOA_QUYEN: Record<string, Permission> = Object.fromEntries(
  Object.entries(MA_QUYEN).map(([k, v]) => [v, k as Permission]),
);

const MOI_LEN_DAU = new Set<TenBang>(["nhatKy", "thongBao", "lichSuXuat"]);

export type ThayDoi = Partial<Record<TenBang, { ghi: Record<string, unknown>[]; xoa: string[] }>>;

/** So sánh hai dòng theo từng trường (không phụ thuộc thứ tự thuộc tính; null ≡ thiếu). */
function giong(a: Record<string, unknown>, b: Record<string, unknown>) {
  if (a === b) return true;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k] ?? null;
    const y = b[k] ?? null;
    if (x === y) continue;
    if (typeof x !== "object" || typeof y !== "object" || JSON.stringify(x) !== JSON.stringify(y))
      return false;
  }
  return true;
}

/** So sánh hai bản dữ liệu: dòng mới/khác → ghi; dòng mất → xóa. Danh sách giữ nguyên tham chiếu được bỏ qua nhanh. */
export function soSanh(truoc: Database, sau: Database): ThayDoi {
  const out: ThayDoi = {};
  for (const b of THU_TU_BANG) {
    const A = truoc[b] as unknown as Record<string, unknown>[];
    const B = sau[b] as unknown as Record<string, unknown>[];
    if (A === B) continue;
    const k = KHOA[b];
    const cu = new Map(A.map((r) => [r[k] as string, r]));
    const ghi: Record<string, unknown>[] = [];
    const con = new Set<string>();
    for (const r of B) {
      const id = r[k] as string;
      con.add(id);
      const o = cu.get(id);
      if (o !== r && (!o || !giong(o, r))) ghi.push(r);
    }
    const xoa = A.map((r) => r[k] as string).filter((id) => !con.has(id));
    if (ghi.length || xoa.length) out[b] = { ghi, xoa };
  }
  return out;
}

/** Áp thay đổi vào một bản dữ liệu (thêm/sửa theo khóa chính, xóa theo danh sách mã). */
export function apDung(db: Database, td: ThayDoi): Database {
  const next = { ...db } as Record<TenBang, unknown[]>;
  for (const b of THU_TU_BANG) {
    const t = td[b];
    if (!t) continue;
    const k = KHOA[b];
    const xoa = new Set(t.xoa);
    const ghi = new Map(t.ghi.map((r) => [r[k] as string, r]));
    const ds = (db[b] as unknown as Record<string, unknown>[])
      .filter((r) => !xoa.has(r[k] as string))
      .map((r) => {
        const m = ghi.get(r[k] as string);
        if (m) ghi.delete(r[k] as string);
        return m ?? r;
      });
    // Nhật ký, thông báo, lịch sử xuất: bản ghi mới đứng đầu danh sách.
    next[b] = MOI_LEN_DAU.has(b) ? [...ghi.values(), ...ds] : [...ds, ...ghi.values()];
  }
  return next as unknown as Database;
}

export function laThayDoiRong(td: ThayDoi) {
  return Object.keys(td).length === 0;
}
