import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section } from "@/components/common/Card";
import { ActionDialog } from "@/components/common/ActionDialog";
import { FormDialog } from "@/components/common/FormDialog";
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
import type { Lop } from "@/lib/types";

export const Route = createFileRoute("/_app/day-hoc/lop")({
  head: () => ({ meta: [{ title: "Khối – Lớp — THCS Khương Mai" }] }),
  component: LopPage,
});

const CHUA_PC = "__chua";

type Form = { maLop?: string | undefined; tenLop: string; maKhoi: string; maGiaoVien: string };

function LopPage() {
  const { db, ix, can, namHoc, luuLop, xoaLop } = useApp();
  const quanLy = can("danhmuc.quanly");
  const suaDuoc = quanLy && namHoc.trangThai !== "Đã kết thúc";
  const [form, setForm] = useState<Form | null>(null);
  const [xoa, setXoa] = useState<Lop | null>(null);
  const tenGVCN = (ma: string | null) => (ma && ix.gv.get(ma)?.tenGiaoVien) || "Chưa phân công";
  const xoaSo = xoa ? ix.soByLop.get(xoa.maLop) : undefined;
  const xoaTKB = xoa ? db.chiTietTKB.filter((c) => c.maLop === xoa.maLop).length : 0;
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
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Khối – Lớp" }]}
        actions={
          suaDuoc && (
            <Button onClick={() => setForm({ tenLop: "", maKhoi: "K6", maGiaoVien: "" })}>
              <Plus className="size-4" />
              Thêm lớp
            </Button>
          )
        }
      />
      {!quanLy && (
        <ChiXem>
          Bạn chỉ được xem. Ban Giám hiệu thêm, sửa lớp học và phân công giáo viên chủ nhiệm.
        </ChiXem>
      )}

      {lops.length === 0 && can("namhoc.quanly") && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="font-medium">Năm học {namHoc.tenNamHoc} chưa có lớp</p>
            <p className="text-xs text-muted-foreground">
              Dùng trình khởi tạo để kết chuyển lớp từ năm học trước (6A1 → 7A1), giữ GVCN và chép
              PPCT; hoặc thêm từng lớp.
            </p>
          </div>
          <Button asChild>
            <Link to="/day-hoc/nam-hoc/khoi-tao" search={{ nam: namHoc.maNamHoc }}>
              <CalendarPlus className="size-4" />
              Khởi tạo năm học
            </Link>
          </Button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {db.khoi.map((k) => {
          const ds = lops.filter((l) => l.maKhoi === k.maKhoi);
          return (
            <Section key={k.maKhoi} title={k.tenKhoi} description={`${ds.length} lớp`}>
              <ul className="divide-y divide-border">
                {ds.map((l) => {
                  return (
                    <li key={l.maLop} className="flex items-center gap-3 px-4 py-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand text-sm font-bold text-brand-foreground">
                        {l.tenLop}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate whitespace-nowrap text-sm font-medium"
                          title={tenGVCN(l.maGiaoVien)}
                        >
                          {l.maGiaoVien ? (
                            ix.gv.get(l.maGiaoVien)?.tenGiaoVien
                          ) : (
                            <span className="text-warning-foreground">Chưa phân công</span>
                          )}
                        </p>
                        <p className="truncate whitespace-nowrap text-xs text-muted-foreground">
                          Giáo viên chủ nhiệm
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center">
                        {suaDuoc && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={`Sửa lớp ${l.tenLop}`}
                            title="Sửa lớp, đổi giáo viên chủ nhiệm"
                            onClick={() =>
                              setForm({
                                maLop: l.maLop,
                                tenLop: l.tenLop,
                                maKhoi: l.maKhoi,
                                maGiaoVien: l.maGiaoVien ?? "",
                              })
                            }
                          >
                            <Pencil className="size-4" />
                          </Button>
                        )}
                        {suaDuoc && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground hover:text-destructive"
                            aria-label={`Xóa lớp ${l.tenLop}`}
                            title="Xóa lớp"
                            onClick={() => setXoa(l)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        )}
                      </div>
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
        title={form?.maLop ? `Sửa lớp ${form.tenLop}` : "Thêm lớp học"}
        description={`Năm học ${namHoc.tenNamHoc}`}
        onClose={() => setForm(null)}
        onSave={() => {
          const r = luuLop({
            ...form!,
            maGiaoVien: form!.maGiaoVien || null,
            maNamHoc: namHoc.maNamHoc,
          });
          (r.ok ? toast.success : toast.error)(r.message);
          if (r.ok) setForm(null);
        }}
      >
        {form && (
          <>
            <div className="space-y-1.5">
              <Label>Khối</Label>
              <Select
                value={form.maKhoi}
                disabled={!!form.maLop}
                onValueChange={(v) => setForm({ ...form, maKhoi: v })}
              >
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
                value={form.maGiaoVien || CHUA_PC}
                onValueChange={(v) => setForm({ ...form, maGiaoVien: v === CHUA_PC ? "" : v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn giáo viên" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CHUA_PC}>Chưa phân công (bổ sung sau)</SelectItem>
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
                {form.maLop
                  ? "Đổi GVCN khi giáo viên nghỉ (nghỉ thai sản, chuyển công tác…). Giáo viên cũ chuyển về phân quyền GVBM, giáo viên mới nhận các việc của GVCN lớp này (xác nhận tuần, xử lý đề nghị chỉnh sửa)."
                  : 'Tài khoản của GVCN ở năm học hiện tại tự chuyển sang phân quyền "GVCN kiêm GVBM".'}
              </p>
            </div>
          </>
        )}
      </FormDialog>
      <ActionDialog
        open={!!xoa}
        onOpenChange={(v) => !v && setXoa(null)}
        title={`Xóa lớp ${xoa?.tenLop ?? ""}?`}
        description={
          xoaSo
            ? "Lớp đã có sổ đầu bài (đã hình thành tiết dạy) nên hệ thống sẽ không cho xóa."
            : xoaTKB
              ? `Lớp có ${xoaTKB} tiết trong thời khóa biểu nên hệ thống sẽ không cho xóa. Nhập lại TKB không có lớp này trước.`
              : "Lớp chưa có thời khóa biểu, sổ đầu bài. Thao tác không hoàn tác được."
        }
        confirmLabel="Xóa lớp"
        destructive
        onConfirm={() => {
          if (!xoa) return;
          const r = xoaLop(xoa.maLop);
          (r.ok ? toast.success : toast.error)(r.message);
          setXoa(null);
        }}
      />
    </div>
  );
}
