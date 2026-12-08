import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Minus, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section } from "@/components/common/Card";
import { Pill } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useApp } from "@/lib/app-state";
import { PHAN_QUYEN_MAC_DINH, QUYEN, ROLES } from "@/lib/permissions";
import type { Permission, RoleCode } from "@/lib/types";
import { ROLE_FULL, ROLE_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/nguoi-dung/vai-tro")({
  head: () => ({ meta: [{ title: "Phân quyền — THCS Khương Mai" }] }),
  component: PhanQuyenPage,
});

function PhanQuyenPage() {
  const { db, can, capNhatQuyen } = useApp();
  const quanLy = can("phanquyen.quanly");
  const [maPQ, setMaPQ] = useState<RoleCode>("BGH");
  const pq = db.phanQuyen.find((p) => p.maPhanQuyen === maPQ)!;
  const [nhap, setNhap] = useState<Set<Permission>>(() => new Set(pq.quyen));
  const doi = nhap.size !== pq.quyen.length || pq.quyen.some((q) => !nhap.has(q));
  const nhom = useMemo(() => [...new Set(QUYEN.map((q) => q.tenNhomChucNang))], []);

  const chon = (r: RoleCode) => {
    setMaPQ(r);
    setNhap(new Set(db.phanQuyen.find((p) => p.maPhanQuyen === r)!.quyen));
  };

  return (
    <div>
      <PageHeader
        title="Phân quyền"
        description="Mỗi tài khoản có một phân quyền; mỗi phân quyền gồm nhiều quyền. Thay đổi có hiệu lực ngay với mọi tài khoản thuộc phân quyền."
        crumbs={[{ label: "Quản trị hệ thống" }, { label: "Phân quyền" }]}
      />
      {!quanLy && <ChiXem>Bạn chỉ được xem.</ChiXem>}
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Section title="Danh sách phân quyền">
          <ul className="divide-y divide-border">
            {ROLES.map((r) => {
              const p = db.phanQuyen.find((x) => x.maPhanQuyen === r)!;
              return (
                <li key={r}>
                  <button
                    type="button"
                    onClick={() => chon(r)}
                    className={cn(
                      "flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/40",
                      r === maPQ && "bg-primary/5",
                    )}
                  >
                    <ShieldCheck
                      className={cn(
                        "size-5 shrink-0",
                        r === maPQ ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{ROLE_FULL[r]}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.quyen.length} quyền ·{" "}
                        {db.taiKhoan.filter((t) => t.maPhanQuyen === r).length} tài khoản
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section
          title={`Quyền của "${ROLE_FULL[maPQ]}"`}
          description={`${nhap.size}/${QUYEN.length} quyền được chọn`}
          actions={
            quanLy && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setNhap(new Set(PHAN_QUYEN_MAC_DINH.find((p) => p.maPhanQuyen === maPQ)!.quyen))
                  }
                >
                  <RotateCcw className="size-4" />
                  Mặc định
                </Button>
                <Button
                  size="sm"
                  disabled={!doi}
                  onClick={() => {
                    const r = capNhatQuyen(
                      maPQ,
                      QUYEN.map((q) => q.maQuyen).filter((q) => nhap.has(q)),
                    );
                    (r.ok ? toast.success : toast.error)(r.message);
                  }}
                >
                  <Save className="size-4" />
                  Lưu thay đổi
                </Button>
              </>
            )
          }
        >
          <div className="divide-y divide-border">
            {nhom.map((n) => (
              <div key={n} className="px-4 py-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {n}
                </p>
                <div className="grid gap-2 md:grid-cols-2">
                  {QUYEN.filter((q) => q.tenNhomChucNang === n).map((q) => (
                    <label
                      key={q.maQuyen}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-lg border border-border px-3 py-2.5 hover:bg-muted/30",
                        nhap.has(q.maQuyen) && "border-primary/40 bg-primary/5",
                        !quanLy && "cursor-default",
                      )}
                    >
                      <Checkbox
                        className="mt-0.5"
                        checked={nhap.has(q.maQuyen)}
                        disabled={!quanLy || (maPQ === "QTV" && q.maQuyen === "phanquyen.quanly")}
                        onCheckedChange={(v) => {
                          const s = new Set(nhap);
                          if (v) s.add(q.maQuyen);
                          else s.delete(q.maQuyen);
                          setNhap(s);
                        }}
                      />
                      <div>
                        <p className="text-sm font-medium">{q.tenQuyen}</p>
                        <p className="text-xs text-muted-foreground">{q.moTa}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {maPQ === "QTV" && (
            <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
              <Pill tone="info">Lưu ý</Pill> Quản trị viên luôn giữ quyền quản lý phân quyền để
              tránh mất quyền truy cập.
            </p>
          )}
        </Section>
      </div>

      <Section
        className="mt-6"
        title="Tổng hợp quyền theo phân quyền"
        description="Bảng đối chiếu nhanh: mỗi dòng là một quyền, mỗi cột là một phân quyền."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-muted/60 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Quyền</th>
                {ROLES.map((r) => (
                  <th key={r} className="w-24 px-2 py-2.5 text-center font-medium">
                    {ROLE_LABEL[r]}
                  </th>
                ))}
              </tr>
            </thead>
            {nhom.map((n) => (
              <tbody key={n} className="divide-y divide-border border-t border-border">
                <tr className="bg-navy/5">
                  <td
                    colSpan={1 + ROLES.length}
                    className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-navy dark:text-foreground"
                  >
                    {n}
                  </td>
                </tr>
                {QUYEN.filter((q) => q.tenNhomChucNang === n).map((q) => (
                  <tr key={q.maQuyen} className="hover:bg-muted/30">
                    <td className="px-4 py-2">{q.tenQuyen}</td>
                    {ROLES.map((r) => (
                      <td key={r} className="px-2 py-2 text-center">
                        {db.phanQuyen
                          .find((p) => p.maPhanQuyen === r)
                          ?.quyen.includes(q.maQuyen) ? (
                          <Check className="mx-auto size-4 text-success" />
                        ) : (
                          <Minus className="mx-auto size-3.5 text-muted-foreground/40" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </Section>
    </div>
  );
}
