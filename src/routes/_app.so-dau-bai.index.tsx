import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  BookOpen,
  ChevronRight,
  Crown,
  MessageSquareWarning,
  RotateCcw,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/States";
import { SearchBar } from "@/components/common/DataTable";
import { SoBadge, Pill } from "@/components/common/StatusBadge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApp } from "@/lib/app-state";
import { pct, thongKeSo } from "@/lib/thong-ke";
import type { SoDauBai, TrangThaiSo } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/so-dau-bai/")({
  head: () => ({ meta: [{ title: "Sổ đầu bài — THCS Khương Mai" }] }),
  component: DanhSachSo,
});

const TRANG_THAI: TrangThaiSo[] = [
  "Đang thực hiện",
  "Yêu cầu chỉnh sửa",
  "BGH đã xác nhận",
  "Đã khóa",
  "Đã mở khóa",
];

function DanhSachSo() {
  const { soDuocXem, ix, can, lopChuNhiem, namHoc } = useApp();
  const [q, setQ] = useState("");
  const [khoi, setKhoi] = useState("all");
  const [tt, setTt] = useState("all");

  const rows = useMemo(
    () =>
      soDuocXem
        .map((so) => ({ so, lop: ix.lop.get(so.maLop)!, tk: thongKeSo(so, ix) }))
        .sort((a, b) => a.lop.tenLop.localeCompare(b.lop.tenLop)),
    [soDuocXem, ix],
  );
  const loc = rows.filter(
    (r) =>
      (khoi === "all" || r.lop.maKhoi === khoi) &&
      (tt === "all" || r.so.trangThai === tt) &&
      (!q ||
        r.lop.tenLop.toLowerCase().includes(q.toLowerCase()) ||
        ix.gv.get(r.lop.maGiaoVien)?.tenGiaoVien.toLowerCase().includes(q.toLowerCase())),
  );

  const giaoVien = !can("sodaubai.xem.toantruong");
  const chuNhiem = giaoVien ? loc.filter((r) => r.lop.maLop === lopChuNhiem?.maLop) : [];
  const giangDay = giaoVien ? loc.filter((r) => r.lop.maLop !== lopChuNhiem?.maLop) : loc;

  return (
    <div>
      <PageHeader
        title="Sổ đầu bài"
        description={
          giaoVien
            ? "Sổ đầu bài của lớp chủ nhiệm và các lớp bạn được phân công giảng dạy."
            : `Sổ đầu bài của tất cả các lớp năm học ${namHoc.tenNamHoc}.`
        }
        crumbs={[{ label: "Sổ đầu bài" }]}
      />

      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-card sm:flex-row sm:items-center">
        <SearchBar value={q} onChange={setQ} placeholder="Tìm lớp hoặc GVCN…" />
        <Select value={khoi} onValueChange={setKhoi}>
          <SelectTrigger className="sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả khối</SelectItem>
            {[...ix.khoi.values()].map((k) => (
              <SelectItem key={k.maKhoi} value={k.maKhoi}>
                {k.tenKhoi}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={tt} onValueChange={setTt}>
          <SelectTrigger className="sm:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            {TRANG_THAI.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-card shadow-card">
          <EmptyState
            title="Chưa có sổ đầu bài"
            description={
              giaoVien
                ? "Bạn chưa được phân công giảng dạy lớp nào trong năm học này."
                : "Năm học này chưa hình thành tiết dạy và sổ đầu bài."
            }
          />
        </div>
      ) : (
        <div className="space-y-6">
          {chuNhiem.length > 0 && (
            <section>
              <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                <Crown className="size-4 text-warning" />
                Lớp chủ nhiệm
              </h2>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {chuNhiem.map((r) => (
                  <SoCard key={r.so.maSoDauBai} {...r} noiBat />
                ))}
              </div>
            </section>
          )}
          <section>
            {giaoVien && chuNhiem.length > 0 && (
              <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Lớp giảng dạy</h2>
            )}
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {giangDay.map((r) => (
                <SoCard key={r.so.maSoDauBai} {...r} />
              ))}
            </div>
            {loc.length === 0 && (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Không có sổ phù hợp bộ lọc.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function SoCard({
  so,
  lop,
  tk,
  noiBat,
}: {
  so: SoDauBai;
  lop: ReturnType<typeof useApp>["db"]["lop"][number];
  tk: ReturnType<typeof thongKeSo>;
  noiBat?: boolean;
}) {
  const { ix } = useApp();
  const tienDo = pct(tk.daXacNhan, tk.daDienRa);
  return (
    <Link
      to="/so-dau-bai/$id"
      params={{ id: so.maSoDauBai }}
      search={{ tuan: undefined }}
      className={cn(
        "group block rounded-xl border border-border bg-card p-4 shadow-card transition hover:border-primary/40 hover:shadow-panel",
        noiBat && "border-warning/40 ring-1 ring-warning/20",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-lg bg-navy text-sm font-bold text-navy-foreground">
            {lop.tenLop}
          </div>
          <div>
            <p className="font-semibold">Lớp {lop.tenLop}</p>
            <p className="text-xs text-muted-foreground">
              GVCN: {ix.gv.get(lop.maGiaoVien)?.tenGiaoVien}
            </p>
          </div>
        </div>
        <SoBadge status={so.trangThai} />
      </div>
      <div className="mt-4 space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Tiết đã xác nhận</span>
          <span className="font-medium tabular-nums">
            {tk.daXacNhan}/{tk.daDienRa} · {tienDo}%
          </span>
        </div>
        <Progress value={tienDo} className="h-1.5" />
        <div className="flex justify-between pt-1 text-xs">
          <span className="text-muted-foreground">Tuần GVCN đã xác nhận</span>
          <span className="font-medium tabular-nums">
            {tk.tuanDaXacNhan}/{tk.tuanDaHet}
          </span>
        </div>
      </div>
      <div className="mt-3 flex min-h-6 flex-wrap items-center gap-1.5">
        {tk.chuaGhiQuaHan > 0 && (
          <Pill tone="danger">
            <AlertTriangle className="size-3" />
            {tk.chuaGhiQuaHan} tiết chưa ghi
          </Pill>
        )}
        {tk.choChinhSua > 0 && (
          <Pill tone="warning">
            <RotateCcw className="size-3" />
            {tk.choChinhSua} chờ chỉnh sửa
          </Pill>
        )}
        {tk.deNghi > 0 && (
          <Pill tone="info">
            <MessageSquareWarning className="size-3" />
            {tk.deNghi} đề nghị sửa
          </Pill>
        )}
        {tk.tuanSanSang > 0 && <Pill tone="primary">{tk.tuanSanSang} tuần chờ GVCN xác nhận</Pill>}
        <span className="ml-auto flex items-center gap-1 text-xs font-medium text-primary opacity-0 transition group-hover:opacity-100">
          <BookOpen className="size-3.5" />
          Mở sổ
          <ChevronRight className="size-3.5" />
        </span>
      </div>
    </Link>
  );
}
