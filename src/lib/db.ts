/**
 * Cơ sở dữ liệu mô phỏng (22 bảng của mục 3.2.3) và dữ liệu mẫu.
 * Frontend chạy độc lập; sau này thay bằng API.
 */
import {
  addDays,
  ketThucTiet,
  parseDate,
  thoiDiemVN,
  toISODate,
  todayISO,
  trangThaiTheoNgay,
} from "./date";
import { hinhThanh } from "./hinh-thanh";
import { PHAN_QUYEN_MAC_DINH } from "./permissions";
import type {
  PhamViChinhSua,
  ChiTietPPCT,
  ChiTietTKB,
  GiaoVien,
  HocKy,
  Khoi,
  LichSuXuatBaoCao,
  Lop,
  MonHoc,
  NamHoc,
  NgayNghi,
  NhatKy,
  PhanQuyen,
  PPCT,
  RoleCode,
  SoDauBai,
  SoDauBaiTuan,
  TaiKhoan,
  ThongBao,
  TietDay,
  TKB,
  TuanHoc,
  XepLoai,
} from "./types";

export interface Database {
  taiKhoan: TaiKhoan[];
  giaoVien: GiaoVien[];
  phanQuyen: PhanQuyen[];
  nhatKy: NhatKy[];
  thongBao: ThongBao[];
  lichSuXuat: LichSuXuatBaoCao[];
  namHoc: NamHoc[];
  hocKy: HocKy[];
  tuanHoc: TuanHoc[];
  ngayNghi: NgayNghi[];
  khoi: Khoi[];
  lop: Lop[];
  monHoc: MonHoc[];
  ppct: PPCT[];
  chiTietPPCT: ChiTietPPCT[];
  tkb: TKB[];
  chiTietTKB: ChiTietTKB[];
  tietDay: TietDay[];
  soDauBai: SoDauBai[];
  soDauBaiTuan: SoDauBaiTuan[];
  phamViChinhSua: PhamViChinhSua[];
}

/** Mật khẩu mặc định dùng chung cho tài khoản mới (theo quy định của nhà trường). */
export const MAT_KHAU_MAC_DINH = "KhuongMai@2026";
export const MAT_KHAU_DEMO = "12345678";

// ------------------------------------------------------------------ Danh mục cố định
export const MON_HOC: MonHoc[] = [
  { maMonHoc: "TOAN", tenMonHoc: "Toán" },
  { maMonHoc: "VAN", tenMonHoc: "Ngữ văn" },
  { maMonHoc: "ANH", tenMonHoc: "Tiếng Anh" },
  { maMonHoc: "KHTN", tenMonHoc: "Khoa học tự nhiên" },
  { maMonHoc: "LSDL", tenMonHoc: "Lịch sử và Địa lý" },
  { maMonHoc: "GDCD", tenMonHoc: "Giáo dục công dân" },
  { maMonHoc: "TIN", tenMonHoc: "Tin học" },
  { maMonHoc: "CN", tenMonHoc: "Công nghệ" },
  { maMonHoc: "GDTC", tenMonHoc: "Giáo dục thể chất" },
  { maMonHoc: "NT", tenMonHoc: "Nghệ thuật" },
  { maMonHoc: "HDTN", tenMonHoc: "Hoạt động trải nghiệm, hướng nghiệp" },
];

/** Số tiết/tuần của từng môn (tổng 25 tiết, 5 buổi sáng × 5 tiết). */
const SO_TIET_TUAN: Record<string, number> = {
  TOAN: 4,
  VAN: 4,
  ANH: 3,
  KHTN: 4,
  LSDL: 3,
  GDCD: 1,
  TIN: 1,
  CN: 1,
  GDTC: 2,
  NT: 1,
  HDTN: 1,
};

export const KHOI: Khoi[] = [6, 7, 8, 9].map((k) => ({ maKhoi: `K${k}`, tenKhoi: `Khối ${k}` }));

