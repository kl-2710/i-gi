import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section } from "@/components/common/Card";
import { FormDialog } from "@/components/common/FormDialog";
import { SoBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/_app/day-hoc/lop")({
  head: () => ({ meta: [{ title: "Khối – Lớp — THCS Khương Mai" }] }),
  component: LopPage,
});

type Form = { maLop?: string | undefined; tenLop: string; maKhoi: string; maGiaoVien: string };

function LopPage() {
  const { db, ix, can, namHoc, luuLop } = useApp();
  const quanLy = can("danhmuc.quanly");
  const [form, setForm] = useState<Form | null>(null);
  const lops = useMemo(
    () => db.lop.filter((l) => l.maNamHoc === namHoc.maNamHoc),
    [db.lop, namHoc],
  );
  const daCN = new Set(lops.map((l) => l.maGiaoVien));
  const dsGV = db.giaoVien.filter((g) => {
    const tk = ix.tk.get(g.maTaiKhoan);
    return (
      tk && (tk.maPhanQuyen === "GVBM" || tk.maPhanQuyen === "GVCN") && tk.trangThai === "Hoạt động"
    );
  });

  return (
    <div>
      <PageHeader
        title="Khối – Lớp"
        description="Mỗi năm học có danh sách lớp riêng; mỗi lớp có một giáo viên chủ nhiệm và mỗi giáo viên chủ nhiệm nhiều nhất một lớp trong năm học."
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Khối – Lớp" }]}
        actions={
          quanLy && (
            <Button onClick={() => setForm({ tenLop: "", maKhoi: "K6", maGiaoVien: "" })}>
              <Plus className="size-4" />
              Thêm lớp
            </Button>
          )
        }
      />
      {!quanLy && (
        <ChiXem>Bạn chỉ được xem. Quản trị viên cập nhật danh sách lớp và phân công GVCN.</ChiXem>
      )}

      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">
        {db.khoi.map((k) => {
          const ds = lops.filter((l) => l.maKhoi === k.maKhoi);
          return (
            <Section
              key={k.maKhoi}
              title={k.tenKhoi}
              description={`${ds.length} lớp · năm học ${namHoc.tenNamHoc}`}
            >
              <ul className="divide-y divide-border">
                {ds.map((l) => {
                  const so = ix.soByLop.get(l.maLop);
                  return (
                    <li key={l.maLop} className="flex items-center gap-3 px-4 py-3">
                      <div className="flex size-10 items-center justify-center rounded-lg bg-navy text-sm font-bold text-navy-foreground">
                        {l.tenLop}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {ix.gv.get(l.maGiaoVien)?.tenGiaoVien}
                        </p>
                        <p className="text-xs text-muted-foreground">Giáo viên chủ nhiệm</p>
                      </div>
                      {so && <SoBadge status={so.trangThai} className="hidden sm:inline-flex" />}
                      {quanLy && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          title="Sửa"
                          onClick={() => setForm({ ...l })}
                        >
                          <Pencil className="size-4" />
                        </Button>
                      )}
                    </li>
                  );
                })}
                {ds.length === 0 && (
                  <li className="px-4 py-6 text-center text-sm text-muted-foreground">
                    Chưa có lớp
                  </li>
                )}
              </ul>
            </Section>
          );
        })}
      </div>

      <FormDialog
        open={!!form}
        title={form?.maLop ? "Cập nhật lớp" : "Thêm lớp"}
        description={`Năm học ${namHoc.tenNamHoc}`}
        onClose={() => setForm(null)}
        onSave={() => {
          const r = luuLop({ ...form!, maNamHoc: namHoc.maNamHoc });
          (r.ok ? toast.success : toast.error)(r.message);
          if (r.ok) setForm(null);
        }}
      >
        {form && (
          <>
            <div className="space-y-1.5">
              <Label>Khối</Label>
              <Select value={form.maKhoi} onValueChange={(v) => setForm({ ...form, maKhoi: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {db.khoi.map((k) => (
                    <SelectItem key={k.maKhoi} value={k.maKhoi}>
                      {k.tenKhoi}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Tên lớp</Label>
              <Input
                value={form.tenLop}
                placeholder={`${form.maKhoi.slice(1)}A3`}
                maxLength={20}
                onChange={(e) => setForm({ ...form, tenLop: e.target.value })}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Giáo viên chủ nhiệm</Label>
              <Select
                value={form.maGiaoVien}
                onValueChange={(v) => setForm({ ...form, maGiaoVien: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn giáo viên" />
                </SelectTrigger>
                <SelectContent>
                  {dsGV.map((g) => (
                    <SelectItem
                      key={g.maGiaoVien}
                      value={g.maGiaoVien}
                      disabled={daCN.has(g.maGiaoVien) && g.maGiaoVien !== form.maGiaoVien}
                    >
                      {g.tenGiaoVien}
                      {daCN.has(g.maGiaoVien) && g.maGiaoVien !== form.maGiaoVien
                        ? ` (đang CN ${lops.find((l) => l.maGiaoVien === g.maGiaoVien)?.tenLop})`
                        : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Tài khoản của GVCN ở năm học hiện tại tự chuyển sang phân quyền "GVCN kiêm GVBM".
              </p>
            </div>
          </>
        )}
      </FormDialog>
    </div>
  );
}
