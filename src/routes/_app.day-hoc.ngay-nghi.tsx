import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section } from "@/components/common/Card";
import { DateField, FormDialog } from "@/components/common/FormDialog";
import { EmptyState } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { useApp } from "@/lib/app-state";
import { fmtDate, parseDate, THU_LABEL, thuCua } from "@/lib/date";
import type { NgayNghi } from "@/lib/types";

export const Route = createFileRoute("/_app/day-hoc/ngay-nghi")({
  head: () => ({ meta: [{ title: "Ngày nghỉ — THCS Khương Mai" }] }),
  component: NgayNghiPage,
});

const GOI_Y = [
  "Tết Dương lịch",
  "Nghỉ Tết Nguyên đán",
  "Giỗ Tổ Hùng Vương",
  "Ngày Giải phóng miền Nam",
  "Ngày Quốc tế Lao động",
  "Nghỉ theo quy định",
];

function NgayNghiPage() {
  const { db, can, namHoc, themNgayNghi, xoaNgayNghi } = useApp();
  const quanLy = can("ngaynghi.quanly");
  const [form, setForm] = useState<{ ngayNghi: string; lyDo: string } | null>(null);
  const [xoa, setXoa] = useState<NgayNghi | null>(null);

  const ds = useMemo(
    () =>
      db.ngayNghi
        .filter((n) => n.maNamHoc === namHoc.maNamHoc)
        .sort((a, b) => a.ngayNghi.localeCompare(b.ngayNghi)),
    [db.ngayNghi, namHoc],
  );
  const theoThang = useMemo(() => {
    const m = new Map<string, NgayNghi[]>();
    for (const n of ds) {
      const d = parseDate(n.ngayNghi);
      const k = `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`;
      m.set(k, [...(m.get(k) ?? []), n]);
    }
    return [...m.entries()];
  }, [ds]);

  return (
    <div>
      <PageHeader
        title="Ngày nghỉ"
        description="Ngày nghỉ lễ, Tết, nghỉ theo quy định áp dụng cho toàn trường. Khi tiết dạy đã được hình thành, hệ thống tự điều chỉnh các tiết ở trạng thái “Chưa ghi” bị ảnh hưởng."
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Ngày nghỉ" }]}
        actions={
          quanLy && (
            <Button onClick={() => setForm({ ngayNghi: "", lyDo: "" })}>
              <Plus className="size-4" />
              Thêm ngày nghỉ
            </Button>
          )
        }
      />
      {!quanLy && <ChiXem>Bạn chỉ được xem. Ban Giám hiệu cập nhật ngày nghỉ.</ChiXem>}

      {ds.length === 0 ? (
        <div className="rounded-xl border border-border bg-card shadow-card">
          <EmptyState
            title="Chưa có ngày nghỉ"
            description={`Năm học ${namHoc.tenNamHoc} chưa khai báo ngày nghỉ.`}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {theoThang.map(([thang, list]) => (
            <Section key={thang} title={thang} description={`${list.length} ngày nghỉ`}>
              <ul className="divide-y divide-border">
                {list.map((n) => {
                  const d = parseDate(n.ngayNghi);
                  return (
                    <li key={n.maNgayNghi} className="flex items-center gap-3 px-4 py-2.5">
                      <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-warning/15 text-warning-foreground">
                        <span className="text-base font-bold leading-none">{d.getDate()}</span>
                        <span className="text-[10px]">
                          {THU_LABEL[thuCua(n.ngayNghi)]?.replace("Thứ ", "T")}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{n.lyDo}</p>
                        <p className="text-xs text-muted-foreground">{fmtDate(n.ngayNghi)}</p>
                      </div>
                      {quanLy && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8 text-muted-foreground hover:text-destructive"
                          title="Xóa"
                          onClick={() => setXoa(n)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Section>
          ))}
        </div>
      )}

      <FormDialog
        open={!!form}
        title="Thêm ngày nghỉ"
        description={`Năm học ${namHoc.tenNamHoc} (${fmtDate(namHoc.ngayBatDau)} – ${fmtDate(namHoc.ngayKetThuc)})`}
        onClose={() => setForm(null)}
        onSave={() => {
          const r = themNgayNghi({ ...form!, maNamHoc: namHoc.maNamHoc });
          (r.ok ? toast.success : toast.error)(r.message);
          if (r.ok) setForm(null);
        }}
      >
        {form && (
          <>
            <DateField
              label="Ngày nghỉ"
              value={form.ngayNghi}
              onChange={(v) => setForm({ ...form, ngayNghi: v })}
            />
            <div className="space-y-1.5">
              <Label>Lý do</Label>
              <Input
                value={form.lyDo}
                maxLength={255}
                onChange={(e) => setForm({ ...form, lyDo: e.target.value })}
                placeholder="Lễ, Tết, nghỉ theo quy định…"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 sm:col-span-2">
              {GOI_Y.map((g) => (
                <button
                  key={g}
                  type="button"
                  className="rounded-full border border-border px-2.5 py-1 text-xs hover:border-primary/50 hover:bg-primary/5"
                  onClick={() => setForm({ ...form, lyDo: g })}
                >
                  {g}
                </button>
              ))}
            </div>
          </>
        )}
      </FormDialog>

      <AlertDialog open={!!xoa} onOpenChange={(v) => !v && setXoa(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CalendarOff className="size-5" />
              Xóa ngày nghỉ {fmtDate(xoa?.ngayNghi)}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Các tiết "Chưa ghi" của học kỳ sẽ được điều chỉnh lại theo danh sách ngày nghỉ mới.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const r = xoaNgayNghi(xoa!.maNgayNghi);
                (r.ok ? toast.success : toast.error)(r.message);
              }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