const NOI_DUNG: Record<string, string[]> = {
  TOAN: [
    "Tập hợp và phần tử của tập hợp",
    "Các phép tính với số tự nhiên",
    "Lũy thừa với số mũ tự nhiên",
    "Thứ tự thực hiện các phép tính",
    "Quan hệ chia hết",
    "Số nguyên tố, hợp số",
    "Ước chung, bội chung",
    "Luyện tập chung",
    "Hình học trực quan: tam giác đều, hình vuông",
    "Ôn tập chương",
  ],
  VAN: [
    "Văn bản: Bài học đường đời đầu tiên",
    "Thực hành tiếng Việt: từ đơn, từ phức",
    "Văn bản: Nếu cậu muốn có một người bạn",
    "Viết: Kể lại một trải nghiệm của bản thân",
    "Nói và nghe: Kể về một trải nghiệm",
    "Văn bản: Thánh Gióng",
    "Thực hành tiếng Việt: biện pháp tu từ",
    "Đọc mở rộng theo thể loại",
    "Viết: Đoạn văn cảm nghĩ về bài thơ",
    "Ôn tập học kỳ",
  ],
  ANH: [
    "Unit 1: Getting started",
    "Unit 1: A closer look 1",
    "Unit 1: A closer look 2",
    "Unit 1: Communication",
    "Unit 1: Skills 1",
    "Unit 1: Skills 2",
    "Unit 1: Looking back & Project",
    "Unit 2: Getting started",
    "Unit 2: A closer look 1",
    "Review 1",
  ],
  KHTN: [
    "Giới thiệu về Khoa học tự nhiên",
    "An toàn trong phòng thực hành",
    "Đo chiều dài, khối lượng, thời gian",
    "Các thể của chất",
    "Oxygen và không khí",
    "Tế bào – đơn vị cơ sở của sự sống",
    "Từ tế bào đến cơ thể",
    "Lực và biểu diễn lực",
    "Thực hành: Đo nhiệt độ",
    "Ôn tập chủ đề",
  ],
  LSDL: [
    "Lịch sử và cuộc sống",
    "Dựa vào đâu để biết và phục dựng lại lịch sử",
    "Thời gian trong lịch sử",
    "Hệ thống kinh, vĩ tuyến",
    "Kí hiệu và chú giải trên bản đồ",
    "Xã hội nguyên thủy",
    "Trái Đất trong hệ Mặt Trời",
    "Chuyển động tự quay của Trái Đất",
    "Ai Cập và Lưỡng Hà cổ đại",
    "Ôn tập",
  ],
  GDCD: [
    "Tự hào về truyền thống gia đình, dòng họ",
    "Yêu thương con người",
    "Siêng năng, kiên trì",
    "Tôn trọng sự thật",
    "Tự lập",
    "Tự nhận thức bản thân",
    "Ứng phó với tình huống nguy hiểm",
    "Ôn tập",
  ],
  TIN: [
    "Thông tin và dữ liệu",
    "Xử lý thông tin",
    "Mạng máy tính",
    "Internet",
    "Mạng thông tin toàn cầu",
    "Tìm kiếm thông tin trên Internet",
    "Thư điện tử",
    "Ôn tập",
  ],
  CN: [
    "Nhà ở đối với con người",
    "Sử dụng năng lượng trong gia đình",
    "Ngôi nhà thông minh",
    "Thực phẩm và dinh dưỡng",
    "Bảo quản và chế biến thực phẩm",
    "Dự án: Bữa ăn kết hợp dinh dưỡng",
    "Ôn tập",
  ],
  GDTC: [
    "Chạy cự li ngắn: kỹ thuật xuất phát",
    "Chạy cự li ngắn: chạy giữa quãng",
    "Bài thể dục liên hoàn",
    "Nhảy xa kiểu ngồi",
    "Bóng đá: dẫn bóng",
    "Đá cầu: tâng cầu",
    "Trò chơi vận động",
    "Kiểm tra thể lực",
  ],
  NT: [
    "Âm nhạc: Hát Mái trường mến yêu",
    "Mĩ thuật: Nghệ thuật tiền sử",
    "Âm nhạc: Đọc nhạc số 1",
    "Mĩ thuật: Tranh in hoa lá",
    "Âm nhạc: Thường thức âm nhạc",
    "Mĩ thuật: Thiết kế thiệp",
    "Ôn tập và biểu diễn",
  ],
  HDTN: [
    "Sinh hoạt lớp: Em với nhà trường",
    "Chủ đề: Khám phá lứa tuổi và môi trường học tập mới",
    "Sinh hoạt lớp: Rèn luyện thói quen",
    "Chủ đề: Em với gia đình",
    "Sinh hoạt lớp: Tổng kết tháng",
    "Chủ đề: Em với cộng đồng",
    "Sinh hoạt lớp: Kế hoạch tháng mới",
  ],
};

const HO = [
  "Nguyễn",
  "Trần",
  "Lê",
  "Phạm",
  "Hoàng",
  "Vũ",
  "Đỗ",
  "Bùi",
  "Đặng",
  "Ngô",
  "Dương",
  "Lý",
  "Đinh",
  "Phan",
  "Chu",
  "Mai",
];
const DEM = [
  "Thị",
  "Văn",
  "Thu",
  "Minh",
  "Đức",
  "Thị Thanh",
  "Quang",
  "Ngọc",
  "Hồng",
  "Thanh",
  "Bích",
  "Hải",
];
const TEN = [
  "Hà",
  "An",
  "Thu",
  "Hằng",
  "Hùng",
  "Lan",
  "Huy",
  "Mai",
  "Thắng",
  "Hương",
  "Khánh",
  "Vân",
  "Đức",
  "Ngọc",
  "Bình",
  "Trang",
  "Phương",
  "Long",
  "Yến",
  "Quân",
  "Hoa",
  "Tuấn",
  "Linh",
  "Sơn",
  "Nga",
  "Dũng",
  "Oanh",
  "Bảo",
];

