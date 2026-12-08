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
import { pct, thongKeSo } from "@/lib/thong-ke";
import { XEP_LOAI, type XepLoai } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/bao-cao")({
  head: () => ({ meta: [{ title: "Báo cáo và thống kê — THCS Khương Mai" }] }),
  component: BaoCaoPage,
});

type Loai = "tonghop" | "tiendo" | "xeploai" | "hoanthien";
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
  Khá: "var(--color-primary)",
  "Trung bình": "var(--color-warning)",
  Yếu: "var(--color-destructive)",
};

type Bang = { tieuDe: string; phamVi: string; head: string[]; rows: (string | number)[][] };

function BaoCaoPage() {
  const { hocKy } = useApp();
  return hocKy ? <BaoCaoPageInner hocKy={hocKy} /> : <ChuaCoHocKy />;
}

function BaoCaoPageInner({ hocKy }: { hocKy: HocKy }) {
  const { db, ix, can, view, namHoc, me, ghiLichSuXuat } = useApp();
  const xuat = can("baocao.xuat");
  const [loai, setLoai] = useState<Loai>("hoanthien");
  const [khoi, setKhoi] = useState("all");
  const [ky, setKy] = useState<"hk" | "nam">("hk");
  const lops = db.lop
    .filter((l) => l.maNamHoc === namHoc.maNamHoc && (khoi === "all" || l.maKhoi === khoi))
    .sort((a, b) => a.tenLop.localeCompare(b.tenLop));
  const [maLop, setMaLop] = useState(lops[0]?.maLop ?? "");
  const today = todayISO();

  const tietTrongKy = useMemo(() => {
    const tuanOk = new Set(
      db.tuanHoc
        .filter((t) =>
          ky === "nam"
            ? ix.hk.get(t.maHocKy)?.maNamHoc === namHoc.maNamHoc
            : t.maHocKy === hocKy.maHocKy,
        )
        .map((t) => t.maTuanHoc),
    );
    const soTuanOk = new Set(
      db.soDauBaiTuan.filter((s) => tuanOk.has(s.maTuanHoc)).map((s) => s.maSoDauBaiTuan),
    );
    return db.tietDay.filter((t) => soTuanOk.has(t.maSoDauBaiTuan)).map(view);
  }, [db, ix, view, ky, namHoc, hocKy]);
  const maLops = new Set(lops.map((l) => l.maLop));
  const tiets = tietTrongKy.filter((t) => maLops.has(t.lop.maLop));
  const tenKy =
    ky === "nam" ? `Năm học ${namHoc.tenNamHoc}` : `${hocKy.tenHocKy} năm học ${namHoc.tenNamHoc}`;
  const tenKhoi = khoi === "all" ? "Toàn trường" : (ix.khoi.get(khoi)?.tenKhoi ?? "");

  const bang: Bang = useMemo(() => {
    if (loai === "tonghop") {
      const ds = tietTrongKy
        .filter((t) => t.lop.maLop === maLop)
        .sort((a, b) => a.ngayDay.localeCompare(b.ngayDay) || a.tiet - b.tiet);
      return {
        tieuDe: `Sổ đầu bài tổng hợp lớp ${ix.lop.get(maLop)?.tenLop ?? ""}`,
        phamVi: `Lớp ${ix.lop.get(maLop)?.tenLop ?? ""} – ${tenKy}`,
        head: [
          "Tuần",
          "Thứ",
          "Ngày",
          "Tiết",
          "Môn",
          "Tiết PPCT",
          "Nội dung bài dạy",
          "Giáo viên",
          "Vắng P",
          "Vắng K",
          "Nhận xét",
          "Điểm",
          "Xếp loại",
          "Trạng thái",
        ],
        rows: ds.map((t) => [
          t.tuan.soTuan,
          THU_LABEL[t.thu] ?? "",
          fmtDate(t.ngayDay),
          t.tiet,
          t.mon.tenMonHoc,
          t.soThuTuTiet,
          t.noiDungBaiDay,
          t.gv?.tenGiaoVien ?? "",
          t.soVangCoPhep ?? "",
          t.soVangKhongPhep ?? "",
          t.nhanXet ?? "",
          t.diemTietDay ?? "",
          t.xepLoai ?? "",
          t.trangThai,
        ]),
      };
    }
    if (loai === "tiendo") {
      const m = new Map<
        string,
        {
          gv: string;
          mon: Set<string>;
          keHoach: number;
          denNay: number;
          daGhi: number;
          daXN: number;
          quaHan: number;
        }
      >();
      for (const t of tiets) {
        const k = t.maGiaoVien;
        const x = m.get(k) ?? {
          gv: t.gv?.tenGiaoVien ?? k,
          mon: new Set(),
          keHoach: 0,
          denNay: 0,
          daGhi: 0,
          daXN: 0,
          quaHan: 0,
        };
        x.mon.add(t.mon.tenMonHoc);
        x.keHoach++;
        if (t.ngayDay <= today) {
          x.denNay++;
          if (t.trangThai !== "Chưa ghi") x.daGhi++;
          else if (t.ngayDay < today) x.quaHan++;
          if (t.trangThai === "GVBM đã xác nhận") x.daXN++;
        }
        m.set(k, x);
      }
      return {
        tieuDe: "Tiến độ giảng dạy theo giáo viên",
        phamVi: `${tenKhoi} – ${tenKy}`,
        head: [
          "Giáo viên",
          "Môn",
          "Tiết theo kế hoạch",
          "Tiết đến hôm nay",
          "Đã ghi",
          "Đã xác nhận",
          "Chưa ghi quá hạn",
          "Tỉ lệ ghi (%)",
        ],
        rows: [...m.values()]
          .sort((a, b) => a.gv.localeCompare(b.gv))
          .map((x) => [
            x.gv,
            [...x.mon].join(", "),
            x.keHoach,
            x.denNay,
            x.daGhi,
            x.daXN,
            x.quaHan,
            pct(x.daGhi, x.denNay),
          ]),
      };
    }
    if (loai === "xeploai") {
      return {
        tieuDe: "Kết quả xếp loại tiết học theo lớp",
        phamVi: `${tenKhoi} – ${tenKy}`,
        head: ["Lớp", ...XEP_LOAI, "Tổng tiết đã xếp loại", "Điểm TB", "Tỉ lệ Tốt (%)"],
        rows: lops.map((l) => {
          const ds = tiets.filter((t) => t.lop.maLop === l.maLop && t.xepLoai);
          const dem = XEP_LOAI.map((x) => ds.filter((t) => t.xepLoai === x).length);
          const diem = ds.filter((t) => t.diemTietDay !== null);
          const tb = diem.length
            ? Math.round((diem.reduce((s, t) => s + (t.diemTietDay ?? 0), 0) / diem.length) * 10) /
              10
            : "";
          return [l.tenLop, ...dem, ds.length, tb, pct(dem[0]!, ds.length)];
        }),
      };
    }
    return {
      tieuDe: "Tình trạng hoàn thiện sổ đầu bài",
      phamVi: `${tenKhoi} – năm học ${namHoc.tenNamHoc}`,
      head: [
        "Lớp",
        "GVCN",
        "Tiết đã diễn ra",
        "Đã ghi",
        "Đã xác nhận",
        "Chưa ghi quá hạn",
        "Chờ chỉnh sửa",
        "Tuần đã xác nhận",
        "Trạng thái sổ",
      ],
      rows: lops.map((l) => {
        const so = ix.soByLop.get(l.maLop);
        if (!so)
          return [
            l.tenLop,
            ix.gv.get(l.maGiaoVien)?.tenGiaoVien ?? "",
            "",
            "",
            "",
            "",
            "",
            "",
            "Chưa hình thành",
          ];
        const s = thongKeSo(so, ix);
        return [
          l.tenLop,
          ix.gv.get(l.maGiaoVien)?.tenGiaoVien ?? "",
          s.daDienRa,
          s.daGhi,
          s.daXacNhan,
          s.chuaGhiQuaHan,
          s.choChinhSua,
          `${s.tuanDaXacNhan}/${s.tuanDaHet}`,
          so.trangThai,
        ];
      }),
    };
  }, [loai, tietTrongKy, tiets, lops, maLop, ix, tenKy, tenKhoi, namHoc, today]);

  const tenTep = (ext: string) => `${bang.tieuDe.replace(/\s+/g, "_")}_${today}.${ext}`;
  const htmlBang = () => {
    const esc = (s: string | number) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return `<html><head><meta charset="utf-8"><title>${esc(bang.tieuDe)}</title><style>body{font-family:'Times New Roman',serif;font-size:12pt;margin:24px}h3,h2{text-align:center;margin:4px}p{text-align:center;margin:2px}table{border-collapse:collapse;width:100%;margin-top:12px;font-size:11pt}th,td{border:1px solid #333;padding:4px 6px;vertical-align:top}th{background:#e8edf5}.k{display:flex;justify-content:space-between;margin-top:24px}</style></head><body>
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
      <PageHeader
        title="Báo cáo và thống kê"
        description="Chọn loại báo cáo và phạm vi dữ liệu, xem trước kết quả rồi xuất ra Excel, PDF hoặc Word. Mỗi lần xuất được lưu vào lịch sử."
        crumbs={[{ label: "Báo cáo và thống kê" }]}
      />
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
          <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {LOAI.map((l) => (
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
                    <Td className="font-mono text-[11px]">{l.tenTep}</Td>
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
