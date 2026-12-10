/**
 * Các chức năng phía máy chủ mà giao diện gọi tới (TanStack Start server functions).
 * Nguyên tắc: trình duyệt chỉ gửi "tên thao tác + tham số"; máy chủ xác định người dùng từ cookie phiên,
 * kiểm tra quyền, chạy lại đúng nghiệp vụ trên dữ liệu thật, ghi vào CSDL trong một giao dịch
 * rồi trả về phần thay đổi (hoặc toàn bộ dữ liệu nếu trình duyệt đang giữ bản cũ).
 * Mã chỉ chạy trên máy chủ được nạp động bên trong handler để không lọt vào gói mã của trình duyệt.
 */
import { createServerFn } from "@tanstack/react-start";
import type { Database } from "@/lib/db";
import type { ThayDoi } from "@/lib/dong-bo";
import type { TenHanhDong } from "@/lib/nghiep-vu";
import type { KetQua, Permission } from "@/lib/types";

/** Quyền cần có cho từng thao tác (null: mọi người đã đăng nhập; "khong": không cho gọi qua máy chủ). */
const QUYEN_THAO_TAC: Record<TenHanhDong, Permission | null | "khong"> = {
  doiMatKhau: "khong", // dùng doiMatKhau riêng bên dưới (cần kiểm tra mật khẩu cũ)
  capNhatHoSo: null,
  themTaiKhoan: "taikhoan.quanly",
  capNhatTaiKhoan: "taikhoan.quanly",
  doiTrangThaiTaiKhoan: "taikhoan.quanly",
  datLaiMatKhau: "taikhoan.quanly",
  capNhatQuyen: "phanquyen.quanly",
  luuNamHoc: "namhoc.quanly",
  luuHocKy: "namhoc.quanly",
  luuTuanHoc: "tuanhoc.quanly",
  themNgayNghi: "ngaynghi.quanly",
  xoaNgayNghi: "ngaynghi.quanly",
  luuLop: "danhmuc.quanly",
  nhapPPCT: "ppct.nhap",
  nhapTKB: "tkb.nhap",
  hinhThanhTietDay: "tietday.hinhthanh",
  luuTietDay: "tietday.capnhat",
  xacNhanTietDay: "tietday.capnhat",
  deNghiChinhSua: "tietday.denghi",
  choPhepChinhSua: "tietday.chophep",
  khongChapNhan: "tietday.chophep",
  xacNhanTuan: "sotuan.xacnhan",
  tuChoiSo: "sodaubai.tuchoi",
  xacNhanSoNamHoc: "sodaubai.xacnhan",
  khoaSo: "sodaubai.khoa",
  moKhoaSo: "sodaubai.mokhoa",
  kiemTraCapNhatTiet: "khong", // chỉ kiểm tra, không ghi
  ghiLichSuXuat: "baocao.xuat",
  danhDauDaDoc: null,
  docTatCa: null,
};

/** Phần dữ liệu gửi về trình duyệt: hoặc các thay đổi, hoặc toàn bộ dữ liệu được phép xem. */
export type DongBo = { phienBan: number; thayDoi?: ThayDoi | undefined; db?: Database | undefined };
export type PhanHoi<T = KetQua> = DongBo & { kq: T; hetPhien?: boolean | undefined };
export type PhienDangNhap = DongBo & { maTaiKhoan: string | null };
export type KetQuaDangNhap =
  | { ok: false; message: string }
  | (PhienDangNhap & { ok: true; message: string; canDoiMatKhau: boolean });

/**
 * Kết quả được gửi dưới dạng chuỗi JSON: dữ liệu có thể tới vài MB, JSON nhanh hơn bộ tuần tự hóa mặc định
 * và tránh ràng buộc kiểu "có thể tuần tự hóa" của TanStack Start với các bản ghi dạng Record<string, unknown>.
 */
const json = (x: unknown) => JSON.stringify(x);

const HET_PHIEN = {
  ok: false,
  message: "Phiên đăng nhập đã hết hạn hoặc tài khoản đã bị khóa. Vui lòng đăng nhập lại.",
};

