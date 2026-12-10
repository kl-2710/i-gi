/**
 * D04 – Lập 4 loại báo cáo (tách khỏi giao diện để dùng chung cho trang Báo cáo và kiểm thử).
 * Đầu vào là dữ liệu người dùng được phép xem; kết quả là một bảng (tiêu đề, phạm vi, cột, dòng).
 */
import type { Idx, TietView } from "./chi-muc";
import type { Database } from "./db";
import { fmtDate, THU_LABEL } from "./date";
import { pct, thongKeSo } from "./thong-ke";
import { XEP_LOAI, type HocKy, type Lop, type NamHoc } from "./types";

export type Loai = "tonghop" | "tiendo" | "xeploai" | "hoanthien";
export type Bang = { tieuDe: string; phamVi: string; head: string[]; rows: (string | number)[][] };

/** Tiết dạy thuộc học kỳ đang chọn, hoặc cả năm học. */
export function tietTheoKy(
  db: Database,
  ix: Idx,
  view: (t: Database["tietDay"][number]) => TietView,
  ky: "hk" | "nam",
  namHoc: NamHoc,
  hocKy: HocKy,
): TietView[] {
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
}

export interface ThamSoBang {
  /** Tiết của học kỳ / năm học (mọi lớp) – dùng cho báo cáo tổng hợp một lớp. */
  tietTrongKy: TietView[];
  /** Tiết của học kỳ / năm học thuộc các lớp đang lọc. */
  tiets: TietView[];
  lops: Lop[];
  maLop: string;
  ix: Idx;
  tenKy: string;
  tenKhoi: string;
  namHoc: NamHoc;
  today: string;
}

export function lapBang(
  loai: Loai,
  { tietTrongKy, tiets, lops, maLop, ix, tenKy, tenKhoi, namHoc, today }: ThamSoBang,
): Bang {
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
          ? Math.round((diem.reduce((s, t) => s + (t.diemTietDay ?? 0), 0) / diem.length) * 10) / 10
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
}
