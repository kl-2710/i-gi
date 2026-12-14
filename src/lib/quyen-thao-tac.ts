/**
 * Bảng quyền máy chủ kiểm tra trước khi chạy từng thao tác nghiệp vụ (theo ma trận PQ_QUYEN, PTTKHT).
 * Tách riêng để dùng chung cho server functions và kịch bản kiểm thử.
 */
import type { TenHanhDong } from "./nghiep-vu";
import type { Permission } from "./types";

/** Quyền cần có cho từng thao tác (null: mọi người đã đăng nhập; "khong": không cho gọi qua máy chủ). */
export const QUYEN_THAO_TAC: Record<TenHanhDong, Permission | null | "khong"> = {
  doiMatKhau: "khong", // dùng doiMatKhau riêng bên dưới (cần kiểm tra mật khẩu cũ)
  capNhatHoSo: null,
  themTaiKhoan: "taikhoan.quanly",
  capNhatTaiKhoan: "taikhoan.quanly",
  doiTrangThaiTaiKhoan: "taikhoan.quanly",
  datLaiMatKhau: "taikhoan.quanly",
  capNhatQuyen: "phanquyen.quanly",
  luuNamHoc: "namhoc.quanly",
  luuHocKy: "namhoc.quanly",
  luuTuanHoc: "tuanhoc.quanly",
  themNgayNghi: "ngaynghi.quanly",
  xoaNgayNghi: "ngaynghi.quanly",
  suaNgayNghi: "ngaynghi.quanly",
  luuLop: "danhmuc.quanly",
  xoaLop: "danhmuc.quanly",
  luuMonHoc: "monhoc.quanly",
  khoiTaoNamHoc: "namhoc.quanly",
  xoaMonHoc: "monhoc.quanly",
  nhapPPCT: "ppct.nhap",
  nhapTKB: "tkb.nhap",
  hinhThanhTietDay: "tietday.hinhthanh",
  luuTietDay: "tietday.capnhat",
  xacNhanTietDay: "tietday.capnhat",
  deNghiChinhSua: "tietday.denghi",
  choPhepChinhSua: "tietday.chophep",
  khongChapNhan: "tietday.chophep",
  xacNhanTuan: "sotuan.xacnhan",
  tuChoiSo: "sodaubai.tuchoi",
  xacNhanSoNamHoc: "sodaubai.xacnhan",
  khoaSo: "sodaubai.khoa",
  moKhoaSo: "sodaubai.mokhoa",
  kiemTraCapNhatTiet: "khong", // chỉ kiểm tra, không ghi
  ghiLichSuXuat: "baocao.xuat",
  danhDauDaDoc: null,
  docTatCa: null,
};
