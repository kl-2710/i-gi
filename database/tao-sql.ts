/**
 * Sinh database/02_ham.sql và database/03_du_lieu_khoi_tao.sql từ mô tả bảng trong src/lib/dong-bo.ts.
 * Chạy: npx rolldown database/tao-sql.ts --platform node -o /tmp/tao-sql.mjs && node /tmp/tao-sql.mjs
 */
import { writeFileSync } from "node:fs";
import { COT, KHOA, MA_QUYEN, TEN_BANG_CSDL, THU_TU_BANG, sangCot } from "../src/lib/dong-bo";
import { KHOI as KHOI_MAC_DINH, MON_HOC as MON_HOC_MAC_DINH } from "../src/lib/db";
import { PHAN_QUYEN_MAC_DINH, QUYEN } from "../src/lib/permissions";
import { bamMatKhau } from "../src/server/mat-khau";

const KIEU: Record<string, string> = {
  soTuan: "smallint",
  thu: "smallint",
  tiet: "smallint",
  soThuTuTiet: "int",
  soVangCoPhep: "int",
  soVangKhongPhep: "int",
  diemTietDay: "numeric",
  yeuCauDoiMatKhau: "boolean",
  daDoc: "boolean",
  coDeNghiChinhSua: "boolean",
  ngayBatDau: "date",
  ngayKetThuc: "date",
  ngayNghi: "date",
  ngayApDung: "date",
  ngayDay: "date",
  thoiDiem: "timestamptz",
  thoiDiemGui: "timestamptz",
  thoiDiemXuat: "timestamptz",
  thoiDiemXacNhanBGH: "timestamptz",
  thoiDiemXacNhanGVCN: "timestamptz",
  thoiDiemXacNhan: "timestamptz",
  thoiDiemDeNghiSua: "timestamptz",
};
const kieu = (c: string) => KIEU[c] ?? "text";
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

