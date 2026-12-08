import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { KeyRound, MoreHorizontal, Pencil, Power, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Section, SimpleTable, Td } from "@/components/common/Card";
import { SearchBar } from "@/components/common/DataTable";
import { Pill, TaiKhoanBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApp, type LoiTaiKhoan } from "@/lib/app-state";
import { norm } from "@/lib/csv";
import { MAT_KHAU_MAC_DINH } from "@/lib/db";
import { ROLES } from "@/lib/permissions";
import { ROLE_FULL, ROLE_LABEL, type RoleCode, type TaiKhoan } from "@/lib/types";

export const Route = createFileRoute("/_app/nguoi-dung/tai-khoan")({
  head: () => ({ meta: [{ title: "Tài khoản — THCS Khương Mai" }] }),
  component: TaiKhoanPage,
});

type Form = {
  ma?: string | undefined;
  tenDangNhap: string;
  hoTen: string;
  soDienThoai: string;
  matKhau: string;
  xacNhan: string;
  maPhanQuyen: RoleCode;
};
type XacNhan = { loai: "trangthai" | "matkhau"; tk: TaiKhoan };

function TaiKhoanPage() {
  const { db, ix, me, themTaiKhoan, capNhatTaiKhoan, doiTrangThaiTaiKhoan, datLaiMatKhau } =
    useApp();
  const [q, setQ] = useState("");
  const [loc, setLoc] = useState<RoleCode | "all">("all");
  const [tt, setTT] = useState<"all" | "Hoạt động" | "Ngừng hoạt động">("all");
  const [form, setForm] = useState<Form | null>(null);
  const [loi, setLoi] = useState<LoiTaiKhoan>({});
  const [xn, setXn] = useState<XacNhan | null>(null);

  const rows = useMemo(
    () =>
      db.taiKhoan
        .map((tk) => ({ tk, gv: ix.gvByTk.get(tk.maTaiKhoan) }))
        .filter(
          (r) =>
            (loc === "all" || r.tk.maPhanQuyen === loc) && (tt === "all" || r.tk.trangThai === tt),
        )
        .filter(
          (r) =>
            !q ||
            norm(`${r.tk.tenDangNhap} ${r.gv?.tenGiaoVien ?? ""} ${r.tk.soDienThoai}`).includes(
              norm(q),
            ),
        ),
    [db.taiKhoan, ix, q, loc, tt],
  );
  const dem = (r: RoleCode) => db.taiKhoan.filter((t) => t.maPhanQuyen === r).length;

  const luu = () => {
    if (!form) return;
    if (form.ma) {
      const r = capNhatTaiKhoan(form.ma, form);
      (r.ok ? toast.success : toast.error)(r.message);
      if (r.ok) setForm(null);
      return;
    }
    const r = themTaiKhoan(form);
    setLoi(r.loi ?? {});
    if (r.ok) {
      toast.success(r.message);
      setForm(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Tài khoản"
        description="Mỗi cán bộ, giáo viên có một tài khoản gắn với hồ sơ giáo viên. Tài khoản mới và tài khoản được đặt lại mật khẩu phải đổi mật khẩu ở lần đăng nhập đầu."
        crumbs={[{ label: "Quản trị hệ thống" }, { label: "Tài khoản" }]}
        actions={
          <Button
            onClick={() => {
              setLoi({});
              setForm({
                tenDangNhap: "",
                hoTen: "",
                soDienThoai: "",
                matKhau: MAT_KHAU_MAC_DINH,
                xacNhan: MAT_KHAU_MAC_DINH,
                maPhanQuyen: "GVBM",
              });
            }}
          >
            <UserPlus className="size-4" />
            Thêm tài khoản
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {ROLES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setLoc(loc === r ? "all" : r)}
            className={`rounded-xl border bg-card px-4 py-3 text-left shadow-card transition-colors hover:border-primary/50 ${loc === r ? "border-primary ring-1 ring-primary" : "border-border"}`}
          >
            <p className="text-xs text-muted-foreground">{ROLE_LABEL[r]}</p>
            <p className="text-2xl font-semibold tabular-nums">{dem(r)}</p>
          </button>
        ))}
      </div>

      <Section
        title={`${rows.length} tài khoản`}
        actions={
          <>
            <SearchBar
              value={q}
              onChange={setQ}
              placeholder="Tên đăng nhập, họ tên, SĐT…"
              className="w-64"
            />
            <Select value={tt} onValueChange={(v) => setTT(v as typeof tt)}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Mọi trạng thái</SelectItem>
                <SelectItem value="Hoạt động">Hoạt động</SelectItem>
                <SelectItem value="Ngừng hoạt động">Ngừng hoạt động</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
      >
        <SimpleTable
          head={["Tên đăng nhập", "Họ và tên", "Số điện thoại", "Phân quyền", "Trạng thái", ""]}
          minWidth={860}
        >
          {rows.map(({ tk, gv }) => (
            <tr key={tk.maTaiKhoan} className="hover:bg-muted/30">
              <Td>
                <span className="font-mono text-xs">{tk.tenDangNhap}</span>
                {tk.yeuCauDoiMatKhau && (
                  <Pill tone="warning" className="ml-2">
                    Chờ đổi mật khẩu
                  </Pill>
                )}
                {tk.maTaiKhoan === me?.tk.maTaiKhoan && (
                  <Pill tone="primary" className="ml-2">
                    Bạn
                  </Pill>
                )}
              </Td>
              <Td className="font-medium">{gv?.tenGiaoVien}</Td>
              <Td className="tabular-nums">{tk.soDienThoai}</Td>
              <Td className="text-xs">{ROLE_FULL[tk.maPhanQuyen]}</Td>
              <Td>
                <TaiKhoanBadge status={tk.trangThai} />
              </Td>
              <Td className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost" className="size-8" aria-label="Thao tác">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() =>
                        setForm({
                          ma: tk.maTaiKhoan,
                          tenDangNhap: tk.tenDangNhap,
                          hoTen: gv?.tenGiaoVien ?? "",
                          soDienThoai: tk.soDienThoai,
                          matKhau: "",
                          xacNhan: "",
                          maPhanQuyen: tk.maPhanQuyen,
                        })
                      }
                    >
                      <Pencil className="size-4" />
                      Cập nhật thông tin
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setXn({ loai: "matkhau", tk })}>
                      <KeyRound className="size-4" />
                      Đặt lại mật khẩu
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      disabled={tk.maTaiKhoan === me?.tk.maTaiKhoan}
                      className={tk.trangThai === "Hoạt động" ? "text-destructive" : ""}
                      onClick={() => setXn({ loai: "trangthai", tk })}
                    >
                      <Power className="size-4" />
                      {tk.trangThai === "Hoạt động" ? "Ngừng hoạt động" : "Kích hoạt lại"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </Td>
            </tr>
          ))}
        </SimpleTable>
      </Section>

      <Dialog open={!!form} onOpenChange={(v) => !v && setForm(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form?.ma ? "Cập nhật tài khoản" : "Thêm tài khoản"}</DialogTitle>
            <DialogDescription>
              {form?.ma
                ? `Tên đăng nhập ${form.tenDangNhap} không thay đổi được.`
                : "Hệ thống tạo đồng thời hồ sơ giáo viên gắn với tài khoản."}
            </DialogDescription>
          </DialogHeader>
          {form && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Truong label="Tên đăng nhập" loi={loi.tenDangNhap}>
                <Input
                  value={form.tenDangNhap}
                  disabled={!!form.ma}
                  placeholder="vd: hoa.nguyen"
                  onChange={(e) => setForm({ ...form, tenDangNhap: e.target.value })}
                />
              </Truong>
              <Truong label="Họ và tên" loi={loi.hoTen}>
                <Input
                  value={form.hoTen}
                  onChange={(e) => setForm({ ...form, hoTen: e.target.value })}
                />
              </Truong>
              <Truong label="Số điện thoại" loi={loi.soDienThoai}>
                <Input
                  value={form.soDienThoai}
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(e) =>
                    setForm({ ...form, soDienThoai: e.target.value.replace(/\D/g, "") })
                  }
                />
              </Truong>
              <Truong label="Phân quyền">
                <Select
                  value={form.maPhanQuyen}
                  onValueChange={(v) => setForm({ ...form, maPhanQuyen: v as RoleCode })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {ROLE_FULL[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Truong>
              {!form.ma && (
                <>
                  <Truong label="Mật khẩu ban đầu" loi={loi.matKhau}>
                    <Input
                      value={form.matKhau}
                      onChange={(e) => setForm({ ...form, matKhau: e.target.value })}
                    />
                  </Truong>
                  <Truong label="Xác nhận mật khẩu" loi={loi.xacNhan}>
                    <Input
                      value={form.xacNhan}
                      onChange={(e) => setForm({ ...form, xacNhan: e.target.value })}
                    />
                  </Truong>
                  <p className="text-xs text-muted-foreground sm:col-span-2">
                    Mặc định là mật khẩu chung của trường. Người dùng bắt buộc đổi ở lần đăng nhập
                    đầu tiên.
                  </p>
                </>
              )}
              {form.ma && (form.maPhanQuyen === "GVCN" || form.maPhanQuyen === "GVBM") && (
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Phân quyền GVBM / GVCN được đồng bộ tự động khi phân công chủ nhiệm ở trang Khối –
                  Lớp.
                </p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              Hủy
            </Button>
            <Button onClick={luu}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!xn} onOpenChange={(v) => !v && setXn(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {xn?.loai === "matkhau"
                ? `Đặt lại mật khẩu cho ${xn.tk.tenDangNhap}?`
                : xn?.tk.trangThai === "Hoạt động"
                  ? `Ngừng hoạt động ${xn.tk.tenDangNhap}?`
                  : `Kích hoạt lại ${xn?.tk.tenDangNhap}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {xn?.loai === "matkhau"
                ? `Mật khẩu được đặt về mặc định "${MAT_KHAU_MAC_DINH}". Người dùng phải đổi mật khẩu ở lần đăng nhập tiếp theo.`
                : xn?.tk.trangThai === "Hoạt động"
                  ? "Người dùng sẽ không đăng nhập được. Dữ liệu tiết dạy đã ghi được giữ nguyên."
                  : "Người dùng có thể đăng nhập trở lại."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!xn) return;
                const r =
                  xn.loai === "matkhau"
                    ? datLaiMatKhau(xn.tk.maTaiKhoan)
                    : doiTrangThaiTaiKhoan(xn.tk.maTaiKhoan);
                (r.ok ? toast.success : toast.error)(r.message);
              }}
            >
              Đồng ý
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Truong({
  label,
  loi,
  children,
}: {
  label: string;
  loi?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {loi && <p className="text-xs text-destructive">{loi}</p>}
    </div>
  );
}
