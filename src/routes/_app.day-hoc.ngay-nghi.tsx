import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, CalendarOff, CalendarRange, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section } from "@/components/common/Card";
import { EmptyState } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { addDays, fmtDate, parseDate, thuCua } from "@/lib/date";
import type { NamHoc, NgayNghi } from "@/lib/types";
import { cn } from "@/lib/utils";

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
const TOI_DA = 60; // số ngày tối đa trong một chuỗi
const cuoiTuan = (s: string) => thuCua(s) >= 7;
const thuNgan = (s: string) => {
  const t = thuCua(s);
  return t === 8 ? "CN" : `T${t}`;
};

/** Hai ngày nghỉ được xem là liền nhau nếu giữa chúng chỉ có Thứ 7, Chủ nhật. */
function lienNhau(a: string, b: string) {
  for (let d = addDays(a, 1); d < b; d = addDays(d, 1)) if (!cuoiTuan(d)) return false;
  return true;
}

/** Gộp các ngày nghỉ liền nhau cùng lý do thành một đợt nghỉ. */
function gopDot(ds: NgayNghi[]) {
  const dot: NgayNghi[][] = [];
  for (const n of ds) {
    const cuoi = dot.at(-1);
    const truoc = cuoi?.at(-1);
    if (cuoi && truoc && truoc.lyDo === n.lyDo && lienNhau(truoc.ngayNghi, n.ngayNghi))
      cuoi.push(n);
    else dot.push([n]);
  }
  return dot;
}

