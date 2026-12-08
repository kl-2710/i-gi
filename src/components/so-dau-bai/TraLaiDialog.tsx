import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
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
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { TietBadge } from "@/components/common/StatusBadge";
import { useApp } from "@/lib/app-state";
import { fmtShort, THU_LABEL } from "@/lib/date";
import type { SoDauBai } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Từ chối sổ đầu bài (BGH) hoặc mở khóa sổ (BGH / Quản trị viên khi khẩn cấp):
 * nhập lý do, chọn ít nhất một tuần và một tiết dạy cần chỉnh sửa (2.1.4 HĐ14–HĐ20, HĐ35–HĐ42).
 */
export function TraLaiDialog({
  so,
  kieu,
  open,
  onOpenChange,
  tuanMacDinh,
}: {
  so: SoDauBai;
  kieu: "tuchoi" | "mokhoa";
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tuanMacDinh?: string;
}) {
  const { ix, view, tuChoiSo, moKhoaSo, role } = useApp();
  const [lyDo, setLyDo] = useState("");
  const [tuan, setTuan] = useState<string[]>([]);
  const [tiet, setTiet] = useState<string[]>([]);
  const [err, setErr] = useState("");

  const tuans = useMemo(
    () =>
      (ix.soTuanBySo.get(so.maSoDauBai) ?? [])
        .slice()
        .sort((a, b) => ix.tuan.get(a.maTuanHoc)!.soTuan - ix.tuan.get(b.maTuanHoc)!.soTuan),
    [ix, so.maSoDauBai],
  );
  useEffect(() => {
    if (open) {
      setLyDo("");
      const mac = tuans.find((t) => t.maTuanHoc === tuanMacDinh)?.maSoDauBaiTuan;
      setTuan(mac ? [mac] : []);
      setTiet([]);
      setErr("");
    }
  }, [open, tuanMacDinh, tuans]);

  const tietCuaTuan = (maST: string) =>
    (ix.tietBySoTuan.get(maST) ?? [])
      .map(view)
      .sort((a, b) => a.ngayDay.localeCompare(b.ngayDay) || a.tiet - b.tiet);

  const toggle = (arr: string[], v: string, set: (x: string[]) => void) =>
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const lop = ix.lop.get(so.maLop)!;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl [&>*]:min-w-0">
        <DialogHeader>
          <DialogTitle>
            {kieu === "tuchoi"
              ? `Từ chối sổ đầu bài lớp ${lop.tenLop}`
              : `Mở khóa sổ đầu bài lớp ${lop.tenLop}`}
          </DialogTitle>
          <DialogDescription>
            {kieu === "tuchoi"
              ? 'Sổ chuyển sang "Yêu cầu chỉnh sửa" (nếu đang "Đã mở khóa" thì giữ nguyên; nếu BGH đã xác nhận thì xóa xác nhận). Các tuần được chọn về "Chưa xác nhận", các tiết được chọn chuyển sang "Chờ chỉnh sửa".'
              : 'Sổ chuyển sang "Đã mở khóa". Chỉ các tuần, tiết được chọn mới được chỉnh sửa và xác nhận lại.'}
            {kieu === "mokhoa" && role === "QTV" && (
              <span className="mt-1 block font-medium text-warning-foreground">
                Quản trị viên chỉ thực hiện khi khẩn cấp; Ban Giám hiệu sẽ nhận được thông báo.
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label>
            Lý do <span className="text-destructive">*</span>
          </Label>
          <Textarea
            rows={2}
            value={lyDo}
            maxLength={255}
            onChange={(e) => setLyDo(e.target.value)}
            placeholder="Nêu sai sót cần chỉnh sửa…"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
          <div className="space-y-1.5">
            <Label>Tuần cần chỉnh sửa ({tuan.length})</Label>
            <ScrollArea className="h-72 rounded-lg border border-border [&_[data-radix-scroll-area-viewport]>div]:!block">
              <ul className="p-1">
                {tuans.map((st) => {
                  const tu = ix.tuan.get(st.maTuanHoc)!;
                  const on = tuan.includes(st.maSoDauBaiTuan);
                  return (
                    <li key={st.maSoDauBaiTuan}>
                      <label
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted",
                          on && "bg-primary/8",
                        )}
                      >
                        <Checkbox
                          checked={on}
                          onCheckedChange={() => {
                            toggle(tuan, st.maSoDauBaiTuan, setTuan);
                            if (on)
                              setTiet(
                                tiet.filter(
                                  (x) =>
                                    !tietCuaTuan(st.maSoDauBaiTuan).some((t) => t.maTietDay === x),
                                ),
                              );
                          }}
                        />
                        <span className="font-medium">Tuần {tu.soTuan}</span>
                        <span className="ml-auto text-xs text-muted-foreground">
                          {fmtShort(tu.ngayBatDau)}–{fmtShort(tu.ngayKetThuc)}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </ScrollArea>
          </div>
          <div className="space-y-1.5">
            <Label>Tiết dạy cần chỉnh sửa ({tiet.length})</Label>
            <ScrollArea className="h-72 rounded-lg border border-border [&_[data-radix-scroll-area-viewport]>div]:!block">
              {tuan.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  Chọn tuần ở cột bên trái để hiện danh sách tiết.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {tuan.map((maST) => {
                    const st = ix.soTuan.get(maST)!;
                    return (
                      <div key={maST} className="p-2">
                        <p className="px-1 pb-1 text-xs font-semibold text-muted-foreground">
                          Tuần {ix.tuan.get(st.maTuanHoc)!.soTuan}
                        </p>
                        {tietCuaTuan(maST).map((t) => (
                          <label
                            key={t.maTietDay}
                            className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-muted"
                          >
                            <Checkbox
                              checked={tiet.includes(t.maTietDay)}
                              onCheckedChange={() => toggle(tiet, t.maTietDay, setTiet)}
                            />
                            <span className="w-28 shrink-0 text-xs text-muted-foreground">
                              {THU_LABEL[t.thu]} · T{t.tiet}
                            </span>
                            <span className="min-w-0 flex-1 truncate">
                              {t.mon.tenMonHoc}{" "}
                              <span className="text-muted-foreground">– {t.gv?.tenGiaoVien}</span>
                            </span>
                            <TietBadge status={t.trangThai} />
                          </label>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
        {err && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            variant={kieu === "tuchoi" ? "destructive" : "default"}
            onClick={() => {
              const r = (kieu === "tuchoi" ? tuChoiSo : moKhoaSo)(so.maSoDauBai, lyDo, tuan, tiet);
              if (r.ok) {
                toast.success(r.message);
                onOpenChange(false);
              } else setErr(r.message);
            }}
          >
            {kieu === "tuchoi" ? "Gửi yêu cầu chỉnh sửa" : "Xác nhận mở khóa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