/** Bộ sinh số ngẫu nhiên có hạt giống cố định để dữ liệu mẫu luôn giống nhau. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

function slug(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

// ------------------------------------------------------------------ Dữ liệu mẫu
export function taoDuLieuMau(): Database {
  const r = rng(2026);
  const db: Database = {
    taiKhoan: [],
    giaoVien: [],
    phanQuyen: PHAN_QUYEN_MAC_DINH.map((p) => ({ ...p, quyen: [...p.quyen] })),
    nhatKy: [],
    thongBao: [],
    lichSuXuat: [],
    namHoc: [],
    hocKy: [],
    tuanHoc: [],
    ngayNghi: [],
    khoi: KHOI,
    lop: [],
    monHoc: MON_HOC,
    ppct: [],
    chiTietPPCT: [],
    tkb: [],
    chiTietTKB: [],
    tietDay: [],
    soDauBai: [],
    soDauBaiTuan: [],
    phamViChinhSua: [],
  };
  const today = todayISO();

  // --- Tài khoản + hồ sơ giáo viên (HĐ8–HĐ11: mỗi tài khoản có một hồ sơ giáo viên)
  let tkSeq = 0;
  const themTK = (ten: string, tenDangNhap: string, role: RoleCode, sdt: string, doiMK = false) => {
    tkSeq++;
    const maTK = `TK${String(tkSeq).padStart(3, "0")}`;
    const maGV = `GV${String(tkSeq).padStart(3, "0")}`;
    db.taiKhoan.push({
      maTaiKhoan: maTK,
      tenDangNhap,
      matKhau: doiMK ? MAT_KHAU_MAC_DINH : MAT_KHAU_DEMO,
      soDienThoai: sdt,
      trangThai: "Hoạt động",
      yeuCauDoiMatKhau: doiMK,
      maPhanQuyen: role,
    });
    db.giaoVien.push({ maGiaoVien: maGV, tenGiaoVien: ten, maTaiKhoan: maTK });
    return maGV;
  };
  themTK("Quản trị viên hệ thống", "admin", "QTV", "0912000001");
  themTK("Nguyễn Thị Thanh Hà", "hieutruong", "BGH", "0912000002");
  themTK("Trần Quốc Bảo", "phohieutruong", "BGH", "0912000003");
  themTK("Phan Thị Kim Oanh", "tongphutrach", "TPT", "0912000004");

  // Giáo viên: mỗi môn có số giáo viên vừa đủ để xếp TKB không trùng lịch.
  const usedNames = new Set<string>();
  const tenNgauNhien = () => {
    for (;;) {
      const t = `${HO[Math.floor(r() * HO.length)]} ${DEM[Math.floor(r() * DEM.length)]} ${TEN[Math.floor(r() * TEN.length)]}`;
      if (!usedNames.has(t)) {
        usedNames.add(t);
        return t;
      }
    }
  };
  const gvTheoMon: Record<string, string[]> = {};
  const soGV: Record<string, number> = {
    TOAN: 3,
    VAN: 3,
    ANH: 2,
    KHTN: 3,
    LSDL: 2,
    GDCD: 1,
    TIN: 1,
    CN: 1,
    GDTC: 2,
    NT: 1,
  };
  const usernames = new Set<string>(["admin", "hieutruong", "phohieutruong", "tongphutrach"]);
  // Tài khoản giáo viên dùng cho phần đăng nhập thử, đặt tên cố định.
  const fixed: Record<string, [string, string][]> = {
    TOAN: [["Nguyễn Văn An", "an.nguyen"]],
    ANH: [["Lê Thị Minh Thu", "thu.le"]],
    VAN: [["Trần Thị Bích Ngọc", "ngoc.tran"]],
  };
  let sdt = 10;
  for (const [mon, n] of Object.entries(soGV)) {
    gvTheoMon[mon] = [];
    for (let i = 0; i < n; i++) {
      const f = fixed[mon]?.[i];
      const ten = f?.[0] ?? tenNgauNhien();
      usedNames.add(ten);
      const parts = slug(ten).split(" ");
      let un = f?.[1] ?? `${parts[parts.length - 1]}.${parts[0]}`;
      let k = 2;
      while (usernames.has(un)) un = `${f?.[1] ?? `${parts[parts.length - 1]}.${parts[0]}`}${k++}`;
      usernames.add(un);
      const role: RoleCode = "GVBM"; // cập nhật thành GVCN khi phân công chủ nhiệm
      gvTheoMon[mon]!.push(themTK(ten, un, role, `0912${String(1000000 + sdt++).slice(1)}`));
    }
  }
  // Một tài khoản mới tạo, chưa đổi mật khẩu lần đầu (minh họa HĐ18–HĐ24).
  themTK("Đinh Thị Hương", "huong.dinh", "GVBM", "0912999888", true);

  // --- Năm học, học kỳ, tuần học, ngày nghỉ
  const NAM = [
    {
      ma: "NH2526",
      ten: "2025-2026",
      bd: "2025-09-05",
      kt: "2026-05-31",
      hk: [
        ["2025-09-08", "2026-01-17"],
        ["2026-01-19", "2026-05-30"],
      ],
    },
    {
      ma: "NH2627",
      ten: "2026-2027",
      bd: "2026-09-05",
      kt: "2027-05-31",
      hk: [
        ["2026-09-07", "2027-01-16"],
        ["2027-01-18", "2027-05-29"],
      ],
    },
  ] as const;
  for (const n of NAM) {
    db.namHoc.push({
      maNamHoc: n.ma,
      tenNamHoc: n.ten,
      ngayBatDau: n.bd,
      ngayKetThuc: n.kt,
      trangThai: trangThaiTheoNgay(n.bd, n.kt, today),
    });
    let soTuan = 0;
    n.hk.forEach(([bd, kt], i) => {
      const maHK = `HK${i + 1}-${n.ma.slice(2)}`;
      db.hocKy.push({
        maHocKy: maHK,
        tenHocKy: `Học kỳ ${i === 0 ? "I" : "II"}`,
        ngayBatDau: bd,
        ngayKetThuc: kt,
        trangThai: trangThaiTheoNgay(bd, kt, today),
        maNamHoc: n.ma,
      });
      // Tuần học HK II năm 2026-2027 để Quản trị viên tự thiết lập (minh họa luồng).
      if (n.ma === "NH2627" && i === 1) return;
      for (const t of deXuatTuan(bd, kt, soTuan + 1)) {
        soTuan = t.soTuan;
        db.tuanHoc.push({
          ...t,
          maTuanHoc: `T${n.ma.slice(2)}-${String(t.soTuan).padStart(2, "0")}`,
          maHocKy: maHK,
        });
      }
    });
  }
  const nghi: [string, string, string][] = [
    ["NH2526", "2026-01-01", "Tết Dương lịch"],
    ...[
      "2026-02-12",
      "2026-02-13",
      "2026-02-16",
      "2026-02-17",
      "2026-02-18",
      "2026-02-19",
      "2026-02-20",
    ].map((d) => ["NH2526", d, "Nghỉ Tết Nguyên đán Bính Ngọ"] as [string, string, string]),
    ["NH2526", "2026-04-27", "Nghỉ bù Giỗ Tổ Hùng Vương"],
    ["NH2526", "2026-04-30", "Ngày Giải phóng miền Nam"],
    ["NH2526", "2026-05-01", "Ngày Quốc tế Lao động"],
    ["NH2627", "2027-01-01", "Tết Dương lịch"],
    ...[
      "2027-02-03",
      "2027-02-04",
      "2027-02-05",
      "2027-02-08",
      "2027-02-09",
      "2027-02-10",
      "2027-02-11",
      "2027-02-12",
    ].map((d) => ["NH2627", d, "Nghỉ Tết Nguyên đán Đinh Mùi"] as [string, string, string]),
    ["NH2627", "2027-04-16", "Giỗ Tổ Hùng Vương"],
    ["NH2627", "2027-04-30", "Ngày Giải phóng miền Nam"],
  ];
  nghi.forEach(([nh, d, ly], i) =>
    db.ngayNghi.push({
      maNgayNghi: `NN${String(i + 1).padStart(3, "0")}`,
      ngayNghi: d,
      lyDo: ly,
      maNamHoc: nh,
    }),
  );

  // --- Lớp (mỗi năm học một danh sách lớp, mỗi lớp có một GVCN)
  const allGV = Object.values(gvTheoMon).flat();
  const lop2627 = ["6A1", "6A2", "7A1", "7A2", "8A1", "8A2", "9A1", "9A2"];
  const lop2526 = ["6A1", "7A1", "8A1", "9A1"];
  // GVCN cố định cho tài khoản dùng thử: Lê Thị Minh Thu chủ nhiệm 7A1, Trần Thị Bích Ngọc chủ nhiệm 6A1.
  const thu = gvTheoMon["ANH"]![0]!;
  const ngoc = gvTheoMon["VAN"]![0]!;
  const an = gvTheoMon["TOAN"]![0]!;
  const chonGVCN = (danhSach: string[], uuTien: Record<string, string>) => {
    const pool = allGV.filter((g) => g !== an && !Object.values(uuTien).includes(g));
    let k = 0;
    return Object.fromEntries(danhSach.map((t) => [t, uuTien[t] ?? pool[k++ % pool.length]!]));
  };
  const gvcn2627 = chonGVCN(lop2627, { "7A1": thu, "6A1": ngoc });
  const gvcn2526 = chonGVCN(lop2526, { "6A1": thu });
  for (const [nh, ds, gvcn] of [
    ["NH2627", lop2627, gvcn2627],
    ["NH2526", lop2526, gvcn2526],
  ] as const) {
    for (const t of ds) {
      db.lop.push({
        maLop: `${t}-${nh.slice(2)}`,
        tenLop: t,
        maKhoi: `K${t[0]}`,
        maNamHoc: nh,
        maGiaoVien: gvcn[t]!,
      });
    }
  }
  // Giáo viên đang chủ nhiệm ở năm học hiện tại dùng phân quyền GVCN kiêm GVBM.
  for (const l of db.lop.filter((x) => x.maNamHoc === "NH2627")) {
    const gv = db.giaoVien.find((g) => g.maGiaoVien === l.maGiaoVien)!;
    const tk = db.taiKhoan.find((t) => t.maTaiKhoan === gv.maTaiKhoan)!;
    tk.maPhanQuyen = "GVCN";
  }

  // --- PPCT + TKB cho các học kỳ
  let ppctSeq = 0;
  let ctSeq = 0;
  const taoPPCT = (maHK: string, ngayNhap: string) => {
    const soTuanHK = 18;
    for (const k of KHOI) {
      for (const m of MON_HOC) {
        ppctSeq++;
        const maPPCT = `PPCT${String(ppctSeq).padStart(4, "0")}`;
        db.ppct.push({
          maPPCT,
          tepPPCT: `PPCT_${m.maMonHoc}_${k.maKhoi}_${maHK}.xlsx`,
          maHocKy: maHK,
          maKhoi: k.maKhoi,
          maMonHoc: m.maMonHoc,
        });
        const topics = NOI_DUNG[m.maMonHoc]!;
        const tong = SO_TIET_TUAN[m.maMonHoc]! * soTuanHK;
        const lap: Record<string, number> = {};
        for (let i = 1; i <= tong; i++) {
          const topic =
            topics[Math.min(topics.length - 1, Math.floor(((i - 1) / tong) * topics.length))]!;
          lap[topic] = (lap[topic] ?? 0) + 1;
          ctSeq++;
          db.chiTietPPCT.push({
            maChiTietPPCT: `CTP${String(ctSeq).padStart(6, "0")}`,
            soThuTuTiet: i,
            noiDungBaiDay: `${topic}${lap[topic]! > 1 ? ` (tiết ${lap[topic]})` : ""}`,
            maPPCT,
          });
        }
      }
    }
    void ngayNhap;
  };
  let tkbSeq = 0;
  let cttSeq = 0;
  /** Mẫu TKB một tuần (Thứ 2 → Thứ 6, tiết 1 → 5); tiết 1 thứ Hai là chào cờ/HĐTN do GVCN phụ trách. */
  const MAU: string[][] = [
    ["HDTN", "TOAN", "VAN", "ANH", "KHTN"],
    ["TOAN", "VAN", "LSDL", "GDTC", "KHTN"],
    ["ANH", "TOAN", "KHTN", "VAN", "TIN"],
    ["VAN", "LSDL", "TOAN", "ANH", "CN"],
    ["KHTN", "LSDL", "GDTC", "NT", "GDCD"],
  ];
  const taoTKB = (maHK: string, ngayApDung: string, maNH: string) => {
    tkbSeq++;
    const maTKB = `TKB${String(tkbSeq).padStart(3, "0")}`;
    db.tkb.push({
      maTKB,
      tepTKB: `TKB_${maHK}_ap_dung_${ngayApDung}.xlsx`,
      ngayApDung,
      maHocKy: maHK,
    });
    const lops = db.lop.filter((l) => l.maNamHoc === maNH);
    const busy = new Set<string>(); // gv|thu|tiet
    const load: Record<string, number> = {};
    lops.forEach((l, li) => {
      // Mỗi lớp xoay thứ tự tiết trong ngày để giáo viên dạy nhiều lớp không bị trùng lịch.
      const lich: { thu: number; tiet: number; mon: string }[] = [];
      MAU.forEach((ngay, d) => {
        const thu = d + 2;
        if (d === 0) {
          lich.push({ thu, tiet: 1, mon: "HDTN" });
          const rest = ngay.slice(1);
          rest.forEach((mon, i) => lich.push({ thu, tiet: ((i + li) % 4) + 2, mon }));
        } else {
          ngay.forEach((mon, i) => lich.push({ thu, tiet: ((i + li + d) % 5) + 1, mon }));
        }
      });
      const theoMon = new Map<string, { thu: number; tiet: number }[]>();
      for (const x of lich) theoMon.set(x.mon, [...(theoMon.get(x.mon) ?? []), x]);
      for (const [mon, slots] of theoMon) {
        let gv: string | undefined;
        if (mon === "HDTN") gv = l.maGiaoVien!;
        else {
          const pool = gvTheoMon[mon]!;
          gv = pool
            .slice()
            .sort((a, b) => (load[a] ?? 0) - (load[b] ?? 0))
            .find((g) => slots.every((x) => !busy.has(`${g}|${x.thu}|${x.tiet}`)));
          if (!gv) {
            // Không còn giáo viên rảnh: bổ sung một giáo viên cho môn này.
            const ten = tenNgauNhien();
            const parts = slug(ten).split(" ");
            let un = `${parts[parts.length - 1]}.${parts[0]}`;
            let k = 2;
            while (usernames.has(un)) un = `${parts[parts.length - 1]}.${parts[0]}${k++}`;
            usernames.add(un);
            gv = themTK(ten, un, "GVBM", `0912${String(1000000 + sdt++).slice(1)}`);
            pool.push(gv);
          }
        }
        for (const x of slots) {
          busy.add(`${gv}|${x.thu}|${x.tiet}`);
          load[gv] = (load[gv] ?? 0) + 1;
          cttSeq++;
          db.chiTietTKB.push({
            maChiTietTKB: `CTT${String(cttSeq).padStart(5, "0")}`,
            thu: x.thu,
            tiet: x.tiet,
            maTKB,
            maLop: l.maLop,
            maMonHoc: mon,
            maGiaoVien: gv,
          });
        }
      }
    });
  };
  taoPPCT("HK1-2526", "2025-08-25");
  taoPPCT("HK2-2526", "2026-01-05");
  taoPPCT("HK1-2627", "2026-08-25");
  taoPPCT("HK2-2627", "2026-11-30");
  taoTKB("HK1-2526", "2025-09-08", "NH2526");
  taoTKB("HK2-2526", "2026-01-19", "NH2526");
  taoTKB("HK1-2627", "2026-09-07", "NH2627");

  // --- Hình thành tiết dạy cho các học kỳ đã có đủ dữ liệu
  const seq = { n: 0 };
  let cur = db;
  for (const hk of ["HK1-2526", "HK2-2526", "HK1-2627"]) cur = hinhThanh(cur, hk, seq).db;
  Object.assign(db, cur);

  moPhongTrangThai(db, r, today);
  // Phạm vi trả lại của sổ "Yêu cầu chỉnh sửa": các tuần có tiết "Chờ chỉnh sửa"
  const tuanCho = new Set(
    db.tietDay.filter((t) => t.trangThai === "Chờ chỉnh sửa").map((t) => t.maSoDauBaiTuan),
  );
  for (const s of db.soDauBai.filter((x) => x.trangThai === "Yêu cầu chỉnh sửa"))
    for (const st of db.soDauBaiTuan)
      if (st.maSoDauBai === s.maSoDauBai && tuanCho.has(st.maSoDauBaiTuan))
        db.phamViChinhSua.push({
          maPhamVi: `${s.maSoDauBai}|${st.maSoDauBaiTuan}`,
          maSoDauBai: s.maSoDauBai,
          maSoDauBaiTuan: st.maSoDauBaiTuan,
        });
  taoNhatKyVaThongBao(db, today);
  return db;
}

