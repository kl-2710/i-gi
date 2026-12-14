import type { ReactNode } from "react";
import {
  CheckCheck,
  CircleDashed,
  Clock3,
  Lock,
  LockOpen,
  PenLine,
  RotateCcw,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  TrangThaiSo,
  TrangThaiSoTuan,
  TrangThaiTaiKhoan,
  TrangThaiThoiGian,
  TrangThaiTietDay,
} from "@/lib/types";

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "primary" | "brand" | "dark";

const TONES: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  success: "bg-success/12 text-success border-success/30",
  warning: "bg-warning/15 text-warning-foreground border-warning/40",
  danger: "bg-destructive/10 text-destructive border-destructive/30",
  info: "bg-info/10 text-info border-info/30",
  primary: "bg-primary/10 text-primary border-primary/30",
  brand: "bg-brand/10 text-brand border-brand/30",
  dark: "bg-foreground/[0.07] text-foreground border-foreground/25",
};

export function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string | undefined;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const TIET: Record<TrangThaiTietDay, { tone: Tone; icon: typeof Clock3 }> = {
  "Chưa ghi": { tone: "neutral", icon: CircleDashed },
  "Đã ghi": { tone: "info", icon: PenLine },
  "GVBM đã xác nhận": { tone: "success", icon: CheckCheck },
  "Chờ chỉnh sửa": { tone: "warning", icon: RotateCcw },
};

export function TietBadge({
  status,
  className,
}: {
  status: TrangThaiTietDay;
  className?: string | undefined;
}) {
  const s = TIET[status];
  return (
    <Pill tone={s.tone} className={className}>
      <s.icon className="size-3" />
      {status}
    </Pill>
  );
}

const SO: Record<TrangThaiSo, { tone: Tone; icon: typeof Clock3 }> = {
  "Đang thực hiện": { tone: "info", icon: Clock3 },
  "Yêu cầu chỉnh sửa": { tone: "danger", icon: Undo2 },
  "BGH đã xác nhận": { tone: "success", icon: ShieldCheck },
  "Đã khóa": { tone: "dark", icon: Lock },
  "Đã mở khóa": { tone: "warning", icon: LockOpen },
};

export function SoBadge({
  status,
  className,
}: {
  status: TrangThaiSo;
  className?: string | undefined;
}) {
  const s = SO[status];
  return (
    <Pill tone={s.tone} className={className}>
      <s.icon className="size-3" />
      {status}
    </Pill>
  );
}

export function TuanBadge({ status }: { status: TrangThaiSoTuan }) {
  return status === "GVCN đã xác nhận" ? (
    <Pill tone="success">
      <CheckCheck className="size-3" />
      GVCN đã xác nhận
    </Pill>
  ) : (
    <Pill tone="neutral">
      <CircleDashed className="size-3" />
      Chưa xác nhận
    </Pill>
  );
}

export function ThoiGianBadge({ status }: { status: TrangThaiThoiGian }) {
  const tone: Tone =
    status === "Đang diễn ra" ? "success" : status === "Chưa bắt đầu" ? "info" : "neutral";
  return <Pill tone={tone}>{status}</Pill>;
}

export function TaiKhoanBadge({ status }: { status: TrangThaiTaiKhoan }) {
  return <Pill tone={status === "Hoạt động" ? "success" : "danger"}>{status}</Pill>;
}

export const TIET_COLOR: Record<TrangThaiTietDay, string> = {
  "Chưa ghi": "bg-muted-foreground/40",
  "Đã ghi": "bg-info",
  "GVBM đã xác nhận": "bg-success",
  "Chờ chỉnh sửa": "bg-warning",
};
