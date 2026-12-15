# Cơ sở dữ liệu (Lovable Cloud – PostgreSQL)

Ba tệp SQL dựng toàn bộ CSDL theo PTTKHT mục 3.3. Chạy **một lần, đúng thứ tự** trong
Lovable: **Cloud → Database → SQL editor** (dán nội dung từng tệp rồi bấm Run).

| Thứ tự | Tệp | Nội dung |
|---|---|---|
| 1 | `01_tao_bang.sql` | 22 bảng, khóa chính/ngoại, ràng buộc, chỉ mục; bật RLS và chặn truy cập trực tiếp từ trình duyệt |
| 2 | `02_ham.sql` | Hàm `tai_du_lieu`, `ap_dung_thay_doi`, `lay_mat_khau`, `phien_ban` và các bảng kỹ thuật `he_thong`, `goi_tam`, `pham_vi_chinh_sua`. Chạy lại được nhiều lần (khi có bản cập nhật) mà không mất dữ liệu |
| 3 | `03_du_lieu_khoi_tao.sql` | Phân quyền, 23 quyền, khối, môn học, tài khoản `admin` / `KhuongMai@2026` |

### Cập nhật 12/2026 (CSDL đang chạy)

Chạy lần lượt trong SQL editor:

1. `04_cap_nhat_phan_quyen_12_2026.sql` – phân quyền mới (QTV, BGH, quyền Q24 Quản lý môn học).
2. `02_ham.sql` (chạy lại) – cho phép lớp chưa có GVCN, thêm cột `lop.ma_lop_truoc` (lớp năm trước được
   kết chuyển lên), ràng buộc tên lớp không trùng trong một năm học, thêm cột `thong_bao.lien_ket`
  (đường dẫn mở khi bấm thông báo) và cập nhật hàm đọc/ghi. Chạy lại nhiều lần không sao.

`02_ham.sql` và `03_du_lieu_khoi_tao.sql` được sinh tự động từ mã nguồn:

```bash
npx tsx database/tao-sql.ts
```

## Kiến trúc truy cập dữ liệu

- Trình duyệt **không** đọc/ghi bảng trực tiếp (RLS bật, không có policy, đã thu hồi quyền của `anon`, `authenticated`).
- Mọi thao tác đi qua server function (`src/lib/he-thong.functions.ts`) dùng khóa `service_role`:
  xác định người dùng từ cookie phiên ký HMAC → kiểm tra quyền → chạy nghiệp vụ (`src/lib/nghiep-vu.ts`)
  → ghi thay đổi trong một giao dịch (`ap_dung_thay_doi`).
- Mật khẩu lưu dạng băm PBKDF2-SHA256 (`pbkdf2$20000$muối$băm`).
- Số `he_thong.phien_ban` tăng sau mỗi lần ghi; nếu hai người ghi cùng lúc, máy chủ tự đọc lại và chạy lại thao tác.

## Khác biệt so với PTTKHT (SQL Server → PostgreSQL)

| SQL Server | PostgreSQL |
|---|---|
| `NVARCHAR(n)` | `VARCHAR(n)` (UTF-8) |
| `BIT` | `BOOLEAN` |
| `DATETIME2` | `TIMESTAMPTZ` |
| `TINYINT` | `SMALLINT` |
| `DECIMAL(4,2)` | `NUMERIC(4,2)` |

## Bảng kỹ thuật bổ sung ngoài PTTKHT

| Bảng | Mục đích |
|---|---|
| `he_thong` | Số phiên bản dữ liệu, chống ghi đè khi nhiều người thao tác cùng lúc |
| `goi_tam` | Nhận dữ liệu lớn (nạp mẫu, hình thành tiết dạy) thành nhiều phần rồi ghi trong một giao dịch |
| `pham_vi_chinh_sua` | Các sổ tuần BGH trả lại / mở khóa; sổ trở về "Đang thực hiện" khi GVCN xác nhận lại đủ các tuần này |
