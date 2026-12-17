import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookMarked, CheckCircle2, CircleAlert, Layers, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section, SimpleTable, Td } from "@/components/common/Card";
import { ThoiGianBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChuaCoHocKy } from "@/components/common/States";
import type { HocKy } from "@/lib/types";
import { useApp } from "@/lib/app-state";
import { fmtDate } from "@/lib/date";
import {
  hinhThanh,
  kiemTraDauVao,
  soSanhTietChuaGhi,
  type KetQuaHinhThanh,
} from "@/lib/hinh-thanh";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/day-hoc/sinh-so-dau-bai")({
  head: () => ({ meta: [{ title: "Hình thành tiết dạy — THCS Khương Mai" }] }),
  component: HinhThanhPage,
});

const LINK = {
  namhoc: "/day-hoc/nam-hoc",
  tuanhoc: "/day-hoc/tuan-hoc",
  ppct: "/day-hoc/ppct",
  tkb: "/day-hoc/tkb",
} as const;

function HinhThanhPage() {
  const { hocKy } = useApp();
  return hocKy ? <HinhThanhPageInner hocKyMacDinh={hocKy} /> : <ChuaCoHocKy />;
}

function HinhThanhPageInner({ hocKyMacDinh }: { hocKyMacDinh: HocKy }) {
  const { db, can, hinhThanhTietDay } = useApp();
  const [maHKChon, setMaHKChon] = useState(hocKyMacDinh.maHocKy);
  const hocKy = db.hocKy.find((h) => h.maHocKy === maHKChon) ?? hocKyMacDinh;
  const quanLy = can("tietday.hinhthanh");
  const [xacNhan, setXacNhan] = useState(false);
  const [kq, setKq] = useState<KetQuaHinhThanh | null>(null);
  const maHK = hocKy.maHocKy;
  const kt = useMemo(() => kiemTraDauVao(db, maHK), [db, maHK]);

  const tuans = db.tuanHoc.filter((t) => t.maHocKy === maHK);
  const ppcts = db.ppct.filter((p) => p.maHocKy === maHK);
  const tkbs = db.tkb.filter((t) => t.maHocKy === maHK);
  const lops = db.lop.filter((l) => l.maNamHoc === hocKy.maNamHoc);
  const tuanIds = new Set(tuans.map((t) => t.maTuanHoc));
  const soTuan = db.soDauBaiTuan.filter((s) => tuanIds.has(s.maTuanHoc));
  const soTuanIds = new Set(soTuan.map((s) => s.maSoDauBaiTuan));
  const tiets = db.tietDay.filter((t) => soTuanIds.has(t.maSoDauBaiTuan));
  const daHinhThanh = tiets.length > 0;
  const nghi = db.ngayNghi.filter(
    (n) => n.ngayNghi >= hocKy.ngayBatDau && n.ngayNghi <= hocKy.ngayKetThuc,
  );
  const san = kt.thieu.length === 0 && kt.khongKhop.length === 0;
  // Xem trước khi cập nhật: chạy thử trên bản sao dữ liệu để biết bao nhiêu tiết "Chưa ghi" sẽ thay đổi.
  const xemTruoc = useMemo(
    () =>
      xacNhan && daHinhThanh && san
        ? soSanhTietChuaGhi(db, hinhThanh(db, maHK, { n: 0 }).db, maHK)
        : null,
    [xacNhan, daHinhThanh, san, db, maHK],
  );
  const soDaGhi = tiets.filter((t) => t.trangThai !== "Chưa ghi").length;

  const buoc = [
    {
      muc: "namhoc" as const,
      ten: "Năm học, học kỳ",
      ok: true,
      chiTiet: `${fmtDate(hocKy.ngayBatDau)} – ${fmtDate(hocKy.ngayKetThuc)}`,
    },
    {
      muc: "tuanhoc" as const,
      ten: "Tuần học",
      ok: tuans.length > 0,
      chiTiet: tuans.length ? `${tuans.length} tuần` : "Chưa thiết lập",
    },
    {
      muc: "ppct" as const,
      ten: "Phân phối chương trình",
      ok: ppcts.length > 0,
      chiTiet: ppcts.length ? `${ppcts.length} khối – môn` : "Chưa nhập",
    },
    {
      muc: "tkb" as const,
      ten: "Thời khóa biểu",
      ok: tkbs.length > 0,
      chiTiet: tkbs.length ? `${tkbs.length} phiên bản` : "Chưa nhập",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Hình thành tiết dạy và sổ đầu bài"
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Hình thành tiết dạy" }]}
      />
      {!quanLy && <ChiXem>Bạn chỉ được xem. Ban Giám hiệu thực hiện hình thành tiết dạy.</ChiXem>}

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-card">
        <Select
          value={maHK}
          onValueChange={(v) => {
            setMaHKChon(v);
            setKq(null);
          }}
        >
          <SelectTrigger className="w-72">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[...db.hocKy]
              .sort((a, b) => b.ngayBatDau.localeCompare(a.ngayBatDau))
              .map((h) => (
                <SelectItem key={h.maHocKy} value={h.maHocKy}>
                  {h.tenHocKy} · {db.namHoc.find((n) => n.maNamHoc === h.maNamHoc)?.tenNamHoc}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <ThoiGianBadge status={hocKy.trangThai} />
      </div>

      {/* Trái: kiểm tra dữ liệu. Phải: đối soát (gọn) và hình thành. */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Section title="1. Kiểm tra dữ liệu đầu vào">
          <ol className="divide-y divide-border">
            {buoc.map((b, i) => (
              <li key={b.muc} className="flex items-center gap-3 px-4 py-3">
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    b.ok ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {b.ok ? <CheckCircle2 className="size-4" /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{b.ten}</p>
                  <p className={cn("text-xs", b.ok ? "text-muted-foreground" : "text-destructive")}>
                    {b.chiTiet}
                  </p>
                </div>
                {!b.ok && (
                  <Button asChild size="sm" variant="outline">
                    <Link to={LINK[b.muc]}>
                      Thiết lập
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                )}
              </li>
            ))}
            <li className="flex items-center gap-3 px-4 py-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-warning/20 text-xs font-bold text-warning-foreground">
                {nghi.length}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Ngày nghỉ trong học kỳ</p>
                <p className="text-xs text-muted-foreground">
                  Không hình thành tiết dạy vào các ngày này
                </p>
              </div>
              <Button asChild size="sm" variant="ghost">
                <Link to="/day-hoc/ngay-nghi">Xem</Link>
              </Button>
            </li>
          </ol>
        </Section>

        <div className="space-y-4">
          <Section title="2. Đối soát PPCT với TKB">
            {kt.thieu.length > 0 ? (
              <p className="px-4 py-3 text-sm text-muted-foreground">
                Bổ sung đủ dữ liệu đầu vào để đối soát.
              </p>
            ) : kt.khongKhop.length === 0 ? (
              <p className="flex items-center gap-2 px-4 py-3 text-sm">
                <CheckCircle2 className="size-5 shrink-0 text-success" />
                Mọi môn trong TKB đều có PPCT của khối.
              </p>
            ) : (
              <SimpleTable head={["Lớp", "Môn", "Vấn đề"]} minWidth={420}>
                {kt.khongKhop.map((k, i) => (
                  <tr key={i}>
                    <Td className="font-medium">{k.lop}</Td>
                    <Td>{k.mon}</Td>
                    <Td className="text-xs text-destructive">{k.lyDo}</Td>
                  </tr>
                ))}
              </SimpleTable>
            )}
          </Section>

          <Section title="3. Hình thành">
            <div className="flex flex-col gap-4 p-4">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { l: "Tiết dạy", v: tiets.length, i: Layers },
                  {
                    l: "Sổ đầu bài",
                    v: lops.filter((l) => db.soDauBai.some((s) => s.maLop === l.maLop)).length,
                    i: BookMarked,
                  },
                  { l: "Sổ tuần", v: soTuan.length, i: CheckCircle2 },
                ].map((x) => (
                  <div key={x.l} className="rounded-lg border border-border px-3 py-2.5">
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <x.i className="size-3.5" />
                      {x.l}
                    </p>
                    <p className="text-xl font-semibold tabular-nums">
                      {x.v.toLocaleString("vi-VN")}
                    </p>
                  </div>
                ))}
              </div>
              {quanLy && (
                <Button
                  size="lg"
                  className="w-full"
                  disabled={!san}
                  onClick={() => setXacNhan(true)}
                >
                  <Sparkles className="size-4" />
                  {daHinhThanh ? "Cập nhật tiết chưa ghi" : "Hình thành tiết dạy"}
                </Button>
              )}
            </div>
            {!san && quanLy && (
              <p className="flex items-center gap-2 border-t border-border px-4 py-2.5 text-xs text-destructive">
                <CircleAlert className="size-3.5" />
                Chưa thể hình thành:{" "}
                {[
                  ...kt.thieu.map((t) => t.noiDung),
                  ...(kt.khongKhop.length
                    ? [`${kt.khongKhop.length} lớp – môn chưa khớp PPCT`]
                    : []),
                ].join("; ")}
                .
              </p>
            )}
            {kq && (
              <p className="flex items-center gap-2 border-t border-border bg-success/5 px-4 py-2.5 text-sm text-success">
                <CheckCircle2 className="size-4" />
                {kq.message}
              </p>
            )}
          </Section>
        </div>
      </div>

      <AlertDialog open={xacNhan} onOpenChange={setXacNhan}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {daHinhThanh
                ? `Cập nhật tiết chưa ghi ${hocKy.tenHocKy}?`
                : `Hình thành tiết dạy ${hocKy.tenHocKy}?`}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              {daHinhThanh ? (
                <div className="space-y-2">
                  <p>
                    Các tiết chưa ghi được cập nhật theo thời khóa biểu, phân phối chương trình và
                    ngày nghỉ hiện tại.
                  </p>
                  {xemTruoc && (
                    <ul className="space-y-1 rounded-lg border border-border bg-muted/40 p-3 text-sm text-foreground">
                      <li>
                        Sẽ cập nhật <b>{xemTruoc.tong.toLocaleString("vi-VN")}</b> tiết chưa ghi
                        {xemTruoc.tong > 0 &&
                          ` (thêm ${xemTruoc.them}, bỏ ${xemTruoc.bo}, đổi ${xemTruoc.doi})`}
                        .
                      </li>
                      <li>
                        Giữ nguyên <b>{soDaGhi.toLocaleString("vi-VN")}</b> tiết đã ghi, đã xác nhận
                        hoặc đang chờ chỉnh sửa.
                      </li>
                      {xemTruoc.tong === 0 && (
                        <li className="text-muted-foreground">
                          Các tiết đã khớp với dữ liệu hiện tại, không có gì cần cập nhật.
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              ) : (
                <p>
                  Hệ thống tạo tiết dạy cho {lops.length} lớp theo {tuans.length} tuần học.
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const r = hinhThanhTietDay(maHK);
                (r.ok ? toast.success : toast.error)(r.message);
                if (r.ok && "soTiet" in r && !daHinhThanh) setKq(r);
              }}
            >
              {daHinhThanh ? "Cập nhật" : "Hình thành"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
