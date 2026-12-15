/**
 * Kiểu dữ liệu bám theo thiết kế cơ sở dữ liệu (PTTKHT – Chương 3, mục 3.2.3 / 3.3).
 * Tên trường dùng camelCase của tên cột tương ứng để sau này nối với API.
 */

// ---------------------------------------------------------------- Phân quyền
/** Mã phân quyền (bảng PQ). Mỗi tài khoản thuộc đúng một phân quyền. */
export type RoleCode = "QTV" | "BGH" | "TPT" | "GVBM" | "GVCN";

export const ROLE_LABEL: Record<RoleCode, string> = {
  QTV: "Quản trị viên",
  BGH: "Ban Giám hiệu",
  TPT: "Tổng phụ trách",
  GVBM: "Giáo viên bộ môn",
  GVCN: "GVCN kiêm GVBM",
};

export const ROLE_FULL: Record<RoleCode, string> = {
  QTV: "Quản trị viên",
  BGH: "Ban Giám hiệu",
  TPT: "Tổng phụ trách",
  GVBM: "Giáo viên bộ môn",
  GVCN: "Giáo viên chủ nhiệm kiêm giáo viên bộ môn",
};

/** Mã quyền (bảng QUYEN). */
export type Permission =
  | "taikhoan.quanly"
  | "phanquyen.quanly"
  | "nhatky.xem"
  | "namhoc.quanly"
  | "tuanhoc.quanly"
  | "ngaynghi.quanly"
  | "danhmuc.xem"
  | "danhmuc.quanly"
  | "ppct.nhap"
  | "tkb.nhap"
  | "tietday.hinhthanh"
  | "sodaubai.xem.toantruong"
  | "sodaubai.xem.phancong"
  | "tietday.capnhat"
  | "tietday.denghi"
  | "tietday.chophep"
  | "sotuan.xacnhan"
  | "sodaubai.tuchoi"
  | "sodaubai.xacnhan"
  | "sodaubai.khoa"
  | "sodaubai.mokhoa"
  | "baocao.xem"
  | "baocao.xuat"
  | "monhoc.quanly";

export interface Quyen {
  maQuyen: Permission;
  tenQuyen: string;
  tenNhomChucNang: string;
  moTa: string;
}

export interface PhanQuyen {
  maPhanQuyen: RoleCode;
  tenPhanQuyen: string;
  quyen: Permission[]; // PQ_QUYEN
}

// ---------------------------------------------------------------- Tài khoản
export type TrangThaiTaiKhoan = "Hoạt động" | "Ngừng hoạt động";

export interface TaiKhoan {
  maTaiKhoan: string;
  tenDangNhap: string;
  /** Mật khẩu mô phỏng (bản thật lưu chuỗi băm). */
  matKhau: string;
  soDienThoai: string;
  trangThai: TrangThaiTaiKhoan;
  yeuCauDoiMatKhau: boolean;
  maPhanQuyen: RoleCode;
}

export interface GiaoVien {
  maGiaoVien: string;
  tenGiaoVien: string;
  maTaiKhoan: string;
}

export interface NhatKy {
  maNhatKy: string;
  thoiDiem: string; // ISO
  hanhDong: string;
  doiTuong: string;
  maDoiTuong: string;
  noiDung: string;
  maTaiKhoan: string;
}

export interface ThongBao {
  maThongBao: string;
  tieuDe: string;
  noiDung: string;
  thoiDiemGui: string; // ISO
  daDoc: boolean;
  maTaiKhoan: string;
  /** Đường dẫn tới màn hình liên quan (cột lien_ket), có thể trống. */
  lienKet?: string | null | undefined;
}

export interface LichSuXuatBaoCao {
  maLichSu: string;
  loaiBaoCao: string;
  phamViDuLieu: string;
  dinhDangTep: "Excel" | "PDF" | "Word";
  tenTep: string;
  thoiDiemXuat: string;
  maTaiKhoan: string;
}

// ---------------------------------------------------------------- Thời gian học
export type TrangThaiThoiGian = "Chưa bắt đầu" | "Đang diễn ra" | "Đã kết thúc";

export interface NamHoc {
  maNamHoc: string;
  tenNamHoc: string; // yyyy-yyyy
  ngayBatDau: string; // yyyy-mm-dd
  ngayKetThuc: string;
  trangThai: TrangThaiThoiGian;
}

export interface HocKy {
  maHocKy: string;
  tenHocKy: string;
  ngayBatDau: string;
  ngayKetThuc: string;
  trangThai: TrangThaiThoiGian;
  maNamHoc: string;
}

