import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Hộp thoại nhập lý do dùng chung (đề nghị, cho phép, không chấp nhận chỉnh sửa…). */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  label = "Lý do",
  defaultValue = "",
  confirmLabel,
  destructive,
  children,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: ReactNode;
  label?: string;
  defaultValue?: string;
  confirmLabel: string;
  destructive?: boolean;
  children?: ReactNode;
  onConfirm: (lyDo: string) => boolean;
}) {
  const [v, setV] = useState(defaultValue);
  useEffect(() => {
    if (open) setV(defaultValue);
  }, [open, defaultValue]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && (
            <DialogDescription asChild>
              <div>{description}</div>
            </DialogDescription>
          )}
        </DialogHeader>
        {children}
        <div className="space-y-1.5">
          <Label>
            {label} <span className="text-destructive">*</span>
          </Label>
          <Textarea
            rows={3}
            value={v}
            maxLength={255}
            onChange={(e) => setV(e.target.value)}
            placeholder="Nhập lý do (tối thiểu 5 ký tự)…"
          />
          <p className="text-xs text-muted-foreground">
            Thao tác được ghi vào nhật ký và thông báo tới người liên quan.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={v.trim().length < 5}
            onClick={() => onConfirm(v.trim()) && onOpenChange(false)}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
