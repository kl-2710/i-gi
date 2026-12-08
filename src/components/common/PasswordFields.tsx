import { useState } from "react";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Ô nhập mật khẩu mới + xác nhận, kèm danh sách điều kiện mật khẩu theo chính sách bảo mật. */
export function PasswordFields({
  value,
  onChange,
}: {
  value: { moi: string; xacNhan: string };
  onChange: (v: { moi?: string; xacNhan?: string }) => void;
}) {
  const [show, setShow] = useState(false);
  const rules = [
    { ok: value.moi.length >= 8, label: "Tối thiểu 8 ký tự" },
    { ok: /[A-Za-z]/.test(value.moi) && /\d/.test(value.moi), label: "Gồm cả chữ và số" },
    { ok: value.moi.length > 0 && value.moi === value.xacNhan, label: "Trùng khớp với ô xác nhận" },
  ];
  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label>Mật khẩu mới</Label>
        <div className="relative">
          <Input
            type={show ? "text" : "password"}
            value={value.moi}
            onChange={(e) => onChange({ moi: e.target.value })}
            className="pr-10"
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Xác nhận mật khẩu mới</Label>
        <Input
          type={show ? "text" : "password"}
          value={value.xacNhan}
          onChange={(e) => onChange({ xacNhan: e.target.value })}
          autoComplete="new-password"
        />
      </div>
      <ul className="space-y-1 text-xs">
        {rules.map((r) => (
          <li
            key={r.label}
            className={cn(
              "flex items-center gap-1.5",
              r.ok ? "text-success" : "text-muted-foreground",
            )}
          >
            {r.ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
            {r.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
