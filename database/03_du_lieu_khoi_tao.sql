-- =====================================================================
-- Dữ liệu khởi tạo: phân quyền, quyền, khối, môn học và tài khoản Quản trị viên đầu tiên.
-- Tài khoản: admin / KhuongMai@2026 (bắt buộc đổi mật khẩu ở lần đăng nhập đầu).
-- Chạy sau 02_ham.sql. File này được sinh tự động từ database/tao-sql.ts.
-- =====================================================================
INSERT INTO pq (ma_phan_quyen, ten_phan_quyen) VALUES
  ('QTV', 'Quản trị viên'),
  ('BGH', 'Ban Giám hiệu'),
  ('TPT', 'Tổng phụ trách'),
  ('GVBM', 'Giáo viên bộ môn'),
  ('GVCN', 'Giáo viên chủ nhiệm kiêm giáo viên bộ môn');

INSERT INTO quyen (ma_quyen, ten_quyen, ten_nhom_chuc_nang, mo_ta) VALUES
  ('Q01', 'Quản lý tài khoản', 'Quản trị hệ thống', 'Xem, thêm tài khoản, đổi trạng thái, đặt lại mật khẩu'),
  ('Q02', 'Quản lý phân quyền và quyền', 'Quản trị hệ thống', 'Gán quyền cho từng phân quyền'),
  ('Q03', 'Xem nhật ký thao tác', 'Quản trị hệ thống', 'Tra cứu nhật ký các thao tác trên hệ thống'),
  ('Q04', 'Cập nhật năm học, học kỳ', 'Thiết lập dạy học', 'Thêm, sửa năm học và học kỳ'),
  ('Q05', 'Thiết lập tuần học', 'Thiết lập dạy học', 'Lưu danh sách tuần học theo học kỳ'),
  ('Q06', 'Cập nhật ngày nghỉ', 'Thiết lập dạy học', 'Khai báo ngày nghỉ lễ, Tết, nghỉ theo quy định'),
  ('Q07', 'Theo dõi danh mục dạy học', 'Thiết lập dạy học', 'Xem năm học, khối/lớp, danh sách giáo viên và môn học'),
  ('Q08', 'Quản lý khối/lớp học', 'Thiết lập dạy học', 'Thêm lớp học theo năm học, khối và giáo viên chủ nhiệm'),
  ('Q09', 'Nhập PPCT', 'Thiết lập dạy học', 'Nhập tệp phân phối chương trình'),
  ('Q10', 'Nhập TKB', 'Thiết lập dạy học', 'Nhập tệp thời khóa biểu'),
  ('Q11', 'Hình thành tiết dạy và sổ đầu bài', 'Thiết lập dạy học', 'Đối soát PPCT, TKB và tạo dữ liệu tiết dạy'),
  ('Q12', 'Xem sổ đầu bài toàn trường', 'Quản lý sổ đầu bài', 'Xem sổ đầu bài của tất cả các lớp'),
  ('Q13', 'Xem sổ đầu bài được phân công', 'Quản lý sổ đầu bài', 'Xem sổ của lớp được phân công dạy hoặc chủ nhiệm'),
  ('Q14', 'Cập nhật, xác nhận tiết dạy', 'Quản lý sổ đầu bài', 'Ghi thông tin tiết dạy và xác nhận tiết dạy'),
  ('Q15', 'Đề nghị chỉnh sửa tiết dạy', 'Quản lý sổ đầu bài', 'Gửi đề nghị sửa tiết đã xác nhận tới GVCN'),
  ('Q16', 'Cho phép / không chấp nhận chỉnh sửa', 'Quản lý sổ đầu bài', 'GVCN xử lý đề nghị chỉnh sửa của lớp chủ nhiệm'),
  ('Q17', 'Xác nhận sổ đầu bài của tuần', 'Quản lý sổ đầu bài', 'GVCN xác nhận sổ tuần của lớp chủ nhiệm'),
  ('Q18', 'Từ chối sổ đầu bài', 'Quản lý sổ đầu bài', 'Trả lại sổ kèm lý do và phạm vi cần sửa'),
  ('Q19', 'Xác nhận sổ đầu bài năm học', 'Quản lý sổ đầu bài', 'Xác nhận sổ khi năm học kết thúc'),
  ('Q20', 'Khóa sổ đầu bài', 'Quản lý sổ đầu bài', 'Khóa sổ đã được BGH xác nhận'),
  ('Q21', 'Mở khóa sổ đầu bài', 'Quản lý sổ đầu bài', 'Mở khóa sổ trong phạm vi tuần, tiết được chọn'),
  ('Q22', 'Xem báo cáo, thống kê', 'Báo cáo và thống kê', 'Xem báo cáo sổ đầu bài tổng hợp và các thống kê'),
  ('Q23', 'Xuất báo cáo', 'Báo cáo và thống kê', 'Xuất báo cáo ra tệp Excel, PDF, Word');

