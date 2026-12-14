import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarPlus, CalendarRange, FileUp, Lock } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section } from "@/components/common/Card";
import { DateField } from "@/components/common/FormDialog";
import { ChonTep, KetQuaKiemTra, type NhomLoi } from "@/components/common/ImportCSV";
import { EmptyState } from "@/components/common/States";
import { Pill } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChuaCoHocKy } from "@/components/common/States";
import type { HocKy } from "@/lib/types";
import { useApp } from "@/lib/app-state";
import { downloadText, norm, toCSV } from "@/lib/csv";
import { fmtDate, GIO_TIET, THU_LABEL, todayISO } from "@/lib/date";
import type { ChiTietTKB } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/day-hoc/tkb")({
  validateSearch: (s: Record<string, unknown>) => ({
    nhap: s["nhap"] === true || s["nhap"] === "true" ? true : undefined,
  }),
  head: () => ({ meta: [{ title: "Thời khóa biểu — THCS Khương Mai" }] }),
  component: TKBPage,
});

type Dong = Omit<ChiTietTKB, "maChiTietTKB" | "maTKB">;
const THU = [2, 3, 4, 5, 6];
const TIET = [1, 2, 3, 4, 5];
const MAU_MON: Record<string, string> = {
  TOAN: "bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-900",
  VAN: "bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-900",
  ANH: "bg-violet-50 border-violet-200 dark:bg-violet-950/40 dark:border-violet-900",
  KHTN: "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900",
  LSDL: "bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-900",
};

function TKBPage() {
  const { hocKy } = useApp();
  return hocKy ? <TKBPageInner hocKy={hocKy} /> : <ChuaCoHocKy />;
}

