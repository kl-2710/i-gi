-- =====================================================================
-- Hệ thống quản lý sổ đầu bài THCS Khương Mai – Tạo 22 bảng (PTTKHT mục 3.3)
-- Chạy MỘT LẦN trong Lovable: More → Database → Manage → SQL editor → Run.
-- PostgreSQL (Lovable Cloud): NVARCHAR → VARCHAR (UTF-8), BIT → BOOLEAN,
-- DATETIME2 → TIMESTAMPTZ, TINYINT → SMALLINT. Tên bảng/cột viết thường, nối bằng "_".
-- =====================================================================

-- ------------------------------------------------ Quản trị hệ thống
CREATE TABLE pq (
  ma_phan_quyen   VARCHAR(10)  PRIMARY KEY,
  ten_phan_quyen  VARCHAR(50)  NOT NULL UNIQUE
);

CREATE TABLE quyen (
  ma_quyen           VARCHAR(10)  PRIMARY KEY,
  ten_quyen          VARCHAR(100) NOT NULL UNIQUE,
  ten_nhom_chuc_nang VARCHAR(100) NOT NULL,
  mo_ta              VARCHAR(255)
);

CREATE TABLE pq_quyen (
  ma_phan_quyen VARCHAR(10) NOT NULL REFERENCES pq (ma_phan_quyen) ON DELETE CASCADE,
  ma_quyen      VARCHAR(10) NOT NULL REFERENCES quyen (ma_quyen),
  PRIMARY KEY (ma_phan_quyen, ma_quyen)
);

CREATE TABLE tai_khoan (
  ma_tai_khoan          VARCHAR(10)  PRIMARY KEY,
  ten_dang_nhap         VARCHAR(50)  NOT NULL UNIQUE,
  mat_khau              VARCHAR(255) NOT NULL,
  so_dien_thoai         VARCHAR(10)  NOT NULL UNIQUE CHECK (so_dien_thoai ~ '^[0-9]{10}$'),
  trang_thai            VARCHAR(20)  NOT NULL DEFAULT 'Hoạt động'
                        CHECK (trang_thai IN ('Hoạt động', 'Ngừng hoạt động')),
  yeu_cau_doi_mat_khau  BOOLEAN      NOT NULL DEFAULT TRUE,
  ma_phan_quyen         VARCHAR(10)  NOT NULL REFERENCES pq (ma_phan_quyen)
);

CREATE TABLE giao_vien (
  ma_giao_vien  VARCHAR(10)  PRIMARY KEY,
  ten_giao_vien VARCHAR(100) NOT NULL,
  ma_tai_khoan  VARCHAR(10)  NOT NULL UNIQUE REFERENCES tai_khoan (ma_tai_khoan)
);

CREATE TABLE nhat_ky_thao_tac (
  ma_nhat_ky    VARCHAR(20)  PRIMARY KEY,
  thoi_diem     TIMESTAMPTZ  NOT NULL DEFAULT now(),
  hanh_dong     VARCHAR(100) NOT NULL,
  doi_tuong     VARCHAR(50)  NOT NULL,
  ma_doi_tuong  VARCHAR(20),
  noi_dung      VARCHAR(500),
  ma_tai_khoan  VARCHAR(10)  NOT NULL REFERENCES tai_khoan (ma_tai_khoan)
);

CREATE TABLE thong_bao (
  ma_thong_bao  VARCHAR(20)  PRIMARY KEY,
  tieu_de       VARCHAR(200) NOT NULL,
  noi_dung      VARCHAR(500) NOT NULL,
  thoi_diem_gui TIMESTAMPTZ  NOT NULL DEFAULT now(),
  da_doc        BOOLEAN      NOT NULL DEFAULT FALSE,
  lien_ket      VARCHAR(255),
  ma_tai_khoan  VARCHAR(10)  NOT NULL REFERENCES tai_khoan (ma_tai_khoan)
);

CREATE TABLE lich_su_xuat_bao_cao (
  ma_lich_su     VARCHAR(20)  PRIMARY KEY,
  loai_bao_cao   VARCHAR(100) NOT NULL,
  pham_vi_du_lieu VARCHAR(255) NOT NULL,
  dinh_dang_tep  VARCHAR(10)  NOT NULL CHECK (dinh_dang_tep IN ('Excel', 'PDF', 'Word')),
  ten_tep        VARCHAR(255) NOT NULL,
  thoi_diem_xuat TIMESTAMPTZ  NOT NULL DEFAULT now(),
  ma_tai_khoan   VARCHAR(10)  NOT NULL REFERENCES tai_khoan (ma_tai_khoan)
);

-- ------------------------------------------------ Danh mục và dữ liệu dạy học
CREATE TABLE nam_hoc (
  ma_nam_hoc    VARCHAR(10) PRIMARY KEY,
  ten_nam_hoc   VARCHAR(9)  NOT NULL UNIQUE CHECK (ten_nam_hoc ~ '^[0-9]{4}-[0-9]{4}$'),
  ngay_bat_dau  DATE        NOT NULL,
  ngay_ket_thuc DATE        NOT NULL,
  trang_thai    VARCHAR(20) NOT NULL CHECK (trang_thai IN ('Chưa bắt đầu', 'Đang diễn ra', 'Đã kết thúc')),
  CHECK (ngay_ket_thuc > ngay_bat_dau)
);

