import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  FileUp,
  GraduationCap,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Section, SimpleTable, Td } from "@/components/common/Card";
import { DateField } from "@/components/common/FormDialog";
import { EmptyState } from "@/components/common/States";
import { Pill } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { fmtDate } from "@/lib/date";
import {
  CHE_DO_GVCN,
  giaoVienHopLe,
  goiYNamMoi,
  gvcnTheoCheDo,
  hocKyCua,
  keHoachPPCT,
  keHoachTuan,
  ketChuyenLop,
  kiemTraHocKy,
  kiemTraLop,
  kiemTraNamHoc,
  maHocKyMoi,
  namChuaCoLop,
  namNguonGoiY,
  soSanhLop,
  type CheDoGVCN,
  type HocKyDich,
  type HocKyNhap,
  type LopNhap,
} from "@/lib/khoi-tao-nam-hoc";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/day-hoc/nam-hoc_/khoi-tao")({
  validateSearch: (s: Record<string, unknown>) => ({
    nam: typeof s["nam"] === "string" ? (s["nam"] as string) : undefined,
  }),
  head: () => ({ meta: [{ title: "Khởi tạo năm học mới — THCS Khương Mai" }] }),
  component: KhoiTaoNamHocPage,
});

const BUOC = [
  { ten: "Năm học", moTa: "Năm mới, năm nguồn, học kỳ" },
  { ten: "Kết chuyển lớp", moTa: "Lớp cũ → lớp mới" },
  { ten: "Phân công GVCN", moTa: "Có thể để trống" },
  { ten: "Xác nhận", moTa: "Xem tóm tắt và tạo" },
];
const MOI = "__moi";
const CHUA_PC = "__chua";

type Dong = LopNhap & { id: number };
let idDong = 0;
const themId = (ds: LopNhap[]): Dong[] => ds.map((l) => ({ ...l, id: ++idDong }));

function KhoiTaoNamHocPage() {
  const { db } = useApp();
  const coNguon = db.namHoc.some((n) => db.lop.some((l) => l.maNamHoc === n.maNamHoc));
  return (
    <div>
      <PageHeader
        title="Khởi tạo năm học mới"
        crumbs={[
          { label: "Thiết lập dạy học" },
          { label: "Năm học – Học kỳ", to: "/day-hoc/nam-hoc" },
          { label: "Khởi tạo năm học mới" },
        ]}
        showContext={false}
      />
      {coNguon ? (
        <TrinhKhoiTao />
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card">
          <EmptyState
            title="Chưa có năm học nào có lớp"
            description="Trình khởi tạo kết chuyển lớp từ một năm học trước. Hãy tạo năm học đầu tiên và các lớp ở màn hình Năm học – Học kỳ, Khối – Lớp."
          />
        </div>
      )}
    </div>
  );
}

