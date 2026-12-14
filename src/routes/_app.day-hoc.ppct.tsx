import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpenCheck, FileUp, Lock } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ChiXem, Section, SimpleTable, Td } from "@/components/common/Card";
import { ChonTep, KetQuaKiemTra } from "@/components/common/ImportCSV";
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
import { Label } from "@/components/ui/label";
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
import { downloadText, toCSV } from "@/lib/csv";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/day-hoc/ppct")({
  head: () => ({ meta: [{ title: "Phân phối chương trình — THCS Khương Mai" }] }),
  component: PPCTPage,
});

type Dong = { soThuTuTiet: number; noiDungBaiDay: string };

function PPCTPage() {
  const { hocKy } = useApp();
  return hocKy ? <PPCTPageInner hocKy={hocKy} /> : <ChuaCoHocKy />;
}

function PPCTPageInner({ hocKy }: { hocKy: HocKy }) {
  const { db, ix, can, namHoc, nhapPPCT } = useApp();
  const quanLy = can("ppct.nhap");
  const [chon, setChon] = useState<{ maKhoi: string; maMonHoc: string } | null>(null);
  const [nhap, setNhap] = useState<{ maKhoi: string; maMonHoc: string } | null>(null);

  const ppcts = useMemo(() => db.ppct.filter((p) => p.maHocKy === hocKy.maHocKy), [db.ppct, hocKy]);
  const soTiet = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of db.chiTietPPCT) m.set(c.maPPCT, (m.get(c.maPPCT) ?? 0) + 1);
    return m;
  }, [db.chiTietPPCT]);
  const daDung = useMemo(() => {
    const s = new Set<string>();
    for (const t of db.tietDay) {
      const c = ix.ctPPCT.get(t.maChiTietPPCT);
      if (c) s.add(c.maPPCT);
    }
    return s;
  }, [db.tietDay, ix]);
  const tim = (k: string, m: string) => ppcts.find((p) => p.maKhoi === k && p.maMonHoc === m);
  const daChon = chon ? tim(chon.maKhoi, chon.maMonHoc) : undefined;
  const chiTiet = daChon
    ? db.chiTietPPCT
        .filter((c) => c.maPPCT === daChon.maPPCT)
        .sort((a, b) => a.soThuTuTiet - b.soThuTuTiet)
    : [];
  const tong = db.khoi.length * db.monHoc.length;

  return (
    <div>
      <PageHeader
        title="Phân phối chương trình (PPCT)"
        crumbs={[{ label: "Thiết lập dạy học" }, { label: "PPCT" }]}
        actions={
          quanLy && (
            <Button
              onClick={() =>
                setNhap({ maKhoi: chon?.maKhoi ?? "K6", maMonHoc: chon?.maMonHoc ?? "TOAN" })
              }
            >
              <FileUp className="size-4" />
              Nhập PPCT
            </Button>
          )
        }
      />
      {!quanLy && <ChiXem>Bạn chỉ được xem. Ban Giám hiệu nhập PPCT.</ChiXem>}

      <Section
        title={`Ma trận PPCT – ${hocKy.tenHocKy} năm học ${namHoc.tenNamHoc}`}
        description={`Đã nhập ${ppcts.length}/${tong} khối – môn. Bấm vào ô để xem chi tiết.`}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Môn học</th>
                {db.khoi.map((k) => (
                  <th key={k.maKhoi} className="px-2 py-2.5 text-center font-medium">
                    {k.tenKhoi}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {db.monHoc.map((m) => (
                <tr key={m.maMonHoc}>
                  <td className="px-4 py-1.5 font-medium">{m.tenMonHoc}</td>
                  {db.khoi.map((k) => {
                    const p = tim(k.maKhoi, m.maMonHoc);
                    const active = chon?.maKhoi === k.maKhoi && chon.maMonHoc === m.maMonHoc;
                    return (
                      <td key={k.maKhoi} className="px-2 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => setChon({ maKhoi: k.maKhoi, maMonHoc: m.maMonHoc })}
                          className={cn(
                            "w-full rounded-md border px-2 py-1.5 text-xs transition-colors",
                            p
                              ? "border-success/30 bg-success/8 text-foreground hover:bg-success/15"
                              : "border-dashed border-border text-muted-foreground hover:bg-muted",
                            active && "ring-2 ring-primary",
                          )}
                        >
                          {p ? `${soTiet.get(p.maPPCT) ?? 0} tiết` : "Chưa nhập"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {chon && (
        <Section
          className="mt-4"
          title={`${ix.mon.get(chon.maMonHoc)?.tenMonHoc} – ${ix.khoi.get(chon.maKhoi)?.tenKhoi}`}
          description={daChon ? `Tệp: ${daChon.tepPPCT} · ${chiTiet.length} tiết` : "Chưa có PPCT"}
          actions={
            <>
              {daChon && daDung.has(daChon.maPPCT) && (
                <Pill tone="info">
                  <Lock className="size-3" />
                  Đã dùng để hình thành tiết dạy
                </Pill>
              )}
              {quanLy && (
                <Button size="sm" variant="outline" onClick={() => setNhap(chon)}>
                  <FileUp className="size-4" />
                  {daChon ? (daDung.has(daChon.maPPCT) ? "Thay PPCT" : "Nhập lại") : "Nhập PPCT"}
                </Button>
              )}
            </>
          }
        >
          {daChon ? (
            <div className="max-h-[420px] overflow-auto">
              <SimpleTable head={["Tiết", "Nội dung bài dạy"]} minWidth={480}>
                {chiTiet.map((c) => (
                  <tr key={c.maChiTietPPCT}>
                    <Td className="w-20 tabular-nums text-muted-foreground">{c.soThuTuTiet}</Td>
                    <Td>{c.noiDungBaiDay}</Td>
                  </tr>
                ))}
              </SimpleTable>
            </div>
          ) : (
            <EmptyState
              title="Chưa có PPCT"
              description="Khối – môn này chưa được nhập phân phối chương trình cho học kỳ đang xem."
            />
          )}
        </Section>
      )}

      {nhap && (
        <NhapPPCTDialog
          hocKy={hocKy}
          init={nhap}
          onClose={() => setNhap(null)}
          onSave={(f) => {
            const r = nhapPPCT({ ...f, maHocKy: hocKy.maHocKy });
            (r.ok ? toast.success : toast.error)(r.message);
            if (r.ok) {
              setChon({ maKhoi: f.maKhoi, maMonHoc: f.maMonHoc });
              setNhap(null);
            }
          }}
        />
      )}
    </div>
  );
}

function NhapPPCTDialog({
  hocKy,
  init,
  onClose,
  onSave,
}: {
  hocKy: HocKy;
  init: { maKhoi: string; maMonHoc: string };
  onClose: () => void;
  onSave: (f: { maKhoi: string; maMonHoc: string; tepPPCT: string; dong: Dong[] }) => void;
}) {
  const { db, ix } = useApp();
  const [maKhoi, setKhoi] = useState(init.maKhoi);
  const [maMonHoc, setMon] = useState(init.maMonHoc);
  const ppctCu = db.ppct.find(
    (p) => p.maHocKy === hocKy.maHocKy && p.maKhoi === maKhoi && p.maMonHoc === maMonHoc,
  );
  const daDungPPCT =
    !!ppctCu && db.tietDay.some((t) => ix.ctPPCT.get(t.maChiTietPPCT)?.maPPCT === ppctCu.maPPCT);
  const [tep, setTep] = useState<{ ten: string; dong: Dong[]; loi: string[] } | null>(null);
  const soTuan = db.tuanHoc.filter((t) => t.maHocKy === hocKy.maHocKy).length || 18;
  const tenMon = ix.mon.get(maMonHoc)?.tenMonHoc ?? "";

  const kiemTra = (ten: string, rows: string[][]) => {
    const loi: string[] = [];
    const dong: Dong[] = [];
    const body = rows[0] && isNaN(Number(rows[0][0])) ? rows.slice(1) : rows; // bỏ dòng tiêu đề
    body.forEach((r, i) => {
      const stt = Number(r[0]);
      const nd = (r[1] ?? "").trim();
      if (!Number.isInteger(stt) || stt < 1)
        loi.push(`Dòng ${i + 2}: số thứ tự tiết không hợp lệ ("${r[0] ?? ""}")`);
      else if (stt !== dong.length + 1)
        loi.push(
          `Dòng ${i + 2}: số thứ tự tiết phải liên tục (mong đợi ${dong.length + 1}, gặp ${stt})`,
        );
      if (!nd) loi.push(`Dòng ${i + 2}: thiếu nội dung bài dạy`);
      else if (nd.length > 255) loi.push(`Dòng ${i + 2}: nội dung bài dạy dài quá 255 ký tự`);
      if (Number.isInteger(stt) && nd) dong.push({ soThuTuTiet: stt, noiDungBaiDay: nd });
    });
    if (body.length === 0) loi.push("Tệp không có dòng dữ liệu.");
    setTep({ ten, dong, loi });
  };

  const mau = (): Dong[] => {
    // Số tiết/tuần lấy theo một lớp của khối trong TKB gần nhất; mặc định 2.
    const tkb = [...db.tkb].sort((a, b) => b.ngayApDung.localeCompare(a.ngayApDung))[0];
    const lop = db.lop.find(
      (l) =>
        l.maKhoi === maKhoi &&
        db.chiTietTKB.some((c) => c.maTKB === tkb?.maTKB && c.maLop === l.maLop),
    );
    const tietTuan =
      db.chiTietTKB.filter(
        (c) => c.maTKB === tkb?.maTKB && c.maLop === lop?.maLop && c.maMonHoc === maMonHoc,
      ).length || 2;
    return Array.from({ length: soTuan * tietTuan }, (_, i) => ({
      soThuTuTiet: i + 1,
      noiDungBaiDay: `${tenMon} ${maKhoi.slice(1)} – Bài ${Math.floor(i / 2) + 1}${i % 2 ? " (tiếp)" : ""}`,
    }));
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpenCheck className="size-5 text-primary" />
            Nhập phân phối chương trình
          </DialogTitle>
          <DialogDescription>
            {hocKy.tenHocKy}. Nếu khối – môn đã có PPCT, tệp mới sẽ thay thế bản cũ.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Khối</Label>
            <Select value={maKhoi} onValueChange={setKhoi}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {db.khoi.map((k) => (
                  <SelectItem key={k.maKhoi} value={k.maKhoi}>
                    {k.tenKhoi}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Môn học</Label>
            <Select value={maMonHoc} onValueChange={setMon}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {db.monHoc.map((m) => (
                  <SelectItem key={m.maMonHoc} value={m.maMonHoc}>
                    {m.tenMonHoc}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {daDungPPCT && (
          <div className="rounded-lg border border-warning/50 bg-warning/10 p-3 text-sm">
            <p className="font-medium">PPCT này đã được dùng để hình thành tiết dạy</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
              <li>
                Tiết đã ghi sổ, đã xác nhận: giữ nguyên nội dung bài cũ (đúng với bài đã dạy).
              </li>
              <li>Các tiết chưa ghi: chuyển sang nội dung PPCT mới theo số thứ tự tiết.</li>
            </ul>
          </div>
        )}
        <ChonTep
          tenTep={tep?.ten ?? null}
          onDoc={kiemTra}
          moTaCot={
            <>
              Cột: <b>Số thứ tự tiết</b>, <b>Nội dung bài dạy</b>
            </>
          }
          onTaiMau={() =>
            downloadText(
              `PPCT_mau.csv`,
              toCSV([
                ["Số thứ tự tiết", "Nội dung bài dạy"],
                [1, "Bài 1. ..."],
                [2, "Bài 1. ... (tiếp)"],
              ]),
              "text/csv",
            )
          }
          onDungMau={() => {
            const d = mau();
            setTep({ ten: `PPCT_${maKhoi}_${maMonHoc}_${hocKy.maHocKy}.csv`, dong: d, loi: [] });
          }}
        />
        {tep && (
          <>
            <KetQuaKiemTra hopLe={tep.dong.length} loi={tep.loi} />
            {tep.loi.length === 0 && (
              <div className="max-h-48 overflow-auto rounded-lg border border-border">
                <SimpleTable head={["Tiết", "Nội dung bài dạy"]} minWidth={400}>
                  {tep.dong.slice(0, 50).map((d) => (
                    <tr key={d.soThuTuTiet}>
                      <Td className="w-16 py-1.5 tabular-nums text-muted-foreground">
                        {d.soThuTuTiet}
                      </Td>
                      <Td className="py-1.5">{d.noiDungBaiDay}</Td>
                    </tr>
                  ))}
                </SimpleTable>
              </div>
            )}
          </>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button
            disabled={!tep || tep.loi.length > 0}
            onClick={() => tep && onSave({ maKhoi, maMonHoc, tepPPCT: tep.ten, dong: tep.dong })}
          >
            Lưu PPCT
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