// ------------------------------------------------------------- 02_ham.sql
let ham = `-- =====================================================================
-- Hàm đọc/ghi dữ liệu dùng cho máy chủ của ứng dụng (chỉ khóa service_role được gọi).
-- Chạy sau 01_tao_bang.sql. File này được sinh tự động từ database/tao-sql.ts.
-- =====================================================================

-- Bảng kỹ thuật (bổ sung ngoài PTTKHT): phạm vi sổ tuần BGH trả lại / mở khóa, cần sửa và xác nhận lại.
CREATE TABLE IF NOT EXISTS pham_vi_chinh_sua (
  ma_pham_vi         VARCHAR(40) PRIMARY KEY,
  ma_so_dau_bai      VARCHAR(15) NOT NULL REFERENCES so_dau_bai (ma_so_dau_bai),
  ma_so_dau_bai_tuan VARCHAR(20) NOT NULL REFERENCES so_dau_bai_tuan (ma_so_dau_bai_tuan),
  UNIQUE (ma_so_dau_bai, ma_so_dau_bai_tuan)
);
ALTER TABLE pham_vi_chinh_sua ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON pham_vi_chinh_sua FROM anon, authenticated;
-- Phạm vi của các sổ đang "Yêu cầu chỉnh sửa" có sẵn trước khi có bảng này: các tuần có tiết "Chờ chỉnh sửa".
INSERT INTO pham_vi_chinh_sua (ma_pham_vi, ma_so_dau_bai, ma_so_dau_bai_tuan)
SELECT DISTINCT s.ma_so_dau_bai || '|' || st.ma_so_dau_bai_tuan, s.ma_so_dau_bai, st.ma_so_dau_bai_tuan
FROM so_dau_bai s
JOIN so_dau_bai_tuan st ON st.ma_so_dau_bai = s.ma_so_dau_bai
JOIN tiet_day t ON t.ma_so_dau_bai_tuan = st.ma_so_dau_bai_tuan AND t.trang_thai = 'Chờ chỉnh sửa'
WHERE s.trang_thai = 'Yêu cầu chỉnh sửa'
  AND NOT EXISTS (SELECT 1 FROM pham_vi_chinh_sua p WHERE p.ma_so_dau_bai = s.ma_so_dau_bai)
ON CONFLICT DO NOTHING;

-- Cập nhật 12/2026 (khởi tạo năm học mới): GVCN được để trống, lớp nhớ lớp năm trước,
-- tên lớp không trùng trong một năm học. Chạy lại nhiều lần không sao.
ALTER TABLE lop ALTER COLUMN ma_giao_vien DROP NOT NULL;
ALTER TABLE lop ADD COLUMN IF NOT EXISTS ma_lop_truoc VARCHAR(10) REFERENCES lop (ma_lop) ON DELETE SET NULL;
-- Cập nhật 12/2026: thông báo lưu đường dẫn tới màn hình liên quan.
ALTER TABLE thong_bao ADD COLUMN IF NOT EXISTS lien_ket VARCHAR(255);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'lop_ten_trong_nam') THEN
    IF EXISTS (SELECT 1 FROM lop GROUP BY ma_nam_hoc, ten_lop HAVING count(*) > 1) THEN
      RAISE NOTICE 'Có lớp trùng tên trong cùng năm học; chưa thêm ràng buộc lop_ten_trong_nam.';
    ELSE
      ALTER TABLE lop ADD CONSTRAINT lop_ten_trong_nam UNIQUE (ma_nam_hoc, ten_lop);
    END IF;
  END IF;
END $$;

-- Bảng kỹ thuật: số phiên bản dữ liệu, tăng 1 sau mỗi lần ghi (chống ghi đè khi nhiều người thao tác cùng lúc).
CREATE TABLE IF NOT EXISTS he_thong (
  khoa      SMALLINT PRIMARY KEY DEFAULT 1 CHECK (khoa = 1),
  phien_ban BIGINT   NOT NULL DEFAULT 0
);
INSERT INTO he_thong (khoa, phien_ban) VALUES (1, 0) ON CONFLICT DO NOTHING;
ALTER TABLE he_thong ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON he_thong FROM anon, authenticated;

CREATE OR REPLACE FUNCTION phien_ban() RETURNS bigint
LANGUAGE sql STABLE SET search_path = public AS $$ SELECT phien_ban FROM he_thong WHERE khoa = 1 $$;

-- Đọc toàn bộ dữ liệu (trừ mật khẩu) thành một đối tượng JSON theo tên thuộc tính của ứng dụng.
CREATE OR REPLACE FUNCTION tai_du_lieu() RETURNS jsonb
LANGUAGE sql STABLE SET search_path = public AS $$
SELECT jsonb_build_object(
  'phienBan', (SELECT phien_ban FROM he_thong WHERE khoa = 1),
`;
const phan: string[] = [];
for (const b of THU_TU_BANG) {
  const t = TEN_BANG_CSDL[b];
  if (b === "phanQuyen") {
    phan.push(`  'phanQuyen', (SELECT coalesce(jsonb_agg(jsonb_build_object('maPhanQuyen', p.ma_phan_quyen, 'tenPhanQuyen', p.ten_phan_quyen,
      'quyen', (SELECT coalesce(jsonb_agg(x.ma_quyen ORDER BY x.ma_quyen), '[]'::jsonb) FROM pq_quyen x WHERE x.ma_phan_quyen = p.ma_phan_quyen))), '[]'::jsonb) FROM pq p)`);
    continue;
  }
  const cot = COT[b].map((c) => (c === "matKhau" ? `'matKhau', ''` : `'${c}', ${sangCot(c)}`));
  // jsonb_build_object tối đa 100 tham số → chia nhỏ khi cần
  const nhom: string[] = [];
  for (let i = 0; i < cot.length; i += 40)
    nhom.push(`jsonb_build_object(${cot.slice(i, i + 40).join(", ")})`);
  phan.push(
    `  '${b}', (SELECT coalesce(jsonb_agg(${nhom.join(" || ")} ORDER BY ${sangCot(KHOA[b])}), '[]'::jsonb) FROM ${t})`,
  );
}
ham +=
  phan.join(",\n") +
  `
);
$$;

-- Áp một gói thay đổi {bang: {ghi: [...], xoa: [...]}}:
-- xóa theo thứ tự con → cha, rồi thêm/sửa theo thứ tự cha → con. (Hàm nội bộ, gọi từ hai hàm bên dưới.)
DROP FUNCTION IF EXISTS ap_dung_thay_doi(jsonb);
CREATE OR REPLACE FUNCTION _ap_dung(p jsonb) RETURNS void
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
`;
for (const b of [...THU_TU_BANG].reverse()) {
  const t = TEN_BANG_CSDL[b];
  ham += `  IF p ? '${b}' THEN DELETE FROM ${t} WHERE ${sangCot(KHOA[b])} IN (SELECT jsonb_array_elements_text(p->'${b}'->'xoa')); END IF;\n`;
}
for (const b of THU_TU_BANG) {
  const t = TEN_BANG_CSDL[b];
  const cols = COT[b];
  const k = sangCot(KHOA[b]);
  const dsCot = cols.map(sangCot).join(", ");
  const dinhNghia = cols.map((c) => `${sangCot(c)} ${kieu(c)}`).join(", ");
  const capNhat = cols
    .filter((c) => c !== KHOA[b])
    .map((c) =>
      c === "matKhau"
        ? `mat_khau = CASE WHEN EXCLUDED.mat_khau = '' THEN ${t}.mat_khau ELSE EXCLUDED.mat_khau END`
        : `${sangCot(c)} = EXCLUDED.${sangCot(c)}`,
    )
    .join(", ");
  ham += `  IF p ? '${b}' THEN
    INSERT INTO ${t} (${dsCot})
    SELECT ${dsCot} FROM jsonb_to_recordset(p->'${b}'->'ghi') AS r(${dinhNghia})
    ON CONFLICT (${k}) DO UPDATE SET ${capNhat};\n`;
  if (b === "phanQuyen")
    ham += `    DELETE FROM pq_quyen WHERE ma_phan_quyen IN (SELECT r->>'ma_phan_quyen' FROM jsonb_array_elements(p->'phanQuyen'->'ghi') r);
    INSERT INTO pq_quyen (ma_phan_quyen, ma_quyen)
    SELECT r->>'ma_phan_quyen', jsonb_array_elements_text(r->'quyen') FROM jsonb_array_elements(p->'phanQuyen'->'ghi') r;\n`;
  ham += `  END IF;\n`;
}
ham += `END;
$$;

-- Tăng số phiên bản; nếu phiên bản máy chủ đã đọc không còn là mới nhất thì báo XUNG_DOT để máy chủ làm lại.
CREATE OR REPLACE FUNCTION _tang_phien_ban(p_phien_ban bigint) RETURNS bigint
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v bigint;
BEGIN
  UPDATE he_thong SET phien_ban = phien_ban + 1 WHERE khoa = 1 AND phien_ban = p_phien_ban RETURNING phien_ban INTO v;
  IF v IS NULL THEN RAISE EXCEPTION 'XUNG_DOT' USING ERRCODE = '40001'; END IF;
  RETURN v;
END;
$$;

-- Ghi một gói thay đổi trong MỘT giao dịch.
CREATE OR REPLACE FUNCTION ap_dung_thay_doi(p jsonb, p_phien_ban bigint) RETURNS bigint
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v bigint;
BEGIN
  v := _tang_phien_ban(p_phien_ban);
  PERFORM _ap_dung(p);
  RETURN v;
END;
$$;

-- Gói rất lớn (nạp dữ liệu mẫu, hình thành tiết dạy cả học kỳ) được gửi thành nhiều phần vào bảng tạm,
-- sau đó áp dụng tất cả trong MỘT giao dịch (hoặc ghi hết, hoặc không ghi gì).
CREATE TABLE IF NOT EXISTS goi_tam (
  ma_goi   VARCHAR(40) NOT NULL,
  thu_tu   INT         NOT NULL,
  noi_dung JSONB       NOT NULL,
  tao_luc  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (ma_goi, thu_tu)
);
ALTER TABLE goi_tam ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON goi_tam FROM anon, authenticated;

CREATE OR REPLACE FUNCTION ghi_goi_tam(p_ma_goi text, p_thu_tu int, p jsonb) RETURNS void
LANGUAGE sql SET search_path = public AS $$
  DELETE FROM goi_tam WHERE tao_luc < now() - interval '1 hour';
  INSERT INTO goi_tam (ma_goi, thu_tu, noi_dung) VALUES (p_ma_goi, p_thu_tu, p);
$$;

CREATE OR REPLACE FUNCTION ap_dung_goi_tam(p_ma_goi text, p_phien_ban bigint) RETURNS bigint
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v bigint; r record;
BEGIN
  v := _tang_phien_ban(p_phien_ban);
  FOR r IN SELECT noi_dung FROM goi_tam WHERE ma_goi = p_ma_goi ORDER BY thu_tu LOOP
    PERFORM _ap_dung(r.noi_dung);
  END LOOP;
  DELETE FROM goi_tam WHERE ma_goi = p_ma_goi;
  RETURN v;
END;
$$;

-- Lấy mật khẩu đã băm theo tên đăng nhập (dùng khi đăng nhập / đổi mật khẩu).
CREATE OR REPLACE FUNCTION lay_mat_khau(p_ten text) RETURNS TABLE (ma_tai_khoan text, mat_khau text, trang_thai text)
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT ma_tai_khoan, mat_khau, trang_thai FROM tai_khoan WHERE ten_dang_nhap = lower(p_ten) OR ma_tai_khoan = p_ten;
$$;

REVOKE ALL ON FUNCTION phien_ban() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION tai_du_lieu() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION ap_dung_thay_doi(jsonb, bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION _ap_dung(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION _tang_phien_ban(bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION ghi_goi_tam(text, int, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION ap_dung_goi_tam(text, bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION lay_mat_khau(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION tai_du_lieu() TO service_role;
GRANT EXECUTE ON FUNCTION phien_ban() TO service_role;
GRANT EXECUTE ON FUNCTION ap_dung_thay_doi(jsonb, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION _ap_dung(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION _tang_phien_ban(bigint) TO service_role;
GRANT EXECUTE ON FUNCTION ghi_goi_tam(text, int, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION ap_dung_goi_tam(text, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION lay_mat_khau(text) TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
`;
writeFileSync("database/02_ham.sql", ham);

