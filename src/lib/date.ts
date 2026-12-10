/** Tiện ích ngày giờ. Ngày lưu dạng yyyy-mm-dd, thời điểm lưu dạng ISO. */

export const THU_LABEL: Record<number, string> = {
  2: "Thứ Hai",
  3: "Thứ Ba",
  4: "Thứ Tư",
  5: "Thứ Năm",
  6: "Thứ Sáu",
  7: "Thứ Bảy",
  8: "Chủ nhật",
};

/** Giờ học của từng tiết (buổi sáng). */
export const GIO_TIET: Record<number, { bd: string; kt: string }> = {
  1: { bd: "07:00", kt: "07:45" },
  2: { bd: "07:50", kt: "08:35" },
  3: { bd: "08:50", kt: "09:35" },
  4: { bd: "09:40", kt: "10:25" },
  5: { bd: "10:30", kt: "11:15" },
};

const pad = (n: number) => String(n).padStart(2, "0");

export function toISODate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDate(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
}

export function addDays(s: string, n: number) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** Thứ theo cách gọi Việt Nam: 2 = Thứ Hai … 8 = Chủ nhật. */
export function thuCua(s: string) {
  const w = parseDate(s).getDay();
  return w === 0 ? 8 : w + 1;
}

export function fmtDate(s?: string | null) {
  if (!s) return "—";
  const [y, m, d] = s.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function fmtShort(s?: string | null) {
  if (!s) return "—";
  const [, m, d] = s.slice(0, 10).split("-");
  return `${d}/${m}`;
}

export function fmtDateTime(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fmtRelative(iso: string, now = new Date()) {
  const diff = (now.getTime() - new Date(iso).getTime()) / 60000;
  if (diff < 1) return "Vừa xong";
  if (diff < 60) return `${Math.floor(diff)} phút trước`;
  if (diff < 60 * 24) return `${Math.floor(diff / 60)} giờ trước`;
  if (diff < 60 * 24 * 7) return `${Math.floor(diff / 1440)} ngày trước`;
  return fmtDateTime(iso);
}

/** Thời điểm kết thúc của một tiết dạy. */
/** Giờ trường học (Việt Nam, UTC+7) — tính tuyệt đối để máy chủ ở múi giờ nào cũng cho cùng kết quả. */
export function thoiDiemVN(ngay: string, gio: string) {
  return new Date(`${ngay}T${gio}:00+07:00`);
}

export function ketThucTiet(ngay: string, tiet: number) {
  return thoiDiemVN(ngay, GIO_TIET[tiet]?.kt ?? "11:15");
}

export function nowISO() {
  return new Date().toISOString();
}

/** Ngày hôm nay theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ của máy. */
export function todayISO() {
  const d = new Date(Date.now() + 7 * 3600_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function trangThaiTheoNgay(bd: string, kt: string, today = todayISO()) {
  if (today < bd) return "Chưa bắt đầu" as const;
  if (today > kt) return "Đã kết thúc" as const;
  return "Đang diễn ra" as const;
}
