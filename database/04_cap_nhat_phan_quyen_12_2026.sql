-- =====================================================================
-- Cập nhật phân quyền theo yêu cầu 12/2026. Chạy MỘT lần trong Lovable: Cloud → Database → SQL editor.
-- Chạy lại nhiều lần cũng không sao (không tạo trùng, không xóa dữ liệu nghiệp vụ).
--
--  - Thêm quyền Q24 "Quản lý môn học".
--  - Quản trị viên chỉ còn: Tài khoản, Phân quyền, Nhật ký thao tác, Giáo viên.
--    (bỏ năm học, tuần học, khối–lớp, sổ đầu bài, mở khóa sổ, báo cáo)
--  - Ban Giám hiệu nhận thêm: năm học – học kỳ, tuần học, khối – lớp, môn học.
-- =====================================================================

BEGIN;

INSERT INTO quyen (ma_quyen, ten_quyen, ten_nhom_chuc_nang, mo_ta) VALUES
  ('Q24', 'Quản lý môn học', 'Thiết lập dạy học', 'Thêm, sửa, xóa môn học')
ON CONFLICT (ma_quyen) DO UPDATE
  SET ten_quyen = EXCLUDED.ten_quyen, ten_nhom_chuc_nang = EXCLUDED.ten_nhom_chuc_nang, mo_ta = EXCLUDED.mo_ta;

UPDATE quyen SET ten_quyen = 'Theo dõi danh sách giáo viên', mo_ta = 'Xem danh sách giáo viên'
WHERE ma_quyen = 'Q07';

-- Quản trị viên: Q04 năm học, Q05 tuần học, Q08 khối–lớp, Q12 xem sổ, Q21 mở khóa sổ, Q22–Q23 báo cáo
DELETE FROM pq_quyen
WHERE ma_phan_quyen = 'QTV' AND ma_quyen IN ('Q04', 'Q05', 'Q08', 'Q12', 'Q21', 'Q22', 'Q23', 'Q24');

-- Ban Giám hiệu: Q04 năm học, Q05 tuần học, Q08 khối–lớp, Q24 môn học
INSERT INTO pq_quyen (ma_phan_quyen, ma_quyen) VALUES
  ('BGH', 'Q04'), ('BGH', 'Q05'), ('BGH', 'Q08'), ('BGH', 'Q24')
ON CONFLICT DO NOTHING;

-- Báo cho máy chủ ứng dụng đọc lại dữ liệu.
UPDATE he_thong SET phien_ban = phien_ban + 1 WHERE khoa = 1;

COMMIT;
