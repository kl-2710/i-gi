import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  BookText,
  ClipboardCheck,
  FileDown,
  FileSpreadsheet,
  FileText,
  FileType2,
  GaugeCircle,
  History,
  Medal,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Section, SimpleTable, Td } from "@/components/common/Card";
import { EmptyState } from "@/components/common/States";
import { Pill, SoBadge, TietBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChuaCoHocKy } from "@/components/common/States";
import type { HocKy } from "@/lib/types";
import { useApp, type TietView } from "@/lib/app-state";
import { downloadText, toCSV } from "@/lib/csv";
import { fmtDate, fmtDateTime, THU_LABEL, todayISO } from "@/lib/date";
import { lapBang, tietTheoKy, type Bang, type Loai } from "@/lib/bao-cao";
import { pct, thongKeSo } from "@/lib/thong-ke";
import { XEP_LOAI, type XepLoai } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/bao-cao")({
  head: () => ({ meta: [{ title: "Báo cáo và thống kê — THCS Khương Mai" }] }),
  component: BaoCaoPage,
});

const LOAI: { ma: Loai; ten: string; moTa: string; icon: typeof BookText }[] = [
  {
    ma: "tonghop",
    ten: "Sổ đầu bài tổng hợp",
    moTa: "Toàn bộ tiết dạy của một lớp theo tuần",
    icon: BookText,
  },
  {
    ma: "tiendo",
    ten: "Tiến độ giảng dạy",
    moTa: "Số tiết đã dạy, đã ghi, đã xác nhận theo giáo viên",
    icon: GaugeCircle,
  },
  {
    ma: "xeploai",
    ten: "Kết quả xếp loại tiết học",
    moTa: "Số tiết Tốt, Khá, Trung bình, Yếu theo lớp",
    icon: Medal,
  },
  {
    ma: "hoanthien",
    ten: "Tình trạng hoàn thiện sổ",
    moTa: "Mức độ ghi, xác nhận tiết và sổ tuần của từng lớp",
    icon: ClipboardCheck,
  },
];
const MAU_XL: Record<XepLoai, string> = {
  Tốt: "var(--color-success)",
  Khá: "var(--color-info)",
  "Trung bình": "var(--color-warning)",
  Yếu: "var(--color-destructive)",
};

function BaoCaoPage() {
  const { hocKy } = useApp();
  return hocKy ? <BaoCaoPageInner hocKy={hocKy} /> : <ChuaCoHocKy />;
}