export interface TuanHoc {
  maTuanHoc: string;
  soTuan: number;
  ngayBatDau: string;
  ngayKetThuc: string;
  maHocKy: string;
}

export interface NgayNghi {
  maNgayNghi: string;
  ngayNghi: string;
  lyDo: string;
  maNamHoc: string;
}

// ---------------------------------------------------------------- Danh mục
export interface Khoi {
  maKhoi: string;
  tenKhoi: string;
}

export interface Lop {
  maLop: string;
  tenLop: string;
  maKhoi: string;
  maNamHoc: string;
  /** Giáo viên chủ nhiệm; trống khi chưa phân công (vd. lớp 6 mới lúc khởi tạo năm học). */
  maGiaoVien: string | null;
  /** Lớp năm trước được kết chuyển lên thành lớp này (6A1 năm trước → 7A1 năm nay). */
  maLopTruoc?: string | null;
}

export interface MonHoc {
  maMonHoc: string;
  tenMonHoc: string;
}

// ---------------------------------------------------------------- PPCT / TKB
export interface PPCT {
  maPPCT: string;
  tepPPCT: string;
  maHocKy: string;
  maKhoi: string;
  maMonHoc: string;
}

export interface ChiTietPPCT {
  maChiTietPPCT: string;
  soThuTuTiet: number;
  noiDungBaiDay: string;
  maPPCT: string;
}

export interface TKB {
  maTKB: string;
  tepTKB: string;
  ngayApDung: string;
  maHocKy: string;
}

export interface ChiTietTKB {
  maChiTietTKB: string;
  thu: number; // 2–6
  tiet: number; // 1–5
  maTKB: string;
  maLop: string;
  maMonHoc: string;
  maGiaoVien: string;
}

// ---------------------------------------------------------------- Tiết dạy & Sổ đầu bài
export type TrangThaiTietDay = "Chưa ghi" | "Đã ghi" | "GVBM đã xác nhận" | "Chờ chỉnh sửa";
export type XepLoai = "Tốt" | "Khá" | "Trung bình" | "Yếu";
export const XEP_LOAI: XepLoai[] = ["Tốt", "Khá", "Trung bình", "Yếu"];

export interface TietDay {
  maTietDay: string;
  ngayDay: string;
  soVangCoPhep: number | null;
  soVangKhongPhep: number | null;
  nhanXet: string | null;
  diemTietDay: number | null;
  xepLoai: XepLoai | null;
  trangThai: TrangThaiTietDay;
  thoiDiemXacNhan: string | null;
  coDeNghiChinhSua: boolean;
  lyDoDeNghiSua: string | null;
  thoiDiemDeNghiSua: string | null;
  lyDoChinhSua: string | null;
  maChiTietTKB: string;
  maChiTietPPCT: string;
  /** Giáo viên thực hiện tiết dạy (có thể khác TKB khi dạy thay). */
  maGiaoVien: string;
  maSoDauBaiTuan: string;
}

export type TrangThaiSoTuan = "Chưa xác nhận" | "GVCN đã xác nhận";

export interface SoDauBaiTuan {
  maSoDauBaiTuan: string;
  trangThai: TrangThaiSoTuan;
  thoiDiemXacNhanGVCN: string | null;
  maSoDauBai: string;
  maTuanHoc: string;
}

/**
 * Bảng kỹ thuật (bổ sung ngoài PTTKHT): các sổ tuần thuộc phạm vi BGH trả lại / mở khóa,
 * cần chỉnh sửa và xác nhận lại. Mã = `${maSoDauBai}|${maSoDauBaiTuan}`.
 */
export interface PhamViChinhSua {
  maPhamVi: string;
  maSoDauBai: string;
  maSoDauBaiTuan: string;
}

export type TrangThaiSo =
  "Đang thực hiện" | "Yêu cầu chỉnh sửa" | "BGH đã xác nhận" | "Đã khóa" | "Đã mở khóa";

export interface SoDauBai {
  maSoDauBai: string;
  trangThai: TrangThaiSo;
  lyDo: string | null;
  thoiDiemXacNhanBGH: string | null;
  maLop: string;
  /** Tài khoản BGH đã xác nhận sổ; trống khi chưa xác nhận. */
  maTaiKhoan: string | null;
}

/** Kết quả trả về của các thao tác nghiệp vụ. */
export interface KetQua {
  ok: boolean;
  message: string;
}
