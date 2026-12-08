import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section, SimpleTable, Td } from "@/components/common/Card";
import { FormDialog } from "@/components/common/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/_app/day-hoc/mon-hoc")({
  head: () => ({ meta: [{ title: "Môn học — THCS Khương Mai" }] }),
  component: MonHocPage,
});

function MonHocPage() {
  const { db, can, maHocKy, luuMonHoc } = useApp();
  const quanLy = can("danhmuc.quanly");
  const [form, setForm] = useState<{ maMonHoc?: string | undefined; tenMonHoc: string } | null>(
    null,
  );

  const thongKe = useMemo(() => {
    const tkb = db.tkb
      .filter((t) => t.maHocKy === maHocKy)
      .sort((a, b) => b.ngayApDung.localeCompare(a.ngayApDung))[0];
    const m = new Map<string, { tiet: number; gv: Set<string>; lop: Set<string> }>();
    for (const c of db.chiTietTKB.filter((x) => x.maTKB === tkb?.maTKB)) {
      const x = m.get(c.maMonHoc) ?? { tiet: 0, gv: new Set(), lop: new Set() };
      x.tiet++;
      x.gv.add(c.maGiaoVien);
      x.lop.add(c.maLop);
      m.set(c.maMonHoc, x);
    }
    return m;
  }, [db, maHocKy]);

  return (
    <div>
      <PageHeader
        title="Môn học"
        description="Danh mục môn học dùng cho PPCT và thời khóa biểu."
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Môn học" }]}
        actions={
          quanLy && (
            <Button onClick={() => setForm({ tenMonHoc: "" })}>
              <Plus className="size-4" />
              Thêm môn học
            </Button>
          )
        }
      />
      {!quanLy && <ChiXem>Bạn chỉ được xem. Quản trị viên cập nhật danh mục môn học.</ChiXem>}
      <Section
        title={`${db.monHoc.length} môn học`}
        description="Số liệu theo TKB đang áp dụng của học kỳ đang xem"
      >
        <SimpleTable
          head={["Mã", "Tên môn học", "Số tiết/tuần (toàn trường)", "Số giáo viên", "Số lớp", ""]}
        >
          {db.monHoc.map((m) => {
            const x = thongKe.get(m.maMonHoc);
            return (
              <tr key={m.maMonHoc} className="hover:bg-muted/30">
                <Td className="font-mono text-xs text-muted-foreground">{m.maMonHoc}</Td>
                <Td className="font-medium">{m.tenMonHoc}</Td>
                <Td className="tabular-nums">{x?.tiet ?? "—"}</Td>
                <Td className="tabular-nums">{x?.gv.size ?? "—"}</Td>
                <Td className="tabular-nums">{x?.lop.size ?? "—"}</Td>
                <Td className="text-right">
                  {quanLy && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      title="Sửa"
                      onClick={() => setForm({ ...m })}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  )}
                </Td>
              </tr>
            );
          })}
        </SimpleTable>
      </Section>
      <FormDialog
        open={!!form}
        title={form?.maMonHoc ? "Cập nhật môn học" : "Thêm môn học"}
        onClose={() => setForm(null)}
        onSave={() => {
          const r = luuMonHoc(form!);
          (r.ok ? toast.success : toast.error)(r.message);
          if (r.ok) setForm(null);
        }}
      >
        {form && (
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Tên môn học</Label>
            <Input
              value={form.tenMonHoc}
              maxLength={100}
              onChange={(e) => setForm({ ...form, tenMonHoc: e.target.value })}
            />
          </div>
        )}
      </FormDialog>
    </div>
  );
}
