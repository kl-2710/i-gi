import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/common/PageHeader";
import { Section, SimpleTable, Td } from "@/components/common/Card";
import { SearchBar } from "@/components/common/DataTable";
import { useApp } from "@/lib/app-state";
import { norm } from "@/lib/csv";

export const Route = createFileRoute("/_app/day-hoc/mon-hoc")({
  head: () => ({ meta: [{ title: "Môn học — THCS Khương Mai" }] }),
  component: MonHocPage,
});

/** Theo dõi môn học (R09): danh mục môn học và số tiết/tuần áp dụng theo khối, lấy từ TKB đang áp dụng. */
function MonHocPage() {
  const { db, ix, maHocKy, hocKy, namHoc } = useApp();
  const [q, setQ] = useState("");

  const thongKe = useMemo(() => {
    const tkb = db.tkb
      .filter((t) => t.maHocKy === maHocKy)
      .sort((a, b) => b.ngayApDung.localeCompare(a.ngayApDung))[0];
    // số tiết/tuần theo khối = số tiết của một lớp trong khối (lấy lớp có nhiều tiết nhất)
    const theoLop = new Map<string, number>();
    const gv = new Map<string, Set<string>>();
    for (const c of db.chiTietTKB.filter((x) => x.maTKB === tkb?.maTKB)) {
      const k = `${c.maMonHoc}|${c.maLop}`;
      theoLop.set(k, (theoLop.get(k) ?? 0) + 1);
      gv.set(c.maMonHoc, (gv.get(c.maMonHoc) ?? new Set()).add(c.maGiaoVien));
    }
    const theoKhoi = new Map<string, number>();
    for (const [k, n] of theoLop) {
      const [mon, lop] = k.split("|") as [string, string];
      const kk = `${mon}|${ix.lop.get(lop)?.maKhoi}`;
      theoKhoi.set(kk, Math.max(theoKhoi.get(kk) ?? 0, n));
    }
    return { theoKhoi, gv, coTKB: !!tkb };
  }, [db, ix, maHocKy]);

  const ds = db.monHoc.filter(
    (m) => !q || norm(m.tenMonHoc).includes(norm(q)) || norm(m.maMonHoc).includes(norm(q)),
  );

  return (
    <div>
      <PageHeader
        title="Môn học"
        description="Danh mục môn học dùng cho phân phối chương trình và thời khóa biểu. Số tiết/tuần theo khối lấy từ thời khóa biểu đang áp dụng của học kỳ đang xem."
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Môn học" }]}
      />
      <Section
        title={`${db.monHoc.length} môn học`}
        description={
          thongKe.coTKB
            ? `${hocKy?.tenHocKy ?? ""} năm học ${namHoc.tenNamHoc}`
            : "Học kỳ đang xem chưa có thời khóa biểu nên chưa có số tiết/tuần"
        }
        actions={
          <SearchBar
            value={q}
            onChange={setQ}
            placeholder="Tìm theo tên hoặc mã môn…"
            className="w-64"
          />
        }
      >
        <SimpleTable
          head={[
            "Mã",
            "Tên môn học",
            ...db.khoi.map((k) => `${k.tenKhoi} (tiết/tuần)`),
            "Số giáo viên dạy",
          ]}
          minWidth={820}
        >
          {ds.map((m) => (
            <tr key={m.maMonHoc} className="hover:bg-muted/30">
              <Td className="font-mono text-xs text-muted-foreground">{m.maMonHoc}</Td>
              <Td className="font-medium">{m.tenMonHoc}</Td>
              {db.khoi.map((k) => (
                <Td key={k.maKhoi} className="tabular-nums">
                  {thongKe.theoKhoi.get(`${m.maMonHoc}|${k.maKhoi}`) ?? "—"}
                </Td>
              ))}
              <Td className="tabular-nums">{thongKe.gv.get(m.maMonHoc)?.size ?? "—"}</Td>
            </tr>
          ))}
        </SimpleTable>
      </Section>
    </div>
  );
}
