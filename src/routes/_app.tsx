import { useEffect, useState } from "react";
import { Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { KeyRound, LogOut } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingState } from "@/components/common/States";
import { AccessDeniedScreen } from "@/components/common/AccessDeniedScreen";
import { PasswordFields } from "@/components/common/PasswordFields";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/app-state";
import { getRoutePermissions } from "@/lib/route-permissions";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  const { me, can, sanSang } = useApp();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (sanSang && !me) navigate({ to: "/", replace: true });
  }, [me, sanSang, navigate]);

  if (!sanSang) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <LoadingState label="Đang tải dữ liệu..." />
      </div>
    );
  }
  if (!me) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <LoadingState label="Đang chuyển tới trang đăng nhập..." />
      </div>
    );
  }

  // Đăng nhập lần đầu: bắt buộc đổi mật khẩu, chưa được dùng chức năng khác (HĐ19).
  if (me.tk.yeuCauDoiMatKhau) return <DoiMatKhauLanDau />;

  const perms = getRoutePermissions(pathname);
  const allowed = perms === null || perms.length === 0 || perms.some((p) => can(p));
  return <AppShell>{allowed ? <Outlet /> : <AccessDeniedScreen />}</AppShell>;
}

function DoiMatKhauLanDau() {
  const { me, doiMatKhau, dangXuat } = useApp();
  const navigate = useNavigate();
  const [pw, setPw] = useState({ moi: "", xacNhan: "" });
  const [loi, setLoi] = useState("");
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-panel sm:p-8">
        <div className="flex size-12 items-center justify-center rounded-xl bg-warning/15">
          <KeyRound className="size-6 text-warning-foreground" />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Đổi mật khẩu lần đầu</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Xin chào <span className="font-medium text-foreground">{me?.hoTen}</span>. Tài khoản đang
          dùng mật khẩu mặc định của nhà trường, bạn cần đặt mật khẩu mới trước khi sử dụng hệ
          thống.
        </p>
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void doiMatKhau(pw.moi, pw.xacNhan).then((r) => {
              if (r.ok) {
                toast.success("Đổi mật khẩu thành công. Chào mừng bạn đến với hệ thống!");
                navigate({ to: "/dashboard" });
              } else setLoi(r.message);
            });
          }}
        >
          <PasswordFields
            value={pw}
            onChange={(v) => {
              setPw({ ...pw, ...v });
              setLoi("");
            }}
          />
          {loi && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{loi}</p>
          )}
          <Button type="submit" className="w-full">
            Lưu mật khẩu mới
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full text-muted-foreground"
            onClick={() => {
              dangXuat();
              navigate({ to: "/" });
            }}
          >
            <LogOut className="size-4" />
            Đăng xuất
          </Button>
        </form>
      </div>
    </div>
  );
}