// ------------------------------------------------------------------ Lõi xử lý (chỉ máy chủ)
async function lamThaoTac(
  maTK: string | null,
  ten: TenHanhDong,
  args: unknown[],
  pbKhach: number,
  boQuaBangQuyen = false,
): Promise<PhanHoi<unknown>> {
  const { docDuLieu, ghiThayDoi, locTheoVaiTro, nguoiThucHien, boDem, XungDot } =
    await import("@/server/csdl.server");
  const { taoNghiepVu } = await import("@/lib/nghiep-vu");
  const { soSanh, laThayDoiRong } = await import("@/lib/dong-bo");

  for (let lan = 0; ; lan++) {
    const { phienBan, db } = await docDuLieu();
    const a = nguoiThucHien(db, maTK);
    if (!a) return { kq: HET_PHIEN, hetPhien: true, phienBan };
    const can = QUYEN_THAO_TAC[ten];
    if (!boQuaBangQuyen && (can === "khong" || (can && !a.quyen.has(can))))
      return { kq: { ok: false, message: "Bạn không có quyền thực hiện thao tác này." }, phienBan };

    let sau = db;
    const nv = taoNghiepVu({ layDb: () => sau, ghiDb: (d) => void (sau = d), meId: a.maTaiKhoan });
    const kq = (nv[ten] as (...x: unknown[]) => unknown)(...args);
    const td = soSanh(db, sau);
    let pbMoi = phienBan;
    if (!laThayDoiRong(td)) {
      try {
        pbMoi = await ghiThayDoi(td, phienBan, sau);
      } catch (e) {
        if (e instanceof XungDot && lan < 4) {
          boDem();
          continue;
        }
        throw e;
      }
    }
    const a2 = nguoiThucHien(sau, a.maTaiKhoan);
    if (!a2) return { kq, hetPhien: true, phienBan: pbMoi };
    if (pbKhach === phienBan && a2.role === a.role)
      return {
        kq,
        phienBan: pbMoi,
        thayDoi: soSanh(locTheoVaiTro(db, a), locTheoVaiTro(sau, a2)),
      };
    return { kq, phienBan: pbMoi, db: locTheoVaiTro(sau, a2) };
  }
}

async function maPhien() {
  const { docPhien } = await import("@/server/phien.server");
  return docPhien();
}

// ------------------------------------------------------------------ Chức năng gọi từ giao diện
/** Đọc phiên hiện tại và dữ liệu được phép xem. Gửi kèm phiên bản đang giữ để chỉ nhận dữ liệu khi có thay đổi. */
export const layDuLieu = createServerFn({ method: "POST" })
  .validator((d: { phienBan?: number | undefined }) => ({
    phienBan: typeof d?.phienBan === "number" ? d.phienBan : -1,
  }))
  .handler(async ({ data }) => {
    const { docDuLieu, locTheoVaiTro, nguoiThucHien } = await import("@/server/csdl.server");
    const ma = await maPhien();
    const tra = (x: PhienDangNhap) => json(x);
    if (!ma) return tra({ maTaiKhoan: null, phienBan: 0 });
    const { phienBan, db } = await docDuLieu();
    const a = nguoiThucHien(db, ma);
    if (!a) return tra({ maTaiKhoan: null, phienBan });
    if (data.phienBan === phienBan) return tra({ maTaiKhoan: ma, phienBan });
    return tra({ maTaiKhoan: ma, phienBan, db: locTheoVaiTro(db, a) });
  });

export const dangNhap = createServerFn({ method: "POST" })
  .validator((d: { u: string; p: string }) => ({
    u: String(d?.u ?? "")
      .trim()
      .toLowerCase()
      .slice(0, 100),
    p: String(d?.p ?? "").slice(0, 200),
  }))
  .handler(async ({ data }) => {
    const { layMatKhau, docDuLieu, locTheoVaiTro, nguoiThucHien } =
      await import("@/server/csdl.server");
    const { kiemTraMatKhau } = await import("@/server/mat-khau");
    const { taoPhien } = await import("@/server/phien.server");
    const tra = (x: KetQuaDangNhap) => json(x);
    const sai = tra({ ok: false, message: "Tên đăng nhập hoặc mật khẩu không đúng." });
    if (!data.u || !data.p) return sai;
    const tk = await layMatKhau(data.u);
    if (!tk || !(await kiemTraMatKhau(data.p, tk.mat_khau))) return sai;
    if (tk.trang_thai !== "Hoạt động")
      return tra({
        ok: false,
        message: "Tài khoản đang ngừng hoạt động. Vui lòng liên hệ Quản trị viên.",
      });
    await taoPhien(tk.ma_tai_khoan);
    const { phienBan, db } = await docDuLieu();
    const a = nguoiThucHien(db, tk.ma_tai_khoan);
    if (!a) return sai;
    return tra({
      ok: true,
      message: "Đăng nhập thành công.",
      maTaiKhoan: tk.ma_tai_khoan,
      canDoiMatKhau: !!db.taiKhoan.find((t) => t.maTaiKhoan === tk.ma_tai_khoan)?.yeuCauDoiMatKhau,
      phienBan,
      db: locTheoVaiTro(db, a),
    });
  });

export const dangXuat = createServerFn({ method: "POST" }).handler(async () => {
  const { xoaPhien } = await import("@/server/phien.server");
  xoaPhien();
  return { ok: true };
});

/** Thực hiện một thao tác nghiệp vụ (đã chạy thử ở trình duyệt) trên máy chủ. */
export const thucHien = createServerFn({ method: "POST" })
  .validator((d: { ten: TenHanhDong; args: unknown[]; phienBan: number }) => {
    if (!d || typeof d.ten !== "string" || !(d.ten in QUYEN_THAO_TAC))
      throw new Error("Thao tác không hợp lệ.");
    if (!Array.isArray(d.args)) throw new Error("Tham số không hợp lệ.");
    return { ten: d.ten, args: d.args, phienBan: Number(d.phienBan) };
  })
  .handler(async ({ data }) => {
    return json(await lamThaoTac(await maPhien(), data.ten, data.args, data.phienBan));
  });

