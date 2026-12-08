import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Lock, Save, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section, SimpleTable, Td } from "@/components/common/Card";
import { ThoiGianBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApp } from "@/lib/app-state";
import { deXuatTuan } from "@/lib/db";
import { fmtDate, todayISO } from "@/lib/date";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/day-hoc/tuan-hoc")({
  head: () => ({ meta: [{ title: "Tuần học — THCS Khương Mai" }] }),
  component: TuanHocPage,
});

type Row = { soTuan: number; ngayBatDau: string; ngayKetThuc: string };

function TuanHocPage() {
  const { db, can, luuTuanHoc, maHocKy } = useApp();
  const quanLy = can("tuanhoc.quanly");
  const dsHK = [...db.hocKy].sort((a, b) => b.ngayBatDau.localeCompare(a.ngayBatDau));
  const [maHK, setMaHK] = useState(
    () =>
      dsHK.find(
        (h) => !db.tuanHoc.some((t) => t.maHocKy === h.maHocKy) && h.ngayKetThuc >= todayISO(),
      )?.maHocKy ?? maHocKy,
  );
  const [nhap, setNhap] = useState<Row[] | null>(null);
  const hk = db.hocKy.find((h) => h.maHocKy === maHK);
  const nam = db.namHoc.find((n) => n.maNamHoc === hk?.maNamHoc);
  const tuans = useMemo(
    () => db.tuanHoc.filter((t) => t.maHocKy === maHK).sort((a, b) => a.soTuan - b.soTuan),
    [db.tuanHoc, maHK],
  );
  const daHinhThanh = db.soDauBaiTuan.some((s) => tuans.some((t) => t.maTuanHoc === s.maTuanHoc));
  const today = todayISO();

  const deXuat = () => {
    if (!hk) return;
    // Số tuần nối tiếp các học kỳ trước của cùng năm học.
    const truoc = db.hocKy.filter(
      (h) => h.maNamHoc === hk.maNamHoc && h.ngayBatDau < hk.ngayBatDau,
    );
    const maxTruoc = Math.max(
      0,
      ...db.tuanHoc.filter((t) => truoc.some((h) => h.maHocKy === t.maHocKy)).map((t) => t.soTuan),
    );
    setNhap(deXuatTuan(hk.ngayBatDau, hk.ngayKetThuc, maxTruoc + 1));
  };

  return (
    <div>
      <PageHeader
        title="Tuần học"
        description="Hệ thống đề xuất danh sách tuần học theo thời gian học kỳ; Quản trị viên kiểm tra, điều chỉnh và lưu. Tuần học dùng để hình thành sổ tuần."
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Tuần học" }]}
      />
      {!quanLy && <ChiXem>Bạn chỉ được xem. Quản trị viên thiết lập tuần học.</ChiXem>}

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-card">
        <Select
          value={maHK}
          onValueChange={(v) => {
            setMaHK(v);
            setNhap(null);
          }}
        >
          <SelectTrigger className="w-72">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {dsHK.map((h) => (
              <SelectItem key={h.maHocKy} value={h.maHocKy}>
                {h.tenHocKy} · {db.namHoc.find((n) => n.maNamHoc === h.maNamHoc)?.tenNamHoc}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hk && (
          <span className="text-sm text-muted-foreground">
            {fmtDate(hk.ngayBatDau)} – {fmtDate(hk.ngayKetThuc)}{" "}
            <ThoiGianBadge status={hk.trangThai} />
          </span>
        )}
        <div className="ml-auto flex gap-2">
          {quanLy && !daHinhThanh && !nhap && (
            <Button onClick={deXuat}>
              <Sparkles className="size-4" />
              {tuans.length ? "Đề xuất lại danh sách tuần" : "Đề xuất danh sách tuần"}
            </Button>
          )}
        </div>
      </div>

      {daHinhThanh && (
        <p className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <Lock className="size-3.5" />
          Học kỳ đã hình thành tiết dạy và sổ tuần nên danh sách tuần học được giữ cố định.
        </p>
      )}

      {nhap ? (
        <Section
          title={`Kiểm tra và điều chỉnh ${nhap.length} tuần đề xuất`}
          description="Các tuần không được chồng lấn và phải nằm trong thời gian học kỳ."
          actions={
            <>
              <Button variant="outline" size="sm" onClick={() => setNhap(null)}>
                <X className="size-4" />
                Hủy
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  const r = luuTuanHoc(maHK, nhap);
                  (r.ok ? toast.success : toast.error)(r.message);
                  if (r.ok) setNhap(null);
                }}
              >
                <Save className="size-4" />
                Lưu danh sách tuần
              </Button>
            </>
          }
        >
          <SimpleTable
            head={["Tuần", "Ngày bắt đầu", "Ngày kết thúc", "Số ngày", ""]}
            minWidth={560}
          >
            {nhap.map((r, i) => {
              const so =
                Math.round(
                  (new Date(r.ngayKetThuc).getTime() - new Date(r.ngayBatDau).getTime()) / 86400000,
                ) + 1;
              const set = (p: Partial<Row>) =>
                setNhap(nhap.map((x, j) => (j === i ? { ...x, ...p } : x)));
              return (
                <tr key={i}>
                  <Td>
                    <Input
                      type="number"
                      min={1}
                      max={52}
                      value={r.soTuan}
                      className="h-8 w-20"
                      onChange={(e) => set({ soTuan: Number(e.target.value) })}
                    />
                  </Td>
                  <Td>
                    <Input
                      type="date"
                      value={r.ngayBatDau}
                      className="h-8 w-40"
                      onChange={(e) => set({ ngayBatDau: e.target.value })}
                    />
                  </Td>
                  <Td>
                    <Input
                      type="date"
                      value={r.ngayKetThuc}
                      className="h-8 w-40"
                      onChange={(e) => set({ ngayKetThuc: e.target.value })}
                    />
                  </Td>
                  <Td className={cn(so < 5 && "text-warning-foreground")}>{so} ngày</Td>
                  <Td className="text-right">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      title="Bỏ tuần"
                      onClick={() => setNhap(nhap.filter((_, j) => j !== i))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </Td>
                </tr>
              );
            })}
          </SimpleTable>
        </Section>
      ) : tuans.length === 0 ? (
        <div className="rounded-xl border border-border bg-card shadow-card">
          <EmptyState
            title="Học kỳ chưa có tuần học"
            description={
              quanLy
                ? 'Bấm "Đề xuất danh sách tuần" để hệ thống tạo danh sách theo thời gian học kỳ.'
                : "Quản trị viên chưa thiết lập tuần học cho học kỳ này."
            }
          />
        </div>
      ) : (
        <Section title={`${tuans.length} tuần học – ${hk?.tenHocKy} năm học ${nam?.tenNamHoc}`}>
          <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {tuans.map((t) => {
              const ht = t.ngayBatDau <= today && today <= t.ngayKetThuc;
              const qua = t.ngayKetThuc < today;
              const nghi = db.ngayNghi.filter(
                (n) => n.ngayNghi >= t.ngayBatDau && n.ngayNghi <= t.ngayKetThuc,
              );
              return (
                <div
                  key={t.maTuanHoc}
                  className={cn(
                    "rounded-lg border border-border px-3 py-2.5",
                    ht && "border-primary bg-primary/5",
                    qua && "bg-muted/30",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Tuần {t.soTuan}</span>
                    {ht && (
                      <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                        Hiện tại
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {fmtDate(t.ngayBatDau)} – {fmtDate(t.ngayKetThuc)}
                  </p>
                  {nghi.length > 0 && (
                    <p className="mt-1 text-[11px] text-warning-foreground">
                      {nghi.length} ngày nghỉ
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Section>
      )}
    </div>
  );
}
