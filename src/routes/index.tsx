import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  BookMarked,
  CalendarCheck2,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/lib/app-state";
import { MAT_KHAU_DEMO, MAT_KHAU_MAC_DINH } from "@/lib/db";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Đăng nhập — Hệ thống quản lý sổ đầu bài THCS Khương Mai" },
      {
        name: "description",
        content:
          "Đăng nhập hệ thống quản lý sổ đầu bài Trường THCS Khương Mai dành cho giáo viên và Ban Giám hiệu.",
      },
    ],
  }),
  component: LoginPage,
});

const DEMO = [
  { u: "admin", r: "Quản trị viên", p: MAT_KHAU_DEMO },
  { u: "hieutruong", r: "Ban Giám hiệu", p: MAT_KHAU_DEMO },
  { u: "tongphutrach", r: "Tổng phụ trách", p: MAT_KHAU_DEMO },
  { u: "an.nguyen", r: "Giáo viên bộ môn", p: MAT_KHAU_DEMO },
  { u: "thu.le", r: "GVCN 7A1 kiêm GVBM", p: MAT_KHAU_DEMO },
  { u: "huong.dinh", r: "Tài khoản mới (đổi MK lần đầu)", p: MAT_KHAU_MAC_DINH },
];

function LoginPage() {
  const { dangNhap, me, sanSang, resetDuLieu } = useApp();
  const navigate = useNavigate();
  useEffect(() => {
    if (sanSang && me) navigate({ to: "/dashboard", replace: true });
  }, [sanSang, me, navigate]);
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!u.trim() || !p) {
      setErr("Vui lòng nhập tên đăng nhập và mật khẩu.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const r = dangNhap(u, p);
      setLoading(false);
      if (!r.ok) {
        setErr(r.message);
        return;
      }
      if (!r.canDoiMatKhau) toast.success("Đăng nhập thành công");
      navigate({ to: "/dashboard" });
    }, 400);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-navy p-10 text-navy-foreground lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <div className="relative flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/15">
            <BookMarked className="size-6" />
          </div>
          <div className="leading-tight">
            <p className="font-semibold tracking-tight">HỆ THỐNG QUẢN LÝ SỔ ĐẦU BÀI</p>
            <p className="text-sm text-navy-foreground/70">Trường THCS Khương Mai</p>
          </div>
        </div>
        <div className="relative max-w-lg">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Ghi sổ đầu bài trực tuyến, rõ ràng từng tiết, từng tuần.
          </h2>
          <p className="mt-3 text-navy-foreground/75">
            Tiết dạy được hình thành tự động từ PPCT và thời khóa biểu. Giáo viên ghi và xác nhận
            tiết dạy, giáo viên chủ nhiệm xác nhận theo tuần, Ban Giám hiệu xác nhận và khóa sổ cuối
            năm.
          </p>
          <ul className="mt-8 space-y-4 text-sm">
            {[
              {
                icon: Sparkles,
                t: "Tự động hình thành tiết dạy",
                d: "Đối soát PPCT, TKB, tuần học và ngày nghỉ",
              },
              {
                icon: CalendarCheck2,
                t: "Xác nhận theo quy trình",
                d: "GVBM → GVCN theo tuần → Ban Giám hiệu cuối năm",
              },
              {
                icon: ShieldCheck,
                t: "Kiểm soát và minh bạch",
                d: "Phân quyền theo vai trò, ghi nhật ký mọi thao tác",
              },
            ].map((x) => (
              <li key={x.t} className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <x.icon className="size-4.5" />
                </span>
                <span>
                  <span className="block font-medium">{x.t}</span>
                  <span className="text-navy-foreground/65">{x.d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-navy-foreground/55">
          Ngõ 93 Hoàng Văn Thái, Phương Liệt, Hà Nội · © 2026 Trường THCS Khương Mai
        </p>
      </aside>

      <main className="flex items-center justify-center bg-surface px-4 py-10">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-lg bg-navy">
              <BookMarked className="size-5 text-navy-foreground" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold">HỆ THỐNG QUẢN LÝ SỔ ĐẦU BÀI</p>
              <p className="text-xs text-muted-foreground">Trường THCS Khương Mai</p>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 shadow-panel sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight">Đăng nhập</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Sử dụng tài khoản do Quản trị viên nhà trường cấp.
            </p>
            <form className="mt-6 space-y-4" onSubmit={submit}>
              <div className="space-y-2">
                <Label htmlFor="username">Tên đăng nhập</Label>
                <Input
                  id="username"
                  value={u}
                  maxLength={50}
                  onChange={(e) => {
                    setU(e.target.value);
                    setErr("");
                  }}
                  placeholder="vd: an.nguyen"
                  autoComplete="username"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Mật khẩu</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={show ? "text" : "password"}
                    value={p}
                    onChange={(e) => {
                      setP(e.target.value);
                      setErr("");
                    }}
                    placeholder="Nhập mật khẩu"
                    autoComplete="current-password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                    aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              {err && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {err}
                </p>
              )}
              <Button type="submit" className="h-10 w-full" disabled={loading}>
                {loading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LogIn className="size-4" />
                )}
                Đăng nhập
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Quên mật khẩu? Vui lòng liên hệ Quản trị viên để được đặt lại.
              </p>
            </form>
          </div>

          <div className="mt-5 rounded-xl border border-dashed border-border bg-card/60 p-4">
            <p className="text-xs font-medium text-foreground">Tài khoản dùng thử</p>
            <p className="text-[11px] text-muted-foreground">
              Bấm để điền sẵn. Mật khẩu: {MAT_KHAU_DEMO}
            </p>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {DEMO.map((d) => (
                <button
                  key={d.u}
                  type="button"
                  onClick={() => {
                    setU(d.u);
                    setP(d.p);
                    setErr("");
                  }}
                  className="rounded-md border border-border bg-card px-2.5 py-1.5 text-left text-xs transition-colors hover:border-primary/50 hover:bg-primary/5"
                >
                  <span className="block font-medium">{d.u}</span>
                  <span className="block truncate text-muted-foreground">{d.r}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="mt-3 text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              onClick={() => {
                resetDuLieu();
                toast.success("Đã khôi phục dữ liệu mẫu ban đầu.");
              }}
            >
              Khôi phục dữ liệu mẫu ban đầu
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
