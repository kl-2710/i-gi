import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Database,
  DatabaseZap,
  History,
  KeyRound,
  Loader2,
  MessageSquareWarning,
  PenLine,
  RotateCcw,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DashboardCard } from "@/components/common/DashboardCard";
import { SoBadge, TietBadge } from "@/components/common/StatusBadge";
import { useApp, type TietView } from "@/lib/app-state";
import {
  addDays,
  fmtDate,
  fmtDateTime,
  fmtRelative,
  GIO_TIET,
  ketThucTiet,
  THU_LABEL,
  thuCua,
  todayISO,
} from "@/lib/date";
import { kiemTraDauVao } from "@/lib/hinh-thanh";
import { pct, thongKeSo } from "@/lib/thong-ke";
import { ROLE_FULL } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Trang chủ — Hệ thống sổ đầu bài THCS Khương Mai" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { me, db, namHoc, hocKy } = useApp();
  if (!me) return null;
  const today = todayISO();
  const tuan = db.tuanHoc.find((t) => t.ngayBatDau <= today && today <= addDays(t.ngayBatDau, 6));
  const gio = new Date().getHours();
  const chao =
    gio < 11
      ? "Chào buổi sáng"
      : gio < 14
        ? "Chào buổi trưa"
        : gio < 18
          ? "Chào buổi chiều"
          : "Chào buổi tối";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-gradient-to-br from-navy to-[oklch(0.36_0.09_258)] p-6 text-navy-foreground shadow-panel md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm text-navy-foreground/70">
            {THU_LABEL[thuCua(today)]}, {fmtDate(today)}
            {tuan ? ` · Tuần ${tuan.soTuan}` : ""}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {chao}, {me.role === "QTV" ? "Quản trị viên" : me.hoTen.split(" ").slice(-1)[0]}!
          </h1>
          <p className="mt-1 text-sm text-navy-foreground/75">
            {ROLE_FULL[me.role]}
            {namHoc.maNamHoc ? ` · Năm học ${namHoc.tenNamHoc}` : ""}
            {hocKy ? ` · ${hocKy.tenHocKy}` : ""}
          </p>
        </div>
        {(me.role === "GVBM" || me.role === "GVCN") && (
          <Button
            asChild
            variant="secondary"
            className="self-start bg-white text-navy hover:bg-white/90 md:self-auto"
          >
            <Link to="/so-dau-bai">
              <BookOpen className="size-4" />
              Mở sổ đầu bài
            </Link>
          </Button>
        )}
      </div>

      {(me.role === "GVBM" || me.role === "GVCN") && <GiaoVienDashboard />}
      {(me.role === "BGH" || me.role === "TPT") && <QuanLyDashboard />}
      {me.role === "QTV" && db.namHoc.length === 0 && <KhoiTaoDuLieu />}
      {me.role === "QTV" && <QuanTriDashboard />}
    </div>
  );
}

