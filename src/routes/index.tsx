import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/lib/app-state";
import anhNen from "@/assets/anh-truong-nen.webp";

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

function LoginPage() {
  const { dangNhap, me, sanSang } = useApp();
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
    void dangNhap(u, p).then((r) => {
      setLoading(false);
      if (!r.ok) {
        setErr(r.message);
        return;
      }
      if (!r.canDoiMatKhau) toast.success("Đăng nhập thành công");
      navigate({ to: "/dashboard" });
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="relative z-10 border-t-4 border-primary bg-card px-4 py-4 text-center shadow-[0_1px_0_var(--color-border)]">
        <p className="text-lg font-bold tracking-wide text-primary sm:text-xl">
          TRƯỜNG THCS KHƯƠNG MAI
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground sm:text-[15px]">
          Hệ thống quản lý sổ đầu bài
        </p>
      </header>

      <main
        className="relative flex flex-1 items-center justify-center bg-cover px-4 py-12"
        style={{ backgroundImage: `url(${anhNen})`, backgroundPosition: "center 60%" }}
      >
        <div className="pointer-events-none absolute inset-0 bg-white/20" />
        <div className="relative w-full max-w-[420px] rounded-lg border-t-4 border-primary bg-card px-6 pb-8 pt-7 shadow-[0_20px_50px_rgb(20_30_25/0.3),0_2px_8px_rgb(20_30_25/0.18)] sm:px-9">
          <h1 className="text-[26px] font-bold tracking-tight">Đăng nhập</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Dùng tài khoản do Quản trị viên nhà trường cấp.
          </p>
          <form className="mt-5 space-y-5" onSubmit={submit}>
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
                className="h-11"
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
                  className="h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted-foreground hover:text-foreground"
                  aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  title={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </div>
            {err && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {err}
              </p>
            )}
            <Button
              type="submit"
              className="h-11 w-full text-[15px] font-semibold"
              disabled={loading}
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              Đăng nhập
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
