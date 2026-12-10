import { ketThucTiet, todayISO } from "./date";
import type { Database } from "./db";
import type { SoDauBai, TietDay, XepLoai } from "./types";

type Ix = {
  ctTKB: Map<string, { tiet: number; maLop: string; maMonHoc: string }>;
  soTuanBySo: Map<string, { maSoDauBaiTuan: string; trangThai: string; maTuanHoc: string }[]>;
  tietBySoTuan: Map<string, TietDay[]>;
  tuan: Map<string, { ngayKetThuc: string; soTuan: number }>;
};

export interface ThongKeSo {
  tongTiet: number;
  daDienRa: number;
  daGhi: number; // Đã ghi + đã xác nhận + chờ chỉnh sửa
  daXacNhan: number;
  chuaGhiQuaHan: number; // ngày dạy đã qua mà chưa ghi
  choChinhSua: number;
  deNghi: number;
  tongTuan: number;
  tuanDaHet: number;
  tuanDaXacNhan: number;
  tuanSanSang: number; // đã hết, đủ điều kiện để GVCN xác nhận
  xepLoai: Record<XepLoai, number>;
  diemTB: number | null;
}

export function thongKeSo(so: SoDauBai, ix: Ix, now = new Date()): ThongKeSo {
  const today = todayISO();
  const kq: ThongKeSo = {
    tongTiet: 0,
    daDienRa: 0,
    daGhi: 0,
    daXacNhan: 0,
    chuaGhiQuaHan: 0,
    choChinhSua: 0,
    deNghi: 0,
    tongTuan: 0,
    tuanDaHet: 0,
    tuanDaXacNhan: 0,
    tuanSanSang: 0,
    xepLoai: { Tốt: 0, Khá: 0, "Trung bình": 0, Yếu: 0 },
    diemTB: null,
  };
  let tongDiem = 0;
  let soDiem = 0;
  for (const st of ix.soTuanBySo.get(so.maSoDauBai) ?? []) {
    kq.tongTuan++;
    const tuan = ix.tuan.get(st.maTuanHoc)!;
    const tiets = ix.tietBySoTuan.get(st.maSoDauBaiTuan) ?? [];
    const het = tuan.ngayKetThuc < today;
    if (het) kq.tuanDaHet++;
    if (st.trangThai === "GVCN đã xác nhận") kq.tuanDaXacNhan++;
    else if (
      het &&
      tiets.length &&
      tiets.every((t) => t.trangThai === "GVBM đã xác nhận" && !t.coDeNghiChinhSua)
    )
      kq.tuanSanSang++;
    for (const t of tiets) {
      kq.tongTiet++;
      const qua = ketThucTiet(t.ngayDay, ix.ctTKB.get(t.maChiTietTKB)?.tiet ?? 5) <= now;
      if (qua) kq.daDienRa++;
      if (t.trangThai !== "Chưa ghi") kq.daGhi++;
      if (t.trangThai === "GVBM đã xác nhận") kq.daXacNhan++;
      // Quá hạn: ngày dạy đã qua mà chưa ghi (giáo viên vẫn được ghi trong ngày dạy).
      if (t.trangThai === "Chưa ghi" && t.ngayDay < today) kq.chuaGhiQuaHan++;
      if (t.trangThai === "Chờ chỉnh sửa") kq.choChinhSua++;
      if (t.coDeNghiChinhSua) kq.deNghi++;
      if (t.xepLoai) kq.xepLoai[t.xepLoai]++;
      if (t.diemTietDay !== null) {
        tongDiem += t.diemTietDay;
        soDiem++;
      }
    }
  }
  kq.diemTB = soDiem ? Math.round((tongDiem / soDiem) * 100) / 100 : null;
  return kq;
}

export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export type { Database };
