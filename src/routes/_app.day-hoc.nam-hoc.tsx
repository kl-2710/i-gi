import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarPlus, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section, SimpleTable, Td } from "@/components/common/Card";
import { ThoiGianBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DateField, FormDialog } from "@/components/common/FormDialog";
import { useApp } from "@/lib/app-state";
import { addDays, fmtDate } from "@/lib/date";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/day-hoc/nam-hoc")({
  head: () => ({ meta: [{ title: "Năm học – Học kỳ — THCS Khương Mai" }] }),
  component: NamHocPage,
});

type FormNH = {
  maNamHoc?: string | undefined;
  tenNamHoc: string;
  ngayBatDau: string;
  ngayKetThuc: string;
};
type FormHK = {
  maHocKy?: string | undefined;
  tenHocKy: string;
  ngayBatDau: string;
  ngayKetThuc: string;
  maNamHoc: string;
};

function NamHocPage() {
  const { db, can, luuNamHoc, luuHocKy, maNamHoc } = useApp();
  const quanLy = can("namhoc.quanly");
  const [chon, setChon] = useState(maNamHoc);
  const [fNH, setFNH] = useState<FormNH | null>(null);
  const [fHK, setFHK] = useState<FormHK | null>(null);

  const dsNam = [...db.namHoc].sort((a, b) => b.ngayBatDau.localeCompare(a.ngayBatDau));
  const nam = db.namHoc.find((n) => n.maNamHoc === chon) ?? dsNam[0];
  const dsHK = db.hocKy
    .filter((h) => h.maNamHoc === nam?.maNamHoc)
    .sort((a, b) => a.ngayBatDau.localeCompare(b.ngayBatDau));
  // Từ năm thứ hai, năm học mới chỉ mở bằng "Khởi tạo năm học mới" (kết chuyển lớp, GVCN, PPCT).
  // "Thêm năm học" chỉ dùng khi hệ thống chưa có lớp nào (lần thiết lập đầu tiên); "Thêm học kỳ" chỉ
  // dùng cho năm học chưa có lớp. Nút sửa năm học, học kỳ luôn giữ.
  const caiDatDau = db.lop.length === 0;
  const themHK = quanLy && !!nam && !db.lop.some((l) => l.maNamHoc === nam.maNamHoc);

  /** Mẫu thêm học kỳ: HK I bắt đầu cùng năm học; HK II kết thúc cùng năm học (và bắt đầu sau HK I). */
  const ngayMacDinh = (ten: string) => {
    if (!nam) return { ngayBatDau: "", ngayKetThuc: "" };
    const hk1 = dsHK.find((h) => h.tenHocKy === "Học kỳ I");
    if (ten === "Học kỳ I") return { ngayBatDau: nam.ngayBatDau, ngayKetThuc: "" };
    if (ten === "Học kỳ II")
      return {
        ngayBatDau: hk1 ? addDays(hk1.ngayKetThuc, 1) : "",
        ngayKetThuc: nam.ngayKetThuc,
      };
    return { ngayBatDau: "", ngayKetThuc: "" };
  };
  const hocKyMoi = (): FormHK => {
    const ten = dsHK.some((h) => h.tenHocKy === "Học kỳ I") ? "Học kỳ II" : "Học kỳ I";
    return { tenHocKy: ten, ...ngayMacDinh(ten), maNamHoc: nam?.maNamHoc ?? "" };
  };

  return (
    <div>
      <PageHeader
        title="Năm học – Học kỳ"
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "Năm học – Học kỳ" }]}
        actions={
          quanLy &&
          (caiDatDau ? (
            <Button onClick={() => setFNH({ tenNamHoc: "", ngayBatDau: "", ngayKetThuc: "" })}>
              <Plus className="size-4" />
              Thêm năm học
            </Button>
          ) : (
            <Button asChild>
              <Link to="/day-hoc/nam-hoc/khoi-tao" search={{ nam: undefined }}>
                <CalendarPlus className="size-4" />
                Khởi tạo năm học mới
              </Link>
            </Button>
          ))
        }
      />
      {!quanLy && (
        <ChiXem>Bạn chỉ được xem. Ban Giám hiệu cập nhật thông tin năm học, học kỳ.</ChiXem>
      )}
      {quanLy && caiDatDau && (
        <ChiXem>
          Thiết lập lần đầu: thêm năm học đầu tiên, học kỳ, rồi tạo lớp ở màn hình Khối – Lớp. Từ
          năm sau, năm học mới được mở bằng nút “Khởi tạo năm học mới” (kết chuyển lớp, GVCN, PPCT).
        </ChiXem>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Section title="Danh sách năm học">
          <SimpleTable head={["Năm học", "Bắt đầu", "Kết thúc", "Trạng thái", ""]} minWidth={480}>
            {dsNam.map((n) => (
              <tr
                key={n.maNamHoc}
                className={cn(
                  "cursor-pointer transition-colors",
                  n.maNamHoc === nam?.maNamHoc
                    ? "bg-success/15 shadow-[inset_3px_0_0_var(--color-success)] hover:bg-success/20"
                    : "hover:bg-muted/40",
                )}
                aria-selected={n.maNamHoc === nam?.maNamHoc}
                onClick={() => setChon(n.maNamHoc)}
              >
                <Td className="whitespace-nowrap font-medium">{n.tenNamHoc}</Td>
                <Td className="whitespace-nowrap tabular-nums">{fmtDate(n.ngayBatDau)}</Td>
                <Td className="whitespace-nowrap tabular-nums">{fmtDate(n.ngayKetThuc)}</Td>
                <Td>
                  <ThoiGianBadge status={n.trangThai} />
                </Td>
                <Td className="text-right">
                  {quanLy && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      title="Sửa"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFNH({ ...n });
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  )}
                </Td>
              </tr>
            ))}
          </SimpleTable>
        </Section>

        <Section
          title={nam ? `Học kỳ của năm học ${nam.tenNamHoc}` : "Học kỳ"}
          actions={
            themHK && (
              <Button size="sm" onClick={() => setFHK(hocKyMoi())}>
                <CalendarPlus className="size-4" />
                Thêm học kỳ
              </Button>
            )
          }
        >
          <SimpleTable head={["Học kỳ", "Thời gian", "Tuần học", "Trạng thái", ""]} minWidth={520}>
            {dsHK.map((h) => {
              const n = db.tuanHoc.filter((t) => t.maHocKy === h.maHocKy).length;
              return (
                <tr key={h.maHocKy}>
                  <Td className="whitespace-nowrap font-medium">{h.tenHocKy}</Td>
                  <Td className="whitespace-nowrap tabular-nums">
                    {fmtDate(h.ngayBatDau)} – {fmtDate(h.ngayKetThuc)}
                  </Td>
                  <Td>
                    {n ? (
                      <span>{n} tuần</span>
                    ) : (
                      <Link
                        to="/day-hoc/tuan-hoc"
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        Chưa thiết lập
                      </Link>
                    )}
                  </Td>
                  <Td>
                    <ThoiGianBadge status={h.trangThai} />
                  </Td>
                  <Td className="text-right">
                    {quanLy && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8"
                        title="Sửa"
                        onClick={() => setFHK({ ...h })}
                      >
                        <Pencil className="size-4" />
                      </Button>
                    )}
                  </Td>
                </tr>
              );
            })}
            {dsHK.length === 0 && (
              <tr>
                <Td className="py-8 text-center text-muted-foreground">
                  {nam ? "Năm học chưa có học kỳ." : "Chưa có năm học."}
                </Td>
              </tr>
            )}
          </SimpleTable>
        </Section>
      </div>

      <FormDialog
        open={!!fNH}
        title={fNH?.maNamHoc ? "Cập nhật năm học" : "Thêm năm học"}
        onClose={() => setFNH(null)}
        onSave={() => {
          const r = luuNamHoc(fNH!);
          (r.ok ? toast.success : toast.error)(r.message);
          if (r.ok) setFNH(null);
        }}
      >
        {fNH && (
          <>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Tên năm học (yyyy-yyyy)</Label>
              <Input
                value={fNH.tenNamHoc}
                placeholder="2027-2028"
                maxLength={9}
                onChange={(e) => setFNH({ ...fNH, tenNamHoc: e.target.value })}
              />
            </div>
            <DateField
              label="Ngày bắt đầu"
              value={fNH.ngayBatDau}
              onChange={(v) => setFNH({ ...fNH, ngayBatDau: v })}
            />
            <DateField
              label="Ngày kết thúc"
              value={fNH.ngayKetThuc}
              onChange={(v) => setFNH({ ...fNH, ngayKetThuc: v })}
            />
          </>
        )}
      </FormDialog>

      <FormDialog
        open={!!fHK}
        title={fHK?.maHocKy ? "Cập nhật học kỳ" : "Thêm học kỳ"}
        description={`Năm học ${db.namHoc.find((n) => n.maNamHoc === fHK?.maNamHoc)?.tenNamHoc ?? ""}`}
        onClose={() => setFHK(null)}
        onSave={() => {
          const r = luuHocKy(fHK!);
          (r.ok ? toast.success : toast.error)(r.message);
          if (r.ok) setFHK(null);
        }}
      >
        {fHK && (
          <>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Tên học kỳ</Label>
              <Input
                value={fHK.tenHocKy}
                maxLength={20}
                onChange={(e) => {
                  const ten = e.target.value;
                  // Thêm mới: đổi tên giữa "Học kỳ I"/"Học kỳ II" thì cập nhật ngày theo năm học.
                  const md = !fHK.maHocKy && /^Học kỳ (I|II)$/.test(ten) ? ngayMacDinh(ten) : {};
                  setFHK({ ...fHK, tenHocKy: ten, ...md });
                }}
              />
            </div>
            <DateField
              label="Ngày bắt đầu"
              value={fHK.ngayBatDau}
              onChange={(v) => setFHK({ ...fHK, ngayBatDau: v })}
            />
            <DateField
              label="Ngày kết thúc"
              value={fHK.ngayKetThuc}
              onChange={(v) => setFHK({ ...fHK, ngayKetThuc: v })}
            />
          </>
        )}
      </FormDialog>
    </div>
  );
}