/** Đề xuất danh sách tuần học theo thời gian học kỳ (HĐ10). */
export function deXuatTuan(bd: string, kt: string, batDau = 1) {
  const out: { soTuan: number; ngayBatDau: string; ngayKetThuc: string }[] = [];
  // Tuần bắt đầu từ thứ Hai.
  let d = parseDate(bd);
  const dow = d.getDay();
  if (dow !== 1) d.setDate(d.getDate() - ((dow + 6) % 7));
  let n = batDau;
  while (toISODate(d) <= kt) {
    const s = toISODate(d);
    const e = addDays(s, 6);
    out.push({ soTuan: n++, ngayBatDau: s < bd ? bd : s, ngayKetThuc: e > kt ? kt : e });
    d = parseDate(addDays(s, 7));
  }
  return out;
}

const NHAN_XET = [
  "Lớp học nghiêm túc, chuẩn bị bài đầy đủ.",
  "Học sinh tích cực phát biểu, hiểu bài.",
  "Lớp trật tự, một số em cần chú ý hơn.",
  "Hoạt động nhóm tốt, hoàn thành nhiệm vụ.",
  "Lớp sôi nổi, còn vài em chưa làm bài tập về nhà.",
];

function diemVaXepLoai(r: () => number): { diem: number; xl: XepLoai } {
  const x = r();
  const diem = x < 0.62 ? 10 : x < 0.88 ? 9 : x < 0.96 ? 8 : 7;
  return { diem, xl: diem >= 9 ? "Tốt" : diem >= 8 ? "Khá" : "Trung bình" };
}

