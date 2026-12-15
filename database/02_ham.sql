-- =====================================================================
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
  'phanQuyen', (SELECT coalesce(jsonb_agg(jsonb_build_object('maPhanQuyen', p.ma_phan_quyen, 'tenPhanQuyen', p.ten_phan_quyen,
      'quyen', (SELECT coalesce(jsonb_agg(x.ma_quyen ORDER BY x.ma_quyen), '[]'::jsonb) FROM pq_quyen x WHERE x.ma_phan_quyen = p.ma_phan_quyen))), '[]'::jsonb) FROM pq p),
  'taiKhoan', (SELECT coalesce(jsonb_agg(jsonb_build_object('maTaiKhoan', ma_tai_khoan, 'tenDangNhap', ten_dang_nhap, 'matKhau', '', 'soDienThoai', so_dien_thoai, 'trangThai', trang_thai, 'yeuCauDoiMatKhau', yeu_cau_doi_mat_khau, 'maPhanQuyen', ma_phan_quyen) ORDER BY ma_tai_khoan), '[]'::jsonb) FROM tai_khoan),
  'giaoVien', (SELECT coalesce(jsonb_agg(jsonb_build_object('maGiaoVien', ma_giao_vien, 'tenGiaoVien', ten_giao_vien, 'maTaiKhoan', ma_tai_khoan) ORDER BY ma_giao_vien), '[]'::jsonb) FROM giao_vien),
  'nhatKy', (SELECT coalesce(jsonb_agg(jsonb_build_object('maNhatKy', ma_nhat_ky, 'thoiDiem', thoi_diem, 'hanhDong', hanh_dong, 'doiTuong', doi_tuong, 'maDoiTuong', ma_doi_tuong, 'noiDung', noi_dung, 'maTaiKhoan', ma_tai_khoan) ORDER BY ma_nhat_ky), '[]'::jsonb) FROM nhat_ky_thao_tac),
  'thongBao', (SELECT coalesce(jsonb_agg(jsonb_build_object('maThongBao', ma_thong_bao, 'tieuDe', tieu_de, 'noiDung', noi_dung, 'thoiDiemGui', thoi_diem_gui, 'daDoc', da_doc, 'lienKet', lien_ket, 'maTaiKhoan', ma_tai_khoan) ORDER BY ma_thong_bao), '[]'::jsonb) FROM thong_bao),
  'lichSuXuat', (SELECT coalesce(jsonb_agg(jsonb_build_object('maLichSu', ma_lich_su, 'loaiBaoCao', loai_bao_cao, 'phamViDuLieu', pham_vi_du_lieu, 'dinhDangTep', dinh_dang_tep, 'tenTep', ten_tep, 'thoiDiemXuat', thoi_diem_xuat, 'maTaiKhoan', ma_tai_khoan) ORDER BY ma_lich_su), '[]'::jsonb) FROM lich_su_xuat_bao_cao),
  'namHoc', (SELECT coalesce(jsonb_agg(jsonb_build_object('maNamHoc', ma_nam_hoc, 'tenNamHoc', ten_nam_hoc, 'ngayBatDau', ngay_bat_dau, 'ngayKetThuc', ngay_ket_thuc, 'trangThai', trang_thai) ORDER BY ma_nam_hoc), '[]'::jsonb) FROM nam_hoc),
  'hocKy', (SELECT coalesce(jsonb_agg(jsonb_build_object('maHocKy', ma_hoc_ky, 'tenHocKy', ten_hoc_ky, 'ngayBatDau', ngay_bat_dau, 'ngayKetThuc', ngay_ket_thuc, 'trangThai', trang_thai, 'maNamHoc', ma_nam_hoc) ORDER BY ma_hoc_ky), '[]'::jsonb) FROM hoc_ky),
  'tuanHoc', (SELECT coalesce(jsonb_agg(jsonb_build_object('maTuanHoc', ma_tuan_hoc, 'soTuan', so_tuan, 'ngayBatDau', ngay_bat_dau, 'ngayKetThuc', ngay_ket_thuc, 'maHocKy', ma_hoc_ky) ORDER BY ma_tuan_hoc), '[]'::jsonb) FROM tuan_hoc),
  'ngayNghi', (SELECT coalesce(jsonb_agg(jsonb_build_object('maNgayNghi', ma_ngay_nghi, 'ngayNghi', ngay_nghi, 'lyDo', ly_do, 'maNamHoc', ma_nam_hoc) ORDER BY ma_ngay_nghi), '[]'::jsonb) FROM ngay_nghi),
  'khoi', (SELECT coalesce(jsonb_agg(jsonb_build_object('maKhoi', ma_khoi, 'tenKhoi', ten_khoi) ORDER BY ma_khoi), '[]'::jsonb) FROM khoi),
  'lop', (SELECT coalesce(jsonb_agg(jsonb_build_object('maLop', ma_lop, 'tenLop', ten_lop, 'maKhoi', ma_khoi, 'maNamHoc', ma_nam_hoc, 'maGiaoVien', ma_giao_vien, 'maLopTruoc', ma_lop_truoc) ORDER BY ma_lop), '[]'::jsonb) FROM lop),
  'monHoc', (SELECT coalesce(jsonb_agg(jsonb_build_object('maMonHoc', ma_mon_hoc, 'tenMonHoc', ten_mon_hoc) ORDER BY ma_mon_hoc), '[]'::jsonb) FROM mon_hoc),
  'ppct', (SELECT coalesce(jsonb_agg(jsonb_build_object('maPPCT', ma_ppct, 'tepPPCT', tep_ppct, 'maHocKy', ma_hoc_ky, 'maKhoi', ma_khoi, 'maMonHoc', ma_mon_hoc) ORDER BY ma_ppct), '[]'::jsonb) FROM ppct),
  'chiTietPPCT', (SELECT coalesce(jsonb_agg(jsonb_build_object('maChiTietPPCT', ma_chi_tiet_ppct, 'soThuTuTiet', so_thu_tu_tiet, 'noiDungBaiDay', noi_dung_bai_day, 'maPPCT', ma_ppct) ORDER BY ma_chi_tiet_ppct), '[]'::jsonb) FROM chi_tiet_ppct),
  'tkb', (SELECT coalesce(jsonb_agg(jsonb_build_object('maTKB', ma_tkb, 'tepTKB', tep_tkb, 'ngayApDung', ngay_ap_dung, 'maHocKy', ma_hoc_ky) ORDER BY ma_tkb), '[]'::jsonb) FROM tkb),
  'chiTietTKB', (SELECT coalesce(jsonb_agg(jsonb_build_object('maChiTietTKB', ma_chi_tiet_tkb, 'thu', thu, 'tiet', tiet, 'maTKB', ma_tkb, 'maLop', ma_lop, 'maMonHoc', ma_mon_hoc, 'maGiaoVien', ma_giao_vien) ORDER BY ma_chi_tiet_tkb), '[]'::jsonb) FROM chi_tiet_tkb),
  'soDauBai', (SELECT coalesce(jsonb_agg(jsonb_build_object('maSoDauBai', ma_so_dau_bai, 'trangThai', trang_thai, 'lyDo', ly_do, 'thoiDiemXacNhanBGH', thoi_diem_xac_nhan_bgh, 'maLop', ma_lop, 'maTaiKhoan', ma_tai_khoan) ORDER BY ma_so_dau_bai), '[]'::jsonb) FROM so_dau_bai),
  'soDauBaiTuan', (SELECT coalesce(jsonb_agg(jsonb_build_object('maSoDauBaiTuan', ma_so_dau_bai_tuan, 'trangThai', trang_thai, 'thoiDiemXacNhanGVCN', thoi_diem_xac_nhan_gvcn, 'maSoDauBai', ma_so_dau_bai, 'maTuanHoc', ma_tuan_hoc) ORDER BY ma_so_dau_bai_tuan), '[]'::jsonb) FROM so_dau_bai_tuan),
  'tietDay', (SELECT coalesce(jsonb_agg(jsonb_build_object('maTietDay', ma_tiet_day, 'ngayDay', ngay_day, 'soVangCoPhep', so_vang_co_phep, 'soVangKhongPhep', so_vang_khong_phep, 'nhanXet', nhan_xet, 'diemTietDay', diem_tiet_day, 'xepLoai', xep_loai, 'trangThai', trang_thai, 'thoiDiemXacNhan', thoi_diem_xac_nhan, 'coDeNghiChinhSua', co_de_nghi_chinh_sua, 'lyDoDeNghiSua', ly_do_de_nghi_sua, 'thoiDiemDeNghiSua', thoi_diem_de_nghi_sua, 'lyDoChinhSua', ly_do_chinh_sua, 'maChiTietTKB', ma_chi_tiet_tkb, 'maChiTietPPCT', ma_chi_tiet_ppct, 'maGiaoVien', ma_giao_vien, 'maSoDauBaiTuan', ma_so_dau_bai_tuan) ORDER BY ma_tiet_day), '[]'::jsonb) FROM tiet_day),
  'phamViChinhSua', (SELECT coalesce(jsonb_agg(jsonb_build_object('maPhamVi', ma_pham_vi, 'maSoDauBai', ma_so_dau_bai, 'maSoDauBaiTuan', ma_so_dau_bai_tuan) ORDER BY ma_pham_vi), '[]'::jsonb) FROM pham_vi_chinh_sua)
);
$$;

