import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarOff,
  CalendarPlus,
  CalendarRange,
  ClipboardList,
  FileSpreadsheet,
  History,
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
        perms: ["namhoc.quanly"],
      },
      {
        label: "Khởi tạo năm học mới",
        to: "/day-hoc/khoi-tao-nam-hoc",
        icon: CalendarPlus,
        perms: ["namhoc.quanly"],
      },
      {
        label: "Tuần học",
        to: "/day-hoc/tuan-hoc",
        icon: CalendarDays,
        perms: ["tuanhoc.quanly"],
      },
      {
        label: "Ngày nghỉ",
        to: "/day-hoc/ngay-nghi",
        icon: CalendarOff,
        perms: ["ngaynghi.quanly"],
      },
      {
        label: "Khối – Lớp",
        to: "/day-hoc/lop",
        icon: Library,
        perms: ["danhmuc.quanly"],
      },
      {
        label: "Môn học",
        to: "/day-hoc/mon-hoc",
        icon: ListChecks,
        perms: ["monhoc.quanly"],
      },
      {
        label: "Giáo viên",
        to: "/day-hoc/giao-vien",
        icon: UserSquare2,
        perms: ["danhmuc.xem"],
      },
      {
        label: "Phân phối chương trình",
        to: "/day-hoc/ppct",
        icon: ClipboardList,
        perms: ["ppct.nhap"],
      },
      {
        label: "Thời khóa biểu",
        to: "/day-hoc/tkb",
        icon: FileSpreadsheet,
        perms: ["tkb.nhap"],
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
      { label: "Nhật ký thao tác", to: "/nhat-ky", icon: History, perms: ["nhatky.xem"] },
    ],
  },
];

/** Trang đầu tiên người dùng được mở (thay cho Trang chủ): mục đầu tiên trên thanh bên mà họ có quyền. */
export function trangDau(can: (p: Permission) => boolean): string {
  for (const g of NAV_GROUPS)
    for (const it of g.items) if (it.perms.length === 0 || it.perms.some(can)) return it.to;
  return "/so-dau-bai";
}

/** Các trang trong một nhóm chức năng mà người dùng được mở (dùng cho thanh điều hướng phía trên). */
export function trangTrongNhom(nhom: string, can: (p: Permission) => boolean): NavItem[] {
  const g = NAV_GROUPS.find((x) => x.label === nhom);
  return g?.items.filter((it) => it.perms.length === 0 || it.perms.some(can)) ?? [];
}