function TrinhKhoiTao() {
  const { db, ix, khoiTaoNamHoc, setNamHoc } = useApp();
  const { nam: namTuUrl } = Route.useSearch();
  const navigate = useNavigate();

  // ------------------------------------------------------------ Bước 1: năm học
  const dsNguon = [...db.namHoc]
    .filter((n) => db.lop.some((l) => l.maNamHoc === n.maNamHoc))
    .sort((a, b) => b.ngayBatDau.localeCompare(a.ngayBatDau));
  const dsDich = namChuaCoLop(db).sort((a, b) => a.ngayBatDau.localeCompare(b.ngayBatDau));
  const [dich, setDich] = useState<string>(() =>
    namTuUrl && dsDich.some((n) => n.maNamHoc === namTuUrl) ? namTuUrl : MOI,
  );
  const namDich = dsDich.find((n) => n.maNamHoc === dich);
  const [maNguon, setMaNguon] = useState(
    () => namNguonGoiY(db, namDich?.ngayBatDau)?.maNamHoc ?? dsNguon[0]!.maNamHoc,
  );
  const nguon = ix.nam.get(maNguon)!;
  const goiY = useMemo(() => goiYNamMoi(db, nguon), [db, nguon]);
  const [namMoi, setNamMoi] = useState(() => ({
    tenNamHoc: goiY.tenNamHoc,
    ngayBatDau: goiY.ngayBatDau,
    ngayKetThuc: goiY.ngayKetThuc,
  }));
  const [hk, setHK] = useState<HocKyNhap[]>(() =>
    namDich ? goiYHocKyCho(namDich, goiY.hocKy) : goiY.hocKy,
  );

  const nam = namDich ?? namMoi;
  const maNam =
    namDich?.maNamHoc ?? `NH${namMoi.tenNamHoc.slice(2, 4)}${namMoi.tenNamHoc.slice(7, 9)}`;
  const hkCoSan = namDich ? hocKyCua(db, namDich.maNamHoc) : [];
  const hkDich: HocKyDich[] = hkCoSan.length
    ? hkCoSan
    : [...hk]
        .sort((a, b) => a.ngayBatDau.localeCompare(b.ngayBatDau))
        .map((h, i) => ({ ...h, maHocKy: maHocKyMoi(maNam, i) }));

  // ------------------------------------------------------------ Bước 2–3: lớp, GVCN
  const [cheDo, setCheDo] = useState<CheDoGVCN>("theo-lop-len");
  const [lop, setLop] = useState<Dong[]>(() => themId(ketChuyenLop(db, maNguon, "theo-lop-len")));
  const [chepPPCT, setChepPPCT] = useState(true);
  const [buoc, setBuoc] = useState(0);
  const [toiDa, setToiDa] = useState(0);
  const [xong, setXong] = useState<{ maNamHoc: string; message: string } | null>(null);

  const doiNguon = (ma: string) => {
    setMaNguon(ma);
    const n = ix.nam.get(ma)!;
    const g = goiYNamMoi(db, n);
    if (!namDich) {
      setNamMoi({ tenNamHoc: g.tenNamHoc, ngayBatDau: g.ngayBatDau, ngayKetThuc: g.ngayKetThuc });
      setHK(g.hocKy);
    }
    setLop(themId(ketChuyenLop(db, ma, cheDo)));
    setToiDa(0);
  };
  const doiDich = (v: string) => {
    setDich(v);
    const nd = dsDich.find((n) => n.maNamHoc === v);
    if (nd) {
      const ng = namNguonGoiY(db, nd.ngayBatDau) ?? nguon;
      if (ng.maNamHoc !== maNguon) {
        setMaNguon(ng.maNamHoc);
        setLop(themId(ketChuyenLop(db, ng.maNamHoc, cheDo)));
      }
      setHK(goiYHocKyCho(nd, goiYNamMoi(db, ng).hocKy));
    } else setHK(goiY.hocKy);
    setToiDa(0);
  };
  const doiCheDo = (c: CheDoGVCN) => {
    setCheDo(c);
    setLop((ds) => ds.map((l) => ({ ...l, maGiaoVien: gvcnTheoCheDo(db, maNguon, c, l) })));
  };

  // ------------------------------------------------------------ Kiểm tra
  const loiNam = (() => {
    if (!namDich) {
      const e = kiemTraNamHoc(db, namMoi);
      if (e) return e;
    }
    if (nam.ngayBatDau <= nguon.ngayBatDau)
      return `Năm học nguồn ${nguon.tenNamHoc} phải là năm học trước năm học mới.`;
    if (!hkCoSan.length) return kiemTraHocKy(nam, hk);
    return null;
  })();
  const loiLop = kiemTraLop(db, maNguon, lop);
  const loiBuoc2 = !lop.length
    ? "Năm học mới chưa có lớp nào."
    : [...loiLop.values()].some((x) => x.lop)
      ? "Sửa các dòng có lỗi trước khi tiếp tục."
      : null;
  const loiBuoc3 = [...loiLop.values()].some((x) => x.gv)
    ? "Mỗi giáo viên chỉ chủ nhiệm một lớp."
    : null;
  const loiTheoBuoc = [loiNam, loiBuoc2, loiBuoc3, null];
  const diDen = (b: number) => {
    for (let i = 0; i < b; i++)
      if (loiTheoBuoc[i]) {
        setBuoc(i);
        toast.error(loiTheoBuoc[i]!);
        return;
      }
    setBuoc(b);
    setToiDa((x) => Math.max(x, b));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ------------------------------------------------------------ Số liệu xem trước
  const tuan = useMemo(() => keHoachTuan(db, maNam, hkDich), [db, maNam, hkDich]);
  const ppct = useMemo(() => keHoachPPCT(db, maNguon, hkDich), [db, maNguon, hkDich]);
  const lopCu = db.lop.filter((l) => l.maNamHoc === maNguon).sort(soSanhLop);
  const raTruong = lopCu.filter((l) => l.maKhoi === "K9");
  const dsGV = useMemo(
    () => giaoVienHopLe(db).sort((a, b) => a.tenGiaoVien.localeCompare(b.tenGiaoVien, "vi")),
    [db],
  );
  const tenGV = (ma: string | null | undefined) => (ma ? ix.gv.get(ma)?.tenGiaoVien : undefined);
  const trongGV = lop.filter((l) => !l.maGiaoVien).length;

  const xacNhan = () => {
    const r = khoiTaoNamHoc({
      maNamHoc: namDich?.maNamHoc,
      ...(namDich
        ? {
            tenNamHoc: namDich.tenNamHoc,
            ngayBatDau: namDich.ngayBatDau,
            ngayKetThuc: namDich.ngayKetThuc,
          }
        : namMoi),
      hocKy: hkCoSan.length ? [] : hk,
      maNamNguon: maNguon,
      lop: lop.map(({ id: _id, ...l }) => l),
      chepPPCT,
    });
    if (!r.ok) {
      toast.error(r.message);
      return;
    }
    toast.success(r.message);
    setXong({ maNamHoc: r.maNamHoc ?? maNam, message: r.message });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (xong) {
    const tenNam = ix.nam.get(xong.maNamHoc)?.tenNamHoc ?? nam.tenNamHoc;
    return (
      <Section>
        <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-success/15 text-success">
            <Check className="size-6" />
          </span>
          <h2 className="text-lg font-semibold">Đã khởi tạo năm học {tenNam}</h2>
          <p className="max-w-xl text-sm text-muted-foreground">{xong.message}</p>
          <p className="max-w-xl text-sm text-muted-foreground">
            Bước tiếp theo: nhập thời khóa biểu cho từng học kỳ. Giáo viên bộ môn của năm mới lấy
            theo thời khóa biểu. Ngày nghỉ (Tết, lễ) thiết lập ở màn hình Ngày nghỉ.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button
              onClick={() => {
                setNamHoc(xong.maNamHoc);
                void navigate({ to: "/day-hoc/tkb", search: { nhap: true } });
              }}
            >
              <FileUp className="size-4" />
              Nhập thời khóa biểu
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setNamHoc(xong.maNamHoc);
                void navigate({ to: "/day-hoc/lop" });
              }}
            >
              Xem Khối – Lớp
            </Button>
          </div>
        </div>
      </Section>
    );
  }

  return (
    <div className="space-y-4">
      {/* Các bước */}
      <ol className="grid gap-2 rounded-xl border border-border bg-card p-2 shadow-card sm:grid-cols-4">
        {BUOC.map((b, i) => {
          const hienTai = i === buoc;
          const daQua = i < buoc || (i <= toiDa && i !== buoc);
          return (
            <li key={b.ten}>
              <button
                type="button"
                disabled={i > toiDa}
                onClick={() => (i < buoc ? setBuoc(i) : diDen(i))}
                aria-current={hienTai ? "step" : undefined}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors",
                  hienTai ? "bg-primary/10" : "hover:bg-muted/50 disabled:hover:bg-transparent",
                  i > toiDa && "opacity-60",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                    hienTai
                      ? "bg-primary text-primary-foreground"
                      : daQua
                        ? "bg-success/15 text-success"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {daQua && !hienTai ? <Check className="size-4" /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{b.ten}</span>
                  <span className="block truncate text-xs text-muted-foreground">{b.moTa}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {buoc === 0 && (
        <Section
          title="Bước 1. Năm học mới và năm học nguồn"
          description="Năm học nguồn là năm học có các lớp sẽ được kết chuyển lên. Dữ liệu năm nguồn không bị thay đổi."
        >
          <div className="grid gap-4 p-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Năm học mới</Label>
              <Select value={dich} onValueChange={doiDich}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={MOI}>Tạo năm học mới</SelectItem>
                  {dsDich.map((n) => (
                    <SelectItem key={n.maNamHoc} value={n.maNamHoc}>
                      {n.tenNamHoc} (đã tạo, chưa có lớp)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Năm học nguồn (kết chuyển lớp từ)</Label>
              <Select value={maNguon} onValueChange={doiNguon}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {dsNguon.map((n) => (
                    <SelectItem key={n.maNamHoc} value={n.maNamHoc}>
                      {n.tenNamHoc} · {db.lop.filter((l) => l.maNamHoc === n.maNamHoc).length} lớp
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {namDich ? (
              <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-sm md:col-span-2">
                Năm học <b>{namDich.tenNamHoc}</b>: {fmtDate(namDich.ngayBatDau)} –{" "}
                {fmtDate(namDich.ngayKetThuc)}. Năm học đã tạo nên giữ nguyên thông tin này.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3 md:col-span-2">
                <div className="space-y-1.5">
                  <Label>Tên năm học</Label>
                  <Input
                    value={namMoi.tenNamHoc}
                    placeholder="2027-2028"
                    maxLength={9}
                    onChange={(e) => setNamMoi({ ...namMoi, tenNamHoc: e.target.value.trim() })}
                  />
                </div>
                <DateField
                  label="Ngày bắt đầu"
                  value={namMoi.ngayBatDau}
                  onChange={(v) => setNamMoi({ ...namMoi, ngayBatDau: v })}
                />
                <DateField
                  label="Ngày kết thúc"
                  value={namMoi.ngayKetThuc}
                  onChange={(v) => setNamMoi({ ...namMoi, ngayKetThuc: v })}
                />
              </div>
            )}
          </div>

          <div className="border-t border-border">
            <div className="flex items-center justify-between gap-2 px-4 pt-3">
              <div>
                <h3 className="text-sm font-semibold">Học kỳ và tuần học</h3>
                <p className="text-xs text-muted-foreground">
                  {hkCoSan.length
                    ? "Năm học đã có học kỳ; giữ nguyên. Học kỳ chưa có tuần sẽ được tạo tuần tự động."
                    : "Gợi ý theo ngày của năm nguồn, có thể sửa. Tuần học tạo tự động theo ngày học kỳ (sửa sau ở màn hình Tuần học)."}
                </p>
              </div>
              {!hkCoSan.length && hk.length < 3 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setHK([
                      ...hk,
                      {
                        tenHocKy: `Học kỳ ${"I".repeat(hk.length + 1)}`,
                        ngayBatDau: "",
                        ngayKetThuc: "",
                      },
                    ])
                  }
                >
                  <Plus className="size-4" />
                  Thêm học kỳ
                </Button>
              )}
            </div>
            <div className="p-4 pt-3">
              <SimpleTable head={["Học kỳ", "Bắt đầu", "Kết thúc", "Tuần học", ""]} minWidth={620}>
                {hkCoSan.length
                  ? hkCoSan.map((h, i) => (
                      <tr key={h.maHocKy}>
                        <Td className="font-medium">{h.tenHocKy}</Td>
                        <Td>{fmtDate(h.ngayBatDau)}</Td>
                        <Td>{fmtDate(h.ngayKetThuc)}</Td>
                        <Td>
                          <MoTaTuan t={tuan[i]} />
                        </Td>
                        <Td />
                      </tr>
                    ))
                  : hk.map((h, i) => (
                      <tr key={i}>
                        <Td>
                          <Input
                            className="h-8 w-36"
                            value={h.tenHocKy}
                            onChange={(e) =>
                              setHK(
                                hk.map((x, j) =>
                                  j === i ? { ...x, tenHocKy: e.target.value } : x,
                                ),
                              )
                            }
                          />
                        </Td>
                        <Td>
                          <Input
                            type="date"
                            className="h-8 w-40"
                            value={h.ngayBatDau}
                            onChange={(e) =>
                              setHK(
                                hk.map((x, j) =>
                                  j === i ? { ...x, ngayBatDau: e.target.value } : x,
                                ),
                              )
                            }
                          />
                        </Td>
                        <Td>
                          <Input
                            type="date"
                            className="h-8 w-40"
                            value={h.ngayKetThuc}
                            onChange={(e) =>
                              setHK(
                                hk.map((x, j) =>
                                  j === i ? { ...x, ngayKetThuc: e.target.value } : x,
                                ),
                              )
                            }
                          />
                        </Td>
                        <Td>
                          <MoTaTuan
                            t={tuan.find(
                              (x) =>
                                x.maHocKy ===
                                hkDich.find(
                                  (d) => d.tenHocKy === h.tenHocKy && d.ngayBatDau === h.ngayBatDau,
                                )?.maHocKy,
                            )}
                          />
                        </Td>
                        <Td className="text-right">
                          {hk.length > 1 && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-8"
                              aria-label={`Bỏ ${h.tenHocKy}`}
                              onClick={() => setHK(hk.filter((_, j) => j !== i))}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </Td>
                      </tr>
                    ))}
              </SimpleTable>
            </div>
          </div>
          <ThanhDieuHuong loi={loiNam} onTiep={() => diDen(1)} />
        </Section>
      )}

      {buoc === 1 && (
        <Section
          title="Bước 2. Kết chuyển lớp"
          actions={
            <ThemLop onThem={(l) => setLop((ds) => [...ds, ...themId([l])].sort(soSanhLop))} />
          }
        >
          <div className="border-b border-border p-4">
            <Label className="mb-2 block">Cách gán giáo viên chủ nhiệm</Label>
            <div className="grid gap-2 md:grid-cols-3" role="radiogroup">
              {CHE_DO_GVCN.map((c) => (
                <button
                  key={c.ma}
                  type="button"
                  role="radio"
                  aria-checked={cheDo === c.ma}
                  onClick={() => doiCheDo(c.ma)}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors hover:border-primary/50",
                    cheDo === c.ma
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-border",
                  )}
                >
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span
                      className={cn(
                        "flex size-4 items-center justify-center rounded-full border",
                        cheDo === c.ma ? "border-primary" : "border-muted-foreground/50",
                      )}
                    >
                      {cheDo === c.ma && <span className="size-2 rounded-full bg-primary" />}
                    </span>
                    {c.ten}
                    {c.ma === "theo-lop-len" && <Pill tone="primary">Mặc định</Pill>}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">{c.moTa}</span>
                </button>
              ))}
            </div>
          </div>
          <SimpleTable
            head={[
              `Lớp năm ${nguon.tenNamHoc}`,
              "",
              `Lớp năm ${nam.tenNamHoc}`,
              "Khối",
              "GVCN (theo cách gán)",
              "",
            ]}
            minWidth={720}
          >
            {lop.map((l, i) => {
              const truoc = l.maLopTruoc ? ix.lop.get(l.maLopTruoc) : undefined;
              const e = loiLop.get(i)?.lop;
              return (
                <tr key={l.id} className={cn(e && "bg-destructive/5")}>
                  <Td>
                    {truoc ? (
                      <span className="font-medium">{truoc.tenLop}</span>
                    ) : (
                      <Pill tone="info">Lớp mới</Pill>
                    )}
                  </Td>
                  <Td className="w-8 text-muted-foreground">
                    <ArrowRight className="size-4" />
                  </Td>
                  <Td>
                    <Input
                      className={cn("h-8 w-24 font-medium", e && "border-destructive")}
                      value={l.tenLop}
                      aria-invalid={!!e}
                      onChange={(ev) =>
                        setLop(
                          lop.map((x) =>
                            x.id === l.id ? { ...x, tenLop: ev.target.value.toUpperCase() } : x,
                          ),
                        )
                      }
                    />
                    {e && <p className="mt-1 text-xs text-destructive">{e}</p>}
                  </Td>
                  <Td>{ix.khoi.get(l.maKhoi)?.tenKhoi}</Td>
                  <Td className={cn(!l.maGiaoVien && "text-muted-foreground")}>
                    {tenGV(l.maGiaoVien) ?? "Để trống"}
                  </Td>
                  <Td className="text-right">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      aria-label={`Xóa lớp ${l.tenLop}`}
                      onClick={() => {
                        setLop((ds) => ds.filter((x) => x.id !== l.id));
                        toast(`Đã bỏ lớp ${l.tenLop || "(chưa đặt tên)"} khỏi danh sách`, {
                          classNames: {
                            toast:
                              "!border-primary/30 !border-l-4 !border-l-primary !bg-[color-mix(in_oklab,var(--primary)_8%,var(--background))] !text-foreground",
                          },
                          action: {
                            label: "Hoàn tác",
                            onClick: () =>
                              setLop((ds) =>
                                ds.some((x) => x.id === l.id) ? ds : [...ds, l].sort(soSanhLop),
                              ),
                          },
                        });
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </Td>
                </tr>
              );
            })}
          </SimpleTable>
          {raTruong.length > 0 && (
            <p className="flex items-center gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground">
              <GraduationCap className="size-4" />
              Ra trường, không kết chuyển: {raTruong.map((l) => l.tenLop).join(", ")}.
            </p>
          )}
          <ThanhDieuHuong loi={loiBuoc2} onLui={() => setBuoc(0)} onTiep={() => diDen(2)} />
        </Section>
      )}

      {buoc === 2 && (
        <Section
          title="Bước 3. Phân công giáo viên chủ nhiệm"
          description="Ô còn trống được phép để trống và bổ sung sau ở màn hình Khối – Lớp. Giáo viên bộ môn của năm mới lấy theo thời khóa biểu khi nhập TKB."
          actions={
            trongGV ? (
              <Pill tone="warning">
                <CircleAlert className="size-3.5" />
                {trongGV} lớp chưa có GVCN
              </Pill>
            ) : (
              <Pill tone="success">
                <Check className="size-3.5" />
                Đủ GVCN
              </Pill>
            )
          }
        >
          <SimpleTable
            head={["Lớp mới", "Lớp năm trước", "GVCN năm trước", `GVCN năm ${nam.tenNamHoc}`]}
            minWidth={720}
          >
            {lop.map((l, i) => {
              const truoc = l.maLopTruoc ? ix.lop.get(l.maLopTruoc) : undefined;
              const e = loiLop.get(i)?.gv;
              const dangDung = new Map(
                lop
                  .filter((x) => x.id !== l.id && x.maGiaoVien)
                  .map((x) => [x.maGiaoVien!, x.tenLop]),
              );
              return (
                <tr
                  key={l.id}
                  className={cn(!l.maGiaoVien && "bg-warning/10", e && "bg-destructive/5")}
                >
                  <Td className="font-medium">{l.tenLop}</Td>
                  <Td>{truoc?.tenLop ?? <span className="text-muted-foreground">—</span>}</Td>
                  <Td className="text-muted-foreground">{tenGV(truoc?.maGiaoVien) ?? "—"}</Td>
                  <Td>
                    <Select
                      value={l.maGiaoVien ?? CHUA_PC}
                      onValueChange={(v) =>
                        setLop(
                          lop.map((x) =>
                            x.id === l.id ? { ...x, maGiaoVien: v === CHUA_PC ? null : v } : x,
                          ),
                        )
                      }
                    >
                      <SelectTrigger
                        className={cn(
                          "h-8 w-72",
                          !l.maGiaoVien && "border-warning text-warning-foreground",
                          e && "border-destructive",
                        )}
                        aria-label={`GVCN lớp ${l.tenLop}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={CHUA_PC}>Còn trống (bổ sung sau)</SelectItem>
                        {dsGV.map((g) => (
                          <SelectItem
                            key={g.maGiaoVien}
                            value={g.maGiaoVien}
                            disabled={dangDung.has(g.maGiaoVien)}
                          >
                            {g.tenGiaoVien}
                            {dangDung.has(g.maGiaoVien)
                              ? ` (đã CN ${dangDung.get(g.maGiaoVien)})`
                              : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {e && <p className="mt-1 text-xs text-destructive">{e}</p>}
                  </Td>
                </tr>
              );
            })}
          </SimpleTable>
          <ThanhDieuHuong loi={loiBuoc3} onLui={() => setBuoc(1)} onTiep={() => diDen(3)} />
        </Section>
      )}

      {buoc === 3 && (
        <Section
          title="Bước 4. Xem tóm tắt và xác nhận"
          description="Dữ liệu chỉ được ghi khi bấm “Xác nhận khởi tạo”."
        >
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
            <TomTat
              nhan="Năm học"
              giaTri={nam.tenNamHoc}
              phu={`${fmtDate(nam.ngayBatDau)} – ${fmtDate(nam.ngayKetThuc)}${namDich ? " · đã tạo trước" : ""}`}
            />
            <TomTat
              nhan="Học kỳ, tuần học"
              giaTri={`${hkDich.length} học kỳ · ${tuan.reduce((s, t) => s + t.tuan.length, 0)} tuần`}
              phu={
                hkCoSan.length
                  ? `Tạo mới ${tuan.filter((t) => !t.coSan).reduce((s, t) => s + t.tuan.length, 0)} tuần`
                  : "Tạo mới cùng năm học"
              }
            />
            <TomTat
              nhan="Lớp"
              giaTri={`${lop.length} lớp`}
              phu={`${lop.filter((l) => l.maLopTruoc).length} lớp lên · ${lop.filter((l) => !l.maLopTruoc).length} lớp mới · ${raTruong.length} lớp ra trường`}
            />
            <TomTat
              nhan="Giáo viên chủ nhiệm"
              giaTri={`${lop.length - trongGV}/${lop.length} lớp`}
              phu={trongGV ? `${trongGV} lớp còn trống, bổ sung sau` : "Đủ GVCN"}
              canhBao={trongGV > 0}
            />
          </div>
          <div className="grid gap-4 border-t border-border p-4 lg:grid-cols-2">
            <div className="space-y-2 text-sm">
              <h3 className="font-semibold">Dữ liệu khác</h3>
              <label className="flex items-start gap-2">
                <Checkbox
                  checked={chepPPCT}
                  onCheckedChange={(v) => setChepPPCT(v === true)}
                  className="mt-0.5"
                />
                <span>
                  Chép phân phối chương trình theo khối + môn: <b>{ppct.length} PPCT</b> (
                  {ppct.reduce((s, p) => s + p.soTiet, 0).toLocaleString("vi-VN")} tiết) từ năm{" "}
                  {nguon.tenNamHoc}. Khối 7 mới dùng PPCT khối 7.
                </span>
              </label>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Môn học, khối, giáo viên, khung tiết: dùng chung, không chép.</li>
                <li>• Thời khóa biểu: không chép, nhập tệp mới sau khi khởi tạo.</li>
                <li>• Giáo viên bộ môn: lấy theo thời khóa biểu mới.</li>
                <li>• Ngày nghỉ: thiết lập ở màn hình Ngày nghỉ.</li>
                <li>• Sổ đầu bài: để trống, hình thành khi có TKB và PPCT.</li>
              </ul>
            </div>
            <div className="flex gap-3 rounded-lg border border-success/30 bg-success/5 p-3 text-sm">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />
              <p>
                Dữ liệu năm học <b>{nguon.tenNamHoc}</b> (lớp, GVCN, TKB, PPCT, sổ đầu bài) không bị
                sửa hay ghi đè. Trình khởi tạo chỉ thêm dữ liệu cho năm học <b>{nam.tenNamHoc}</b>.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-3">
            <Button variant="outline" onClick={() => setBuoc(2)}>
              <ArrowLeft className="size-4" />
              Quay lại
            </Button>
            <Button onClick={xacNhan}>
              <Check className="size-4" />
              Xác nhận khởi tạo
            </Button>
          </div>
        </Section>
      )}

      <p className="text-xs text-muted-foreground">
        Năm học đã có lớp không khởi tạo lại được; thêm, sửa lớp ở màn hình{" "}
        <Link to="/day-hoc/lop" className="font-medium text-primary hover:underline">
          Khối – Lớp
        </Link>
        .
      </p>
    </div>
  );
}

/** Học kỳ gợi ý cho năm đã tạo (chưa có học kỳ): dịch theo năm bắt đầu của năm đó. */
function goiYHocKyCho(nam: { ngayBatDau: string; ngayKetThuc: string }, goiY: HocKyNhap[]) {
  if (!goiY.length) return [{ tenHocKy: "Học kỳ I", ngayBatDau: nam.ngayBatDau, ngayKetThuc: "" }];
  return goiY.map((h, i) => ({
    ...h,
    ngayBatDau: i === 0 ? nam.ngayBatDau : h.ngayBatDau,
    ngayKetThuc: i === goiY.length - 1 ? nam.ngayKetThuc : h.ngayKetThuc,
  }));
}

function MoTaTuan({ t }: { t: ReturnType<typeof keHoachTuan>[number] | undefined }) {
  if (!t || !t.tuan.length) return <span className="text-xs text-muted-foreground">—</span>;
  const dau = t.tuan[0]!;
  const cuoi = t.tuan.at(-1)!;
  return (
    <span className="text-xs">
      <b>{t.tuan.length} tuần</b> (tuần {dau.soTuan}–{cuoi.soTuan}){" "}
      {t.coSan ? <Pill>Đã có</Pill> : <Pill tone="info">Tạo tự động</Pill>}
    </span>
  );
}

function ThemLop({ onThem }: { onThem: (l: LopNhap) => void }) {
  const [khoi, setKhoi] = useState("K6");
  const [ten, setTen] = useState("");
  const them = () => {
    if (!ten.trim()) return;
    onThem({ tenLop: ten.trim().toUpperCase(), maKhoi: khoi, maGiaoVien: null, maLopTruoc: null });
    setTen("");
  };
  return (
    <div className="flex items-center gap-2">
      <Select value={khoi} onValueChange={setKhoi}>
        <SelectTrigger className="h-8 w-28" aria-label="Khối của lớp thêm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {["K6", "K7", "K8", "K9"].map((k) => (
            <SelectItem key={k} value={k}>
              Khối {k.slice(1)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        className="h-8 w-24"
        placeholder={`${khoi.slice(1)}A3`}
        value={ten}
        maxLength={5}
        aria-label="Tên lớp thêm"
        onChange={(e) => setTen(e.target.value.toUpperCase())}
        onKeyDown={(e) => e.key === "Enter" && them()}
      />
      <Button size="sm" variant="outline" onClick={them} disabled={!ten.trim()}>
        <Plus className="size-4" />
        Thêm lớp
      </Button>
    </div>
  );
}

function TomTat({
  nhan,
  giaTri,
  phu,
  canhBao,
}: {
  nhan: string;
  giaTri: string;
  phu: string;
  canhBao?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border p-3",
        canhBao && "border-warning/50 bg-warning/5",
      )}
    >
      <p className="text-xs text-muted-foreground">{nhan}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums">{giaTri}</p>
      <p className="text-xs text-muted-foreground">{phu}</p>
    </div>
  );
}

function ThanhDieuHuong({
  loi,
  onLui,
  onTiep,
}: {
  loi: string | null;
  onLui?: () => void;
  onTiep: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-3">
      {onLui ? (
        <Button variant="outline" onClick={onLui}>
          <ArrowLeft className="size-4" />
          Quay lại
        </Button>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-3">
        {loi && (
          <span className="flex items-center gap-1.5 text-xs text-destructive">
            <CircleAlert className="size-3.5" />
            {loi}
          </span>
        )}
        <Button onClick={onTiep} disabled={!!loi}>
          Tiếp tục
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