function BaoCaoPageInner({ hocKy }: { hocKy: HocKy }) {
  const { db, ix, can, view, namHoc, me, ghiLichSuXuat } = useApp();
  const xuat = can("baocao.xuat");
  // Ba báo cáo chi tiết sổ đầu bài chỉ dành cho người xem được sổ toàn trường (BGH);
  // Tổng phụ trách chỉ xem kết quả xếp loại tiết học.
  const dsLoai = can("sodaubai.xem.toantruong") ? LOAI : LOAI.filter((l) => l.ma === "xeploai");
  const [loaiChon, setLoai] = useState<Loai>("hoanthien");
  const loai = dsLoai.some((l) => l.ma === loaiChon) ? loaiChon : dsLoai[0]!.ma;
  const [khoi, setKhoi] = useState("all");
  const [ky, setKy] = useState<"hk" | "nam">("hk");
  const lops = db.lop
    .filter((l) => l.maNamHoc === namHoc.maNamHoc && (khoi === "all" || l.maKhoi === khoi))
    .sort((a, b) => a.tenLop.localeCompare(b.tenLop));
  const [maLop, setMaLop] = useState(lops[0]?.maLop ?? "");
  const today = todayISO();

  const tietTrongKy = useMemo(
    () => tietTheoKy(db, ix, view, ky, namHoc, hocKy),
    [db, ix, view, ky, namHoc, hocKy],
  );
  const maLops = new Set(lops.map((l) => l.maLop));
  const tiets = tietTrongKy.filter((t) => maLops.has(t.lop.maLop));

  // Điểm TB tuần / học kỳ / năm của báo cáo xếp loại luôn tính trên cả năm học
  const tietCaNamTatCa = useMemo(
    () => (loai === "xeploai" ? tietTheoKy(db, ix, view, "nam", namHoc, hocKy) : []),
    [loai, db, ix, view, namHoc, hocKy],
  );
  const tietCaNam = tietCaNamTatCa.filter((t) => maLops.has(t.lop.maLop));
  const hocKys = db.hocKy
    .filter((h) => h.maNamHoc === namHoc.maNamHoc)
    .sort((a, b) => a.ngayBatDau.localeCompare(b.ngayBatDau));
  const dsTuanNam = db.tuanHoc
    .filter((t) => hocKys.some((h) => h.maHocKy === t.maHocKy))
    .sort((a, b) => a.ngayBatDau.localeCompare(b.ngayBatDau));
  const tuanMacDinh = [...dsTuanNam].reverse().find((t) => t.ngayBatDau <= today) ?? dsTuanNam[0];
  const [maTuanChon, setTuanChon] = useState<string | undefined>(undefined);
  const tuanChon = dsTuanNam.find((t) => t.maTuanHoc === maTuanChon) ?? tuanMacDinh ?? undefined;
  const tenKy =
    ky === "nam" ? `Năm học ${namHoc.tenNamHoc}` : `${hocKy.tenHocKy} năm học ${namHoc.tenNamHoc}`;
  const tenKhoi = khoi === "all" ? "Toàn trường" : (ix.khoi.get(khoi)?.tenKhoi ?? "");

  const bang: Bang = useMemo(
    () =>
      lapBang(loai, {
        tietTrongKy,
        tiets,
        lops,
        maLop,
        ix,
        tenKy,
        tenKhoi,
        namHoc,
        today,
        tietCaNam,
        hocKys,
        tuanChon,
      }),
    [
      loai,
      tietTrongKy,
      tiets,
      lops,
      maLop,
      ix,
      tenKy,
      tenKhoi,
      namHoc,
      today,
      tietCaNam,
      hocKys,
      tuanChon,
    ],
  );

  // Tên tệp không dấu để mở/gửi an toàn trên mọi máy (Windows, Zalo, email).
  const tenTep = (ext: string) =>
    `${bang.tieuDe
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^A-Za-z0-9]+/g, "_")}_${today}.${ext}`;
  const htmlBang = () => {
    const esc = (s: string | number) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return `<html><head><meta charset="utf-8"><title>${esc(bang.tieuDe)}</title><style>body{font-family:'Times New Roman',serif;font-size:12pt;margin:24px}h3,h2{text-align:center;margin:4px}p{text-align:center;margin:2px}table{border-collapse:collapse;width:100%;margin-top:12px;font-size:11pt}th,td{border:1px solid #333;padding:4px 6px;vertical-align:top}th{background:#e7efeb}.k{display:flex;justify-content:space-between;margin-top:24px}</style></head><body>
<h3>TRƯỜNG THCS KHƯƠNG MAI</h3><h2>${esc(bang.tieuDe.toUpperCase())}</h2><p>${esc(bang.phamVi)}</p><p><i>Ngày xuất: ${fmtDate(today)} – Người xuất: ${esc(me?.hoTen ?? "")}</i></p>
<table><thead><tr>${bang.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${bang.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></body></html>`;
  };
  const xuatTep = (dinhDang: "Excel" | "PDF" | "Word") => {
    if (bang.rows.length === 0) {
      toast.error("Không có dữ liệu để xuất.");
      return;
    }
    let ten = "";
    if (dinhDang === "Excel") {
      ten = tenTep("csv");
      downloadText(
        ten,
        toCSV([[bang.tieuDe], [bang.phamVi], [], bang.head, ...bang.rows]),
        "text/csv",
      );
    } else if (dinhDang === "Word") {
      ten = tenTep("doc");
      downloadText(ten, htmlBang(), "application/msword");
    } else {
      ten = tenTep("pdf");
      const w = window.open("", "_blank");
      if (!w) {
        toast.error("Trình duyệt chặn cửa sổ in. Hãy cho phép cửa sổ bật lên.");
        return;
      }
      w.document.write(htmlBang());
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 300);
    }
    ghiLichSuXuat({
      loaiBaoCao: LOAI.find((l) => l.ma === loai)!.ten,
      phamViDuLieu: bang.phamVi,
      dinhDangTep: dinhDang,
      tenTep: ten,
    });
    toast.success(
      dinhDang === "PDF" ? "Đã mở bản in. Chọn “Lưu thành PDF” để lưu tệp." : `Đã xuất ${ten}`,
    );
  };

  const lichSu = db.lichSuXuat.filter(
    (l) =>
      can("taikhoan.quanly") ||
      can("sodaubai.xem.toantruong") ||
      l.maTaiKhoan === me?.tk.maTaiKhoan,
  );

  return (
    <div>
      <PageHeader title="Báo cáo và thống kê" crumbs={[{ label: "Báo cáo và thống kê" }]} />
      <Tabs defaultValue="xem">
        <TabsList className="mb-4">
          <TabsTrigger value="xem">
            <FileText className="size-4" />
            Báo cáo
          </TabsTrigger>
          <TabsTrigger value="lichsu">
            <History className="size-4" />
            Lịch sử xuất ({lichSu.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="xem">
          <div
            className={cn(
              "mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4",
              dsLoai.length < 2 && "hidden",
            )}
          >
            {dsLoai.map((l) => (
              <button
                key={l.ma}
                type="button"
                onClick={() => setLoai(l.ma)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border bg-card p-4 text-left shadow-card transition-colors hover:border-primary/50",
                  loai === l.ma ? "border-primary ring-1 ring-primary" : "border-border",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",
                    loai === l.ma
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <l.icon className="size-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{l.ten}</span>
                  <span className="block text-xs text-muted-foreground">{l.moTa}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-3 shadow-card">
            {loai !== "hoanthien" && (
              <Loc label="Thời gian">
                <Select value={ky} onValueChange={(v) => setKy(v as "hk" | "nam")}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hk">{hocKy.tenHocKy}</SelectItem>
                    <SelectItem value="nam">Cả năm học</SelectItem>
                  </SelectContent>
                </Select>
              </Loc>
            )}
            <Loc label="Khối">
              <Select value={khoi} onValueChange={setKhoi}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toàn trường</SelectItem>
                  {db.khoi.map((k) => (
                    <SelectItem key={k.maKhoi} value={k.maKhoi}>
                      {k.tenKhoi}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Loc>
            {loai === "xeploai" && dsTuanNam.length > 0 && (
              <Loc label="Điểm TB theo tuần">
                <Select value={tuanChon?.maTuanHoc ?? ""} onValueChange={setTuanChon}>
                  <SelectTrigger className="w-56">
                    <SelectValue placeholder="Chọn tuần" />
                  </SelectTrigger>
                  <SelectContent>
                    {dsTuanNam.map((t) => (
                      <SelectItem key={t.maTuanHoc} value={t.maTuanHoc}>
                        Tuần {t.soTuan} ({fmtDate(t.ngayBatDau)} – {fmtDate(t.ngayKetThuc)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Loc>
            )}
            {loai === "tonghop" && (
              <Loc label="Lớp">
                <Select value={maLop} onValueChange={setMaLop}>
                  <SelectTrigger className="w-28">
                    <SelectValue placeholder="Chọn lớp" />
                  </SelectTrigger>
                  <SelectContent>
                    {lops.map((l) => (
                      <SelectItem key={l.maLop} value={l.maLop}>
                        {l.tenLop}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Loc>
            )}
            <p className="text-xs text-muted-foreground">Năm học, học kỳ chọn ở thanh trên cùng.</p>
            {xuat && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="ml-auto">
                    <FileDown className="size-4" />
                    Xuất báo cáo
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel className="text-xs">Định dạng tệp</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => xuatTep("Excel")}>
                    <FileSpreadsheet className="size-4 text-success" />
                    Excel (.csv)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => xuatTep("PDF")}>
                    <FileType2 className="size-4 text-destructive" />
                    PDF (in / lưu PDF)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => xuatTep("Word")}>
                    <FileText className="size-4 text-primary" />
                    Word (.doc)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {loai === "xeploai" && bang.rows.length > 0 && (
            <Section className="mb-4" title="Biểu đồ xếp loại tiết học" description={bang.phamVi}>
              <div className="h-72 p-4">
                <ResponsiveContainer>
                  <BarChart
                    data={bang.rows.map((r) => ({
                      lop: r[0],
                      ...Object.fromEntries(XEP_LOAI.map((x, i) => [x, r[i + 1]])),
                    }))}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--color-border)"
                    />
                    <XAxis dataKey="lop" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {XEP_LOAI.map((x) => (
                      <Bar key={x} dataKey={x} stackId="a" fill={MAU_XL[x]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Section>
          )}
          {loai === "hoanthien" && (
            <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {lops.map((l) => {
                const so = ix.soByLop.get(l.maLop);
                const s = so ? thongKeSo(so, ix) : null;
                const p = s ? pct(s.daXacNhan, s.daDienRa) : 0;
                return (
                  <div
                    key={l.maLop}
                    className="rounded-xl border border-border bg-card p-3 shadow-card"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Lớp {l.tenLop}</span>
                      {so && <SoBadge status={so.trangThai} />}
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-success" style={{ width: `${p}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p}% tiết đã xác nhận
                      {s && s.chuaGhiQuaHan > 0 ? ` · ${s.chuaGhiQuaHan} tiết quá hạn` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <Section title={bang.tieuDe} description={`${bang.phamVi} · ${bang.rows.length} dòng`}>
            {bang.rows.length === 0 ? (
              <EmptyState
                title="Không có dữ liệu"
                description="Phạm vi đã chọn chưa có tiết dạy."
              />
            ) : (
              <div className="max-h-[560px] overflow-auto">
                <SimpleTable head={bang.head} minWidth={loai === "tonghop" ? 1400 : 760}>
                  {bang.rows.slice(0, 400).map((r, i) => (
                    <tr key={i} className="hover:bg-muted/30">
                      {r.map((c, j) => (
                        <Td
                          key={j}
                          className={cn(
                            "text-sm",
                            typeof c === "number" && "tabular-nums",
                            loai === "tonghop" && j === 6 && "min-w-56",
                          )}
                        >
                          {loai === "tonghop" && j === 13 ? (
                            <TietBadge status={c as TietView["trangThai"]} />
                          ) : loai === "hoanthien" && j === 8 && c !== "Chưa hình thành" ? (
                            <SoBadge status={c as never} />
                          ) : c === "" ? (
                            "—"
                          ) : (
                            c
                          )}
                        </Td>
                      ))}
                    </tr>
                  ))}
                </SimpleTable>
                {loai === "xeploai" && (
                  <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
                    Điểm TB tuần = trung bình điểm các tiết đã chấm trong tuần. Điểm TB học kỳ =
                    trung bình các điểm TB tuần đã có của học kỳ đó (tính đến hiện tại). Điểm TB năm
                    = trung bình các điểm TB học kỳ. Mỗi mức làm tròn 2 chữ số rồi mới dùng để tính
                    mức tiếp theo. Các cột điểm TB luôn tính trên cả năm học, không phụ thuộc ô
                    "Thời gian".
                  </p>
                )}
                {bang.rows.length > 400 && (
                  <p className="px-4 py-2 text-xs text-muted-foreground">
                    Xem trước 400 dòng đầu; tệp xuất có đủ {bang.rows.length} dòng.
                  </p>
                )}
              </div>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="lichsu">
          <Section title="Lịch sử xuất báo cáo">
            {lichSu.length === 0 ? (
              <EmptyState
                title="Chưa có lần xuất nào"
                description="Các lần xuất báo cáo sẽ được ghi lại ở đây."
              />
            ) : (
              <SimpleTable
                head={[
                  "Thời điểm",
                  "Loại báo cáo",
                  "Phạm vi dữ liệu",
                  "Định dạng",
                  "Tên tệp",
                  "Người xuất",
                ]}
                minWidth={900}
              >
                {lichSu.map((l) => (
                  <tr key={l.maLichSu} className="hover:bg-muted/30">
                    <Td className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                      {fmtDateTime(l.thoiDiemXuat)}
                    </Td>
                    <Td className="font-medium">{l.loaiBaoCao}</Td>
                    <Td className="text-xs">{l.phamViDuLieu}</Td>
                    <Td>
                      <Pill
                        tone={
                          l.dinhDangTep === "Excel"
                            ? "success"
                            : l.dinhDangTep === "PDF"
                              ? "danger"
                              : "info"
                        }
                      >
                        {l.dinhDangTep}
                      </Pill>
                    </Td>
                    <Td className="tabular-nums text-[11px]">{l.tenTep}</Td>
                    <Td>{ix.gvByTk.get(l.maTaiKhoan)?.tenGiaoVien ?? "—"}</Td>
                  </tr>
                ))}
              </SimpleTable>
            )}
          </Section>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Loc({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
