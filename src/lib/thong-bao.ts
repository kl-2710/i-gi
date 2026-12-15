import { getRoutePermissions } from "@/lib/route-permissions";
import type { Database } from "@/lib/db";
import type { Permission, ThongBao } from "@/lib/types";

/** Thông báo cũ chưa lưu đường dẫn: đoán màn hình liên quan từ tiêu đề và nội dung. */
function doanDuongDan(n: ThongBao, db: Database): string | undefined {
  const chu = `${n.tieuDe} ${n.noiDung}`;
  const thuong = chu.toLowerCase();

  // Phân công chủ nhiệm → danh sách sổ (sổ của năm mới có thể chưa được tạo).
  if (/chủ nhiệm/.test(thuong) && /phân công/.test(thuong)) return "/so-dau-bai";

  // "… lớp 8A2 …" → sổ đầu bài của lớp đó trong năm học chứa thời điểm gửi.
  const m = /lớp\s+([6-9][A-Za-z0-9]*)/i.exec(chu);
  if (m && /sổ|tiết|chỉnh sửa|xác nhận/.test(thuong)) {
    const ngay = n.thoiDiemGui.slice(0, 10);
    const namCuaNgay = new Set(
      db.namHoc.filter((x) => x.ngayBatDau <= ngay && ngay <= x.ngayKetThuc).map((x) => x.maNamHoc),
    );
    const lop = db.lop.find(
      (l) => namCuaNgay.has(l.maNamHoc) && l.tenLop.toUpperCase() === m[1]!.toUpperCase(),
    );
    const so = lop && db.soDauBai.find((s) => s.maLop === lop.maLop);
    if (!so) return "/so-dau-bai";
    // Bật sẵn ô số liệu đúng với nội dung thông báo.
    const loc = /đề nghị/.test(thuong)
      ? "deNghi"
      : /trả lại|yêu cầu chỉnh sửa|mở khóa|mở lại|chỉnh sửa/.test(thuong)
        ? "choSua"
        : /tuần/.test(thuong) && /xác nhận/.test(thuong)
          ? "tuanChuaXN"
          : undefined;
    return `/so-dau-bai/${so.maSoDauBai}${loc ? `?loc=${loc}` : ""}`;
  }
  if (/\btkb\b|thời khóa biểu/.test(thuong)) return "/day-hoc/tkb";
  if (/\bppct\b|phân phối chương trình/.test(thuong)) return "/day-hoc/ppct";
  if (/tuần học/.test(thuong)) return "/day-hoc/tuan-hoc";
  if (/sổ|tiết dạy|chủ nhiệm/.test(thuong)) return "/so-dau-bai";
  return undefined;
}

/**
 * Đường dẫn mở khi bấm vào thông báo: dùng đường dẫn đã lưu, không có thì đoán từ nội dung.
 * Trả về undefined nếu không có màn hình phù hợp hoặc người dùng không có quyền mở.
 */
export function duongDanThongBao(
  n: ThongBao,
  db: Database,
  can: (p: Permission) => boolean,
): string | undefined {
  const link = n.lienKet || doanDuongDan(n, db);
  if (!link) return undefined;
  const perms = getRoutePermissions(link.split("?")[0]!);
  return perms === null || perms.length === 0 || perms.some(can) ? link : undefined;
}
