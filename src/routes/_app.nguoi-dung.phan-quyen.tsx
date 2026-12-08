import { createFileRoute } from "@tanstack/react-router";
import { Check, Minus } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Section } from "@/components/common/Card";
import { useApp } from "@/lib/app-state";
import { QUYEN, ROLES } from "@/lib/permissions";
import { ROLE_LABEL } from "@/lib/types";

export const Route = createFileRoute("/_app/nguoi-dung/phan-quyen")({
  head: () => ({ meta: [{ title: "Danh mục quyền — THCS Khương Mai" }] }),
  component: DanhMucQuyenPage,
});

function DanhMucQuyenPage() {
  const { db } = useApp();
  const nhom = [...new Set(QUYEN.map((q) => q.tenNhomChucNang))];
  const co = (r: (typeof ROLES)[number], q: string) =>
    db.phanQuyen.find((p) => p.maPhanQuyen === r)?.quyen.includes(q as never);

  return (
    <div>
      <PageHeader
        title="Danh mục quyền"
        description="Danh mục quyền theo nhóm chức năng và ma trận phân quyền hiện hành của hệ thống."
        crumbs={[{ label: "Quản trị hệ thống" }, { label: "Danh mục quyền" }]}
      />
      <Section title={`${QUYEN.length} quyền · ${nhom.length} nhóm chức năng`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="sticky top-0 bg-muted/60 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Quyền</th>
                <th className="px-4 py-2.5 text-left font-medium">Mô tả</th>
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
                    colSpan={2 + ROLES.length}
                    className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-navy dark:text-foreground"
                  >
                    {n}
                  </td>
                </tr>
                {QUYEN.filter((q) => q.tenNhomChucNang === n).map((q) => (
                  <tr key={q.maQuyen} className="hover:bg-muted/30">
                    <td className="px-4 py-2">
                      <p className="font-medium">{q.tenQuyen}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{q.maQuyen}</p>
                    </td>
                    <td className="px-4 py-2 text-xs text-muted-foreground">{q.moTa}</td>
                    {ROLES.map((r) => (
                      <td key={r} className="px-2 py-2 text-center">
                        {co(r, q.maQuyen) ? (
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
