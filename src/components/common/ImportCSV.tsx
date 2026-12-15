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

/** Khối chọn tệp CSV + (tùy chọn) nút tải tệp mẫu, nút dùng dữ liệu mẫu. */
export function ChonTep({
  tenTep,
  onDoc,
  onTaiMau,
  onDungMau,
  moTaCot,
  goiY = "Tệp .csv (Excel → Lưu thành → CSV UTF-8)",
  khoa = false,
}: {
  /** Khóa vùng tải tệp (vd. năm học chưa có lớp). */
  khoa?: boolean;
  tenTep: string | null;
  onDoc: (ten: string, rows: string[][]) => void;
  onTaiMau?: (() => void) | undefined;
  /** Dòng gợi ý dưới vùng chọn tệp. */
  goiY?: string;
  onDungMau?: (() => void) | undefined;
  moTaCot: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const doc = (f: File | undefined) => {
    if (!f || khoa) return;
    const r = new FileReader();
    r.onload = () => onDoc(f.name, parseCSV(String(r.result ?? "")));
    r.readAsText(f, "utf-8");
  };
  return (
    <div
      className={cn("space-y-2", khoa && "pointer-events-none select-none opacity-50")}
      aria-disabled={khoa}
    >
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
        onClick={() => !khoa && ref.current?.click()}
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
        <p className="text-xs text-muted-foreground">{goiY}</p>
        <input
          ref={ref}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          disabled={khoa}
          onChange={(e) => doc(e.target.files?.[0])}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="flex-1">{moTaCot}</span>
        {onTaiMau && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 text-xs"
            onClick={onTaiMau}
          >
            <Download className="size-3.5" />
            Tải tệp mẫu
          </Button>
        )}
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

/** Một nhóm lỗi cùng loại (vd. "Không tìm thấy 8 lớp: …") kèm chi tiết từng dòng. */
export type NhomLoi = { tieuDe: string; chiTiet: string[] };

/** Kết quả kiểm tra tệp: số dòng hợp lệ + danh sách lỗi (gộp theo nhóm nếu có). */
export function KetQuaKiemTra({
  hopLe,
  loi,
  nhom,
}: {
  hopLe: number;
  loi: string[];
  nhom?: NhomLoi[] | undefined;
}) {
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
      {loi.length > 0 && nhom?.length ? (
        <ul className="mt-1.5 max-h-56 space-y-1 overflow-auto text-xs text-destructive">
          {nhom.map((g, i) => (
            <li key={i}>
              <details className="group rounded-md border border-destructive/20 bg-card/60">
                <summary className="cursor-pointer list-none px-2 py-1.5 font-medium marker:hidden">
                  <span className="mr-1 inline-block transition-transform group-open:rotate-90">
                    ›
                  </span>
                  {g.tieuDe}
                  <span className="ml-1 font-normal text-muted-foreground">· xem chi tiết</span>
                </summary>
                <ul className="list-disc space-y-0.5 border-t border-destructive/10 py-1.5 pl-7 pr-2">
                  {g.chiTiet.slice(0, 200).map((c, j) => (
                    <li key={j}>{c}</li>
                  ))}
                  {g.chiTiet.length > 200 && <li>… và {g.chiTiet.length - 200} dòng khác</li>}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        loi.length > 0 && (
          <ul className="mt-1.5 max-h-40 list-disc space-y-0.5 overflow-auto pl-6 text-xs text-destructive">
            {loi.slice(0, 30).map((l, i) => (
              <li key={i}>{l}</li>
            ))}
            {loi.length > 30 && <li>… và {loi.length - 30} lỗi khác</li>}
          </ul>
        )
      )}
    </div>
  );
}
