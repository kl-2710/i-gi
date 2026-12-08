import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/common/PageHeader";
import { Section, SimpleTable, Td } from "@/components/common/Card";
import { SearchBar } from "@/components/common/DataTable";
import { Pill, TaiKhoanBadge } from "@/components/common/StatusBadge";
import { useApp } from "@/lib/app-state";
import { norm } from "@/lib/csv";
import { ROLE_LABEL } from "@/lib/types";

export const Route = createFileRoute("/_app/day-hoc/giao-vien")({
  head: () => ({ meta: [{ title: "Giáo viên — THCS Khương Mai" }] }),
  component: GiaoVienPage,
});

function GiaoVienPage() {
  const { db, ix, namHoc, maHocKy } = useApp();
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    const tkb = db.tkb
      .filter((t) => t.maHocKy === maHocKy)
      .sort((a, b) => b.ngayApDung.localeCompare(a.ngayApDung))[0];
    const ct = db.chiTietTKB.filter((c) => c.maTKB === tkb?.maTKB);
    return db.giaoVien
      .map((g) => {
        const tk = ix.tk.get(g.maTaiKhoan)!;
        const day = ct.filter((c) => c.maGiaoVien === g.maGiaoVien);
        const mon = [
          ...new Set(
            day.filter((c) => c.maMonHoc !== "HDTN").map((c) => ix.mon.get(c.maMonHoc)!.tenMonHoc),
          ),
        ];
        const lop = [...new Set(day.map((c) => ix.lop.get(c.maLop)!.tenLop))].sort();
        const cn = db.lop.find(
          (l) => l.maGiaoVien === g.maGiaoVien && l.maNamHoc === namHoc.maNamHoc,
        );
        return { g, tk, mon, lop, soTiet: day.length, cn };
      })
      .filter((r) => r.tk.maPhanQuyen === "GVBM" || r.tk.maPhanQuyen === "GVCN" || r.soTiet > 0)
      .sort(
        (a, b) =>
          (a.mon[0] ?? "").localeCompare(b.mon[0] ?? "") ||
          a.g.tenGiaoVien.localeCompare(b.g.tenGiaoVien),
      );
  }, [db, ix, namHoc, maHocKy]);
  const loc = rows.filter(
    (r) =>
      !q ||
      norm(`${r.g.tenGiaoVien} ${r.g.maGiaoVien}`).includes(norm(q)) ||
      r.mon.some((m) => norm(m).includes(norm(q))),
  );

  return (
    <div>
      <PageHeader
        title="Giáo viên"
        description="Hồ sơ giáo viên được tạo cùng tài khoản. Môn dạy, lớp dạy và số tiết lấy theo thời khóa biểu đang áp dụng."
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Giáo viên" }]}
      />
      <Section
        title={`${rows.length} giáo viên`}
        actions={
          <SearchBar
            value={q}
            onChange={setQ}
            placeholder="Tìm theo tên, mã giáo viên hoặc môn…"
            className="w-72"
          />
        }
      >
        <SimpleTable
          head={[
            "Mã GV",
            "Họ và tên",
            "Môn dạy",
            "Lớp dạy",
            "Tiết/tuần",
            "Chủ nhiệm",
            "Phân quyền",
            "Tài khoản",
          ]}
          minWidth={980}
        >
          {loc.map((r) => (
            <tr key={r.g.maGiaoVien} className="hover:bg-muted/30">
              <Td className="font-mono text-xs text-muted-foreground">{r.g.maGiaoVien}</Td>
              <Td className="font-medium">{r.g.tenGiaoVien}</Td>
              <Td>{r.mon.join(", ") || "—"}</Td>
              <Td className="text-xs text-muted-foreground">{r.lop.join(", ") || "—"}</Td>
              <Td className="tabular-nums">{r.soTiet || "—"}</Td>
              <Td>{r.cn ? <Pill tone="warning">{r.cn.tenLop}</Pill> : "—"}</Td>
              <Td className="text-xs">{ROLE_LABEL[r.tk.maPhanQuyen]}</Td>
              <Td>
                <TaiKhoanBadge status={r.tk.trangThai} />
              </Td>
            </tr>
          ))}
        </SimpleTable>
      </Section>
    </div>
  );
}