// ------------------------------------------------------------- 03_du_lieu_khoi_tao.sql
const main = async () => {
  const mk = await bamMatKhau("KhuongMai@2026");
  const s = `-- =====================================================================
-- Dữ liệu khởi tạo: phân quyền, quyền, khối, môn học và tài khoản Quản trị viên đầu tiên.
-- Tài khoản: admin / KhuongMai@2026 (bắt buộc đổi mật khẩu ở lần đăng nhập đầu).
-- Chạy sau 02_ham.sql. File này được sinh tự động từ database/tao-sql.ts.
-- =====================================================================
INSERT INTO pq (ma_phan_quyen, ten_phan_quyen) VALUES
${PHAN_QUYEN_MAC_DINH.map((p) => `  (${q(p.maPhanQuyen)}, ${q(p.tenPhanQuyen)})`).join(",\n")};

INSERT INTO quyen (ma_quyen, ten_quyen, ten_nhom_chuc_nang, mo_ta) VALUES
${QUYEN.map((x) => `  (${q(MA_QUYEN[x.maQuyen])}, ${q(x.tenQuyen)}, ${q(x.tenNhomChucNang)}, ${q(x.moTa)})`).join(",\n")};

INSERT INTO pq_quyen (ma_phan_quyen, ma_quyen) VALUES
${PHAN_QUYEN_MAC_DINH.flatMap((p) => p.quyen.map((k) => `  (${q(p.maPhanQuyen)}, ${q(MA_QUYEN[k])})`)).join(",\n")};

INSERT INTO khoi (ma_khoi, ten_khoi) VALUES
${KHOI_MAC_DINH.map((k) => `  (${q(k.maKhoi)}, ${q(k.tenKhoi)})`).join(",\n")};

INSERT INTO mon_hoc (ma_mon_hoc, ten_mon_hoc) VALUES
${MON_HOC_MAC_DINH.map((m) => `  (${q(m.maMonHoc)}, ${q(m.tenMonHoc)})`).join(",\n")};

INSERT INTO tai_khoan (ma_tai_khoan, ten_dang_nhap, mat_khau, so_dien_thoai, trang_thai, yeu_cau_doi_mat_khau, ma_phan_quyen)
VALUES ('TK001', 'admin', ${q(mk)}, '0912000001', 'Hoạt động', TRUE, 'QTV');
INSERT INTO giao_vien (ma_giao_vien, ten_giao_vien, ma_tai_khoan) VALUES ('GV001', 'Quản trị viên hệ thống', 'TK001');
`;
  writeFileSync("database/03_du_lieu_khoi_tao.sql", s);
  console.log("ok");
};
void main();