-- Áp một gói thay đổi {bang: {ghi: [...], xoa: [...]}}:
-- xóa theo thứ tự con → cha, rồi thêm/sửa theo thứ tự cha → con. (Hàm nội bộ, gọi từ hai hàm bên dưới.)
DROP FUNCTION IF EXISTS ap_dung_thay_doi(jsonb);
CREATE OR REPLACE FUNCTION _ap_dung(p jsonb) RETURNS void
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF p ? 'phamViChinhSua' THEN DELETE FROM pham_vi_chinh_sua WHERE ma_pham_vi IN (SELECT jsonb_array_elements_text(p->'phamViChinhSua'->'xoa')); END IF;
  IF p ? 'tietDay' THEN DELETE FROM tiet_day WHERE ma_tiet_day IN (SELECT jsonb_array_elements_text(p->'tietDay'->'xoa')); END IF;
  IF p ? 'soDauBaiTuan' THEN DELETE FROM so_dau_bai_tuan WHERE ma_so_dau_bai_tuan IN (SELECT jsonb_array_elements_text(p->'soDauBaiTuan'->'xoa')); END IF;
  IF p ? 'soDauBai' THEN DELETE FROM so_dau_bai WHERE ma_so_dau_bai IN (SELECT jsonb_array_elements_text(p->'soDauBai'->'xoa')); END IF;
  IF p ? 'chiTietTKB' THEN DELETE FROM chi_tiet_tkb WHERE ma_chi_tiet_tkb IN (SELECT jsonb_array_elements_text(p->'chiTietTKB'->'xoa')); END IF;
  IF p ? 'tkb' THEN DELETE FROM tkb WHERE ma_tkb IN (SELECT jsonb_array_elements_text(p->'tkb'->'xoa')); END IF;
  IF p ? 'chiTietPPCT' THEN DELETE FROM chi_tiet_ppct WHERE ma_chi_tiet_ppct IN (SELECT jsonb_array_elements_text(p->'chiTietPPCT'->'xoa')); END IF;
  IF p ? 'ppct' THEN DELETE FROM ppct WHERE ma_ppct IN (SELECT jsonb_array_elements_text(p->'ppct'->'xoa')); END IF;
  IF p ? 'monHoc' THEN DELETE FROM mon_hoc WHERE ma_mon_hoc IN (SELECT jsonb_array_elements_text(p->'monHoc'->'xoa')); END IF;
  IF p ? 'lop' THEN DELETE FROM lop WHERE ma_lop IN (SELECT jsonb_array_elements_text(p->'lop'->'xoa')); END IF;
  IF p ? 'khoi' THEN DELETE FROM khoi WHERE ma_khoi IN (SELECT jsonb_array_elements_text(p->'khoi'->'xoa')); END IF;
  IF p ? 'ngayNghi' THEN DELETE FROM ngay_nghi WHERE ma_ngay_nghi IN (SELECT jsonb_array_elements_text(p->'ngayNghi'->'xoa')); END IF;
  IF p ? 'tuanHoc' THEN DELETE FROM tuan_hoc WHERE ma_tuan_hoc IN (SELECT jsonb_array_elements_text(p->'tuanHoc'->'xoa')); END IF;
  IF p ? 'hocKy' THEN DELETE FROM hoc_ky WHERE ma_hoc_ky IN (SELECT jsonb_array_elements_text(p->'hocKy'->'xoa')); END IF;
  IF p ? 'namHoc' THEN DELETE FROM nam_hoc WHERE ma_nam_hoc IN (SELECT jsonb_array_elements_text(p->'namHoc'->'xoa')); END IF;
  IF p ? 'lichSuXuat' THEN DELETE FROM lich_su_xuat_bao_cao WHERE ma_lich_su IN (SELECT jsonb_array_elements_text(p->'lichSuXuat'->'xoa')); END IF;
  IF p ? 'thongBao' THEN DELETE FROM thong_bao WHERE ma_thong_bao IN (SELECT jsonb_array_elements_text(p->'thongBao'->'xoa')); END IF;
  IF p ? 'nhatKy' THEN DELETE FROM nhat_ky_thao_tac WHERE ma_nhat_ky IN (SELECT jsonb_array_elements_text(p->'nhatKy'->'xoa')); END IF;
  IF p ? 'giaoVien' THEN DELETE FROM giao_vien WHERE ma_giao_vien IN (SELECT jsonb_array_elements_text(p->'giaoVien'->'xoa')); END IF;
  IF p ? 'taiKhoan' THEN DELETE FROM tai_khoan WHERE ma_tai_khoan IN (SELECT jsonb_array_elements_text(p->'taiKhoan'->'xoa')); END IF;
  IF p ? 'phanQuyen' THEN DELETE FROM pq WHERE ma_phan_quyen IN (SELECT jsonb_array_elements_text(p->'phanQuyen'->'xoa')); END IF;
  IF p ? 'phanQuyen' THEN
    INSERT INTO pq (ma_phan_quyen, ten_phan_quyen)
    SELECT ma_phan_quyen, ten_phan_quyen FROM jsonb_to_recordset(p->'phanQuyen'->'ghi') AS r(ma_phan_quyen text, ten_phan_quyen text)
    ON CONFLICT (ma_phan_quyen) DO UPDATE SET ten_phan_quyen = EXCLUDED.ten_phan_quyen;
    DELETE FROM pq_quyen WHERE ma_phan_quyen IN (SELECT r->>'ma_phan_quyen' FROM jsonb_array_elements(p->'phanQuyen'->'ghi') r);
    INSERT INTO pq_quyen (ma_phan_quyen, ma_quyen)
    SELECT r->>'ma_phan_quyen', jsonb_array_elements_text(r->'quyen') FROM jsonb_array_elements(p->'phanQuyen'->'ghi') r;
  END IF;
  IF p ? 'taiKhoan' THEN
    INSERT INTO tai_khoan (ma_tai_khoan, ten_dang_nhap, mat_khau, so_dien_thoai, trang_thai, yeu_cau_doi_mat_khau, ma_phan_quyen)
    SELECT ma_tai_khoan, ten_dang_nhap, mat_khau, so_dien_thoai, trang_thai, yeu_cau_doi_mat_khau, ma_phan_quyen FROM jsonb_to_recordset(p->'taiKhoan'->'ghi') AS r(ma_tai_khoan text, ten_dang_nhap text, mat_khau text, so_dien_thoai text, trang_thai text, yeu_cau_doi_mat_khau boolean, ma_phan_quyen text)
    ON CONFLICT (ma_tai_khoan) DO UPDATE SET ten_dang_nhap = EXCLUDED.ten_dang_nhap, mat_khau = CASE WHEN EXCLUDED.mat_khau = '' THEN tai_khoan.mat_khau ELSE EXCLUDED.mat_khau END, so_dien_thoai = EXCLUDED.so_dien_thoai, trang_thai = EXCLUDED.trang_thai, yeu_cau_doi_mat_khau = EXCLUDED.yeu_cau_doi_mat_khau, ma_phan_quyen = EXCLUDED.ma_phan_quyen;
  END IF;
  IF p ? 'giaoVien' THEN
    INSERT INTO giao_vien (ma_giao_vien, ten_giao_vien, ma_tai_khoan)
    SELECT ma_giao_vien, ten_giao_vien, ma_tai_khoan FROM jsonb_to_recordset(p->'giaoVien'->'ghi') AS r(ma_giao_vien text, ten_giao_vien text, ma_tai_khoan text)
    ON CONFLICT (ma_giao_vien) DO UPDATE SET ten_giao_vien = EXCLUDED.ten_giao_vien, ma_tai_khoan = EXCLUDED.ma_tai_khoan;
  END IF;
  IF p ? 'nhatKy' THEN
    INSERT INTO nhat_ky_thao_tac (ma_nhat_ky, thoi_diem, hanh_dong, doi_tuong, ma_doi_tuong, noi_dung, ma_tai_khoan)
    SELECT ma_nhat_ky, thoi_diem, hanh_dong, doi_tuong, ma_doi_tuong, noi_dung, ma_tai_khoan FROM jsonb_to_recordset(p->'nhatKy'->'ghi') AS r(ma_nhat_ky text, thoi_diem timestamptz, hanh_dong text, doi_tuong text, ma_doi_tuong text, noi_dung text, ma_tai_khoan text)
    ON CONFLICT (ma_nhat_ky) DO UPDATE SET thoi_diem = EXCLUDED.thoi_diem, hanh_dong = EXCLUDED.hanh_dong, doi_tuong = EXCLUDED.doi_tuong, ma_doi_tuong = EXCLUDED.ma_doi_tuong, noi_dung = EXCLUDED.noi_dung, ma_tai_khoan = EXCLUDED.ma_tai_khoan;
  END IF;
  IF p ? 'thongBao' THEN
    INSERT INTO thong_bao (ma_thong_bao, tieu_de, noi_dung, thoi_diem_gui, da_doc, lien_ket, ma_tai_khoan)
    SELECT ma_thong_bao, tieu_de, noi_dung, thoi_diem_gui, da_doc, lien_ket, ma_tai_khoan FROM jsonb_to_recordset(p->'thongBao'->'ghi') AS r(ma_thong_bao text, tieu_de text, noi_dung text, thoi_diem_gui timestamptz, da_doc boolean, lien_ket text, ma_tai_khoan text)
    ON CONFLICT (ma_thong_bao) DO UPDATE SET tieu_de = EXCLUDED.tieu_de, noi_dung = EXCLUDED.noi_dung, thoi_diem_gui = EXCLUDED.thoi_diem_gui, da_doc = EXCLUDED.da_doc, lien_ket = EXCLUDED.lien_ket, ma_tai_khoan = EXCLUDED.ma_tai_khoan;
  END IF;
  IF p ? 'lichSuXuat' THEN
    INSERT INTO lich_su_xuat_bao_cao (ma_lich_su, loai_bao_cao, pham_vi_du_lieu, dinh_dang_tep, ten_tep, thoi_diem_xuat, ma_tai_khoan)
    SELECT ma_lich_su, loai_bao_cao, pham_vi_du_lieu, dinh_dang_tep, ten_tep, thoi_diem_xuat, ma_tai_khoan FROM jsonb_to_recordset(p->'lichSuXuat'->'ghi') AS r(ma_lich_su text, loai_bao_cao text, pham_vi_du_lieu text, dinh_dang_tep text, ten_tep text, thoi_diem_xuat timestamptz, ma_tai_khoan text)
    ON CONFLICT (ma_lich_su) DO UPDATE SET loai_bao_cao = EXCLUDED.loai_bao_cao, pham_vi_du_lieu = EXCLUDED.pham_vi_du_lieu, dinh_dang_tep = EXCLUDED.dinh_dang_tep, ten_tep = EXCLUDED.ten_tep, thoi_diem_xuat = EXCLUDED.thoi_diem_xuat, ma_tai_khoan = EXCLUDED.ma_tai_khoan;
  END IF;
  IF p ? 'namHoc' THEN
    INSERT INTO nam_hoc (ma_nam_hoc, ten_nam_hoc, ngay_bat_dau, ngay_ket_thuc, trang_thai)
    SELECT ma_nam_hoc, ten_nam_hoc, ngay_bat_dau, ngay_ket_thuc, trang_thai FROM jsonb_to_recordset(p->'namHoc'->'ghi') AS r(ma_nam_hoc text, ten_nam_hoc text, ngay_bat_dau date, ngay_ket_thuc date, trang_thai text)
    ON CONFLICT (ma_nam_hoc) DO UPDATE SET ten_nam_hoc = EXCLUDED.ten_nam_hoc, ngay_bat_dau = EXCLUDED.ngay_bat_dau, ngay_ket_thuc = EXCLUDED.ngay_ket_thuc, trang_thai = EXCLUDED.trang_thai;
  END IF;
  IF p ? 'hocKy' THEN
    INSERT INTO hoc_ky (ma_hoc_ky, ten_hoc_ky, ngay_bat_dau, ngay_ket_thuc, trang_thai, ma_nam_hoc)
    SELECT ma_hoc_ky, ten_hoc_ky, ngay_bat_dau, ngay_ket_thuc, trang_thai, ma_nam_hoc FROM jsonb_to_recordset(p->'hocKy'->'ghi') AS r(ma_hoc_ky text, ten_hoc_ky text, ngay_bat_dau date, ngay_ket_thuc date, trang_thai text, ma_nam_hoc text)
    ON CONFLICT (ma_hoc_ky) DO UPDATE SET ten_hoc_ky = EXCLUDED.ten_hoc_ky, ngay_bat_dau = EXCLUDED.ngay_bat_dau, ngay_ket_thuc = EXCLUDED.ngay_ket_thuc, trang_thai = EXCLUDED.trang_thai, ma_nam_hoc = EXCLUDED.ma_nam_hoc;
  END IF;
  IF p ? 'tuanHoc' THEN
    INSERT INTO tuan_hoc (ma_tuan_hoc, so_tuan, ngay_bat_dau, ngay_ket_thuc, ma_hoc_ky)
    SELECT ma_tuan_hoc, so_tuan, ngay_bat_dau, ngay_ket_thuc, ma_hoc_ky FROM jsonb_to_recordset(p->'tuanHoc'->'ghi') AS r(ma_tuan_hoc text, so_tuan smallint, ngay_bat_dau date, ngay_ket_thuc date, ma_hoc_ky text)
    ON CONFLICT (ma_tuan_hoc) DO UPDATE SET so_tuan = EXCLUDED.so_tuan, ngay_bat_dau = EXCLUDED.ngay_bat_dau, ngay_ket_thuc = EXCLUDED.ngay_ket_thuc, ma_hoc_ky = EXCLUDED.ma_hoc_ky;
  END IF;
  IF p ? 'ngayNghi' THEN
    INSERT INTO ngay_nghi (ma_ngay_nghi, ngay_nghi, ly_do, ma_nam_hoc)
    SELECT ma_ngay_nghi, ngay_nghi, ly_do, ma_nam_hoc FROM jsonb_to_recordset(p->'ngayNghi'->'ghi') AS r(ma_ngay_nghi text, ngay_nghi date, ly_do text, ma_nam_hoc text)
    ON CONFLICT (ma_ngay_nghi) DO UPDATE SET ngay_nghi = EXCLUDED.ngay_nghi, ly_do = EXCLUDED.ly_do, ma_nam_hoc = EXCLUDED.ma_nam_hoc;
  END IF;
  IF p ? 'khoi' THEN
    INSERT INTO khoi (ma_khoi, ten_khoi)
    SELECT ma_khoi, ten_khoi FROM jsonb_to_recordset(p->'khoi'->'ghi') AS r(ma_khoi text, ten_khoi text)
    ON CONFLICT (ma_khoi) DO UPDATE SET ten_khoi = EXCLUDED.ten_khoi;
  END IF;
  IF p ? 'lop' THEN
    INSERT INTO lop (ma_lop, ten_lop, ma_khoi, ma_nam_hoc, ma_giao_vien, ma_lop_truoc)
    SELECT ma_lop, ten_lop, ma_khoi, ma_nam_hoc, ma_giao_vien, ma_lop_truoc FROM jsonb_to_recordset(p->'lop'->'ghi') AS r(ma_lop text, ten_lop text, ma_khoi text, ma_nam_hoc text, ma_giao_vien text, ma_lop_truoc text)
    ON CONFLICT (ma_lop) DO UPDATE SET ten_lop = EXCLUDED.ten_lop, ma_khoi = EXCLUDED.ma_khoi, ma_nam_hoc = EXCLUDED.ma_nam_hoc, ma_giao_vien = EXCLUDED.ma_giao_vien, ma_lop_truoc = EXCLUDED.ma_lop_truoc;
  END IF;
  IF p ? 'monHoc' THEN
    INSERT INTO mon_hoc (ma_mon_hoc, ten_mon_hoc)
    SELECT ma_mon_hoc, ten_mon_hoc FROM jsonb_to_recordset(p->'monHoc'->'ghi') AS r(ma_mon_hoc text, ten_mon_hoc text)
    ON CONFLICT (ma_mon_hoc) DO UPDATE SET ten_mon_hoc = EXCLUDED.ten_mon_hoc;
  END IF;
  IF p ? 'ppct' THEN
    INSERT INTO ppct (ma_ppct, tep_ppct, ma_hoc_ky, ma_khoi, ma_mon_hoc)
    SELECT ma_ppct, tep_ppct, ma_hoc_ky, ma_khoi, ma_mon_hoc FROM jsonb_to_recordset(p->'ppct'->'ghi') AS r(ma_ppct text, tep_ppct text, ma_hoc_ky text, ma_khoi text, ma_mon_hoc text)
    ON CONFLICT (ma_ppct) DO UPDATE SET tep_ppct = EXCLUDED.tep_ppct, ma_hoc_ky = EXCLUDED.ma_hoc_ky, ma_khoi = EXCLUDED.ma_khoi, ma_mon_hoc = EXCLUDED.ma_mon_hoc;
  END IF;
  IF p ? 'chiTietPPCT' THEN
    INSERT INTO chi_tiet_ppct (ma_chi_tiet_ppct, so_thu_tu_tiet, noi_dung_bai_day, ma_ppct)
    SELECT ma_chi_tiet_ppct, so_thu_tu_tiet, noi_dung_bai_day, ma_ppct FROM jsonb_to_recordset(p->'chiTietPPCT'->'ghi') AS r(ma_chi_tiet_ppct text, so_thu_tu_tiet int, noi_dung_bai_day text, ma_ppct text)
    ON CONFLICT (ma_chi_tiet_ppct) DO UPDATE SET so_thu_tu_tiet = EXCLUDED.so_thu_tu_tiet, noi_dung_bai_day = EXCLUDED.noi_dung_bai_day, ma_ppct = EXCLUDED.ma_ppct;
  END IF;
  IF p ? 'tkb' THEN
    INSERT INTO tkb (ma_tkb, tep_tkb, ngay_ap_dung, ma_hoc_ky)
    SELECT ma_tkb, tep_tkb, ngay_ap_dung, ma_hoc_ky FROM jsonb_to_recordset(p->'tkb'->'ghi') AS r(ma_tkb text, tep_tkb text, ngay_ap_dung date, ma_hoc_ky text)
    ON CONFLICT (ma_tkb) DO UPDATE SET tep_tkb = EXCLUDED.tep_tkb, ngay_ap_dung = EXCLUDED.ngay_ap_dung, ma_hoc_ky = EXCLUDED.ma_hoc_ky;
  END IF;
  IF p ? 'chiTietTKB' THEN
    INSERT INTO chi_tiet_tkb (ma_chi_tiet_tkb, thu, tiet, ma_tkb, ma_lop, ma_mon_hoc, ma_giao_vien)
    SELECT ma_chi_tiet_tkb, thu, tiet, ma_tkb, ma_lop, ma_mon_hoc, ma_giao_vien FROM jsonb_to_recordset(p->'chiTietTKB'->'ghi') AS r(ma_chi_tiet_tkb text, thu smallint, tiet smallint, ma_tkb text, ma_lop text, ma_mon_hoc text, ma_giao_vien text)
    ON CONFLICT (ma_chi_tiet_tkb) DO UPDATE SET thu = EXCLUDED.thu, tiet = EXCLUDED.tiet, ma_tkb = EXCLUDED.ma_tkb, ma_lop = EXCLUDED.ma_lop, ma_mon_hoc = EXCLUDED.ma_mon_hoc, ma_giao_vien = EXCLUDED.ma_giao_vien;
  END IF;
  IF p ? 'soDauBai' THEN
    INSERT INTO so_dau_bai (ma_so_dau_bai, trang_thai, ly_do, thoi_diem_xac_nhan_bgh, ma_lop, ma_tai_khoan)
    SELECT ma_so_dau_bai, trang_thai, ly_do, thoi_diem_xac_nhan_bgh, ma_lop, ma_tai_khoan FROM jsonb_to_recordset(p->'soDauBai'->'ghi') AS r(ma_so_dau_bai text, trang_thai text, ly_do text, thoi_diem_xac_nhan_bgh timestamptz, ma_lop text, ma_tai_khoan text)
    ON CONFLICT (ma_so_dau_bai) DO UPDATE SET trang_thai = EXCLUDED.trang_thai, ly_do = EXCLUDED.ly_do, thoi_diem_xac_nhan_bgh = EXCLUDED.thoi_diem_xac_nhan_bgh, ma_lop = EXCLUDED.ma_lop, ma_tai_khoan = EXCLUDED.ma_tai_khoan;
  END IF;
  IF p ? 'soDauBaiTuan' THEN
    INSERT INTO so_dau_bai_tuan (ma_so_dau_bai_tuan, trang_thai, thoi_diem_xac_nhan_gvcn, ma_so_dau_bai, ma_tuan_hoc)
    SELECT ma_so_dau_bai_tuan, trang_thai, thoi_diem_xac_nhan_gvcn, ma_so_dau_bai, ma_tuan_hoc FROM jsonb_to_recordset(p->'soDauBaiTuan'->'ghi') AS r(ma_so_dau_bai_tuan text, trang_thai text, thoi_diem_xac_nhan_gvcn timestamptz, ma_so_dau_bai text, ma_tuan_hoc text)
    ON CONFLICT (ma_so_dau_bai_tuan) DO UPDATE SET trang_thai = EXCLUDED.trang_thai, thoi_diem_xac_nhan_gvcn = EXCLUDED.thoi_diem_xac_nhan_gvcn, ma_so_dau_bai = EXCLUDED.ma_so_dau_bai, ma_tuan_hoc = EXCLUDED.ma_tuan_hoc;
  END IF;
  IF p ? 'tietDay' THEN
    INSERT INTO tiet_day (ma_tiet_day, ngay_day, so_vang_co_phep, so_vang_khong_phep, nhan_xet, diem_tiet_day, xep_loai, trang_thai, thoi_diem_xac_nhan, co_de_nghi_chinh_sua, ly_do_de_nghi_sua, thoi_diem_de_nghi_sua, ly_do_chinh_sua, ma_chi_tiet_tkb, ma_chi_tiet_ppct, ma_giao_vien, ma_so_dau_bai_tuan)
    SELECT ma_tiet_day, ngay_day, so_vang_co_phep, so_vang_khong_phep, nhan_xet, diem_tiet_day, xep_loai, trang_thai, thoi_diem_xac_nhan, co_de_nghi_chinh_sua, ly_do_de_nghi_sua, thoi_diem_de_nghi_sua, ly_do_chinh_sua, ma_chi_tiet_tkb, ma_chi_tiet_ppct, ma_giao_vien, ma_so_dau_bai_tuan FROM jsonb_to_recordset(p->'tietDay'->'ghi') AS r(ma_tiet_day text, ngay_day date, so_vang_co_phep int, so_vang_khong_phep int, nhan_xet text, diem_tiet_day numeric, xep_loai text, trang_thai text, thoi_diem_xac_nhan timestamptz, co_de_nghi_chinh_sua boolean, ly_do_de_nghi_sua text, thoi_diem_de_nghi_sua timestamptz, ly_do_chinh_sua text, ma_chi_tiet_tkb text, ma_chi_tiet_ppct text, ma_giao_vien text, ma_so_dau_bai_tuan text)
    ON CONFLICT (ma_tiet_day) DO UPDATE SET ngay_day = EXCLUDED.ngay_day, so_vang_co_phep = EXCLUDED.so_vang_co_phep, so_vang_khong_phep = EXCLUDED.so_vang_khong_phep, nhan_xet = EXCLUDED.nhan_xet, diem_tiet_day = EXCLUDED.diem_tiet_day, xep_loai = EXCLUDED.xep_loai, trang_thai = EXCLUDED.trang_thai, thoi_diem_xac_nhan = EXCLUDED.thoi_diem_xac_nhan, co_de_nghi_chinh_sua = EXCLUDED.co_de_nghi_chinh_sua, ly_do_de_nghi_sua = EXCLUDED.ly_do_de_nghi_sua, thoi_diem_de_nghi_sua = EXCLUDED.thoi_diem_de_nghi_sua, ly_do_chinh_sua = EXCLUDED.ly_do_chinh_sua, ma_chi_tiet_tkb = EXCLUDED.ma_chi_tiet_tkb, ma_chi_tiet_ppct = EXCLUDED.ma_chi_tiet_ppct, ma_giao_vien = EXCLUDED.ma_giao_vien, ma_so_dau_bai_tuan = EXCLUDED.ma_so_dau_bai_tuan;
  END IF;
  IF p ? 'phamViChinhSua' THEN
    INSERT INTO pham_vi_chinh_sua (ma_pham_vi, ma_so_dau_bai, ma_so_dau_bai_tuan)
    SELECT ma_pham_vi, ma_so_dau_bai, ma_so_dau_bai_tuan FROM jsonb_to_recordset(p->'phamViChinhSua'->'ghi') AS r(ma_pham_vi text, ma_so_dau_bai text, ma_so_dau_bai_tuan text)
    ON CONFLICT (ma_pham_vi) DO UPDATE SET ma_so_dau_bai = EXCLUDED.ma_so_dau_bai, ma_so_dau_bai_tuan = EXCLUDED.ma_so_dau_bai_tuan;
  END IF;
END;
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