function TKBPageInner({ hocKy }: { hocKy: HocKy }) {
  const { db, ix, can, namHoc, nhapTKB, me } = useApp();
  const quanLy = can("tkb.nhap");
  const versions = useMemo(
    () =>
      db.tkb
        .filter((t) => t.maHocKy === hocKy.maHocKy)
        .sort((a, b) => b.ngayApDung.localeCompare(a.ngayApDung)),
    [db.tkb, hocKy],
  );
  const dangApDung =
    versions.find((v) => v.ngayApDung <= todayISO()) ?? versions[versions.length - 1];
  const [maTKB, setMaTKB] = useState<string | undefined>(dangApDung?.maTKB);
  const tkb = versions.find((v) => v.maTKB === maTKB) ?? dangApDung;
  const lops = db.lop
    .filter((l) => l.maNamHoc === namHoc.maNamHoc)
    .sort((a, b) => a.tenLop.localeCompare(b.tenLop));
  const [cheDo, setCheDo] = useState<"lop" | "gv">("lop");
  const [maLop, setMaLop] = useState(lops[0]?.maLop ?? "");
  const [maGV, setMaGV] = useState(me?.gv.maGiaoVien ?? "");
  const { nhap: moNgay } = Route.useSearch();
  const [nhap, setNhap] = useState(!!moNgay && quanLy);

  const rows = useMemo(
    () => db.chiTietTKB.filter((c) => c.maTKB === tkb?.maTKB),
    [db.chiTietTKB, tkb],
  );
  const gvs = useMemo(
    () =>
      [...new Set(rows.map((r) => r.maGiaoVien))]
        .map((g) => ix.gv.get(g)!)
        .sort((a, b) => a.tenGiaoVien.localeCompare(b.tenGiaoVien)),
    [rows, ix],
  );
  const o = (thu: number, tiet: number) =>
    rows.filter(
      (r) =>
        r.thu === thu &&
        r.tiet === tiet &&
        (cheDo === "lop" ? r.maLop === maLop : r.maGiaoVien === maGV),
    );

  return (
    <div>
      <PageHeader
        title="Thời khóa biểu"
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Thời khóa biểu" }]}
        actions={
          quanLy && (
            <Button onClick={() => setNhap(true)}>
              <FileUp className="size-4" />
              Nhập TKB
            </Button>
          )
        }
      />
      {!quanLy && <ChiXem>Bạn chỉ được xem. Ban Giám hiệu nhập thời khóa biểu.</ChiXem>}

      {versions.length === 0 ? (
        <div className="rounded-xl border border-border bg-card shadow-card">
          <EmptyState
            title="Học kỳ chưa có thời khóa biểu"
            description={`${hocKy.tenHocKy} năm học ${namHoc.tenNamHoc} chưa nhập TKB.`}
          />
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[260px_1fr]">
          <Section
            title="Phiên bản TKB"
            description={`${versions.length} bản trong ${hocKy.tenHocKy}`}
          >
            <ul className="divide-y divide-border">
              {versions.map((v) => (
                <li key={v.maTKB}>
                  <button
                    type="button"
                    onClick={() => setMaTKB(v.maTKB)}
                    className={cn(
                      "flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-muted/40",
                      tkb?.maTKB === v.maTKB && "bg-primary/5",
                    )}
                  >
                    <CalendarRange
                      className={cn(
                        "mt-0.5 size-4 shrink-0",
                        tkb?.maTKB === v.maTKB ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">Áp dụng từ {fmtDate(v.ngayApDung)}</p>
                      <p className="truncate text-xs text-muted-foreground">{v.tepTKB}</p>
                      {v.maTKB === dangApDung?.maTKB && (
                        <Pill tone="success" className="mt-1">
                          Đang áp dụng
                        </Pill>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </Section>

          <Section
            title={
              cheDo === "lop"
                ? `Lớp ${ix.lop.get(maLop)?.tenLop ?? ""}`
                : (ix.gv.get(maGV)?.tenGiaoVien ?? "Chọn giáo viên")
            }
            description={tkb ? `TKB áp dụng từ ${fmtDate(tkb.ngayApDung)}` : ""}
            actions={
              <>
                <Tabs value={cheDo} onValueChange={(v) => setCheDo(v as "lop" | "gv")}>
                  <TabsList className="h-8">
                    <TabsTrigger value="lop" className="text-xs">
                      Theo lớp
                    </TabsTrigger>
                    <TabsTrigger value="gv" className="text-xs">
                      Theo giáo viên
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
                {cheDo === "lop" ? (
                  <Select value={maLop} onValueChange={setMaLop}>
                    <SelectTrigger className="h-8 w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {lops.map((l) => (
                        <SelectItem key={l.maLop} value={l.maLop}>
                          {l.tenLop}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Select value={maGV} onValueChange={setMaGV}>
                    <SelectTrigger className="h-8 w-56">
                      <SelectValue placeholder="Chọn giáo viên" />
                    </SelectTrigger>
                    <SelectContent>
                      {gvs.map((g) => (
                        <SelectItem key={g.maGiaoVien} value={g.maGiaoVien}>
                          {g.tenGiaoVien}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </>
            }
          >
            <div className="overflow-x-auto p-3">
              <table className="w-full min-w-[720px] border-separate border-spacing-1.5 text-sm">
                <thead>
                  <tr>
                    <th className="w-24" />
                    {THU.map((t) => (
                      <th
                        key={t}
                        className="rounded-md bg-brand py-2 text-xs font-semibold text-brand-foreground"
                      >
                        {THU_LABEL[t]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {TIET.map((ti) => (
                    <tr key={ti}>
                      <td className="rounded-md bg-muted/60 px-2 py-2 text-center">
                        <p className="text-xs font-semibold">Tiết {ti}</p>
                        <p className="text-[10px] text-muted-foreground">{GIO_TIET[ti]?.bd}</p>
                      </td>
                      {THU.map((th) => {
                        const cs = o(th, ti);
                        const c = cs[0];
                        return (
                          <td key={th} className="h-16 align-top">
                            {c ? (
                              <div
                                className={cn(
                                  "h-full rounded-md border px-2 py-1.5",
                                  MAU_MON[c.maMonHoc] ?? "border-border bg-card",
                                  cs.length > 1 && "border-destructive bg-destructive/10",
                                )}
                              >
                                <p className="text-xs font-semibold leading-tight">
                                  {ix.mon.get(c.maMonHoc)?.tenMonHoc}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                  {cheDo === "lop"
                                    ? ix.gv.get(c.maGiaoVien)?.tenGiaoVien
                                    : `Lớp ${cs.map((x) => ix.lop.get(x.maLop)?.tenLop).join(", ")}`}
                                </p>
                              </div>
                            ) : (
                              <div className="h-full rounded-md border border-dashed border-border/70" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              {cheDo === "gv" && (
                <p className="px-1.5 pt-1 text-xs text-muted-foreground">
                  {rows.filter((r) => r.maGiaoVien === maGV).length} tiết/tuần
                </p>
              )}
            </div>
          </Section>
        </div>
      )}

      {nhap && (
        <NhapTKBDialog
          hocKy={hocKy}
          onClose={() => setNhap(false)}
          onSave={(f) => {
            const r = nhapTKB({ ...f, maHocKy: hocKy.maHocKy });
            (r.ok ? toast.success : toast.error)(r.message);
            if (r.ok) {
              setNhap(false);
              setMaTKB(undefined);
            }
          }}
        />
      )}
    </div>
  );
}

function NhapTKBDialog({
  hocKy,
  onClose,
  onSave,
}: {
  hocKy: HocKy;
  onClose: () => void;
  onSave: (f: { ngayApDung: string; tepTKB: string; dong: Dong[] }) => void;
}) {
  const { db, ix, namHoc, can } = useApp();
  const daCo = db.tkb.filter((t) => t.maHocKy === hocKy.maHocKy);
  const [ngayApDung, setNgay] = useState(() => {
    const t = todayISO();
    return t >= hocKy.ngayBatDau && t <= hocKy.ngayKetThuc ? t : hocKy.ngayBatDau;
  });
  const [tep, setTep] = useState<{
    ten: string;
    dong: Dong[];
    loi: string[];
    nhom?: NhomLoi[];
  } | null>(null);
  const lops = db.lop.filter((l) => l.maNamHoc === namHoc.maNamHoc);

  const kiemTra = (ten: string, rows: string[][]) => {
    const loi: string[] = [];
    const dong: Dong[] = [];
    // Gộp lỗi cùng loại: "Không tìm thấy 8 lớp: 6A1, 6A2…", mở ra xem chi tiết từng dòng.
    const nhom = new Map<
      string,
      { tieuDe: (gt: string[], n: number) => string; gt: Set<string>; chiTiet: string[] }
    >();
    const them = (
      k: string,
      tieuDe: (gt: string[], n: number) => string,
      chiTiet: string,
      gt?: string,
    ) => {
      const x = nhom.get(k) ?? { tieuDe, gt: new Set<string>(), chiTiet: [] };
      if (gt !== undefined) x.gt.add(gt);
      x.chiTiet.push(chiTiet);
      nhom.set(k, x);
      loi.push(chiTiet);
    };
    const ds = (gt: string[]) =>
      gt.slice(0, 8).join(", ") + (gt.length > 8 ? `… (+${gt.length - 8})` : "");
    const body = rows[0] && isNaN(Number(rows[0][0])) ? rows.slice(1) : rows;
    const oLop = new Set<string>();
    const oGV = new Map<string, string>();
    const timLop = (s: string) => lops.find((l) => norm(l.tenLop) === norm(s) || l.maLop === s);
    const timMon = (s: string) =>
      db.monHoc.find((m) => norm(m.tenMonHoc) === norm(s) || m.maMonHoc === s);
    const timGV = (s: string) =>
      db.giaoVien.find((g) => norm(g.tenGiaoVien) === norm(s) || g.maGiaoVien === s);
    body.forEach((r, i) => {
      const n = i + 2;
      const thu = Number(r[0]);
      const tiet = Number(r[1]);
      const lop = timLop(r[2] ?? "");
      const mon = timMon(r[3] ?? "");
      const gv = timGV(r[4] ?? "");
      if (!(thu >= 2 && thu <= 6))
        them(
          "thu",
          (_, k) => `${k} dòng có thứ không hợp lệ (phải từ 2 đến 6)`,
          `Dòng ${n}: thứ phải từ 2 đến 6`,
        );
      if (!(tiet >= 1 && tiet <= 5))
        them(
          "tiet",
          (_, k) => `${k} dòng có tiết không hợp lệ (phải từ 1 đến 5)`,
          `Dòng ${n}: tiết phải từ 1 đến 5`,
        );
      if (!lop)
        them(
          "lop",
          (gt, k) =>
            `Không tìm thấy ${gt.length} lớp trong năm học ${namHoc.tenNamHoc} (${k} dòng): ${ds(gt)}`,
          `Dòng ${n}: không tìm thấy lớp "${r[2] ?? ""}" trong năm học ${namHoc.tenNamHoc}`,
          (r[2] ?? "").trim() || "(trống)",
        );
      if (!mon)
        them(
          "mon",
          (gt, k) => `Không tìm thấy ${gt.length} môn (${k} dòng): ${ds(gt)}`,
          `Dòng ${n}: không tìm thấy môn "${r[3] ?? ""}"`,
          (r[3] ?? "").trim() || "(trống)",
        );
      if (!gv)
        them(
          "gv",
          (gt, k) => `Không tìm thấy ${gt.length} giáo viên (${k} dòng): ${ds(gt)}`,
          `Dòng ${n}: không tìm thấy giáo viên "${r[4] ?? ""}"`,
          (r[4] ?? "").trim() || "(trống)",
        );
      if (!lop || !mon || !gv) return;
      const kL = `${thu}|${tiet}|${lop.maLop}`;
      const kG = `${thu}|${tiet}|${gv.maGiaoVien}`;
      if (oLop.has(kL))
        them(
          "trungLop",
          (gt, k) => `${k} dòng trùng tiết của lớp: ${ds(gt)}`,
          `Dòng ${n}: lớp ${lop.tenLop} trùng tiết ${tiet} ${THU_LABEL[thu]}`,
          lop.tenLop,
        );
      if (oGV.has(kG))
        them(
          "trungGV",
          (gt, k) => `${k} dòng giáo viên dạy trùng tiết: ${ds(gt)}`,
          `Dòng ${n}: ${gv.tenGiaoVien} trùng tiết ${tiet} ${THU_LABEL[thu]} (đã dạy lớp ${oGV.get(kG)})`,
          gv.tenGiaoVien,
        );
      oLop.add(kL);
      oGV.set(kG, lop.tenLop);
      dong.push({ thu, tiet, maLop: lop.maLop, maMonHoc: mon.maMonHoc, maGiaoVien: gv.maGiaoVien });
    });
    if (body.length === 0)
      them("rong", () => "Tệp không có dòng dữ liệu.", "Tệp không có dòng dữ liệu.");
    setTep({
      ten,
      dong,
      loi,
      nhom: [...nhom.values()].map((x) => ({
        tieuDe: x.tieuDe([...x.gt], x.chiTiet.length),
        chiTiet: x.chiTiet,
      })),
    });
  };

  // TKB gần nhất của năm học (cùng danh sách lớp) làm dữ liệu mẫu / tệp mẫu.
  const nguon = [...db.tkb]
    .filter((t) => db.hocKy.find((h) => h.maHocKy === t.maHocKy)?.maNamHoc === namHoc.maNamHoc)
    .sort((a, b) => b.ngayApDung.localeCompare(a.ngayApDung))[0];
  const dongNguon = db.chiTietTKB.filter((c) => c.maTKB === nguon?.maTKB);
  const csvNguon = () =>
    toCSV([
      ["Thứ", "Tiết", "Lớp", "Môn học", "Giáo viên"],
      ...dongNguon.map((c) => [
        c.thu,
        c.tiet,
        ix.lop.get(c.maLop)?.tenLop,
        ix.mon.get(c.maMonHoc)?.tenMonHoc,
        ix.gv.get(c.maGiaoVien)?.tenGiaoVien,
      ]),
    ]);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarRange className="size-5 text-primary" />
            Nhập thời khóa biểu
          </DialogTitle>
          <DialogDescription>
            {hocKy.tenHocKy} ({fmtDate(hocKy.ngayBatDau)} – {fmtDate(hocKy.ngayKetThuc)}).{" "}
            {daCo.length
              ? `Đã có ${daCo.length} bản; bản mới áp dụng từ ngày chọn.`
              : "Chưa có bản nào."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <DateField label="Ngày áp dụng" value={ngayApDung} onChange={setNgay} />
        </div>
        {lops.length === 0 && (
          <div className="flex flex-col gap-3 rounded-lg border border-warning/50 bg-warning/10 p-3 text-sm sm:flex-row sm:items-center">
            <Lock className="size-5 shrink-0 text-warning-foreground" />
            <div className="flex-1">
              <p className="font-medium">Năm học {namHoc.tenNamHoc} chưa có lớp</p>
              <p className="text-xs text-muted-foreground">
                Cần khởi tạo năm học (kết chuyển lớp, GVCN) trước khi nhập thời khóa biểu.
              </p>
            </div>
            {can("namhoc.quanly") && (
              <Button asChild size="sm">
                <Link to="/day-hoc/khoi-tao-nam-hoc" search={{ nam: namHoc.maNamHoc }}>
                  <CalendarPlus className="size-4" />
                  Khởi tạo năm học
                </Link>
              </Button>
            )}
          </div>
        )}
        <ChonTep
          khoa={lops.length === 0}
          tenTep={tep?.ten ?? null}
          onDoc={kiemTra}
          moTaCot={
            <>
              Cột: <b>Thứ</b> (2–6), <b>Tiết</b> (1–5), <b>Lớp</b>, <b>Môn học</b>, <b>Giáo viên</b>
            </>
          }
          onTaiMau={() =>
            downloadText(
              "TKB_mau.csv",
              nguon
                ? csvNguon()
                : toCSV([
                    ["Thứ", "Tiết", "Lớp", "Môn học", "Giáo viên"],
                    [2, 1, "6A1", "Toán", "Nguyễn Văn An"],
                  ]),
              "text/csv",
            )
          }
          onDungMau={
            nguon
              ? () =>
                  setTep({
                    ten: `TKB_${hocKy.maHocKy}_${ngayApDung}.csv`,
                    dong: dongNguon.map(({ thu, tiet, maLop, maMonHoc, maGiaoVien }) => ({
                      thu,
                      tiet,
                      maLop,
                      maMonHoc,
                      maGiaoVien,
                    })),
                    loi: [],
                  })
              : undefined
          }
        />
        {tep && <KetQuaKiemTra hopLe={tep.dong.length} loi={tep.loi} nhom={tep.nhom} />}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button
            disabled={!tep || tep.loi.length > 0 || !ngayApDung || lops.length === 0}
            onClick={() => tep && onSave({ ngayApDung, tepTKB: tep.ten, dong: tep.dong })}
          >
            Lưu TKB
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