CREATE TABLE hoc_ky (
  ma_hoc_ky     VARCHAR(10) PRIMARY KEY,
  ten_hoc_ky    VARCHAR(20) NOT NULL,
  ngay_bat_dau  DATE        NOT NULL,
  ngay_ket_thuc DATE        NOT NULL,
  trang_thai    VARCHAR(20) NOT NULL CHECK (trang_thai IN ('Chưa bắt đầu', 'Đang diễn ra', 'Đã kết thúc')),
  ma_nam_hoc    VARCHAR(10) NOT NULL REFERENCES nam_hoc (ma_nam_hoc),
  CHECK (ngay_ket_thuc > ngay_bat_dau)
);

CREATE TABLE tuan_hoc (
  ma_tuan_hoc   VARCHAR(15) PRIMARY KEY,
  so_tuan       SMALLINT    NOT NULL CHECK (so_tuan BETWEEN 1 AND 52),
  ngay_bat_dau  DATE        NOT NULL,
  ngay_ket_thuc DATE        NOT NULL,
  ma_hoc_ky     VARCHAR(10) NOT NULL REFERENCES hoc_ky (ma_hoc_ky),
  CHECK (ngay_ket_thuc > ngay_bat_dau),
  UNIQUE (ma_hoc_ky, so_tuan)
);

CREATE TABLE ngay_nghi (
  ma_ngay_nghi VARCHAR(10)  PRIMARY KEY,
  ngay_nghi    DATE         NOT NULL,
  ly_do        VARCHAR(255) NOT NULL,
  ma_nam_hoc   VARCHAR(10)  NOT NULL REFERENCES nam_hoc (ma_nam_hoc)
);

CREATE TABLE khoi (
  ma_khoi  VARCHAR(10) PRIMARY KEY,
  ten_khoi VARCHAR(20) NOT NULL UNIQUE
);

CREATE TABLE lop (
  ma_lop       VARCHAR(10) PRIMARY KEY,
  ten_lop      VARCHAR(20) NOT NULL,
  ma_khoi      VARCHAR(10) NOT NULL REFERENCES khoi (ma_khoi),
  ma_nam_hoc   VARCHAR(10) NOT NULL REFERENCES nam_hoc (ma_nam_hoc),
  -- GVCN được để trống khi khởi tạo năm học mới (lớp 6 mới), bổ sung sau.
  ma_giao_vien VARCHAR(10) REFERENCES giao_vien (ma_giao_vien),
  -- Lớp năm trước được kết chuyển lên thành lớp này (6A1 năm trước → 7A1 năm nay).
  ma_lop_truoc VARCHAR(10) REFERENCES lop (ma_lop) ON DELETE SET NULL,
  UNIQUE (ma_giao_vien, ma_nam_hoc),
  CONSTRAINT lop_ten_trong_nam UNIQUE (ma_nam_hoc, ten_lop)
);

