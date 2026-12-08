import { useRef, useState, type ReactNode } from "react";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  TriangleAlert,
  Upload,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseCSV } from "@/lib/csv";
import { cn } from "@/lib/utils";

/** Khối chọn tệp CSV (Excel lưu dạng CSV UTF-8) + nút tải tệp mẫu + nút dùng dữ liệu mẫu. */
export function ChonTep({
  tenTep,
  onDoc,
  onTaiMau,
  onDungMau,
  moTaCot,
}: {
  tenTep: string | null;
  onDoc: (ten: string, rows: string[][]) => void;
  onTaiMau: () => void;
  onDungMau?: (() => void) | undefined;
  moTaCot: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const doc = (f: File | undefined) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => onDoc(f.name, parseCSV(String(r.result ?? "")));
    r.readAsText(f, "utf-8");
  };
  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          doc(e.dataTransfer.files[0]);
        }}
        onClick={() => ref.current?.click()}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border px-4 py-6 text-center transition-colors hover:border-primary/50 hover:bg-primary/5",
          drag && "border-primary bg-primary/5",
        )}
      >
        {tenTep ? (
          <FileSpreadsheet className="size-8 text-success" />
        ) : (
          <Upload className="size-8 text-muted-foreground" />
        )}
        <p className="text-sm font-medium">{tenTep ?? "Kéo thả hoặc bấm để chọn tệp"}</p>
        <p className="text-xs text-muted-foreground">Tệp .csv (Excel → Lưu thành → CSV UTF-8)</p>
        <input
          ref={ref}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => doc(e.target.files?.[0])}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="flex-1">{moTaCot}</span>
        <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={onTaiMau}>
          <Download className="size-3.5" />
          Tải tệp mẫu
        </Button>
        {onDungMau && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 text-xs"
            onClick={onDungMau}
          >
            <Wand2 className="size-3.5" />
            Dùng dữ liệu mẫu
          </Button>
        )}
      </div>
    </div>
  );
}

/** Kết quả kiểm tra tệp: số dòng hợp lệ + danh sách lỗi. */
export function KetQuaKiemTra({ hopLe, loi }: { hopLe: number; loi: string[] }) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2.5 text-sm",
        loi.length ? "border-destructive/30 bg-destructive/5" : "border-success/30 bg-success/5",
      )}
    >
      <p className="flex items-center gap-2 font-medium">
        {loi.length ? (
          <TriangleAlert className="size-4 text-destructive" />
        ) : (
          <CheckCircle2 className="size-4 text-success" />
        )}
        {loi.length ? `Có ${loi.length} lỗi cần sửa trong tệp` : `Tệp hợp lệ: ${hopLe} dòng`}
      </p>
      {loi.length > 0 && (
        <ul className="mt-1.5 max-h-40 list-disc space-y-0.5 overflow-auto pl-6 text-xs text-destructive">
          {loi.slice(0, 30).map((l, i) => (
            <li key={i}>{l}</li>
          ))}
          {loi.length > 30 && <li>… và {loi.length - 30} lỗi khác</li>}
        </ul>
      )}
    </div>
  );
}