INSERT INTO pq_quyen (ma_phan_quyen, ma_quyen) VALUES
  ('QTV', 'Q01'),
  ('QTV', 'Q02'),
  ('QTV', 'Q03'),
  ('QTV', 'Q04'),
  ('QTV', 'Q05'),
  ('QTV', 'Q08'),
  ('QTV', 'Q07'),
  ('QTV', 'Q12'),
  ('QTV', 'Q21'),
  ('QTV', 'Q22'),
  ('QTV', 'Q23'),
  ('BGH', 'Q03'),
  ('BGH', 'Q06'),
  ('BGH', 'Q07'),
  ('BGH', 'Q09'),
  ('BGH', 'Q10'),
  ('BGH', 'Q11'),
  ('BGH', 'Q12'),
  ('BGH', 'Q18'),
  ('BGH', 'Q19'),
  ('BGH', 'Q20'),
  ('BGH', 'Q21'),
  ('BGH', 'Q22'),
  ('BGH', 'Q23'),
  ('TPT', 'Q22'),
  ('TPT', 'Q23'),
  ('GVBM', 'Q13'),
  ('GVBM', 'Q14'),
  ('GVBM', 'Q15'),
  ('GVCN', 'Q13'),
  ('GVCN', 'Q14'),
  ('GVCN', 'Q15'),
  ('GVCN', 'Q16'),
  ('GVCN', 'Q17');

INSERT INTO khoi (ma_khoi, ten_khoi) VALUES
  ('K6', 'Khối 6'),
  ('K7', 'Khối 7'),
  ('K8', 'Khối 8'),
  ('K9', 'Khối 9');

INSERT INTO mon_hoc (ma_mon_hoc, ten_mon_hoc) VALUES
  ('TOAN', 'Toán'),
  ('VAN', 'Ngữ văn'),
  ('ANH', 'Tiếng Anh'),
  ('KHTN', 'Khoa học tự nhiên'),
  ('LSDL', 'Lịch sử và Địa lý'),
  ('GDCD', 'Giáo dục công dân'),
  ('TIN', 'Tin học'),
  ('CN', 'Công nghệ'),
  ('GDTC', 'Giáo dục thể chất'),
  ('NT', 'Nghệ thuật'),
  ('HDTN', 'Hoạt động trải nghiệm, hướng nghiệp');

INSERT INTO tai_khoan (ma_tai_khoan, ten_dang_nhap, mat_khau, so_dien_thoai, trang_thai, yeu_cau_doi_mat_khau, ma_phan_quyen)
VALUES ('TK001', 'admin', 'pbkdf2$20000$iaNLWyFsYISdCLRhHQoU6A==$4T/juxIfmFVUvUvV+OY2N66x6FwklbU99Y12nKFi/4w=', '0912000001', 'Hoạt động', TRUE, 'QTV');
INSERT INTO giao_vien (ma_giao_vien, ten_giao_vien, ma_tai_khoan) VALUES ('GV001', 'Quản trị viên hệ thống', 'TK001');
