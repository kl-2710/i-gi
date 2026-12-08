import { useEffect, useState } from "react";
import { AlertTriangle, CheckCheck, Info, Lock, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TietBadge } from "@/components/common/StatusBadge";
import { useApp, type LoiTiet, type TietView } from "@/lib/app-state";
import { fmtDate, fmtDateTime, GIO_TIET, ketThucTiet, THU_LABEL } from "@/lib/date";
import { XEP_LOAI, type XepLoai } from "@/lib/types";
import { cn } from "@/lib/utils";

const goiY = (d: number | null): XepLoai | null =>
  d === null ? null : d >= 9 ? "Tốt" : d >= 7 ? "Khá" : d >= 5 ? "Trung bình" : "Yếu";

/** Hộp thoại xem / ghi thông tin tiết dạy (ca sử dụng Cập nhật thông tin tiết dạy, Xác nhận tiết dạy). */
export function TietDialog({ tiet, onClose }: { tiet: TietView | null; onClose: () => void }) {
  const { kiemTraCapNhatTiet, luuTietDay, xacNhanTietDay } = useApp();
  const [vcp, setVcp] = useState("");
  const [vkp, setVkp] = useState("");
  const [nhanXet, setNhanXet] = useState("");
  const [diem, setDiem] = useState("");
  const [xepLoai, setXepLoai] = useState<XepLoai | "">("");
  const [loi, setLoi] = useState<LoiTiet>({});
  const [xacNhan, setXacNhan] = useState(false);

  useEffect(() => {
    if (!tiet) return;
    setVcp(tiet.soVangCoPhep?.toString() ?? "");
    setVkp(tiet.soVangKhongPhep?.toString() ?? "");
    setNhanXet(tiet.nhanXet ?? "");
    setDiem(tiet.diemTietDay?.toString() ?? "");
    setXepLoai(tiet.xepLoai ?? "");
    setLoi({});
    setXacNhan(false);
  }, [tiet]);

  if (!tiet) return null;
  const quyen = kiemTraCapNhatTiet(tiet);
  const sua = quyen.ok;
  const daKetThuc = ketThucTiet(tiet.ngayDay, tiet.tiet) <= new Date();
  const num = (s: string) => (s.trim() === "" ? null : Number(s));
  const duLieu = () => ({
    soVangCoPhep: num(vcp),
    soVangKhongPhep: num(vkp),
    nhanXet,
    diemTietDay: num(diem),
    xepLoai: xepLoai || null,
  });

  return (
    <Dialog open={!!tiet} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {tiet.mon.tenMonHoc} – Lớp {tiet.lop.tenLop}
            <TietBadge status={tiet.trangThai} />
          </DialogTitle>
          <DialogDescription>
            {THU_LABEL[tiet.thu]}, {fmtDate(tiet.ngayDay)} · Tiết {tiet.tiet} (
            {GIO_TIET[tiet.tiet]?.bd}–{GIO_TIET[tiet.tiet]?.kt}) · Tuần {tiet.tuan.soTuan}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 rounded-lg border border-border bg-surface p-3 text-sm sm:grid-cols-[auto_1fr]">
          <span className="text-muted-foreground">Nội dung (PPCT)</span>
          <span>
            <span className="mr-1.5 rounded bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary">
              Tiết {tiet.soThuTuTiet}
            </span>
            {tiet.noiDungBaiDay}
          </span>
          <span className="text-muted-foreground">Giáo viên</span>
          <span>{tiet.gv?.tenGiaoVien ?? "—"}</span>
          {tiet.thoiDiemXacNhan && (
            <>
              <span className="text-muted-foreground">Xác nhận lúc</span>
              <span>{fmtDateTime(tiet.thoiDiemXacNhan)}</span>
            </>
          )}
        </div>

        {tiet.trangThai === "Chờ chỉnh sửa" && tiet.lyDoChinhSua && (
          <div className="flex gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning-foreground" />
            <div>
              <p className="font-medium">Cần chỉnh sửa và xác nhận lại</p>
              <p className="text-muted-foreground">{tiet.lyDoChinhSua}</p>
            </div>
          </div>
        )}
        {tiet.coDeNghiChinhSua && (
          <div className="flex gap-2 rounded-lg border border-info/30 bg-info/10 p-3 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-info" />
            <div>
              <p className="font-medium">Đã gửi đề nghị chỉnh sửa – chờ GVCN xử lý</p>
              <p className="text-muted-foreground">{tiet.lyDoDeNghiSua}</p>
            </div>
          </div>
        )}
        {!sua && quyen.message && (
          <div className="flex gap-2 rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
            <Lock className="mt-0.5 size-4 shrink-0" />
            {quyen.message}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Num
            label="Số học sinh vắng có phép"
            value={vcp}
            onChange={setVcp}
            disabled={!sua}
            error={loi.soVangCoPhep}
          />
          <Num
            label="Số học sinh vắng không phép"
            value={vkp}
            onChange={setVkp}
            disabled={!sua}
            error={loi.soVangKhongPhep}
          />
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Nhận xét tiết dạy</Label>
            <Textarea
              rows={3}
              value={nhanXet}
              maxLength={500}
              disabled={!sua}
              onChange={(e) => setNhanXet(e.target.value)}
              placeholder="Ý thức học tập, nề nếp của lớp, học sinh cần lưu ý…"
              className={cn(loi.nhanXet && "border-destructive")}
            />
            {loi.nhanXet && <p className="text-xs text-destructive">{loi.nhanXet}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Điểm tiết dạy (0 – 10)</Label>
            <Input
              type="number"
              min={0}
              max={10}
              step={0.5}
              value={diem}
              disabled={!sua}
              onChange={(e) => {
                setDiem(e.target.value);
                if (!xepLoai) setXepLoai(goiY(num(e.target.value)) ?? "");
              }}
              className={cn(loi.diemTietDay && "border-destructive")}
            />
            {loi.diemTietDay && <p className="text-xs text-destructive">{loi.diemTietDay}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Xếp loại tiết dạy</Label>
            <Select value={xepLoai} onValueChange={(v) => setXepLoai(v as XepLoai)} disabled={!sua}>
              <SelectTrigger className={cn(loi.xepLoai && "border-destructive")}>
                <SelectValue placeholder="Chọn xếp loại" />
              </SelectTrigger>
              <SelectContent>
                {XEP_LOAI.map((x) => (
                  <SelectItem key={x} value={x}>
                    {x}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {loi.xepLoai && <p className="text-xs text-destructive">{loi.xepLoai}</p>}
          </div>
        </div>

        {xacNhan && (
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
            Sau khi xác nhận, tiết dạy chuyển sang <b>"GVBM đã xác nhận"</b>. Muốn sửa lại phải gửi
            đề nghị chỉnh sửa tới GVCN. Bạn chắc chắn xác nhận?
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose}>
            {sua ? "Hủy" : "Đóng"}
          </Button>
          {sua && (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  const r = luuTietDay(tiet.maTietDay, duLieu());
                  if (r.ok) {
                    toast.success(r.message);
                    onClose();
                  } else toast.error(r.message);
                }}
              >
                <Save className="size-4" />
                Lưu
              </Button>
              <Button
                disabled={!daKetThuc}
                title={daKetThuc ? undefined : "Tiết dạy chưa kết thúc"}
                onClick={() => {
                  if (!xacNhan) {
                    setXacNhan(true);
                    return;
                  }
                  const r = xacNhanTietDay(tiet.maTietDay, duLieu());
                  if (r.ok) {
                    toast.success(r.message);
                    onClose();
                  } else {
                    setLoi(r.loi ?? {});
                    setXacNhan(false);
                    toast.error(r.message);
                  }
                }}
              >
                <CheckCheck className="size-4" />
                {xacNhan ? "Đồng ý xác nhận" : "Xác nhận tiết dạy"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Num({
  label,
  value,
  onChange,
  disabled,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  error?: string | undefined;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        type="number"
        min={0}
        step={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={cn(error && "border-destructive")}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
