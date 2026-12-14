import type { PhanQuyen, Permission, Quyen, RoleCode } from "./types";

/** Danh mục quyền (bảng QUYEN), nhóm theo chức năng của hệ thống. */
export const QUYEN: Quyen[] = [
  {
    maQuyen: "taikhoan.quanly",
    tenQuyen: "Quản lý tài khoản",
    tenNhomChucNang: "Quản trị hệ thống",
    moTa: "Xem, thêm tài khoản, đổi trạng thái, đặt lại mật khẩu",
  },
  {
    maQuyen: "phanquyen.quanly",
    tenQuyen: "Quản lý phân quyền và quyền",
    tenNhomChucNang: "Quản trị hệ thống",
    moTa: "Gán quyền cho từng phân quyền",
  },
  {
    maQuyen: "nhatky.xem",
    tenQuyen: "Xem nhật ký thao tác",
    tenNhomChucNang: "Quản trị hệ thống",
    moTa: "Tra cứu nhật ký các thao tác trên hệ thống",
  },
  {
    maQuyen: "namhoc.quanly",
    tenQuyen: "Cập nhật năm học, học kỳ",
    tenNhomChucNang: "Thiết lập dạy học",
    moTa: "Thêm, sửa năm học và học kỳ",
  },
  {
    maQuyen: "tuanhoc.quanly",
    tenQuyen: "Thiết lập tuần học",
    tenNhomChucNang: "Thiết lập dạy học",
    moTa: "Lưu danh sách tuần học theo học kỳ",
  },
  {
    maQuyen: "ngaynghi.quanly",
    tenQuyen: "Cập nhật ngày nghỉ",
    tenNhomChucNang: "Thiết lập dạy học",
    moTa: "Khai báo ngày nghỉ lễ, Tết, nghỉ theo quy định",
  },
  {
    maQuyen: "danhmuc.xem",
    tenQuyen: "Theo dõi danh sách giáo viên",
    tenNhomChucNang: "Thiết lập dạy học",
    moTa: "Xem danh sách giáo viên",
  },
  {
    maQuyen: "danhmuc.quanly",
    tenQuyen: "Quản lý khối/lớp học",
    tenNhomChucNang: "Thiết lập dạy học",
    moTa: "Thêm lớp học theo năm học, khối và giáo viên chủ nhiệm",
  },
  {
    maQuyen: "ppct.nhap",
    tenQuyen: "Nhập PPCT",
    tenNhomChucNang: "Thiết lập dạy học",
    moTa: "Nhập tệp phân phối chương trình",
  },
  {
    maQuyen: "tkb.nhap",
    tenQuyen: "Nhập TKB",
    tenNhomChucNang: "Thiết lập dạy học",
    moTa: "Nhập tệp thời khóa biểu",
  },
  {
    maQuyen: "tietday.hinhthanh",
    tenQuyen: "Hình thành tiết dạy và sổ đầu bài",
    tenNhomChucNang: "Thiết lập dạy học",
    moTa: "Đối soát PPCT, TKB và tạo dữ liệu tiết dạy",
  },
  {
    maQuyen: "sodaubai.xem.toantruong",
    tenQuyen: "Xem sổ đầu bài toàn trường",
    tenNhomChucNang: "Quản lý sổ đầu bài",
    moTa: "Xem sổ đầu bài của tất cả các lớp",
  },
  {
    maQuyen: "sodaubai.xem.phancong",
    tenQuyen: "Xem sổ đầu bài được phân công",
    tenNhomChucNang: "Quản lý sổ đầu bài",
    moTa: "Xem sổ của lớp được phân công dạy hoặc chủ nhiệm",
  },
  {
    maQuyen: "tietday.capnhat",
    tenQuyen: "Cập nhật, xác nhận tiết dạy",
    tenNhomChucNang: "Quản lý sổ đầu bài",
    moTa: "Ghi thông tin tiết dạy và xác nhận tiết dạy",
  },
  {
    maQuyen: "tietday.denghi",
    tenQuyen: "Đề nghị chỉnh sửa tiết dạy",
    tenNhomChucNang: "Quản lý sổ đầu bài",
    moTa: "Gửi đề nghị sửa tiết đã xác nhận tới GVCN",
  },
  {
    maQuyen: "tietday.chophep",
    tenQuyen: "Cho phép / không chấp nhận chỉnh sửa",
    tenNhomChucNang: "Quản lý sổ đầu bài",
    moTa: "GVCN xử lý đề nghị chỉnh sửa của lớp chủ nhiệm",
  },
  {
    maQuyen: "sotuan.xacnhan",
    tenQuyen: "Xác nhận sổ đầu bài của tuần",
    tenNhomChucNang: "Quản lý sổ đầu bài",
    moTa: "GVCN xác nhận sổ tuần của lớp chủ nhiệm",
  },
  {
    maQuyen: "sodaubai.tuchoi",
    tenQuyen: "Từ chối sổ đầu bài",
    tenNhomChucNang: "Quản lý sổ đầu bài",
    moTa: "Trả lại sổ kèm lý do và phạm vi cần sửa",
  },
  {
    maQuyen: "sodaubai.xacnhan",
    tenQuyen: "Xác nhận sổ đầu bài năm học",
    tenNhomChucNang: "Quản lý sổ đầu bài",
    moTa: "Xác nhận sổ khi năm học kết thúc",
  },
  {
    maQuyen: "sodaubai.khoa",
    tenQuyen: "Khóa sổ đầu bài",
    tenNhomChucNang: "Quản lý sổ đầu bài",
    moTa: "Khóa sổ đã được BGH xác nhận",
  },
  {
    maQuyen: "sodaubai.mokhoa",
    tenQuyen: "Mở khóa sổ đầu bài",
    tenNhomChucNang: "Quản lý sổ đầu bài",
    moTa: "Mở khóa sổ trong phạm vi tuần, tiết được chọn",
  },
  {
    maQuyen: "baocao.xem",
    tenQuyen: "Xem báo cáo, thống kê",
    tenNhomChucNang: "Báo cáo và thống kê",
    moTa: "Xem báo cáo sổ đầu bài tổng hợp và các thống kê",
  },
  {
    maQuyen: "baocao.xuat",
    tenQuyen: "Xuất báo cáo",
    tenNhomChucNang: "Báo cáo và thống kê",
    moTa: "Xuất báo cáo ra tệp Excel, PDF, Word",
  },
  // Thêm sau cùng để giữ nguyên mã Q01–Q23 đã lưu trong CSDL.
  {
    maQuyen: "monhoc.quanly",
    tenQuyen: "Quản lý môn học",
    tenNhomChucNang: "Thiết lập dạy học",
    moTa: "Thêm, sửa, xóa môn học",
  },
];

