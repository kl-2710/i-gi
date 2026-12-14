import { useState } from "react";
import { Database, DatabaseZap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/app-state";

/**
 * Khởi tạo dữ liệu cho cơ sở dữ liệu mới (chưa có năm học nào).
 * Chỉ Quản trị viên thấy; trước đây nằm ở Trang chủ, nay đặt ở trang đầu tiên của Quản trị viên.
 */
export function KhoiTaoDuLieu() {
  const { db, me, napDuLieuMau } = useApp();
  const [dang, setDang] = useState(false);
  if (me?.role !== "QTV" || db.namHoc.length > 0) return null;
  return (
    <div className="mb-4 rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <h2 className="font-semibold">Cơ sở dữ liệu chưa có năm học nào</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tạo tài khoản giáo viên và Ban Giám hiệu để Ban Giám hiệu thêm năm học, học kỳ; hoặc
              nạp bộ dữ liệu mẫu (hai năm học, 12 lớp, 28 giáo viên, sổ đầu bài đang ghi) để trình
              diễn.
            </p>
          </div>
        </div>
        <Button
          className="shrink-0"
          disabled={dang}
          onClick={() => {
            setDang(true);
            void napDuLieuMau().then((r) => {
              setDang(false);
              if (r.ok) toast.success(r.message);
              else toast.error(r.message);
            });
          }}
        >
          {dang ? <Loader2 className="size-4 animate-spin" /> : <DatabaseZap className="size-4" />}
          {dang ? "Đang nạp..." : "Nạp dữ liệu mẫu"}
        </Button>
      </div>
    </div>
  );
}
