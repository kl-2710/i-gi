import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarOff,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Lock,
  LockOpen,
  MessageSquareWarning,
  MoreHorizontal,
  PenLine,
  ShieldCheck,
  Undo2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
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
import { EmptyState } from "@/components/common/States";
import { SoBadge, TietBadge, TuanBadge, Pill } from "@/components/common/StatusBadge";
import { TietDialog } from "@/components/so-dau-bai/TietDialog";
import { ReasonDialog } from "@/components/so-dau-bai/ReasonDialog";
import { TraLaiDialog } from "@/components/so-dau-bai/TraLaiDialog";
import { useApp, type TietView } from "@/lib/app-state";
import {
  addDays,
  fmtDate,
  fmtDateTime,
  ketThucTiet,
  THU_LABEL,
  thuCua,
  todayISO,
} from "@/lib/date";
import { XEP_LOAI } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Các ô số liệu có thể bấm để lọc; chọn nhiều ô thì kết hợp theo điều kiện VÀ. */
type LocThe = "chuaXN" | "tuanChuaXN" | "choSua" | "deNghi";
const LOC_THE: LocThe[] = ["chuaXN", "tuanChuaXN", "choSua", "deNghi"];
const TAT_CA = "__all";

export const Route = createFileRoute("/_app/so-dau-bai/$id")({
  // tuan: tuần mở sẵn; tiet: tiết cần làm nổi bật; loc: ô số liệu bật sẵn (mở từ thông báo).
  validateSearch: (
    s: Record<string, unknown>,
  ): {
    tuan?: string | undefined;
    tiet?: string | undefined;
    loc?: LocThe | undefined;
  } => ({
    tuan: typeof s["tuan"] === "string" ? (s["tuan"] as string) : undefined,
    tiet: typeof s["tiet"] === "string" ? (s["tiet"] as string) : undefined,
    loc: LOC_THE.includes(s["loc"] as LocThe) ? (s["loc"] as LocThe) : undefined,
  }),
  head: () => ({ meta: [{ title: "Sổ đầu bài — THCS Khương Mai" }] }),
  component: SoDauBaiPage,
});

type HanhDong = { kieu: "denghi" | "chophep" | "khongchapnhan"; tiet: TietView } | null;