/** Gán trạng thái cho dữ liệu mẫu theo ngày hiện tại để giao diện có số liệu thực tế. */
function moPhongTrangThai(db: Database, r: () => number, today: string) {
  const now = new Date();
  const ctTKB = new Map(db.chiTietTKB.map((c) => [c.maChiTietTKB, c]));
  const soTuan = new Map(db.soDauBaiTuan.map((s) => [s.maSoDauBaiTuan, s]));
  const tuan = new Map(db.tuanHoc.map((t) => [t.maTuanHoc, t]));
  const lopById = new Map(db.lop.map((l) => [l.maLop, l]));

  const ghi = (t: TietDay, xacNhan: boolean) => {
    const { diem, xl } = diemVaXepLoai(r);
    t.soVangCoPhep = r() < 0.25 ? 1 : 0;
    t.soVangKhongPhep = r() < 0.06 ? 1 : 0;
    t.nhanXet = NHAN_XET[Math.floor(r() * NHAN_XET.length)]!;
    t.diemTietDay = diem;
    t.xepLoai = xl;
    t.trangThai = xacNhan ? "GVBM đã xác nhận" : "Đã ghi";
    if (xacNhan) {
      const kt = ketThucTiet(t.ngayDay, ctTKB.get(t.maChiTietTKB)?.tiet ?? 5);
      t.thoiDiemXacNhan = new Date(kt.getTime() + 3 * 3600_000).toISOString();
    }
  };

  // Tuần hiện tại (theo ngày hôm nay) của năm học đang diễn ra.
  const tuanHienTai = db.tuanHoc.find(
    (t) => t.ngayBatDau <= today && today <= addDays(t.ngayBatDau, 6),
  );

  for (const t of db.tietDay) {
    const st = soTuan.get(t.maSoDauBaiTuan)!;
    const lop = lopById.get(db.soDauBai.find((s) => s.maSoDauBai === st.maSoDauBai)!.maLop)!;
    if (lop.maNamHoc === "NH2526") {
      ghi(t, true);
      continue;
    }
    const kt = ketThucTiet(t.ngayDay, ctTKB.get(t.maChiTietTKB)?.tiet ?? 5);
    if (kt > now) continue; // chưa diễn ra
    const tuanT = tuan.get(st.maTuanHoc)!;
    const cungTuan = tuanHienTai && tuanT.maTuanHoc === tuanHienTai.maTuanHoc;
    const x = r();
    if (cungTuan) {
      if (t.ngayDay === today) {
        if (x < 0.5) ghi(t, x < 0.25);
      } else ghi(t, x < 0.8);
    } else {
      // Các tuần trước: phần lớn đã xác nhận, còn sót một ít để giáo viên xử lý.
      const gan = tuanHienTai ? tuanHienTai.soTuan - tuanT.soTuan : 99;
      if (gan <= 1 && x < 0.06) continue; // quên ghi
      ghi(t, !(gan <= 2 && x < 0.12));
    }
  }

  // Lớp 9A1: tuần vừa kết thúc đã đủ tiết GVBM xác nhận, chờ GVCN xác nhận sổ tuần (minh họa).
  if (tuanHienTai) {
    for (const t of db.tietDay) {
      const st = soTuan.get(t.maSoDauBaiTuan)!;
      const tu = tuan.get(st.maTuanHoc)!;
      const lop = lopById.get(db.soDauBai.find((s) => s.maSoDauBai === st.maSoDauBai)!.maLop)!;
      if (
        lop.tenLop === "9A1" &&
        lop.maNamHoc === "NH2627" &&
        tu.maHocKy === tuanHienTai.maHocKy &&
        tu.soTuan === tuanHienTai.soTuan - 1 &&
        t.trangThai !== "GVBM đã xác nhận"
      )
        ghi(t, true);
    }
  }

  // Sổ tuần: tuần đã qua và mọi tiết đã xác nhận -> GVCN đã xác nhận (trừ tuần gần nhất của vài lớp).
  const tietTheoTuan = new Map<string, TietDay[]>();
  for (const t of db.tietDay) {
    const a = tietTheoTuan.get(t.maSoDauBaiTuan) ?? [];
    a.push(t);
    tietTheoTuan.set(t.maSoDauBaiTuan, a);
  }
  for (const s of db.soDauBaiTuan) {
    const tu = tuan.get(s.maTuanHoc)!;
    const list = tietTheoTuan.get(s.maSoDauBaiTuan) ?? [];
    const het = tu.ngayKetThuc < today;
    if (het && list.length && list.every((t) => t.trangThai === "GVBM đã xác nhận")) {
      const lop = lopById.get(db.soDauBai.find((x) => x.maSoDauBai === s.maSoDauBai)!.maLop)!;
      const ganNhat =
        tuanHienTai && tu.maHocKy === tuanHienTai.maHocKy && tu.soTuan === tuanHienTai.soTuan - 1;
      if (ganNhat && ["7A1", "8A2", "9A1"].includes(lop.tenLop)) continue;
      s.trangThai = "GVCN đã xác nhận";
      s.thoiDiemXacNhanGVCN = thoiDiemVN(addDays(tu.ngayBatDau, 5), "16:30").toISOString();
    }
  }

  // Một vài tình huống chỉnh sửa trong năm học hiện tại.
  const tietLop = (ten: string) =>
    db.tietDay.filter((t) => {
      const st = soTuan.get(t.maSoDauBaiTuan)!;
      const so = db.soDauBai.find((x) => x.maSoDauBai === st.maSoDauBai)!;
      return lopById.get(so.maLop)?.tenLop === ten && lopById.get(so.maLop)?.maNamHoc === "NH2627";
    });
  const xacNhanChuaTuan = (ten: string) =>
    tietLop(ten).filter(
      (t) =>
        t.trangThai === "GVBM đã xác nhận" &&
        soTuan.get(t.maSoDauBaiTuan)!.trangThai === "Chưa xác nhận",
    );
  // GVBM gửi đề nghị chỉnh sửa (chờ GVCN xử lý) ở lớp 7A1.
  for (const t of xacNhanChuaTuan("7A1").slice(-2)) {
    t.coDeNghiChinhSua = true;
    t.lyDoDeNghiSua = "Nhập nhầm số học sinh vắng, cần sửa lại.";
    t.thoiDiemDeNghiSua = new Date(now.getTime() - 3 * 3600_000).toISOString();
  }
  // GVCN đã cho phép chỉnh sửa một tiết của lớp 6A1.
  const cp = xacNhanChuaTuan("6A1").at(-3);
  if (cp) {
    cp.trangThai = "Chờ chỉnh sửa";
    cp.lyDoChinhSua = "Nội dung nhận xét chưa đúng với tiết dạy.";
  }
  // BGH đã từ chối sổ lớp 8A2: trả lại một tuần, một tiết.
  const so8A2 = db.soDauBai.find(
    (s) => lopById.get(s.maLop)?.tenLop === "8A2" && lopById.get(s.maLop)?.maNamHoc === "NH2627",
  );
  if (so8A2 && tuanHienTai) {
    const tuanTra = db.soDauBaiTuan.find(
      (s) =>
        s.maSoDauBai === so8A2.maSoDauBai &&
        tuan.get(s.maTuanHoc)!.soTuan === tuanHienTai.soTuan - 3,
    );
    if (tuanTra) {
      so8A2.trangThai = "Yêu cầu chỉnh sửa";
      so8A2.lyDo =
        "Tuần " + tuan.get(tuanTra.maTuanHoc)!.soTuan + ": tiết Ngữ văn ghi thiếu nhận xét.";
      tuanTra.trangThai = "Chưa xác nhận";
      tuanTra.thoiDiemXacNhanGVCN = null;
      const t = (tietTheoTuan.get(tuanTra.maSoDauBaiTuan) ?? []).find(
        (x) => ctTKB.get(x.maChiTietTKB)?.maMonHoc === "VAN",
      );
      if (t) {
        t.trangThai = "Chờ chỉnh sửa";
        t.lyDoChinhSua = so8A2.lyDo;
      }
    }
  }

  // Năm học 2025-2026 (đã kết thúc): minh họa các bước xác nhận, khóa sổ.
  const hieuTruong = db.taiKhoan.find((t) => t.tenDangNhap === "hieutruong")!;
  for (const so of db.soDauBai) {
    const lop = lopById.get(so.maLop)!;
    if (lop.maNamHoc !== "NH2526") continue;
    const cacTuan = db.soDauBaiTuan
      .filter((s) => s.maSoDauBai === so.maSoDauBai)
      .sort((a, b) => tuan.get(a.maTuanHoc)!.soTuan - tuan.get(b.maTuanHoc)!.soTuan);
    if (lop.tenLop === "9A1") {
      // Còn tuần cuối chưa được GVCN xác nhận.
      const cuoi = cacTuan.at(-1)!;
      cuoi.trangThai = "Chưa xác nhận";
      cuoi.thoiDiemXacNhanGVCN = null;
    }
    if (lop.tenLop === "6A1" || lop.tenLop === "7A1") {
      so.trangThai = lop.tenLop === "6A1" ? "Đã khóa" : "BGH đã xác nhận";
      so.thoiDiemXacNhanBGH = "2026-06-05T02:30:00.000Z";
      so.maTaiKhoan = hieuTruong.maTaiKhoan;
    }
  }
}

