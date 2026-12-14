import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section, SimpleTable, Td } from "@/components/common/Card";
import { SapXep, SearchBar } from "@/components/common/DataTable";
import { FormDialog } from "@/components/common/FormDialog";
import { ActionDialog } from "@/components/common/ActionDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useApp } from "@/lib/app-state";
import { norm } from "@/lib/csv";
import type { MonHoc } from "@/lib/types";

export const Route = createFileRoute("/_app/day-hoc/mon-hoc")({
  head: () => ({ meta: [{ title: "Môn học — THCS Khương Mai" }] }),
  component: MonHocPage,
});

type ThuTu = "ma-tang" | "ma-giam" | "ten-tang" | "ten-giam" | "gv-giam";
const THU_TU: { value: ThuTu; label: string }[] = [
  { value: "ma-tang", label: "Mã môn A → Z" },
  { value: "ma-giam", label: "Mã môn Z → A" },
  { value: "ten-tang", label: "Tên môn A → Z" },
  { value: "ten-giam", label: "Tên môn Z → A" },
  { value: "gv-giam", label: "Nhiều giáo viên dạy nhất" },
];

type Form = { moi: boolean; maMonHoc: string; tenMonHoc: string };

/** Danh mục môn học: Ban Giám hiệu thêm, xem, sửa, xóa. */
function MonHocPage() {
  const { db, ix, can, maHocKy, hocKy, namHoc, luuMonHoc, xoaMonHoc } = useApp();
  const quanLy = can("monhoc.quanly");
  const [q, setQ] = useState("");
  const [thuTu, setThuTu] = useState<ThuTu>("ma-tang");
  const [form, setForm] = useState<Form | null>(null);
  const [xem, setXem] = useState<MonHoc | null>(null);
  const [xoa, setXoa] = useState<MonHoc | null>(null);

  // Giáo viên, lớp dạy từng môn theo TKB đang áp dụng của học kỳ đang xem; số PPCT, số dòng TKB để biết có xóa được không.
  const thongKe = useMemo(() => {
    const tkb = db.tkb
      .filter((t) => t.maHocKy === maHocKy)
      .sort((a, b) => b.ngayApDung.localeCompare(a.ngayApDung))[0];
    const gv = new Map<string, Set<string>>();
    const lop = new Map<string, Set<string>>();
    for (const c of db.chiTietTKB.filter((x) => x.maTKB === tkb?.maTKB)) {
      gv.set(c.maMonHoc, (gv.get(c.maMonHoc) ?? new Set()).add(c.maGiaoVien));
      lop.set(c.maMonHoc, (lop.get(c.maMonHoc) ?? new Set()).add(c.maLop));
    }
    const ppct = new Map<string, number>();
    for (const p of db.ppct) ppct.set(p.maMonHoc, (ppct.get(p.maMonHoc) ?? 0) + 1);
    const tkbDung = new Map<string, number>();
    for (const c of db.chiTietTKB) tkbDung.set(c.maMonHoc, (tkbDung.get(c.maMonHoc) ?? 0) + 1);
    return { gv, lop, ppct, tkbDung };
  }, [db, maHocKy]);

  const ds = useMemo(() => {
    const loc = db.monHoc.filter(
      (m) => !q || norm(m.tenMonHoc).includes(norm(q)) || norm(m.maMonHoc).includes(norm(q)),
    );
    const soGV = (m: MonHoc) => thongKe.gv.get(m.maMonHoc)?.size ?? 0;
    const cmp: Record<ThuTu, (a: MonHoc, b: MonHoc) => number> = {
      "ma-tang": (a, b) => a.maMonHoc.localeCompare(b.maMonHoc),
      "ma-giam": (a, b) => b.maMonHoc.localeCompare(a.maMonHoc),
      "ten-tang": (a, b) => a.tenMonHoc.localeCompare(b.tenMonHoc, "vi"),
      "ten-giam": (a, b) => b.tenMonHoc.localeCompare(a.tenMonHoc, "vi"),
      "gv-giam": (a, b) => soGV(b) - soGV(a) || a.maMonHoc.localeCompare(b.maMonHoc),
    };
    return [...loc].sort(cmp[thuTu]);
  }, [db.monHoc, q, thuTu, thongKe]);

  const luu = () => {
    if (!form) return;
    const r = luuMonHoc(form);
    (r.ok ? toast.success : toast.error)(r.message);
    if (r.ok) setForm(null);
  };

  return (
    <div>
      <PageHeader
        title="Môn học"
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Môn học" }]}
        actions={
          quanLy && (
            <Button onClick={() => setForm({ moi: true, maMonHoc: "", tenMonHoc: "" })}>
              <Plus className="size-4" />
              Thêm môn học
            </Button>
          )
        }
      />
      {!quanLy && <ChiXem>Bạn chỉ được xem. Ban Giám hiệu thêm, sửa, xóa môn học.</ChiXem>}
      <Section
        title={`${ds.length} môn học`}
        description={`Số giáo viên dạy theo thời khóa biểu ${hocKy?.tenHocKy ?? ""} năm học ${namHoc.tenNamHoc}`}
        actions={
          <>
            <SearchBar
              value={q}
              onChange={setQ}
              placeholder="Tìm theo tên hoặc mã môn…"
              className="w-64"
            />
            <SapXep value={thuTu} onChange={setThuTu} options={THU_TU} />
          </>
        }
      >
        <SimpleTable head={["Mã", "Tên môn học", "Số giáo viên dạy", "Thao tác"]} minWidth={560}>
          {ds.map((m) => (
            <tr key={m.maMonHoc} className="hover:bg-muted/30">
              <Td className="tabular-nums text-xs text-muted-foreground">{m.maMonHoc}</Td>
              <Td className="font-medium">{m.tenMonHoc}</Td>
              <Td className="tabular-nums">{thongKe.gv.get(m.maMonHoc)?.size ?? "—"}</Td>
              <Td>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Xem môn ${m.tenMonHoc}`}
                    title="Xem"
                    onClick={() => setXem(m)}
                  >
                    <Eye className="size-4" />
                  </Button>
                  {quanLy && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Sửa môn ${m.tenMonHoc}`}
                        title="Sửa"
                        onClick={() => setForm({ moi: false, ...m })}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        aria-label={`Xóa môn ${m.tenMonHoc}`}
                        title="Xóa"
                        onClick={() => setXoa(m)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </>
                  )}
                </div>
              </Td>
            </tr>
          ))}
          {ds.length === 0 && (
            <tr>
              <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                Không có môn học phù hợp
              </td>
            </tr>
          )}
        </SimpleTable>
      </Section>

      <FormDialog
        open={!!form}
        title={form?.moi ? "Thêm môn học" : `Sửa môn ${form?.tenMonHoc ?? ""}`}
        description={
          form?.moi ? "Mã môn dùng trong tệp PPCT, TKB và không đổi được sau khi tạo." : undefined
        }
        onClose={() => setForm(null)}
        onSave={luu}
      >
        {form && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="mon-ma">Mã môn</Label>
              <Input
                id="mon-ma"
                value={form.maMonHoc}
                disabled={!form.moi}
                maxLength={10}
                placeholder="VD: TOAN"
                onChange={(e) => setForm({ ...form, maMonHoc: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mon-ten">Tên môn học</Label>
              <Input
                id="mon-ten"
                value={form.tenMonHoc}
                maxLength={100}
                placeholder="VD: Toán"
                onChange={(e) => setForm({ ...form, tenMonHoc: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && luu()}
              />
            </div>
          </>
        )}
      </FormDialog>

      <Dialog open={!!xem} onOpenChange={(v) => !v && setXem(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{xem?.tenMonHoc}</DialogTitle>
            <DialogDescription>Mã môn {xem?.maMonHoc}</DialogDescription>
          </DialogHeader>
          {xem && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Giáo viên dạy</dt>
              <dd>
                {[...(thongKe.gv.get(xem.maMonHoc) ?? [])]
                  .map((g) => ix.gv.get(g)?.tenGiaoVien)
                  .filter(Boolean)
                  .join(", ") || "—"}
              </dd>
              <dt className="text-muted-foreground">Lớp học môn này</dt>
              <dd>
                {[...(thongKe.lop.get(xem.maMonHoc) ?? [])]
                  .map((l) => ix.lop.get(l)?.tenLop)
                  .filter(Boolean)
                  .sort()
                  .join(", ") || "—"}
              </dd>
              <dt className="text-muted-foreground">Số PPCT đã nhập</dt>
              <dd className="tabular-nums">{thongKe.ppct.get(xem.maMonHoc) ?? 0}</dd>
            </dl>
          )}
        </DialogContent>
      </Dialog>

      <ActionDialog
        open={!!xoa}
        onOpenChange={(v) => !v && setXoa(null)}
        title={`Xóa môn ${xoa?.tenMonHoc ?? ""}?`}
        description={
          xoa && (thongKe.ppct.get(xoa.maMonHoc) || thongKe.tkbDung.get(xoa.maMonHoc))
            ? "Môn này đã có PPCT hoặc thời khóa biểu nên hệ thống sẽ không cho xóa."
            : "Môn học chưa được dùng ở PPCT hay thời khóa biểu nào. Thao tác không hoàn tác được."
        }
        confirmLabel="Xóa môn học"
        destructive
        onConfirm={() => {
          if (!xoa) return;
          const r = xoaMonHoc(xoa.maMonHoc);
          (r.ok ? toast.success : toast.error)(r.message);
          setXoa(null);
        }}
      />
    </div>
  );
}