function SoDauBaiPage() {
  const { id } = Route.useParams();
  const { tuan: tuanParam, tiet: tietParam, loc: locParam } = Route.useSearch();
  const navigate = useNavigate();
  const app = useApp();
  const { ix, db, view, me, can, role, phamVi } = app;
  const so = ix.so.get(id);
  const [moTiet, setMoTiet] = useState<string | null>(null);
  const [hanhDong, setHanhDong] = useState<HanhDong>(null);
  const [traLai, setTraLai] = useState<"tuchoi" | "mokhoa" | null>(null);
  const [xacNhanNam, setXacNhanNam] = useState(false);
  const [khoa, setKhoa] = useState(false);
  const [cuaToi, setCuaToi] = useState(false);
  const [locThe, setLocThe] = useState<Set<LocThe>>(new Set());
  const [locMon, setLocMon] = useState(TAT_CA);
  const [locGV, setLocGV] = useState(TAT_CA);
  const [locXL, setLocXL] = useState(TAT_CA);
  const [locTT, setLocTT] = useState(TAT_CA);

  const lop = so ? ix.lop.get(so.maLop) : undefined;
  const dsTuan = useMemo(
    () =>
      so
        ? (ix.soTuanBySo.get(so.maSoDauBai) ?? [])
            .map((st) => ({ st, tuan: ix.tuan.get(st.maTuanHoc)! }))
            .sort((a, b) => a.tuan.soTuan - b.tuan.soTuan)
        : [],
    [ix, so],
  );
  const tietTheoTuan = useMemo(() => {
    const m = new Map<string, TietView[]>();
    for (const { st } of dsTuan)
      m.set(st.maSoDauBaiTuan, (ix.tietBySoTuan.get(st.maSoDauBaiTuan) ?? []).map(view));
    return m;
  }, [dsTuan, ix, view]);

  // Mở từ thông báo có "loc": bật sẵn ô số liệu tương ứng (chỉ BGH và GVCN của lớp có các ô này).
  useEffect(() => {
    if (!locParam || !lop || !me) return;
    const coO =
      can("sodaubai.xem.toantruong") ||
      (lop.maGiaoVien === me.gv.maGiaoVien && can("sotuan.xacnhan"));
    if (coO) setLocThe(new Set([locParam]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locParam, id]);

  // Mở từ thông báo có "tiet": cuộn tới tiết đó và làm nổi bật vài giây.
  const [nhanManh, setNhanManh] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (!tietParam) return;
    setNhanManh(tietParam);
    const cuon = setTimeout(
      () =>
        document
          .getElementById(`tiet-${tietParam}`)
          ?.scrollIntoView({ block: "center", behavior: "smooth" }),
      300,
    );
    const tat = setTimeout(() => setNhanManh(undefined), 5000);
    return () => {
      clearTimeout(cuon);
      clearTimeout(tat);
    };
  }, [tietParam]);

  if (!so || !lop || !me) {
    return (
      <EmptyState
        title="Không tìm thấy sổ đầu bài"
        description="Sổ đầu bài không tồn tại hoặc bạn không có quyền xem."
        action={
          <Button asChild variant="outline">
            <Link to="/so-dau-bai">Về danh sách</Link>
          </Button>
        }
      />
    );
  }
  const xemDuoc =
    can("sodaubai.xem.toantruong") ||
    app.lopGiangDay.has(lop.maLop) ||
    app.lopChuNhiem?.maLop === lop.maLop;
  if (!xemDuoc)
    return (
      <EmptyState
        title="Không có quyền xem"
        description="Bạn chỉ xem được sổ đầu bài của lớp được phân công."
      />
    );

  const today = todayISO();
  const now = new Date();
  const laGVCN = lop.maGiaoVien === me.gv.maGiaoVien && can("sotuan.xacnhan");
  const laGV = can("tietday.capnhat");
  const gvcn = lop.maGiaoVien ? ix.gv.get(lop.maGiaoVien) : undefined;
  const nam = ix.nam.get(lop.maNamHoc)!;

  const tuanCo = (dk: (t: TietView) => boolean) =>
    dsTuan.find((x) => (tietTheoTuan.get(x.st.maSoDauBaiTuan) ?? []).some(dk));
  const macDinh =
    dsTuan.find((x) => x.tuan.maTuanHoc === tuanParam) ??
    (tietParam ? tuanCo((t) => t.maTietDay === tietParam) : undefined) ??
    // GVBM mở thông báo sổ bị trả lại: mở tuần đầu tiên có tiết của mình đang chờ chỉnh sửa
    (locParam === "choSua"
      ? tuanCo(
          (t) => t.trangThai === "Chờ chỉnh sửa" && (!laGV || t.maGiaoVien === me.gv.maGiaoVien),
        )
      : undefined) ??
    dsTuan.find((x) => x.tuan.ngayBatDau <= today && today <= addDays(x.tuan.ngayBatDau, 6)) ??
    [...dsTuan].reverse().find((x) => x.tuan.ngayBatDau <= today) ??
    dsTuan[0];
  if (!macDinh) return <EmptyState title="Sổ chưa có tuần học" />;
  const idx = dsTuan.indexOf(macDinh);
  const { st, tuan } = macDinh;
  const chonTuan = (i: number) => {
    const x = dsTuan[i];
    if (x)
      navigate({
        to: "/so-dau-bai/$id",
        params: { id },
        search: { tuan: x.tuan.maTuanHoc },
        replace: true,
      });
  };

  // Thống kê toàn sổ
  const all = [...tietTheoTuan.values()].flat();
  const daDienRa = all.filter((t) => ketThucTiet(t.ngayDay, t.tiet) <= now);
  const chuaXN = daDienRa.filter((t) => t.trangThai !== "GVBM đã xác nhận").length;
  const tuanHet = dsTuan.filter((x) => x.tuan.ngayKetThuc < today);
  const tuanChuaXN = new Set(
    tuanHet.filter((x) => x.st.trangThai !== "GVCN đã xác nhận").map((x) => x.st.maSoDauBaiTuan),
  );
  const tuanXN = dsTuan.filter((x) => x.st.trangThai === "GVCN đã xác nhận").length;
  const choSua = all.filter((t) => t.trangThai === "Chờ chỉnh sửa").length;
  const deNghi = all.filter((t) => t.coDeNghiChinhSua).length;
  // Ô số liệu chỉ dành cho BGH và GVCN của chính lớp này
  const xemSoLieu = can("sodaubai.xem.toantruong") || laGVCN;
  const dieuKienThe: Record<LocThe, (t: TietView) => boolean> = {
    chuaXN: (t) => t.trangThai !== "GVBM đã xác nhận" && ketThucTiet(t.ngayDay, t.tiet) <= now,
    tuanChuaXN: (t) => tuanChuaXN.has(t.soTuan.maSoDauBaiTuan),
    choSua: (t) => t.trangThai === "Chờ chỉnh sửa",
    deNghi: (t) => t.coDeNghiChinhSua,
  };
  const dangLocThe = xemSoLieu && locThe.size > 0;
  const batTatThe = (k: LocThe) =>
    setLocThe((cu) => {
      const m = new Set(cu);
      if (m.has(k)) m.delete(k);
      else m.add(k);
      return m;
    });
  const dsMon = [...new Map(all.map((t) => [t.mon.maMonHoc, t.mon.tenMonHoc])).entries()].sort(
    (a, b) => a[1].localeCompare(b[1], "vi"),
  );
  const dsGV = [
    ...new Map(all.map((t) => [t.maGiaoVien, t.gv?.tenGiaoVien ?? t.maGiaoVien])).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1], "vi"));
  const dsTT = [...new Set(all.map((t) => t.trangThai))].sort();
  const dangLocDS = locMon !== TAT_CA || locGV !== TAT_CA || locXL !== TAT_CA || locTT !== TAT_CA;
  const boLoc = () => {
    setLocThe(new Set());
    setLocMon(TAT_CA);
    setLocGV(TAT_CA);
    setLocXL(TAT_CA);
    setLocTT(TAT_CA);
  };
  const pv = (phamVi[so.maSoDauBai] ?? [])
    .map((m) => ix.tuan.get(ix.soTuan.get(m)!.maTuanHoc)!.soTuan)
    .sort((a, b) => a - b);

  // Tiết hiển thị: tuần đang xem, hoặc toàn sổ khi đang lọc theo ô số liệu
  let tiets = (
    dangLocThe
      ? all.filter((t) => [...locThe].every((k) => dieuKienThe[k](t)))
      : [...(tietTheoTuan.get(st.maSoDauBaiTuan) ?? [])]
  ).sort((a, b) => a.ngayDay.localeCompare(b.ngayDay) || a.tiet - b.tiet);
  if (cuaToi) tiets = tiets.filter((t) => t.maGiaoVien === me.gv.maGiaoVien);
  if (locMon !== TAT_CA) tiets = tiets.filter((t) => t.mon.maMonHoc === locMon);
  if (locGV !== TAT_CA) tiets = tiets.filter((t) => t.maGiaoVien === locGV);
  if (locXL !== TAT_CA)
    tiets = tiets.filter((t) => (locXL === "" ? !t.xepLoai : t.xepLoai === locXL));
  if (locTT !== TAT_CA) tiets = tiets.filter((t) => t.trangThai === locTT);
  // Khi lọc theo ô số liệu: số tiết thỏa mãn của từng tuần, và ngày đầu tiên của tuần trong danh sách
  // (để bấm tuần trên thanh tuần thì cuộn tới đúng chỗ).
  const soTietLoc = new Map<string, number>();
  const ngayDauTuan = new Map<string, string>();
  if (dangLocThe)
    for (const t of tiets) {
      const k = t.soTuan.maSoDauBaiTuan;
      soTietLoc.set(k, (soTietLoc.get(k) ?? 0) + 1);
      if (!ngayDauTuan.has(k)) ngayDauTuan.set(k, t.ngayDay);
    }
  const ngays = dangLocThe
    ? [...new Set(tiets.map((t) => t.ngayDay))]
    : Array.from({ length: 5 }, (_, i) => addDays(tuan.ngayBatDau, i)).filter(
        (d) => d <= tuan.ngayKetThuc && thuCua(d) <= 6,
      );
  const pvSo = phamVi[so.maSoDauBai] ?? [];
  const soChoPhep = (t: TietView) =>
    so.trangThai === "Đang thực hiện" ||
    so.trangThai === "Yêu cầu chỉnh sửa" ||
    (so.trangThai === "Đã mở khóa" && pvSo.includes(t.soTuan.maSoDauBaiTuan));
  // GVCN sửa tiết do chính mình dạy ở lớp chủ nhiệm: mở lại tiết rồi vào ngay form sửa
  const suaNhanh = (t: TietView) => {
    const tuanDaXN = t.soTuan.trangThai === "GVCN đã xác nhận";
    const r = app.choPhepChinhSua(t.maTietDay, "GVCN chỉnh sửa tiết dạy của mình");
    if (!r.ok) {
      toast.error(r.message);
      return;
    }
    if (tuanDaXN)
      toast.info(
        `Tuần ${t.tuan.soTuan} chuyển về "Chưa xác nhận". Lưu và xác nhận lại tiết, sau đó xác nhận lại tuần.`,
      );
    setMoTiet(t.maTietDay);
  };
  const nghi = new Map(db.ngayNghi.map((n) => [n.ngayNghi, n.lyDo]));

  // Điều kiện xác nhận tuần (HĐ7)
  const tietTuan = tietTheoTuan.get(st.maSoDauBaiTuan) ?? [];
  const dk = [
    {
      ok: tietTuan.every((t) => ketThucTiet(t.ngayDay, t.tiet) <= now),
      label: "Tiết cuối cùng của tuần đã kết thúc",
    },
    {
      ok: tietTuan.every((t) => t.trangThai === "GVBM đã xác nhận"),
      label: `Tất cả tiết đã được GVBM xác nhận (${tietTuan.filter((t) => t.trangThai === "GVBM đã xác nhận").length}/${tietTuan.length})`,
    },
    {
      ok: !tietTuan.some((t) => t.coDeNghiChinhSua),
      label: "Không còn đề nghị chỉnh sửa chưa xử lý",
    },
    {
      ok: so.trangThai !== "BGH đã xác nhận" && so.trangThai !== "Đã khóa",
      label: "Sổ chưa được BGH xác nhận hoặc khóa",
    },
  ];

  const tietMo = moTiet ? (all.find((t) => t.maTietDay === moTiet) ?? null) : null;

  return (
    <div className="space-y-5">
      {/* Đầu trang */}
      <div className="space-y-3">
        <Link
          to="/so-dau-bai"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Danh sách sổ đầu bài
        </Link>
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-card lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-brand text-brand-foreground">
              <span className="text-[10px] uppercase opacity-70">Lớp</span>
              <span className="text-lg font-bold leading-none">{lop.tenLop}</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight">
                  Sổ đầu bài lớp {lop.tenLop}
                </h1>
                <SoBadge status={so.trangThai} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                GVCN:{" "}
                <span className="text-foreground">{gvcn?.tenGiaoVien ?? "Chưa phân công"}</span>
              </p>
              {so.thoiDiemXacNhanBGH && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  BGH xác nhận lúc {fmtDateTime(so.thoiDiemXacNhanBGH)} –{" "}
                  {ix.gvByTk.get(so.maTaiKhoan ?? "")?.tenGiaoVien}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {can("sodaubai.tuchoi") && so.trangThai !== "Đã khóa" && (
              <Button variant="outline" onClick={() => setTraLai("tuchoi")}>
                <Undo2 className="size-4" />
                Từ chối sổ
              </Button>
            )}
            {can("sodaubai.xacnhan") &&
              (so.trangThai === "Đang thực hiện" || so.trangThai === "Đã mở khóa") && (
                <Button onClick={() => setXacNhanNam(true)}>
                  <ShieldCheck className="size-4" />
                  Xác nhận sổ năm học
                </Button>
              )}
            {can("sodaubai.khoa") && so.trangThai === "BGH đã xác nhận" && (
              <Button onClick={() => setKhoa(true)}>
                <Lock className="size-4" />
                Khóa sổ
              </Button>
            )}
            {can("sodaubai.mokhoa") && so.trangThai === "Đã khóa" && (
              <Button
                variant={role === "QTV" ? "outline" : "default"}
                onClick={() => setTraLai("mokhoa")}
              >
                <LockOpen className="size-4" />
                {role === "QTV" ? "Mở khóa khẩn cấp" : "Mở khóa sổ"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {(so.trangThai === "Yêu cầu chỉnh sửa" || so.trangThai === "Đã mở khóa") && so.lyDo && (
        <div
          className={cn(
            "flex gap-3 rounded-xl border p-4 text-sm",
            so.trangThai === "Đã mở khóa"
              ? "border-warning/40 bg-warning/10"
              : "border-destructive/30 bg-destructive/5",
          )}
        >
          <AlertTriangle
            className={cn(
              "mt-0.5 size-5 shrink-0",
              so.trangThai === "Đã mở khóa" ? "text-warning-foreground" : "text-destructive",
            )}
          />
          <div>
            <p className="font-medium">
              {so.trangThai === "Đã mở khóa"
                ? "Sổ đang được mở khóa để chỉnh sửa"
                : "Ban Giám hiệu yêu cầu chỉnh sửa"}
            </p>
            <p className="text-muted-foreground">{so.lyDo}</p>
            {pv.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                Phạm vi: tuần {pv.join(", ")}. GVBM sửa và xác nhận lại các tiết "Chờ chỉnh sửa",
                GVCN xác nhận lại các tuần này.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Số liệu */}
      {xemSoLieu && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat
            label="Tiết chưa xác nhận"
            value={`${chuaXN}/${daDienRa.length}`}
            hint="trên số tiết đã diễn ra"
            progress={daDienRa.length ? (chuaXN / daDienRa.length) * 100 : 0}
            tone={chuaXN ? "warning" : undefined}
            active={locThe.has("chuaXN")}
            onClick={() => batTatThe("chuaXN")}
          />
          <Stat
            label="Tuần chưa được xác nhận"
            value={`${tuanChuaXN.size}/${tuanHet.length}`}
            hint="trên số tuần đã kết thúc"
            progress={tuanHet.length ? (tuanChuaXN.size / tuanHet.length) * 100 : 0}
            tone={tuanChuaXN.size ? "warning" : undefined}
            active={locThe.has("tuanChuaXN")}
            onClick={() => batTatThe("tuanChuaXN")}
          />
          <Stat
            label="Tiết chờ chỉnh sửa"
            value={String(choSua)}
            hint="GVBM cần sửa và xác nhận lại"
            tone={choSua ? "warning" : undefined}
            active={locThe.has("choSua")}
            onClick={() => batTatThe("choSua")}
          />
          <Stat
            label="Đề nghị chỉnh sửa"
            value={String(deNghi)}
            hint="chờ GVCN xử lý"
            tone={deNghi ? "info" : undefined}
            active={locThe.has("deNghi")}
            onClick={() => batTatThe("deNghi")}
          />
        </div>
      )}

      {/* Chọn tuần */}
      <div className="rounded-xl border border-border bg-card shadow-card">
        <div className="flex items-center gap-2 border-b border-border p-3">
          {!dangLocThe && (
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={idx <= 0}
              onClick={() => chonTuan(idx - 1)}
              aria-label="Tuần trước"
            >
              <ChevronLeft className="size-4" />
            </Button>
          )}
          <div className="flex flex-1 gap-1 overflow-x-auto py-1">
            {dangLocThe && soTietLoc.size === 0 && (
              <span className="px-2 py-1 text-xs text-muted-foreground">
                Không có tuần nào có tiết thỏa mãn.
              </span>
            )}
            {dsTuan.map((x, i) => {
              // Khi lọc theo ô số liệu: chỉ hiện các tuần có tiết thỏa mãn; bấm để cuộn tới tuần đó.
              const soLoc = soTietLoc.get(x.st.maSoDauBaiTuan) ?? 0;
              if (dangLocThe && !soLoc) return null;
              const ts = tietTheoTuan.get(x.st.maSoDauBaiTuan) ?? [];
              const chua = x.tuan.ngayBatDau > today;
              const canSua = ts.some((t) => t.trangThai === "Chờ chỉnh sửa" || t.coDeNghiChinhSua);
              const tone =
                x.st.trangThai === "GVCN đã xác nhận"
                  ? "bg-success/15 text-success border-success/30"
                  : canSua
                    ? "bg-warning/20 text-warning-foreground border-warning/40"
                    : chua
                      ? "bg-muted/40 text-muted-foreground border-transparent"
                      : "bg-card border-border";
              const hienTai = x.tuan.ngayBatDau <= today && today <= addDays(x.tuan.ngayBatDau, 6);
              return (
                <button
                  key={x.st.maSoDauBaiTuan}
                  onClick={() =>
                    dangLocThe
                      ? document
                          .getElementById(`tuan-${x.st.maSoDauBaiTuan}`)
                          ?.scrollIntoView({ behavior: "smooth", block: "center" })
                      : chonTuan(i)
                  }
                  title={`Tuần ${x.tuan.soTuan}: ${fmtDate(x.tuan.ngayBatDau)} – ${fmtDate(x.tuan.ngayKetThuc)}${dangLocThe ? ` · ${soLoc} tiết` : ""}`}
                  className={cn(
                    "relative min-w-11 shrink-0 rounded-md border px-2 py-1 text-xs font-semibold tabular-nums transition",
                    tone,
                    !dangLocThe && i === idx && "ring-2 ring-primary ring-offset-1",
                  )}
                >
                  {x.tuan.soTuan}
                  {dangLocThe && (
                    <span className="ml-1 font-normal text-muted-foreground">· {soLoc}</span>
                  )}
                  {hienTai && (
                    <span className="absolute -top-1 right-0.5 size-1.5 rounded-full bg-primary" />
                  )}
                </button>
              );
            })}
          </div>
          {!dangLocThe && (
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={idx >= dsTuan.length - 1}
              onClick={() => chonTuan(idx + 1)}
              aria-label="Tuần sau"
            >
              <ChevronRight className="size-4" />
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-[11px] text-muted-foreground">
          <Legend className="bg-success/30" label="GVCN đã xác nhận" />
          <Legend className="bg-warning/40" label="Có tiết cần chỉnh sửa / đề nghị" />
          <Legend className="border border-border bg-card" label="Chưa xác nhận" />
          <Legend className="bg-muted" label="Chưa diễn ra" />
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-primary" />
            Tuần hiện tại
          </span>
        </div>
      </div>

      {/* Sổ tuần */}
      <div className="rounded-xl border border-border bg-card shadow-card">
        {(!dangLocThe || laGV) && (
          <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-start lg:justify-between">
            {dangLocThe ? (
              <span />
            ) : (
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">Tuần {tuan.soTuan}</h2>
                  <span className="text-sm text-muted-foreground">
                    {fmtDate(tuan.ngayBatDau)} – {fmtDate(tuan.ngayKetThuc)}
                  </span>
                  <TuanBadge status={st.trangThai} />
                </div>
                {st.thoiDiemXacNhanGVCN && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    GVCN xác nhận lúc {fmtDateTime(st.thoiDiemXacNhanGVCN)}
                  </p>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              {laGV && (
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={cuaToi} onCheckedChange={setCuaToi} />
                  Chỉ tiết của tôi
                </label>
              )}
              {!dangLocThe && laGVCN && st.trangThai === "Chưa xác nhận" && (
                <Button
                  disabled={!dk.every((x) => x.ok)}
                  onClick={() => {
                    const r = app.xacNhanTuan(st.maSoDauBaiTuan);
                    (r.ok ? toast.success : toast.error)(r.message);
                  }}
                >
                  <CheckCheck className="size-4" />
                  Xác nhận tuần
                </Button>
              )}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
          <Filter className="size-4 text-muted-foreground" />
          <LocChon
            value={locMon}
            onChange={setLocMon}
            tatCa="Tất cả môn"
            options={dsMon.map(([v, l]) => ({ v, l }))}
          />
          <LocChon
            value={locGV}
            onChange={setLocGV}
            tatCa="Tất cả giáo viên"
            options={dsGV.map(([v, l]) => ({ v, l }))}
          />
          <LocChon
            value={locXL}
            onChange={setLocXL}
            tatCa="Tất cả xếp loại"
            options={[
              ...XEP_LOAI.map((x) => ({ v: x as string, l: x as string })),
              { v: "", l: "Chưa xếp loại" },
            ]}
          />
          <LocChon
            value={locTT}
            onChange={setLocTT}
            tatCa="Tất cả trạng thái"
            options={dsTT.map((x) => ({ v: x, l: x }))}
          />
          {(dangLocThe || dangLocDS) && (
            <Button variant="ghost" size="sm" className="h-8" onClick={boLoc}>
              <X className="size-3.5" />
              Bỏ lọc
            </Button>
          )}
        </div>
        {!dangLocThe && laGVCN && st.trangThai === "Chưa xác nhận" && (
          <div className="grid gap-1.5 border-b border-border bg-surface px-4 py-3 text-xs sm:grid-cols-2">
            {dk.map((x) => (
              <span
                key={x.label}
                className={cn(
                  "flex items-center gap-1.5",
                  x.ok ? "text-success" : "text-muted-foreground",
                )}
              >
                {x.ok ? (
                  <Check className="size-3.5" />
                ) : (
                  <X className="size-3.5 text-destructive" />
                )}
                {x.label}
              </span>
            ))}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr className="text-left">
                <th className="w-14 px-3 py-2 font-medium">Tiết</th>
                <th className="w-[22%] px-3 py-2 font-medium">Môn – Giáo viên</th>
                <th className="px-3 py-2 font-medium">Nội dung bài dạy</th>
                <th className="w-24 px-3 py-2 text-center font-medium">Tiết theo PPCT</th>
                <th className="w-16 px-3 py-2 text-center font-medium">Điểm</th>
                <th className="w-40 px-3 py-2 font-medium">Trạng thái</th>
                <th className="w-32 px-3 py-2 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {ngays.map((ngay) => {
                const rows = tiets.filter((t) => t.ngayDay === ngay);
                return (
                  <FragmentDay
                    key={ngay}
                    ngay={ngay}
                    lyDoNghi={nghi.get(ngay)}
                    homNay={ngay === today}
                    tuan={dangLocThe ? rows[0]?.tuan.soTuan : undefined}
                    idTuan={
                      dangLocThe &&
                      rows[0] &&
                      ngayDauTuan.get(rows[0].soTuan.maSoDauBaiTuan) === ngay
                        ? `tuan-${rows[0].soTuan.maSoDauBaiTuan}`
                        : undefined
                    }
                  >
                    {rows.map((t) => (
                      <TietRow
                        key={t.maTietDay}
                        t={t}
                        laCuaToi={t.maGiaoVien === me.gv.maGiaoVien}
                        nhanManh={t.maTietDay === nhanManh}
                        laGVCN={laGVCN}
                        onMo={() => setMoTiet(t.maTietDay)}
                        onHanhDong={(kieu) => setHanhDong({ kieu, tiet: t })}
                        onSuaNhanh={() => suaNhanh(t)}
                        coTheSua={app.kiemTraCapNhatTiet(t).ok}
                        soChoPhep={soChoPhep(t)}
                      />
                    ))}
                    {rows.length === 0 && !nghi.get(ngay) && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-3 py-3 text-center text-xs text-muted-foreground"
                        >
                          {dangLocDS
                            ? "Không có tiết phù hợp bộ lọc"
                            : cuaToi
                              ? "Không có tiết của bạn"
                              : "Không có tiết dạy"}
                        </td>
                      </tr>
                    )}
                  </FragmentDay>
                );
              })}
              {dangLocThe && ngays.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-sm text-muted-foreground">
                    Không có tiết nào thỏa mãn các điều kiện đã chọn.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TietDialog tiet={tietMo} onClose={() => setMoTiet(null)} />

      <ReasonDialog
        open={hanhDong?.kieu === "denghi"}
        onOpenChange={(v) => !v && setHanhDong(null)}
        title="Đề nghị chỉnh sửa tiết dạy"
        description={
          hanhDong &&
          `${hanhDong.tiet.mon.tenMonHoc} lớp ${hanhDong.tiet.lop.tenLop}, ${THU_LABEL[hanhDong.tiet.thu]} ${fmtDate(hanhDong.tiet.ngayDay)} – tiết ${hanhDong.tiet.tiet}. Đề nghị được gửi tới GVCN của lớp.`
        }
        label="Lý do đề nghị"
        confirmLabel="Gửi đề nghị"
        onConfirm={(l) => {
          const r = app.deNghiChinhSua(hanhDong!.tiet.maTietDay, l);
          (r.ok ? toast.success : toast.error)(r.message);
          return r.ok;
        }}
      />
      <ReasonDialog
        open={hanhDong?.kieu === "chophep"}
        onOpenChange={(v) => !v && setHanhDong(null)}
        title="Cho phép chỉnh sửa tiết dạy"
        description={
          hanhDong &&
          `${hanhDong.tiet.mon.tenMonHoc} – ${hanhDong.tiet.gv?.tenGiaoVien}, ${fmtDate(hanhDong.tiet.ngayDay)} tiết ${hanhDong.tiet.tiet}. Tiết chuyển sang "Chờ chỉnh sửa"; nếu tuần đã xác nhận sẽ chuyển về "Chưa xác nhận".`
        }
        defaultValue={hanhDong?.tiet.coDeNghiChinhSua ? (hanhDong.tiet.lyDoDeNghiSua ?? "") : ""}
        confirmLabel="Cho phép chỉnh sửa"
        onConfirm={(l) => {
          const r = app.choPhepChinhSua(hanhDong!.tiet.maTietDay, l);
          (r.ok ? toast.success : toast.error)(r.message);
          return r.ok;
        }}
      />
      <ReasonDialog
        open={hanhDong?.kieu === "khongchapnhan"}
        onOpenChange={(v) => !v && setHanhDong(null)}
        title="Không chấp nhận đề nghị chỉnh sửa"
        description={
          hanhDong && (
            <span>
              Đề nghị của {hanhDong.tiet.gv?.tenGiaoVien}: <i>"{hanhDong.tiet.lyDoDeNghiSua}"</i>.
              Tiết giữ trạng thái "GVBM đã xác nhận".
            </span>
          )
        }
        label="Lý do không chấp nhận"
        confirmLabel="Không chấp nhận"
        destructive
        onConfirm={(l) => {
          const r = app.khongChapNhan(hanhDong!.tiet.maTietDay, l);
          (r.ok ? toast.success : toast.error)(r.message);
          return r.ok;
        }}
      />

      {traLai && (
        <TraLaiDialog
          so={so}
          kieu={traLai}
          open={!!traLai}
          onOpenChange={(v) => !v && setTraLai(null)}
          tuanMacDinh={tuan.maTuanHoc}
        />
      )}

      <AlertDialog open={xacNhanNam} onOpenChange={setXacNhanNam}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận sổ đầu bài năm học</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  Sau khi xác nhận, GVBM và GVCN không thể đề nghị hoặc cho phép chỉnh sửa. Điều
                  kiện:
                </p>
                <ul className="space-y-1 text-sm">
                  <Cond
                    ok={today > nam.ngayKetThuc}
                    label={`Năm học đã kết thúc (${fmtDate(nam.ngayKetThuc)})`}
                  />
                  <Cond
                    ok={tuanXN === dsTuan.length}
                    label={`Tất cả tuần đã được GVCN xác nhận (${tuanXN}/${dsTuan.length})`}
                  />
                  <Cond
                    ok={so.trangThai === "Đang thực hiện" || so.trangThai === "Đã mở khóa"}
                    label={'Sổ ở trạng thái "Đang thực hiện" hoặc "Đã mở khóa"'}
                  />
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const r = app.xacNhanSoNamHoc(so.maSoDauBai);
                (r.ok ? toast.success : toast.error)(r.message);
              }}
            >
              Xác nhận sổ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={khoa} onOpenChange={setKhoa}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Khóa sổ đầu bài lớp {lop.tenLop}?</AlertDialogTitle>
            <AlertDialogDescription>
              Sổ chuyển sang "Đã khóa": chặn mọi thao tác chỉnh sửa, đề nghị, cho phép chỉnh sửa và
              từ chối trên sổ, tuần và tiết dạy. Chỉ cho phép xem và xuất báo cáo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const r = app.khoaSo(so.maSoDauBai);
                (r.ok ? toast.success : toast.error)(r.message);
              }}
            >
              Khóa sổ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Cond({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className={cn("flex items-center gap-1.5", ok ? "text-success" : "text-destructive")}>
      {ok ? <Check className="size-4" /> : <X className="size-4" />}
      {label}
    </li>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-sm", className)} />
      {label}
    </span>
  );
}

function LocChon({
  value,
  onChange,
  tatCa,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  tatCa: string;
  options: { v: string; l: string }[];
}) {
  // Radix Select không nhận value rỗng, nên "" được mã hóa thành "__none"
  const ma = (v: string) => (v === "" ? "__none" : v);
  return (
    <Select value={ma(value)} onValueChange={(v) => onChange(v === "__none" ? "" : v)}>
      <SelectTrigger
        className={cn("h-8 w-auto min-w-40 text-xs", value !== TAT_CA && "border-primary")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={TAT_CA}>{tatCa}</SelectItem>
        {options.map((o) => (
          <SelectItem key={ma(o.v)} value={ma(o.v)}>
            {o.l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Stat({
  label,
  value,
  hint,
  progress,
  tone,
  active,
  onClick,
}: {
  label: string;
  value: string;
  hint: string;
  progress?: number;
  tone?: "warning" | "info" | undefined;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={active ? "Bỏ lọc theo ô này" : "Lọc danh sách tiết theo ô này"}
      className={cn(
        "rounded-xl border border-border bg-card p-4 text-left shadow-card transition hover:border-primary/50 hover:bg-muted/30",
        tone === "warning" && "border-warning/40",
        tone === "info" && "border-info/30",
        active && "border-primary bg-primary/5 ring-2 ring-primary/40",
      )}
    >
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {progress !== undefined ? <Progress value={progress} className="mt-2 h-1.5" /> : null}
      <p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p>
    </button>
  );
}

function FragmentDay({
  ngay,
  lyDoNghi,
  homNay,
  tuan,
  idTuan,
  children,
}: {
  ngay: string;
  lyDoNghi?: string | undefined;
  homNay: boolean;
  tuan?: number | undefined;
  idTuan?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <>
      <tr
        id={idTuan}
        className={cn(
          "scroll-mt-24 border-t border-border",
          homNay ? "bg-primary/5" : "bg-surface",
        )}
      >
        <td colSpan={7} className="px-3 py-1.5 text-xs font-semibold text-foreground">
          {tuan !== undefined && <span className="mr-2 text-primary">Tuần {tuan}</span>}
          {THU_LABEL[thuCua(ngay)]}, {fmtDate(ngay)}
          {homNay && (
            <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
              Hôm nay
            </span>
          )}
          {lyDoNghi && (
            <span className="ml-2 inline-flex items-center gap-1 font-normal text-muted-foreground">
              <CalendarOff className="size-3.5" />
              Nghỉ: {lyDoNghi}
            </span>
          )}
        </td>
      </tr>
      {children}
    </>
  );
}

function TietRow({
  t,
  laCuaToi,
  nhanManh,
  laGVCN,
  coTheSua,
  soChoPhep,
  onMo,
  onHanhDong,
  onSuaNhanh,
}: {
  t: TietView;
  laCuaToi: boolean;
  nhanManh?: boolean;
  laGVCN: boolean;
  coTheSua: boolean;
  soChoPhep: boolean;
  onMo: () => void;
  onHanhDong: (k: "denghi" | "chophep" | "khongchapnhan") => void;
  onSuaNhanh: () => void;
}) {
  const { can } = useApp();
  // GVCN dạy chính lớp chủ nhiệm: không cần tự đề nghị rồi tự cho phép, chỉ một nút "Sửa"
  const tuSua = laGVCN && laCuaToi;
  const suaNhanh =
    tuSua && can("tietday.chophep") && t.trangThai === "GVBM đã xác nhận" && soChoPhep;
  const extra: { label: string; icon: typeof Eye; k: "denghi" | "chophep" | "khongchapnhan" }[] =
    [];
  if (
    !tuSua &&
    laCuaToi &&
    can("tietday.denghi") &&
    t.trangThai === "GVBM đã xác nhận" &&
    !t.coDeNghiChinhSua &&
    t.so.trangThai !== "BGH đã xác nhận" &&
    t.so.trangThai !== "Đã khóa"
  )
    extra.push({ label: "Đề nghị chỉnh sửa", icon: MessageSquareWarning, k: "denghi" });
  if (!tuSua && laGVCN && t.trangThai === "GVBM đã xác nhận" && soChoPhep)
    extra.push({ label: "Cho phép chỉnh sửa", icon: PenLine, k: "chophep" });
  if (!tuSua && laGVCN && t.coDeNghiChinhSua)
    extra.push({ label: "Không chấp nhận đề nghị", icon: X, k: "khongchapnhan" });

  return (
    <tr
      id={`tiet-${t.maTietDay}`}
      className={cn(
        "border-t border-border/70 align-top transition-colors duration-700 hover:bg-muted/30",
        laCuaToi && "bg-primary/[0.03]",
        nhanManh && "bg-amber-100 outline outline-2 -outline-offset-2 outline-amber-400",
      )}
    >
      <td className="px-3 py-2.5 font-semibold tabular-nums text-muted-foreground">{t.tiet}</td>
      <td className="px-3 py-2.5">
        <p className="font-medium">{t.mon.tenMonHoc}</p>
        <p className="text-xs text-muted-foreground">
          {t.gv?.tenGiaoVien}
          {laCuaToi && <span className="ml-1 text-primary">(bạn)</span>}
        </p>
      </td>
      <td className="px-3 py-2.5">{t.noiDungBaiDay}</td>
      <td className="px-3 py-2.5 text-center tabular-nums">{t.soThuTuTiet}</td>
      <td className="px-3 py-2.5 text-center tabular-nums">{t.diemTietDay ?? "—"}</td>
      <td className="px-3 py-2.5">
        <div className="flex flex-col items-start gap-1">
          <TietBadge status={t.trangThai} />
          {t.coDeNghiChinhSua && (
            <Pill tone="info">
              <MessageSquareWarning className="size-3" />
              Có đề nghị sửa
            </Pill>
          )}
        </div>
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center justify-end gap-1">
          {suaNhanh ? (
            <Button size="sm" variant="outline" className="h-8" onClick={onSuaNhanh}>
              <PenLine className="size-3.5" />
              Sửa
            </Button>
          ) : laCuaToi && coTheSua ? (
            <Button
              size="sm"
              variant={t.trangThai === "Chưa ghi" ? "default" : "outline"}
              className="h-8"
              onClick={onMo}
            >
              <PenLine className="size-3.5" />
              {t.trangThai === "Chưa ghi" ? "Ghi sổ" : "Sửa"}
            </Button>
          ) : (
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              onClick={onMo}
              title="Xem chi tiết"
            >
              <Eye className="size-4" />
            </Button>
          )}
          {extra.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant={t.coDeNghiChinhSua && laGVCN ? "secondary" : "ghost"}
                  className="size-8"
                  aria-label="Thao tác khác"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {extra.map((e) => (
                  <DropdownMenuItem key={e.k} onClick={() => onHanhDong(e.k)}>
                    <e.icon className="size-4" />
                    {e.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </td>
    </tr>
  );
}
