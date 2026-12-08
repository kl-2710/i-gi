import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Section, SimpleTable, Td } from "@/components/common/Card";
import { SearchBar } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { Pill } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApp } from "@/lib/app-state";
import { downloadText, norm, toCSV } from "@/lib/csv";
import { fmtDateTime, toISODate } from "@/lib/date";
import { ROLE_LABEL } from "@/lib/types";

export const Route = createFileRoute("/_app/nhat-ky")({
  head: () => ({ meta: [{ title: "Nhật ký thao tác — THCS Khương Mai" }] }),
  component: NhatKyPage,
});

const PAGE = 20;

function NhatKyPage() {
  const { db, ix } = useApp();
  const [q, setQ] = useState("");
  const [hd, setHd] = useState("all");
  const [nguoi, setNguoi] = useState("all");
  const [tu, setTu] = useState("");
  const [den, setDen] = useState("");
  const [page, setPage] = useState(1);

  const hanhDongs = useMemo(
    () => [...new Set(db.nhatKy.map((n) => n.hanhDong))].sort(),
    [db.nhatKy],
  );
  const rows = useMemo(
    () =>
      [...db.nhatKy]
        .sort((a, b) => b.thoiDiem.localeCompare(a.thoiDiem))
        .filter(
          (n) => (hd === "all" || n.hanhDong === hd) && (nguoi === "all" || n.maTaiKhoan === nguoi),
        )
        .filter((n) => {
          const ngay = toISODate(new Date(n.thoiDiem));
          return (!tu || ngay >= tu) && (!den || ngay <= den);
        })
        .filter((n) => !q || norm(`${n.noiDung} ${n.maDoiTuong} ${n.doiTuong}`).includes(norm(q))),
    [db.nhatKy, q, hd, nguoi, tu, den],
  );
  const ten = (ma: string) => ix.gvByTk.get(ma)?.tenGiaoVien ?? ix.tk.get(ma)?.tenDangNhap ?? ma;
  const trang = rows.slice((page - 1) * PAGE, page * PAGE);

  return (
    <div>
      <PageHeader
        title="Nhật ký thao tác"
        description="Mọi thao tác thay đổi dữ liệu đều được ghi lại: ai làm, lúc nào, trên đối tượng nào và nội dung thay đổi."
        crumbs={[{ label: "Quản trị hệ thống" }, { label: "Nhật ký thao tác" }]}
        actions={
          <Button
            variant="outline"
            onClick={() =>
              downloadText(
                "NhatKy.csv",
                toCSV([
                  [
                    "Thời điểm",
                    "Người thực hiện",
                    "Hành động",
                    "Đối tượng",
                    "Mã đối tượng",
                    "Nội dung",
                  ],
                  ...rows.map((n) => [
                    fmtDateTime(n.thoiDiem),
                    ten(n.maTaiKhoan),
                    n.hanhDong,
                    n.doiTuong,
                    n.maDoiTuong,
                    n.noiDung,
                  ]),
                ]),
                "text/csv",
              )
            }
          >
            <Download className="size-4" />
            Tải CSV
          </Button>
        }
      />
      <Section
        title={`${rows.length.toLocaleString("vi-VN")} bản ghi`}
        actions={
          <>
            <SearchBar
              value={q}
              onChange={(v) => {
                setQ(v);
                setPage(1);
              }}
              placeholder="Tìm nội dung, mã đối tượng…"
              className="w-60"
            />
            <Select
              value={hd}
              onValueChange={(v) => {
                setHd(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Mọi hành động</SelectItem>
                {hanhDongs.map((h) => (
                  <SelectItem key={h} value={h}>
                    {h}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={nguoi}
              onValueChange={(v) => {
                setNguoi(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Mọi người dùng</SelectItem>
                {[...new Set(db.nhatKy.map((n) => n.maTaiKhoan))].map((m) => (
                  <SelectItem key={m} value={m}>
                    {ten(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              aria-label="Từ ngày"
              title="Từ ngày"
              value={tu}
              className="w-40"
              onChange={(e) => {
                setTu(e.target.value);
                setPage(1);
              }}
            />
            <Input
              type="date"
              aria-label="Đến ngày"
              title="Đến ngày"
              value={den}
              className="w-40"
              onChange={(e) => {
                setDen(e.target.value);
                setPage(1);
              }}
            />
          </>
        }
      >
        <SimpleTable
          head={["Thời điểm", "Người thực hiện", "Hành động", "Đối tượng", "Nội dung"]}
          minWidth={900}
        >
          {trang.map((n) => {
            const tk = ix.tk.get(n.maTaiKhoan);
            return (
              <tr key={n.maNhatKy} className="hover:bg-muted/30">
                <Td className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                  {fmtDateTime(n.thoiDiem)}
                </Td>
                <Td>
                  <p className="text-sm font-medium">{ten(n.maTaiKhoan)}</p>
                  {tk && (
                    <p className="text-[11px] text-muted-foreground">
                      {ROLE_LABEL[tk.maPhanQuyen]}
                    </p>
                  )}
                </Td>
                <Td>
                  <Pill tone="navy">{n.hanhDong}</Pill>
                </Td>
                <Td className="font-mono text-[11px] text-muted-foreground">
                  {n.doiTuong}
                  <br />
                  {n.maDoiTuong}
                </Td>
                <Td className="text-sm">{n.noiDung}</Td>
              </tr>
            );
          })}
        </SimpleTable>
        <Pagination page={page} pageSize={PAGE} total={rows.length} onChange={setPage} />
      </Section>
    </div>
  );
}