CREATE TABLE mon_hoc (
  ma_mon_hoc  VARCHAR(10)  PRIMARY KEY,
  ten_mon_hoc VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE ppct (
  ma_ppct    VARCHAR(10)  PRIMARY KEY,
  tep_ppct   VARCHAR(255) NOT NULL,
  ma_hoc_ky  VARCHAR(10)  NOT NULL REFERENCES hoc_ky (ma_hoc_ky),
  ma_khoi    VARCHAR(10)  NOT NULL REFERENCES khoi (ma_khoi),
  ma_mon_hoc VARCHAR(10)  NOT NULL REFERENCES mon_hoc (ma_mon_hoc)
);

CREATE TABLE chi_tiet_ppct (
  ma_chi_tiet_ppct VARCHAR(15)  PRIMARY KEY,
  so_thu_tu_tiet   INT          NOT NULL CHECK (so_thu_tu_tiet > 0),
  noi_dung_bai_day VARCHAR(500) NOT NULL,
  ma_ppct          VARCHAR(10)  NOT NULL REFERENCES ppct (ma_ppct),
  UNIQUE (ma_ppct, so_thu_tu_tiet)
);

CREATE TABLE tkb (
  ma_tkb       VARCHAR(10)  PRIMARY KEY,
  tep_tkb      VARCHAR(255) NOT NULL,
  ngay_ap_dung DATE         NOT NULL,
  ma_hoc_ky    VARCHAR(10)  NOT NULL REFERENCES hoc_ky (ma_hoc_ky)
);

CREATE TABLE chi_tiet_tkb (
  ma_chi_tiet_tkb VARCHAR(15) PRIMARY KEY,
  thu             SMALLINT    NOT NULL CHECK (thu BETWEEN 2 AND 6),
  tiet            SMALLINT    NOT NULL CHECK (tiet BETWEEN 1 AND 5),
  ma_tkb          VARCHAR(10) NOT NULL REFERENCES tkb (ma_tkb),
  ma_lop          VARCHAR(10) NOT NULL REFERENCES lop (ma_lop),
  ma_mon_hoc      VARCHAR(10) NOT NULL REFERENCES mon_hoc (ma_mon_hoc),
  ma_giao_vien    VARCHAR(10) NOT NULL REFERENCES giao_vien (ma_giao_vien),
  UNIQUE (ma_tkb, thu, tiet, ma_lop)
);

-- ------------------------------------------------ Sổ đầu bài
CREATE TABLE so_dau_bai (
  ma_so_dau_bai          VARCHAR(15)  PRIMARY KEY,
  trang_thai             VARCHAR(20)  NOT NULL DEFAULT 'Đang thực hiện'
                         CHECK (trang_thai IN ('Đang thực hiện', 'Yêu cầu chỉnh sửa', 'BGH đã xác nhận', 'Đã khóa', 'Đã mở khóa')),
  ly_do                  VARCHAR(255),
  thoi_diem_xac_nhan_bgh TIMESTAMPTZ,
  ma_lop                 VARCHAR(10)  NOT NULL UNIQUE REFERENCES lop (ma_lop),
  ma_tai_khoan           VARCHAR(10)  REFERENCES tai_khoan (ma_tai_khoan)
);

CREATE TABLE so_dau_bai_tuan (
  ma_so_dau_bai_tuan      VARCHAR(20) PRIMARY KEY,
  trang_thai              VARCHAR(20) NOT NULL DEFAULT 'Chưa xác nhận'
                          CHECK (trang_thai IN ('Chưa xác nhận', 'GVCN đã xác nhận')),
  thoi_diem_xac_nhan_gvcn TIMESTAMPTZ,
  ma_so_dau_bai           VARCHAR(15) NOT NULL REFERENCES so_dau_bai (ma_so_dau_bai),
  ma_tuan_hoc             VARCHAR(15) NOT NULL REFERENCES tuan_hoc (ma_tuan_hoc),
  UNIQUE (ma_so_dau_bai, ma_tuan_hoc)
);

CREATE TABLE tiet_day (
  ma_tiet_day          VARCHAR(15)  PRIMARY KEY,
  ngay_day             DATE         NOT NULL,
  so_vang_co_phep      INT          CHECK (so_vang_co_phep >= 0),
  so_vang_khong_phep   INT          CHECK (so_vang_khong_phep >= 0),
  nhan_xet             VARCHAR(500),
  diem_tiet_day        NUMERIC(4,2) CHECK (diem_tiet_day BETWEEN 0 AND 10),
  xep_loai             VARCHAR(20),
  trang_thai           VARCHAR(20)  NOT NULL DEFAULT 'Chưa ghi'
                       CHECK (trang_thai IN ('Chưa ghi', 'Đã ghi', 'GVBM đã xác nhận', 'Chờ chỉnh sửa')),
  thoi_diem_xac_nhan   TIMESTAMPTZ,
  co_de_nghi_chinh_sua BOOLEAN      NOT NULL DEFAULT FALSE,
  ly_do_de_nghi_sua    VARCHAR(255),
  thoi_diem_de_nghi_sua TIMESTAMPTZ,
  ly_do_chinh_sua      VARCHAR(255),
  ma_chi_tiet_tkb      VARCHAR(15)  NOT NULL REFERENCES chi_tiet_tkb (ma_chi_tiet_tkb),
  ma_chi_tiet_ppct     VARCHAR(15)  NOT NULL REFERENCES chi_tiet_ppct (ma_chi_tiet_ppct),
  ma_giao_vien         VARCHAR(10)  NOT NULL REFERENCES giao_vien (ma_giao_vien),
  ma_so_dau_bai_tuan   VARCHAR(20)  NOT NULL REFERENCES so_dau_bai_tuan (ma_so_dau_bai_tuan)
);

CREATE INDEX ON tiet_day (ma_so_dau_bai_tuan);
CREATE INDEX ON tiet_day (ma_giao_vien);
CREATE INDEX ON nhat_ky_thao_tac (thoi_diem DESC);
CREATE INDEX ON thong_bao (ma_tai_khoan);

-- ------------------------------------------------ Bảo mật
-- Trình duyệt không được đọc/ghi trực tiếp bất kỳ bảng nào: mọi truy cập đi qua hàm máy chủ
-- của ứng dụng (kiểm tra đăng nhập và quyền), dùng khóa service_role.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['pq','quyen','pq_quyen','tai_khoan','giao_vien','nhat_ky_thao_tac',
    'thong_bao','lich_su_xuat_bao_cao','nam_hoc','hoc_ky','tuan_hoc','ngay_nghi','khoi','lop',
    'mon_hoc','ppct','chi_tiet_ppct','tkb','chi_tiet_tkb','so_dau_bai','so_dau_bai_tuan','tiet_day']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON %I FROM anon, authenticated', t);
  END LOOP;
END $$;
