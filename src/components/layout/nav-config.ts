import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarOff,
  CalendarRange,
  ClipboardList,
  FileSpreadsheet,
  History,
  KeyRound,
  LayoutDashboard,
  Library,
  ListChecks,
  ShieldCheck,
  Sparkles,
  UserSquare2,
  Users,
} from "lucide-react";
import type { Permission } from "@/lib/types";

export interface NavItem {
  label: string;
  to: string;
  icon: typeof Users;
  /** Chỉ cần có một trong các quyền là được truy cập. Mảng rỗng = mọi người dùng. */
  perms: Permission[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Tổng quan",
    items: [{ label: "Trang chủ", to: "/dashboard", icon: LayoutDashboard, perms: [] }],
  },
  {
    label: "Quản lý sổ đầu bài",
    items: [
      {
        label: "Sổ đầu bài",
        to: "/so-dau-bai",
        icon: BookOpen,
        perms: ["sodaubai.xem.toantruong", "sodaubai.xem.phancong"],
      },
    ],
  },
  {
    label: "Thiết lập dạy học",
    items: [
      {
        label: "Năm học – Học kỳ",
        to: "/day-hoc/nam-hoc",
        icon: CalendarRange,
        perms: ["namhoc.quanly", "danhmuc.xem"],
      },
      {
        label: "Tuần học",
        to: "/day-hoc/tuan-hoc",
        icon: CalendarDays,
        perms: ["tuanhoc.quanly", "danhmuc.xem"],
      },
      {
        label: "Ngày nghỉ",
        to: "/day-hoc/ngay-nghi",
        icon: CalendarOff,
        perms: ["ngaynghi.quanly", "danhmuc.xem"],
      },
      {
        label: "Khối – Lớp",
        to: "/day-hoc/lop",
        icon: Library,
        perms: ["danhmuc.quanly", "danhmuc.xem"],
      },
      {
        label: "Môn học",
        to: "/day-hoc/mon-hoc",
        icon: ListChecks,
        perms: ["danhmuc.quanly", "danhmuc.xem"],
      },
      {
        label: "Giáo viên",
        to: "/day-hoc/giao-vien",
        icon: UserSquare2,
        perms: ["danhmuc.quanly", "danhmuc.xem"],
      },
      {
        label: "Phân phối chương trình",
        to: "/day-hoc/ppct",
        icon: ClipboardList,
        perms: ["ppct.nhap", "danhmuc.xem"],
      },
      {
        label: "Thời khóa biểu",
        to: "/day-hoc/tkb",
        icon: FileSpreadsheet,
        perms: ["tkb.nhap", "danhmuc.xem"],
      },
      {
        label: "Hình thành tiết dạy",
        to: "/day-hoc/sinh-so-dau-bai",
        icon: Sparkles,
        perms: ["tietday.hinhthanh"],
      },
    ],
  },
  {
    label: "Báo cáo và thống kê",
    items: [{ label: "Báo cáo, thống kê", to: "/bao-cao", icon: BarChart3, perms: ["baocao.xem"] }],
  },
  {
    label: "Quản trị hệ thống",
    items: [
      { label: "Tài khoản", to: "/nguoi-dung/tai-khoan", icon: Users, perms: ["taikhoan.quanly"] },
      {
        label: "Phân quyền",
        to: "/nguoi-dung/vai-tro",
        icon: ShieldCheck,
        perms: ["phanquyen.quanly"],
      },
      {
        label: "Danh mục quyền",
        to: "/nguoi-dung/phan-quyen",
        icon: KeyRound,
        perms: ["phanquyen.quanly"],
      },
      { label: "Nhật ký thao tác", to: "/nhat-ky", icon: History, perms: ["nhatky.xem"] },
    ],
  },
];