// ------------------------------------------------------------------ Giáo viên
function GiaoVienDashboard() {
  const { db, ix, view, me, lopChuNhiem } = useApp();
  const today = todayISO();
  const now = new Date();
  const cuaToi = useMemo(
    () => db.tietDay.filter((t) => t.maGiaoVien === me!.gv.maGiaoVien).map(view),
    [db.tietDay, me, view],
  );
  const homNay = cuaToi.filter((t) => t.ngayDay === today).sort((a, b) => a.tiet - b.tiet);
  const quaHan = cuaToi
    .filter(
      (t) =>
        t.trangThai !== "GVBM đã xác nhận" &&
        t.trangThai !== "Chờ chỉnh sửa" &&
        ketThucTiet(t.ngayDay, t.tiet) <= now &&
        t.ngayDay < today,
    )
    .sort((a, b) => a.ngayDay.localeCompare(b.ngayDay));
  const choSua = cuaToi.filter((t) => t.trangThai === "Chờ chỉnh sửa");
  const tuanNay = cuaToi.filter(
    (t) =>
      t.ngayDay >= addDays(today, -((thuCua(today) + 5) % 7)) &&
      t.ngayDay <= addDays(today, 6 - ((thuCua(today) + 5) % 7)),
  );
  const tuanNayXN = tuanNay.filter((t) => t.trangThai === "GVBM đã xác nhận").length;

  const soCN = lopChuNhiem ? ix.soByLop.get(lopChuNhiem.maLop) : undefined;
  const tkCN = soCN ? thongKeSo(soCN, ix) : undefined;
  const deNghi = soCN
    ? [...(ix.soTuanBySo.get(soCN.maSoDauBai) ?? [])].flatMap((st) =>
        (ix.tietBySoTuan.get(st.maSoDauBaiTuan) ?? []).filter((t) => t.coDeNghiChinhSua).map(view),
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          label="Tiết dạy hôm nay"
          value={homNay.length}
          icon={CalendarClock}
          tone="primary"
          hint={`${homNay.filter((t) => t.trangThai !== "Chưa ghi").length} tiết đã ghi`}
        />
        <DashboardCard
          label="Tiết quá hạn chưa xác nhận"
          value={quaHan.length}
          icon={AlertTriangle}
          tone={quaHan.length ? "danger" : "success"}
          hint="Các ngày trước hôm nay"
        />
        <DashboardCard
          label="Tiết chờ chỉnh sửa"
          value={choSua.length}
          icon={RotateCcw}
          tone={choSua.length ? "warning" : "neutral"}
          hint="Sửa và xác nhận lại"
        />
        <DashboardCard
          label="Tuần này đã xác nhận"
          value={`${tuanNayXN}/${tuanNay.length}`}
          icon={ClipboardCheck}
          tone="info"
          hint="Tiết của bạn trong tuần"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Lịch dạy hôm nay" icon={CalendarClock}>
          {homNay.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Hôm nay bạn không có tiết dạy.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {homNay.map((t) => (
                <TietItem key={t.maTietDay} t={t} showTime />
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          {lopChuNhiem && soCN && tkCN && (
            <Panel
              title={`Lớp chủ nhiệm ${lopChuNhiem.tenLop}`}
              icon={UserCheck}
              action={
                <Link
                  to="/so-dau-bai/$id"
                  params={{ id: soCN.maSoDauBai }}
                  search={{ tuan: undefined }}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Mở sổ
                </Link>
              }
            >
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Trạng thái sổ</span>
                  <SoBadge status={soCN.trangThai} />
                </div>
                <Bar label="Tiết đã xác nhận" a={tkCN.daXacNhan} b={tkCN.daDienRa} />
                <Bar label="Tuần đã xác nhận" a={tkCN.tuanDaXacNhan} b={tkCN.tuanDaHet} />
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <MiniStat
                    icon={MessageSquareWarning}
                    label="Đề nghị chờ xử lý"
                    value={deNghi.length}
                    tone={deNghi.length ? "info" : undefined}
                  />
                  <MiniStat
                    icon={ClipboardCheck}
                    label="Tuần chờ xác nhận"
                    value={tkCN.tuanSanSang}
                    tone={tkCN.tuanSanSang ? "primary" : undefined}
                  />
                </div>
                {deNghi.length > 0 && (
                  <ul className="space-y-1.5 rounded-lg bg-info/5 p-2 text-xs">
                    {deNghi.slice(0, 3).map((t) => (
                      <li key={t.maTietDay}>
                        <Link
                          to="/so-dau-bai/$id"
                          params={{ id: t.so.maSoDauBai }}
                          search={{ tuan: t.tuan.maTuanHoc }}
                          className="hover:underline"
                        >
                          <b>{t.mon.tenMonHoc}</b> {fmtDate(t.ngayDay)} – {t.gv?.tenGiaoVien}:{" "}
                          {t.lyDoDeNghiSua}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Panel>
          )}

          <Panel title="Cần xử lý" icon={AlertTriangle}>
            {quaHan.length + choSua.length === 0 ? (
              <p className="flex items-center justify-center gap-2 py-8 text-sm text-success">
                <CheckCircle2 className="size-4" />
                Bạn đã hoàn thành ghi sổ các tiết đã dạy.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {[...choSua, ...quaHan].slice(0, 8).map((t) => (
                  <TietItem key={t.maTietDay} t={t} />
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function TietItem({ t, showTime }: { t: TietView; showTime?: boolean }) {
  return (
    <li>
      <Link
        to="/so-dau-bai/$id"
        params={{ id: t.so.maSoDauBai }}
        search={{ tuan: t.tuan.maTuanHoc }}
        className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50"
      >
        <div className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-muted py-1.5">
          <span className="text-[10px] text-muted-foreground">Tiết</span>
          <span className="text-base font-semibold leading-none">{t.tiet}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {t.mon.tenMonHoc} · Lớp {t.lop.tenLop}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {showTime
              ? `${GIO_TIET[t.tiet]?.bd}–${GIO_TIET[t.tiet]?.kt}`
              : `${THU_LABEL[t.thu]} ${fmtDate(t.ngayDay)}`}{" "}
            · #{t.soThuTuTiet} {t.noiDungBaiDay}
          </p>
        </div>
        <TietBadge status={t.trangThai} />
        {t.trangThai !== "GVBM đã xác nhận" && <PenLine className="size-4 text-primary" />}
      </Link>
    </li>
  );
}

// ------------------------------------------------------------------ BGH / TPT
function QuanLyDashboard() {
  const { soDuocXem, db, namHoc, ix, me, hocKy, can } = useApp();
  // Tổng phụ trách không xem chi tiết sổ nhưng xem được số liệu thống kê toàn trường.
  const dsSo = useMemo(
    () =>
      can("sodaubai.xem.toantruong")
        ? soDuocXem
        : db.soDauBai.filter((s) => ix.lop.get(s.maLop)?.maNamHoc === namHoc.maNamHoc),
    [can, soDuocXem, db.soDauBai, ix, namHoc],
  );
  const rows = useMemo(
    () =>
      dsSo
        .map((so) => ({ so, lop: ix.lop.get(so.maLop)!, tk: thongKeSo(so, ix) }))
        .sort((a, b) => a.lop.tenLop.localeCompare(b.lop.tenLop)),
    [dsSo, ix],
  );
  const sum = (k: keyof ReturnType<typeof thongKeSo>) =>
    rows.reduce((s, r) => s + (r.tk[k] as number), 0);
  const daDienRa = sum("daDienRa");
  const daXN = sum("daXacNhan");
  const soCanChuY = rows.filter(
    (r) => r.so.trangThai === "Yêu cầu chỉnh sửa" || r.tk.chuaGhiQuaHan > 0,
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          label="Tỷ lệ tiết đã xác nhận"
          value={`${pct(daXN, daDienRa)}%`}
          icon={ClipboardCheck}
          tone="primary"
          hint={`${daXN}/${daDienRa} tiết đã diễn ra`}
        />
        <DashboardCard
          label="Tiết quá hạn chưa xác nhận"
          value={sum("chuaGhiQuaHan")}
          icon={AlertTriangle}
          tone="danger"
          hint="Toàn trường"
        />
        <DashboardCard
          label="Tuần chờ GVCN xác nhận"
          value={sum("tuanSanSang")}
          icon={CalendarClock}
          tone="warning"
          hint="Đã đủ điều kiện"
        />
        <DashboardCard
          label="Sổ đầu bài"
          value={rows.length}
          icon={BookOpen}
          tone="info"
          hint={`${rows.filter((r) => r.so.trangThai === "BGH đã xác nhận" || r.so.trangThai === "Đã khóa").length} sổ đã xác nhận/khóa`}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel
          title="Tiến độ ghi sổ theo lớp"
          icon={BarChart3}
          action={
            can("baocao.xem") ? (
              <Link to="/bao-cao" className="text-xs font-medium text-primary hover:underline">
                Xem báo cáo
              </Link>
            ) : undefined
          }
        >
          <div className="space-y-2.5 p-4">
            {rows.map((r) => {
              const p = pct(r.tk.daXacNhan, r.tk.daDienRa);
              const inner = (
                <>
                  <span className="w-12 text-sm font-semibold">{r.lop.tenLop}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        p >= 95 ? "bg-success" : p >= 85 ? "bg-primary" : "bg-warning",
                      )}
                      style={{ width: `${p}%` }}
                    />
                  </div>
                  <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">
                    {p}%
                  </span>
                  <SoBadge
                    status={r.so.trangThai}
                    className="hidden w-40 justify-center sm:inline-flex"
                  />
                </>
              );
              return can("sodaubai.xem.toantruong") ? (
                <Link
                  key={r.so.maSoDauBai}
                  to="/so-dau-bai/$id"
                  params={{ id: r.so.maSoDauBai }}
                  search={{ tuan: undefined }}
                  className="flex items-center gap-3 rounded-md px-1 py-0.5 hover:bg-muted/50"
                >
                  {inner}
                </Link>
              ) : (
                <div key={r.so.maSoDauBai} className="flex items-center gap-3 px-1 py-0.5">
                  {inner}
                </div>
              );
            })}
            {rows.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Năm học chưa có sổ đầu bài.
              </p>
            )}
          </div>
        </Panel>

        <div className="space-y-6">
          {me?.role === "BGH" && hocKy && <ThietLapPanel />}
          <Panel title="Sổ cần chú ý" icon={AlertTriangle}>
            {soCanChuY.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Không có sổ cần chú ý.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {soCanChuY.slice(0, 6).map((r) => (
                  <li
                    key={r.so.maSoDauBai}
                    className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm"
                  >
                    <span className="font-medium">Lớp {r.lop.tenLop}</span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      {r.tk.chuaGhiQuaHan > 0 && (
                        <span className="text-destructive">{r.tk.chuaGhiQuaHan} tiết quá hạn</span>
                      )}
                      {r.so.trangThai === "Yêu cầu chỉnh sửa" && (
                        <SoBadge status={r.so.trangThai} />
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

/** Tiến trình thiết lập học kỳ kế tiếp (2.1.2): năm học → tuần học → ngày nghỉ → PPCT → TKB → hình thành. */
function ThietLapPanel() {
  const { db, can } = useApp();
  const today = todayISO();
  const hk = db.hocKy
    .filter(
      (h) =>
        !db.soDauBaiTuan.some(
          (s) => db.tuanHoc.find((t) => t.maTuanHoc === s.maTuanHoc)?.maHocKy === h.maHocKy,
        ) && h.ngayKetThuc >= today,
    )
    .sort((a, b) => a.ngayBatDau.localeCompare(b.ngayBatDau))[0];
  if (!hk) return null;
  const nh = db.namHoc.find((n) => n.maNamHoc === hk.maNamHoc)!;
  const kt = kiemTraDauVao(db, hk.maHocKy);
  const thieu = new Set(kt.thieu.map((x) => x.muc));
  const steps = [
    { label: "Năm học, học kỳ", ok: true, to: "/day-hoc/nam-hoc", ai: "Quản trị viên" },
    { label: "Tuần học", ok: !thieu.has("tuanhoc"), to: "/day-hoc/tuan-hoc", ai: "Quản trị viên" },
    {
      label: "Ngày nghỉ",
      ok: db.ngayNghi.some((n) => n.maNamHoc === nh.maNamHoc),
      to: "/day-hoc/ngay-nghi",
      ai: "Ban Giám hiệu",
    },
    {
      label: "Phân phối chương trình",
      ok: !thieu.has("ppct"),
      to: "/day-hoc/ppct",
      ai: "Ban Giám hiệu",
    },
    { label: "Thời khóa biểu", ok: !thieu.has("tkb"), to: "/day-hoc/tkb", ai: "Ban Giám hiệu" },
    {
      label: "Hình thành tiết dạy",
      ok: false,
      to: "/day-hoc/sinh-so-dau-bai",
      ai: "Ban Giám hiệu",
    },
  ];
  return (
    <Panel title={`Chuẩn bị ${hk.tenHocKy} ${nh.tenNamHoc}`} icon={ClipboardCheck}>
      <ol className="space-y-1 p-3">
        {steps.map((s, i) => (
          <li key={s.label}>
            <Link
              to={s.to}
              className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-muted/60"
            >
              {s.ok ? (
                <CheckCircle2 className="size-5 text-success" />
              ) : (
                <Circle className="size-5 text-muted-foreground/50" />
              )}
              <span className={cn("flex-1", s.ok && "text-muted-foreground")}>
                {i + 1}. {s.label}
              </span>
              <span className="text-[11px] text-muted-foreground">{s.ai}</span>
              {!s.ok && can("tietday.hinhthanh") && (
                <ArrowRight className="size-3.5 text-primary" />
              )}
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

// ------------------------------------------------------------------ Quản trị viên
function QuanTriDashboard() {
  const { db, ix } = useApp();
  const tk = db.taiKhoan;
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          label="Tổng số tài khoản"
          value={tk.length}
          icon={Users}
          tone="primary"
          to="/nguoi-dung/tai-khoan"
        />
        <DashboardCard
          label="Đang hoạt động"
          value={tk.filter((t) => t.trangThai === "Hoạt động").length}
          icon={UserCheck}
          tone="success"
        />
        <DashboardCard
          label="Ngừng hoạt động"
          value={tk.filter((t) => t.trangThai !== "Hoạt động").length}
          icon={UserX}
          tone="neutral"
        />
        <DashboardCard
          label="Chưa đổi mật khẩu lần đầu"
          value={tk.filter((t) => t.yeuCauDoiMatKhau).length}
          icon={KeyRound}
          tone="warning"
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <ThietLapQTV />
        <Panel
          title="Nhật ký thao tác gần đây"
          icon={History}
          action={
            <Link to="/nhat-ky" className="text-xs font-medium text-primary hover:underline">
              Xem tất cả
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {db.nhatKy.slice(0, 8).map((n) => (
              <li key={n.maNhatKy} className="px-4 py-2.5 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">{n.hanhDong}</span>
                  <span
                    className="shrink-0 text-xs text-muted-foreground"
                    title={fmtDateTime(n.thoiDiem)}
                  >
                    {fmtRelative(n.thoiDiem)}
                  </span>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {ix.gvByTk.get(n.maTaiKhoan)?.tenGiaoVien} · {n.noiDung}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function ThietLapQTV() {
  const { db } = useApp();
  return (
    <Panel
      title="Thời gian học"
      icon={CalendarClock}
      action={
        <Link to="/day-hoc/nam-hoc" className="text-xs font-medium text-primary hover:underline">
          Quản lý
        </Link>
      }
    >
      <ul className="divide-y divide-border">
        {db.hocKy
          .slice()
          .sort((a, b) => b.ngayBatDau.localeCompare(a.ngayBatDau))
          .map((h) => {
            const n = db.tuanHoc.filter((t) => t.maHocKy === h.maHocKy).length;
            const nh = db.namHoc.find((x) => x.maNamHoc === h.maNamHoc)!;
            return (
              <li
                key={h.maHocKy}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {h.tenHocKy} · {nh.tenNamHoc}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {fmtDate(h.ngayBatDau)} – {fmtDate(h.ngayKetThuc)}
                  </p>
                </div>
                {n ? (
                  <span className="text-xs text-success">{n} tuần học</span>
                ) : (
                  <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                    <Link to="/day-hoc/tuan-hoc">Thiết lập tuần học</Link>
                  </Button>
                )}
              </li>
            );
          })}
      </ul>
    </Panel>
  );
}

// ------------------------------------------------------------------ Thành phần dùng chung
function Panel({
  title,
  icon: Icon,
  action,
  children,
}: {
  title: string;
  icon: typeof Users;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-4 text-primary" />
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}

function Bar({ label, a, b }: { label: string; a: number; b: number }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">
          {a}/{b}
        </span>
      </div>
      <Progress value={pct(a, b)} className="h-1.5" />
    </div>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Users;
  label: string;
  value: number;
  tone?: "info" | "primary" | undefined;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border p-2.5",
        tone === "info" && "border-info/30 bg-info/5",
        tone === "primary" && "border-primary/30 bg-primary/5",
      )}
    >
      <Icon className="size-4 text-muted-foreground" />
      <p className="mt-1 text-lg font-semibold leading-none tabular-nums">{value}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

// ------------------------------------------------------------------ Khởi tạo dữ liệu (CSDL mới)
function KhoiTaoDuLieu() {
  const { napDuLieuMau } = useApp();
  const [dang, setDang] = useState(false);
  return (
    <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <h2 className="font-semibold">Cơ sở dữ liệu chưa có năm học nào</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Bắt đầu bằng cách thêm năm học, học kỳ, tài khoản giáo viên; hoặc nạp bộ dữ liệu mẫu
              (hai năm học, 12 lớp, 28 giáo viên, sổ đầu bài đang ghi) để trình diễn.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button asChild variant="outline">
            <Link to="/day-hoc/nam-hoc">Thêm năm học</Link>
          </Button>
          <Button
            disabled={dang}
            onClick={() => {
              setDang(true);
              void napDuLieuMau().then((r) => {
                setDang(false);
                if (r.ok) toast.success(r.message);
                else toast.error(r.message);
              });
            }}
          >
            {dang ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <DatabaseZap className="size-4" />
            )}
            {dang ? "Đang nạp..." : "Nạp dữ liệu mẫu"}
          </Button>
        </div>
      </div>
    </div>
  );
}