export const QUYEN_MAP = Object.fromEntries(QUYEN.map((q) => [q.maQuyen, q])) as Record<
  Permission,
  Quyen
>;

const DANH_MUC: Permission[] = ["danhmuc.xem"];

/** Phân quyền mặc định (bảng PQ và PQ_QUYEN). */
export const PHAN_QUYEN_MAC_DINH: PhanQuyen[] = [
  {
    maPhanQuyen: "QTV",
    tenPhanQuyen: "Quản trị viên",
    // Quản trị viên chỉ quản trị hệ thống và theo dõi danh sách giáo viên.
    quyen: ["taikhoan.quanly", "phanquyen.quanly", "nhatky.xem", ...DANH_MUC],
  },
  {
    maPhanQuyen: "BGH",
    tenPhanQuyen: "Ban Giám hiệu",
    quyen: [
      "nhatky.xem",
      "namhoc.quanly",
      "tuanhoc.quanly",
      "ngaynghi.quanly",
      "danhmuc.quanly",
      "monhoc.quanly",
      ...DANH_MUC,
      "ppct.nhap",
      "tkb.nhap",
      "tietday.hinhthanh",
      "sodaubai.xem.toantruong",
      "sodaubai.tuchoi",
      "sodaubai.xacnhan",
      "sodaubai.khoa",
      "sodaubai.mokhoa",
      "baocao.xem",
      "baocao.xuat",
    ],
  },
  { maPhanQuyen: "TPT", tenPhanQuyen: "Tổng phụ trách", quyen: ["baocao.xem", "baocao.xuat"] },
  {
    maPhanQuyen: "GVBM",
    tenPhanQuyen: "Giáo viên bộ môn",
    quyen: ["sodaubai.xem.phancong", "tietday.capnhat", "tietday.denghi"],
  },
  {
    maPhanQuyen: "GVCN",
    tenPhanQuyen: "Giáo viên chủ nhiệm kiêm giáo viên bộ môn",
    quyen: [
      "sodaubai.xem.phancong",
      "tietday.capnhat",
      "tietday.denghi",
      "tietday.chophep",
      "sotuan.xacnhan",
    ],
  },
];

export const ROLES: RoleCode[] = ["QTV", "BGH", "TPT", "GVBM", "GVCN"];