/** Đổi mật khẩu: kiểm tra mật khẩu hiện tại (đã băm) rồi mới chạy nghiệp vụ. */
export const doiMatKhau = createServerFn({ method: "POST" })
  .validator((d: { moi: string; xacNhan: string; cu?: string | undefined; phienBan: number }) => ({
    moi: String(d?.moi ?? "").slice(0, 200),
    xacNhan: String(d?.xacNhan ?? "").slice(0, 200),
    cu: d?.cu === undefined ? undefined : String(d.cu).slice(0, 200),
    phienBan: Number(d?.phienBan),
  }))
  .handler(async ({ data }) => json(await doiMatKhauLoi(data)));

async function doiMatKhauLoi(data: {
  moi: string;
  xacNhan: string;
  cu: string | undefined;
  phienBan: number;
}): Promise<PhanHoi<unknown>> {
  {
    const { layMatKhau } = await import("@/server/csdl.server");
    const { kiemTraMatKhau } = await import("@/server/mat-khau");
    const ma = await maPhien();
    const tk = ma ? await layMatKhau(ma) : null;
    if (!tk) return { kq: HET_PHIEN, hetPhien: true, phienBan: data.phienBan };
    if (data.cu !== undefined && !(await kiemTraMatKhau(data.cu, tk.mat_khau)))
      return {
        kq: { ok: false, message: "Mật khẩu hiện tại không đúng." },
        phienBan: data.phienBan,
      };
    if (await kiemTraMatKhau(data.moi, tk.mat_khau))
      return {
        kq: {
          ok: false,
          message: "Mật khẩu mới phải khác mật khẩu mặc định và mật khẩu hiện tại.",
        },
        phienBan: data.phienBan,
      };
    // "doiMatKhau" bị chặn ở thucHien; ở đây đã kiểm tra mật khẩu cũ nên chạy trực tiếp.
    return lamThaoTac(ma!, "doiMatKhau", [data.moi, data.xacNhan], data.phienBan, true);
  }
}

/** Nạp dữ liệu mẫu để trình diễn (chỉ Quản trị viên, chỉ khi CSDL chưa có năm học nào). */
export const napDuLieuMau = createServerFn({ method: "POST" }).handler(async () =>
  json(await napMau()),
);

async function napMau(): Promise<PhanHoi> {
  {
    const { docDuLieu, ghiThayDoi, locTheoVaiTro, nguoiThucHien } =
      await import("@/server/csdl.server");
    const { bamMatKhau } = await import("@/server/mat-khau");
    const { taoDuLieuMau } = await import("@/lib/db");
    const { soSanh, KHOA } = await import("@/lib/dong-bo");
    const ma = await maPhien();
    const { phienBan, db } = await docDuLieu();
    const a = nguoiThucHien(db, ma);
    if (!a) return { kq: HET_PHIEN, hetPhien: true, phienBan };
    if (a.role !== "QTV")
      return { kq: { ok: false, message: "Chỉ Quản trị viên được nạp dữ liệu mẫu." }, phienBan };
    if (db.namHoc.length)
      return {
        kq: { ok: false, message: "Cơ sở dữ liệu đã có năm học, không nạp dữ liệu mẫu nữa." },
        phienBan,
      };

    const mau = taoDuLieuMau();
    // Giữ nguyên tài khoản Quản trị viên hiện có (mật khẩu, trạng thái); các tài khoản mẫu dùng mật khẩu mẫu.
    const bam = new Map<string, string>();
    for (const mk of new Set(mau.taiKhoan.map((t) => t.matKhau))) bam.set(mk, await bamMatKhau(mk));
    const adminCu = db.taiKhoan.find((t) => t.maTaiKhoan === a.maTaiKhoan);
    const gvCu = db.giaoVien.find((g) => g.maTaiKhoan === a.maTaiKhoan);
    const sau: Database = {
      ...mau,
      phanQuyen: db.phanQuyen,
      taiKhoan: mau.taiKhoan.map((t) => (t.maTaiKhoan === a.maTaiKhoan && adminCu ? adminCu : t)),
      giaoVien: mau.giaoVien.map((g) =>
        g.maTaiKhoan === a.maTaiKhoan && gvCu ? { ...g, tenGiaoVien: gvCu.tenGiaoVien } : g,
      ),
    };
    const td = soSanh(db, sau);
    // Nhật ký, thông báo cũ có thể trùng mã với dữ liệu mẫu: xóa hết rồi ghi lại.
    for (const b of ["nhatKy", "thongBao", "lichSuXuat"] as const)
      td[b] = {
        ghi: sau[b] as unknown as Record<string, unknown>[],
        xoa: (db[b] as unknown as Record<string, string>[]).map((x) => x[KHOA[b]]!),
      };
    const pb = await ghiThayDoi(td, phienBan, sau, bam);
    const sauGhi = (await docDuLieu()).db;
    return {
      kq: { ok: true, message: "Đã nạp dữ liệu mẫu." },
      phienBan: pb,
      db: locTheoVaiTro(sauGhi, a),
    };
  }
}
