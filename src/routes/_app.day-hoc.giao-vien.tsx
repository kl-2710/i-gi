import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { KhoiTaoDuLieu } from "@/components/common/KhoiTaoDuLieu";
import { PageHeader } from "@/components/common/PageHeader";
import { Section, SimpleTable, Td } from "@/components/common/Card";
import { SapXep, SearchBar } from "@/components/common/DataTable";
import { Pill, TaiKhoanBadge } from "@/components/common/StatusBadge";
import { useApp } from "@/lib/app-state";
import { norm } from "@/lib/csv";
import { ROLE_LABEL } from "@/lib/types";

type ThuTu = "ma-tang" | "ma-giam" | "ten-tang" | "ten-giam" | "mon-tang" | "tiet-giam";
const THU_TU: { value: ThuTu; label: string }[] = [
  { value: "ma-tang", label: "Mã giáo viên tăng dần" },
  { value: "ma-giam", label: "Mã giáo viên giảm dần" },
  { value: "ten-tang", label: "Họ tên A → Z" },
  { value: "ten-giam", label: "Họ tên Z → A" },
  { value: "mon-tang", label: "Môn dạy A → Z" },
  { value: "tiet-giam", label: "Nhiều tiết/tuần nhất" },
];

/** Sắp xếp tên tiếng Việt theo tên riêng (chữ cuối), rồi tới họ đệm. */
const theoTen = (a: string, b: string) => {
  const ta = a.trim().split(/\s+/);
  const tb = b.trim().split(/\s+/);
  return (ta.at(-1) ?? "").localeCompare(tb.at(-1) ?? "", "vi") || a.localeCompare(b, "vi");
};

export const Route = createFileRoute("/_app/day-hoc/giao-vien")({
  head: () => ({ meta: [{ title: "Giáo viên — THCS Khương Mai" }] }),
  component: GiaoVienPage,
});

function GiaoVienPage() {
  const { db, ix, namHoc, maHocKy } = useApp();
  const [q, setQ] = useState("");
  const [thuTu, setThuTu] = useState<ThuTu>("ma-tang");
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
      .filter((r) => r.tk.maPhanQuyen === "GVBM" || r.tk.maPhanQuyen === "GVCN" || r.soTiet > 0);
  }, [db, ix, namHoc, maHocKy]);
  const loc = useMemo(() => {
    type R = (typeof rows)[number];
    const ma = (a: R, b: R) =>
      a.g.maGiaoVien.localeCompare(b.g.maGiaoVien, undefined, { numeric: true });
    const cmp: Record<ThuTu, (a: R, b: R) => number> = {
      "ma-tang": ma,
      "ma-giam": (a, b) => ma(b, a),
      "ten-tang": (a, b) => theoTen(a.g.tenGiaoVien, b.g.tenGiaoVien),
      "ten-giam": (a, b) => theoTen(b.g.tenGiaoVien, a.g.tenGiaoVien),
      "mon-tang": (a, b) =>
        (a.mon[0] ?? "\uffff").localeCompare(b.mon[0] ?? "\uffff", "vi") || ma(a, b),
      "tiet-giam": (a, b) => b.soTiet - a.soTiet || ma(a, b),
    };
    return rows
      .filter(
        (r) =>
          !q ||
          norm(`${r.g.tenGiaoVien} ${r.g.maGiaoVien}`).includes(norm(q)) ||
          r.mon.some((m) => norm(m).includes(norm(q))),
      )
      .sort(cmp[thuTu]);
  }, [rows, q, thuTu]);

  return (
    <div>
      <PageHeader
        title="Giáo viên"
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Giáo viên" }]}
      />
      <KhoiTaoDuLieu />
      <Section
        title={`${rows.length} giáo viên`}
        actions={
          <>
            <SearchBar
              value={q}
              onChange={setQ}
              placeholder="Tìm theo tên, mã giáo viên hoặc môn…"
              className="w-72"
            />
            <SapXep value={thuTu} onChange={setThuTu} options={THU_TU} />
          </>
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
              <Td className="tabular-nums text-xs text-muted-foreground">{r.g.maGiaoVien}</Td>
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