function taoNhatKyVaThongBao(db: Database, today: string) {
  const tk = (u: string) => db.taiKhoan.find((t) => t.tenDangNhap === u)!.maTaiKhoan;
  const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
  let n = 0;
  const nk = (
    h: number,
    u: string,
    hanhDong: string,
    doiTuong: string,
    ma: string,
    noiDung: string,
  ) =>
    db.nhatKy.push({
      maNhatKy: `NK${String(++n).padStart(5, "0")}`,
      thoiDiem: ago(h),
      hanhDong,
      doiTuong,
      maDoiTuong: ma,
      noiDung,
      maTaiKhoan: tk(u),
    });
  nk(
    24 * 100,
    "admin",
    "Thêm năm học",
    "NAM_HOC",
    "NH2627",
    "Năm học 2026-2027 (05/09/2026 – 31/05/2027)",
  );
  nk(24 * 99, "admin", "Thiết lập tuần học", "HOC_KY", "HK1-2627", "Lưu 19 tuần học của Học kỳ I");
  nk(24 * 98, "phohieutruong", "Nhập PPCT", "PPCT", "HK1-2627", "Nhập 44 tệp PPCT Học kỳ I");
  nk(24 * 98, "phohieutruong", "Nhập TKB", "TKB", "TKB003", "TKB Học kỳ I áp dụng từ 07/09/2026");
  nk(
    24 * 97,
    "hieutruong",
    "Hình thành tiết dạy",
    "HOC_KY",
    "HK1-2627",
    "Hình thành tiết dạy và sổ đầu bài Học kỳ I",
  );
  nk(24 * 9, "phohieutruong", "Nhập PPCT", "PPCT", "HK2-2627", "Nhập 44 tệp PPCT Học kỳ II");
  nk(
    24 * 6,
    "hieutruong",
    "Từ chối sổ đầu bài",
    "SO_DAU_BAI",
    "SDB-8A2-2627",
    "Trả lại 1 tuần, 1 tiết để chỉnh sửa",
  );
  nk(
    24 * 2,
    "thu.le",
    "Xác nhận sổ tuần",
    "SO_DAU_BAI_TUAN",
    "7A1",
    "Xác nhận sổ đầu bài tuần trước",
  );
  nk(5, "an.nguyen", "Xác nhận tiết dạy", "TIET_DAY", "7A1", "Xác nhận tiết Toán");
  nk(3, "thu.le", "Đề nghị chỉnh sửa", "TIET_DAY", "7A1", "Đề nghị sửa tiết đã xác nhận");
  db.nhatKy.reverse();

  let m = 0;
  const tb = (
    u: string,
    h: number,
    tieuDe: string,
    noiDung: string,
    daDoc = false,
    lienKet?: string,
  ) =>
    db.thongBao.push({
      maThongBao: `TB${String(++m).padStart(5, "0")}`,
      tieuDe,
      noiDung,
      thoiDiemGui: ago(h),
      daDoc,
      maTaiKhoan: tk(u),
      lienKet,
    });
  tb(
    "thu.le",
    3,
    "Có đề nghị chỉnh sửa tiết dạy",
    "Lớp 7A1 có 2 tiết được giáo viên bộ môn đề nghị chỉnh sửa.",
    false,
    "/so-dau-bai",
  );
  tb(
    "thu.le",
    30,
    "Tuần đủ điều kiện xác nhận",
    "Sổ tuần lớp 7A1 đã đủ điều kiện để giáo viên chủ nhiệm xác nhận.",
    false,
    "/so-dau-bai",
  );
  tb(
    "ngoc.tran",
    26,
    "Đã cho phép chỉnh sửa",
    "Bạn đã mở lại một tiết của lớp 6A1 để giáo viên bộ môn chỉnh sửa.",
    true,
  );
  tb(
    "an.nguyen",
    4,
    "Nhắc ghi sổ đầu bài",
    "Bạn còn tiết dạy chưa ghi thông tin trong tuần này.",
    false,
    "/so-dau-bai",
  );
  tb(
    "hieutruong",
    24 * 6,
    "Đã gửi yêu cầu chỉnh sửa",
    "Sổ đầu bài lớp 8A2 đang ở trạng thái Yêu cầu chỉnh sửa.",
    true,
  );
  tb(
    "phohieutruong",
    24 * 2,
    "Chưa nhập TKB Học kỳ II",
    "Cần nhập TKB Học kỳ II trước khi hình thành tiết dạy.",
    false,
    "/day-hoc/tkb",
  );
  tb(
    "hieutruong",
    24 * 2,
    "Chưa thiết lập tuần học",
    "Học kỳ II năm học 2026-2027 chưa có danh sách tuần học.",
    false,
    "/day-hoc/tuan-hoc",
  );
  void today;
}