function NgayNghiPage() {
  const { db, can, namHoc, xoaNgayNghi } = useApp();
  const quanLy = can("ngaynghi.quanly");
  const [mo, setMo] = useState(false);
  const [xoa, setXoa] = useState<NgayNghi[] | null>(null);
  const [sua, setSua] = useState<NgayNghi[] | null>(null);

  const ds = useMemo(
    () =>
      db.ngayNghi
        .filter((n) => n.maNamHoc === namHoc.maNamHoc)
        .sort((a, b) => a.ngayNghi.localeCompare(b.ngayNghi)),
    [db.ngayNghi, namHoc],
  );
  const theoThang = useMemo(() => {
    const m = new Map<string, NgayNghi[][]>();
    for (const d of gopDot(ds)) {
      const t = parseDate(d[0]!.ngayNghi);
      const k = `Tháng ${t.getMonth() + 1}/${t.getFullYear()}`;
      m.set(k, [...(m.get(k) ?? []), d]);
    }
    return [...m.entries()];
  }, [ds]);

  return (
    <div>
      <PageHeader
        title="Ngày nghỉ"
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Ngày nghỉ" }]}
        actions={
          quanLy && (
            <Button onClick={() => setMo(true)}>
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
          {theoThang.map(([thang, dots]) => (
            <Section
              key={thang}
              title={thang}
              description={`${dots.reduce((s, d) => s + d.length, 0)} ngày nghỉ`}
            >
              <ul className="divide-y divide-border">
                {dots.map((d) => {
                  const dau = d[0]!;
                  const cuoi = d.at(-1)!;
                  const nhieu = d.length > 1;
                  return (
                    <li key={dau.maNgayNghi} className="flex items-start gap-3 px-4 py-2.5">
                      <div className="flex min-w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-warning/15 px-1.5 py-1 text-warning-foreground">
                        <span className="text-base font-bold leading-tight tabular-nums">
                          {parseDate(dau.ngayNghi).getDate()}
                          {nhieu && `–${parseDate(cuoi.ngayNghi).getDate()}`}
                        </span>
                        <span className="text-[10px]">
                          {nhieu ? `${d.length} ngày` : thuNgan(dau.ngayNghi)}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{dau.lyDo}</p>
                        <p className="text-xs text-muted-foreground">
                          {nhieu
                            ? `${fmtDate(dau.ngayNghi)} – ${fmtDate(cuoi.ngayNghi)}`
                            : fmtDate(dau.ngayNghi)}
                        </p>
                        {nhieu && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {d.map((n) => (
                              <span
                                key={n.maNgayNghi}
                                className="rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground"
                              >
                                {thuNgan(n.ngayNghi)} {fmtDate(n.ngayNghi).slice(0, 5)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      {quanLy && (
                        <div className="flex shrink-0">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8 text-muted-foreground hover:text-primary"
                            title={nhieu ? "Sửa đợt nghỉ" : "Sửa"}
                            aria-label={`Sửa ngày nghỉ ${dau.lyDo}`}
                            onClick={() => setSua(d)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8 text-muted-foreground hover:text-destructive"
                            title={nhieu ? "Xóa đợt nghỉ" : "Xóa"}
                            aria-label={`Xóa ngày nghỉ ${dau.lyDo}`}
                            onClick={() => setXoa(d)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Section>
          ))}
        </div>
      )}

      {mo && <ThemNgayNghiDialog namHoc={namHoc} daCo={ds} onClose={() => setMo(false)} />}
      {sua && (
        <ThemNgayNghiDialog
          key={sua[0]!.maNgayNghi}
          namHoc={namHoc}
          daCo={ds}
          sua={sua}
          onClose={() => setSua(null)}
        />
      )}

      <AlertDialog open={!!xoa} onOpenChange={(v) => !v && setXoa(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CalendarOff className="size-5" />
              {xoa && xoa.length > 1
                ? `Xóa ${xoa.length} ngày nghỉ (${fmtDate(xoa[0]!.ngayNghi)} – ${fmtDate(xoa.at(-1)!.ngayNghi)})?`
                : `Xóa ngày nghỉ ${fmtDate(xoa?.[0]?.ngayNghi)}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Các tiết "Chưa ghi" của học kỳ sẽ được điều chỉnh lại theo danh sách ngày nghỉ mới.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const r = xoaNgayNghi(xoa!.map((n) => n.maNgayNghi));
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

/** Thêm ngày nghỉ, hoặc sửa một đợt nghỉ đã có (truyền `sua`: các ngày của đợt đó). */
function ThemNgayNghiDialog({
  namHoc,
  daCo,
  sua,
  onClose,
}: {
  namHoc: NamHoc;
  daCo: NgayNghi[];
  sua?: NgayNghi[] | undefined;
  onClose: () => void;
}) {
  const { themNgayNghi, suaNgayNghi } = useApp();
  const [cheDo, setCheDo] = useState<"mot" | "chuoi">(sua && sua.length > 1 ? "chuoi" : "mot");
  const [tu, setTu] = useState(sua?.[0]?.ngayNghi ?? "");
  const [den, setDen] = useState(sua && sua.length > 1 ? sua.at(-1)!.ngayNghi : "");
  const [boCuoiTuan, setBoCuoiTuan] = useState(!sua?.some((n) => cuoiTuan(n.ngayNghi)));
  const [lyDo, setLyDo] = useState(sua?.[0]?.lyDo ?? "");

  // Khi sửa, các ngày của chính đợt đang sửa không tính là "đã có".
  const coSan = useMemo(() => {
    const boQua = new Set(sua?.map((n) => n.maNgayNghi));
    return new Set(daCo.filter((n) => !boQua.has(n.maNgayNghi)).map((n) => n.ngayNghi));
  }, [daCo, sua]);

  // Danh sách ngày sẽ thêm + các cảnh báo để người dùng thấy trước khi lưu.
  const xemTruoc = useMemo(() => {
    const loi: string[] = [];
    const ngays: string[] = [];
    const boQua: string[] = [];
    if (!tu) return { ngays, boQua, loi };
    const ketThuc = cheDo === "mot" ? tu : den;
    if (!ketThuc) return { ngays, boQua, loi };
    if (ketThuc < tu)
      return { ngays, boQua, loi: ["Ngày kết thúc phải sau hoặc bằng ngày bắt đầu."] };
    if (tu < namHoc.ngayBatDau || ketThuc > namHoc.ngayKetThuc)
      loi.push(
        `Ngày nghỉ phải nằm trong năm học (${fmtDate(namHoc.ngayBatDau)} – ${fmtDate(namHoc.ngayKetThuc)}).`,
      );
    let soNgay = 0;
    for (let d = tu; d <= ketThuc; d = addDays(d, 1)) {
      if (++soNgay > TOI_DA) {
        loi.push(`Mỗi lần chỉ thêm tối đa ${TOI_DA} ngày.`);
        break;
      }
      if (cheDo === "chuoi" && boCuoiTuan && cuoiTuan(d)) continue;
      if (coSan.has(d)) boQua.push(d);
      else ngays.push(d);
    }
    if (!ngays.length && !loi.length)
      loi.push(
        boQua.length
          ? "Các ngày đã chọn đều đã có trong danh sách."
          : "Không có ngày nào được chọn.",
      );
    return { ngays, boQua, loi };
  }, [tu, den, cheDo, boCuoiTuan, coSan, namHoc]);

  const luu = () => {
    if (!tu || xemTruoc.loi.length) {
      toast.error(xemTruoc.loi[0] ?? "Chưa chọn ngày nghỉ.");
      return;
    }
    const r = sua
      ? suaNgayNghi({
          ma: sua.map((n) => n.maNgayNghi),
          ngays: xemTruoc.ngays,
          lyDo,
          maNamHoc: namHoc.maNamHoc,
        })
      : themNgayNghi({ ngays: xemTruoc.ngays, lyDo, maNamHoc: namHoc.maNamHoc });
    (r.ok ? toast.success : toast.error)(r.message);
    if (r.ok) onClose();
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {sua ? (sua.length > 1 ? "Sửa đợt nghỉ" : "Sửa ngày nghỉ") : "Thêm ngày nghỉ"}
          </DialogTitle>
          <DialogDescription>
            Năm học {namHoc.tenNamHoc} ({fmtDate(namHoc.ngayBatDau)} – {fmtDate(namHoc.ngayKetThuc)}
            )
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
          {(
            [
              ["mot", "Một ngày", CalendarDays],
              ["chuoi", "Nhiều ngày liên tiếp", CalendarRange],
            ] as const
          ).map(([k, nhan, Icon]) => (
            <button
              key={k}
              type="button"
              onClick={() => setCheDo(k)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                cheDo === k
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              {nhan}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="nn-tu">{cheDo === "mot" ? "Ngày nghỉ" : "Từ ngày"}</Label>
            <Input
              id="nn-tu"
              type="date"
              value={tu}
              min={namHoc.ngayBatDau}
              max={namHoc.ngayKetThuc}
              onChange={(e) => {
                setTu(e.target.value);
                if (den && e.target.value > den) setDen(e.target.value);
              }}
            />
          </div>
          {cheDo === "chuoi" ? (
            <div className="space-y-1.5">
              <Label htmlFor="nn-den">Đến ngày</Label>
              <Input
                id="nn-den"
                type="date"
                value={den}
                min={tu || namHoc.ngayBatDau}
                max={namHoc.ngayKetThuc}
                onChange={(e) => setDen(e.target.value)}
              />
            </div>
          ) : (
            <div className="hidden sm:block" />
          )}
          {cheDo === "chuoi" && (
            <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
              <Checkbox checked={boCuoiTuan} onCheckedChange={(v) => setBoCuoiTuan(v === true)} />
              Bỏ qua Thứ 7 và Chủ nhật (không có tiết dạy)
            </label>
          )}
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="nn-ly-do">Lý do</Label>
            <Input
              id="nn-ly-do"
              value={lyDo}
              maxLength={255}
              onChange={(e) => setLyDo(e.target.value)}
              placeholder="Lễ, Tết, nghỉ theo quy định…"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {GOI_Y.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs transition-colors hover:border-primary/50 hover:bg-primary/5",
                    lyDo === g ? "border-primary bg-primary/10 text-primary" : "border-border",
                  )}
                  onClick={() => setLyDo(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {tu && (cheDo === "mot" || den) && (
          <div
            className={cn(
              "rounded-lg border px-3 py-2.5 text-sm",
              xemTruoc.loi.length
                ? "border-destructive/30 bg-destructive/5"
                : "border-primary/20 bg-primary/5",
            )}
          >
            {xemTruoc.loi.length ? (
              <p className="text-destructive">{xemTruoc.loi[0]}</p>
            ) : (
              <>
                <p className="font-medium">
                  {sua ? "Sau khi sửa: " : "Sẽ thêm "}
                  {xemTruoc.ngays.length} ngày nghỉ
                  {xemTruoc.boQua.length > 0 &&
                    ` · bỏ qua ${xemTruoc.boQua.length} ngày đã có trong danh sách`}
                </p>
                <div className="mt-1.5 flex max-h-28 flex-wrap gap-1 overflow-auto">
                  {xemTruoc.ngays.map((d) => (
                    <span
                      key={d}
                      className="rounded border border-primary/30 bg-card px-1.5 py-0.5 text-xs tabular-nums"
                    >
                      {thuNgan(d)} {fmtDate(d)}
                    </span>
                  ))}
                  {xemTruoc.boQua.map((d) => (
                    <span
                      key={d}
                      title="Đã có trong danh sách"
                      className="rounded border border-border bg-muted px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground line-through"
                    >
                      {thuNgan(d)} {fmtDate(d)}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button onClick={luu} disabled={!tu || xemTruoc.loi.length > 0}>
            {sua
              ? "Lưu thay đổi"
              : xemTruoc.ngays.length > 1
                ? `Lưu ${xemTruoc.ngays.length} ngày nghỉ`
                : "Lưu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
