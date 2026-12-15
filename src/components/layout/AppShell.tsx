import { useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  KeyRound,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserCircle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/lib/app-state";
import { fmtRelative } from "@/lib/date";
import { duongDanThongBao } from "@/lib/thong-bao";
import { ROLE_FULL } from "@/lib/types";
import { cn } from "@/lib/utils";
import { NAV_GROUPS } from "./nav-config";
import { PasswordFields } from "@/components/common/PasswordFields";

function Brand({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/logo-khuong-mai.png"
        alt="Logo Trường THCS Khương Mai"
        width={40}
        height={40}
        className="size-10 shrink-0 rounded-lg bg-white object-contain ring-1 ring-white/15"
      />
      {!compact && (
        <div className="leading-tight">
          <p className="text-[13px] font-semibold tracking-tight text-brand-foreground sm:text-sm">
            HỆ THỐNG QUẢN LÝ SỔ ĐẦU BÀI
          </p>
          <p className="text-[11px] text-brand-foreground/70">TRƯỜNG THCS KHƯƠNG MAI</p>
        </div>
      )}
    </div>
  );
}

function SidebarNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { can } = useApp();
  const { pathname } = useLocation();
  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => i.perms.length === 0 || i.perms.some((p) => can(p))),
  })).filter((g) => g.items.length);

  return (
    <ScrollArea className="h-full">
      <nav className="space-y-5 p-3">
        {groups.map((g) => (
          <div key={g.label} className="space-y-0.5">
            {!collapsed ? (
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/45">
                {g.label}
              </p>
            ) : (
              <div className="mx-auto my-2 h-px w-6 bg-sidebar-border" />
            )}
            {g.items.map((i) => {
              const active = pathname === i.to || pathname.startsWith(i.to + "/");
              return (
                <Link
                  key={i.to}
                  to={i.to}
                  onClick={() => onNavigate?.()}
                  title={i.label}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground shadow-sm"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    collapsed && "justify-center px-0",
                  )}
                >
                  <i.icon className="size-4 shrink-0" />
                  {!collapsed && <span className="truncate">{i.label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </ScrollArea>
  );
}

function NotificationBell() {
  const { db, me, can, danhDauDaDoc, docTatCa } = useApp();
  const navigate = useNavigate();
  const list = useMemo(
    () =>
      db.thongBao
        .filter((t) => t.maTaiKhoan === me?.tk.maTaiKhoan)
        .sort((a, b) => b.thoiDiemGui.localeCompare(a.thoiDiemGui)),
    [db.thongBao, me],
  );
  const chuaDoc = list.filter((t) => !t.daDoc).length;
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-brand-foreground hover:bg-white/10 hover:text-brand-foreground"
          aria-label="Thông báo"
        >
          <Bell className="size-5" />
          {chuaDoc > 0 && (
            <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-destructive-foreground">
              {chuaDoc}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <p className="text-sm font-semibold">Thông báo</p>
            <p className="text-xs text-muted-foreground">
              {chuaDoc ? `${chuaDoc} thông báo chưa đọc` : "Bạn đã đọc hết thông báo"}
            </p>
          </div>
          {chuaDoc > 0 && (
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={docTatCa}>
              <CheckCheck className="size-3.5" />
              Đọc tất cả
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-96">
          <ul className="divide-y divide-border">
            {list.map((n) => {
              const link = duongDanThongBao(n, db, can);
              return (
                <li key={n.maThongBao}>
                  <button
                    className={cn(
                      "group flex w-full gap-2.5 px-4 py-3 text-left hover:bg-muted/60",
                      !n.daDoc && "bg-primary/[0.04]",
                    )}
                    title={link ? "Mở màn hình liên quan" : undefined}
                    onClick={() => {
                      if (!n.daDoc) danhDauDaDoc(n.maThongBao);
                      if (link) {
                        setOpen(false);
                        // Đường dẫn có thể kèm tham số (?tuan=...), nên điều hướng bằng href.
                        void navigate({ href: link });
                      }
                    }}
                  >
                    <span
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        n.daDoc ? "bg-transparent" : "bg-primary",
                      )}
                    />
                    <span className="min-w-0">
                      <span className={cn("block text-sm", !n.daDoc && "font-medium")}>
                        {n.tieuDe}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                        {n.noiDung}
                      </span>
                      <span className="mt-1 block text-[11px] text-muted-foreground/80">
                        {fmtRelative(n.thoiDiemGui)}
                      </span>
                    </span>
                    {link && (
                      <ChevronRight className="ml-auto mt-1 size-4 shrink-0 self-start text-muted-foreground/60 group-hover:text-foreground" />
                    )}
                  </button>
                </li>
              );
            })}
            {list.length === 0 && (
              <li className="px-4 py-10 text-center text-sm text-muted-foreground">
                Chưa có thông báo
              </li>
            )}
          </ul>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

function YearSelector() {
  const { db, maNamHoc, maHocKy, setNamHoc, setHocKy } = useApp();
  const hks = db.hocKy.filter((h) => h.maNamHoc === maNamHoc);
  return (
    <div className="hidden items-center gap-1.5 md:flex">
      <Select value={maNamHoc} onValueChange={setNamHoc}>
        <SelectTrigger className="h-8 w-[172px] border-white/15 bg-white/10 text-xs text-brand-foreground [&>svg]:text-brand-foreground/70">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {db.namHoc.map((n) => (
            <SelectItem key={n.maNamHoc} value={n.maNamHoc}>
              Năm học {n.tenNamHoc}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={maHocKy} onValueChange={setHocKy}>
        <SelectTrigger className="h-8 w-[112px] border-white/15 bg-white/10 text-xs text-brand-foreground [&>svg]:text-brand-foreground/70">
          <SelectValue placeholder="Học kỳ" />
        </SelectTrigger>
        <SelectContent>
          {hks.map((h) => (
            <SelectItem key={h.maHocKy} value={h.maHocKy}>
              {h.tenHocKy}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { me, dangXuat, capNhatHoSo, doiMatKhau, lopChuNhiem } = useApp();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [hoTen, setHoTen] = useState("");
  const [sdt, setSdt] = useState("");
  const [pw, setPw] = useState({ cu: "", moi: "", xacNhan: "" });

  if (!me) return null;
  const initials = me.hoTen
    .split(" ")
    .slice(-2)
    .map((s) => s[0])
    .join("");

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 bg-brand px-3 shadow-sm sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="text-brand-foreground hover:bg-white/10 hover:text-brand-foreground lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Mở menu"
          >
            <Menu className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="hidden text-brand-foreground hover:bg-white/10 hover:text-brand-foreground lg:inline-flex"
            onClick={() => setCollapsed((v) => !v)}
            aria-label="Thu gọn menu"
          >
            {collapsed ? (
              <PanelLeftOpen className="size-5" />
            ) : (
              <PanelLeftClose className="size-5" />
            )}
          </Button>
          <Brand />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <YearSelector />
          <NotificationBell />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-left hover:bg-white/10">
                <span className="flex size-8 items-center justify-center rounded-full bg-white/15 text-xs font-semibold text-brand-foreground">
                  {initials}
                </span>
                <span className="hidden leading-tight sm:block">
                  <span className="block text-xs font-medium text-brand-foreground">
                    {me.hoTen}
                  </span>
                  <span className="block text-[11px] text-brand-foreground/65">
                    {ROLE_FULL[me.role].replace(
                      "Giáo viên chủ nhiệm kiêm giáo viên bộ môn",
                      "GVCN kiêm GVBM",
                    )}
                  </span>
                </span>
                <ChevronDown className="size-4 text-brand-foreground/70" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel>
                <p className="text-sm">{me.hoTen}</p>
                <p className="text-xs font-normal text-muted-foreground">
                  {me.tk.tenDangNhap} · {ROLE_FULL[me.role]}
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setHoTen(me.hoTen);
                  setSdt(me.tk.soDienThoai);
                  setProfileOpen(true);
                }}
              >
                <UserCircle className="size-4" />
                Thông tin cá nhân
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setPw({ cu: "", moi: "", xacNhan: "" });
                  setPwOpen(true);
                }}
              >
                <KeyRound className="size-4" />
                Đổi mật khẩu
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  dangXuat();
                  navigate({ to: "/" });
                }}
              >
                <LogOut className="size-4" />
                Đăng xuất
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex">
        <aside
          className={cn(
            "sticky top-16 hidden h-[calc(100vh-4rem)] shrink-0 border-r border-sidebar-border bg-sidebar transition-all lg:block",
            collapsed ? "w-16" : "w-64",
          )}
        >
          <SidebarNav collapsed={collapsed} />
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setMobileOpen(false)}
              aria-hidden
            />
            <div className="absolute left-0 top-0 h-full w-72 bg-sidebar">
              <div className="flex items-center justify-between border-b border-sidebar-border px-3 py-3">
                <Brand />
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-brand-foreground hover:bg-white/10"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Đóng menu"
                >
                  <X className="size-5" />
                </Button>
              </div>
              <div className="h-[calc(100%-3.5rem)]">
                <SidebarNav collapsed={false} onNavigate={() => setMobileOpen(false)} />
              </div>
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1400px]">{children}</div>
        </main>
      </div>

      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Thông tin cá nhân</DialogTitle>
            <DialogDescription>
              Bạn có thể cập nhật họ tên và số điện thoại. Các thông tin khác do Quản trị viên quản
              lý.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mã tài khoản" value={me.tk.maTaiKhoan} />
            <Field label="Tên đăng nhập" value={me.tk.tenDangNhap} />
            <div className="space-y-1.5">
              <Label>Họ và tên</Label>
              <Input value={hoTen} onChange={(e) => setHoTen(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Số điện thoại</Label>
              <Input
                value={sdt}
                inputMode="numeric"
                maxLength={10}
                onChange={(e) => setSdt(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <Field label="Phân quyền" value={ROLE_FULL[me.role]} />
            <Field label="Mã giáo viên" value={me.gv.maGiaoVien} />
            {lopChuNhiem && <Field label="Lớp chủ nhiệm" value={lopChuNhiem.tenLop} />}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProfileOpen(false)}>
              Hủy
            </Button>
            <Button
              onClick={() => {
                const r = capNhatHoSo(hoTen, sdt);
                if (r.ok) {
                  toast.success(r.message);
                  setProfileOpen(false);
                } else toast.error(r.message);
              }}
            >
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Đổi mật khẩu</DialogTitle>
            <DialogDescription>Mật khẩu tối thiểu 8 ký tự, gồm cả chữ và số.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Mật khẩu hiện tại</Label>
              <Input
                type="password"
                value={pw.cu}
                onChange={(e) => setPw({ ...pw, cu: e.target.value })}
              />
            </div>
            <PasswordFields value={pw} onChange={(v) => setPw({ ...pw, ...v })} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPwOpen(false)}>
              Hủy
            </Button>
            <Button
              onClick={() => {
                void doiMatKhau(pw.moi, pw.xacNhan, pw.cu).then((r) => {
                  if (r.ok) {
                    toast.success(r.message);
                    setPwOpen(false);
                  } else toast.error(r.message);
                });
              }}
            >
              Lưu mật khẩu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-muted-foreground">{label}</Label>
      <Input value={value} disabled />
    </div>
  );
}
