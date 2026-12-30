# 2. Kiến trúc

## Toàn cảnh

```mermaid
flowchart LR
  subgraph browser[Trình duyệt của học sinh]
    app[Web một trang]
    simw[Worker mô phỏng: MuJoCo và policy]
    stuw[Worker code học sinh]
    rlw[Worker con lắc 2D]
    app <--> simw
    app <--> stuw
    app <--> rlw
  end
  subgraph server[Máy chủ]
    static[Tệp tĩnh: web, nội dung, SDK, policy]
    api[API]
    db[(PostgreSQL)]
    grader[Máy chấm]
    child[Tiến trình cách ly chạy code học sinh]
    api <--> db
    grader <--> db
    grader <--> child
  end
  app -->|tải| static
  app <-->|tiến độ, bài nộp| api
```

Ba phần chạy độc lập: tệp tĩnh, API, máy chấm. Máy chấm hỏng thì học sinh vẫn học và nộp bài, chỉ là điểm chính thức tới chậm.

## Bố trí kho mã

```text
apps/
  web/            React, Vite
  api/            Node, HTTP JSON
  grader/         Node, lấy bài từ PostgreSQL rồi chấm
  cloud/          đưa web và API lên Cloudflare, xem docs/15
packages/
  contracts/      từ reference/contracts.ts, kèm schema kiểm tra lúc chạy
  scoring/        từ reference/scoring
  lab2d/          từ reference/lab2d
  grading/        chấm sao bài 2D và 3D, dùng chung cho web và máy chấm
  ui/             token và thành phần giao diện
  mybirobot-sdk/  sim-core/  viewer-adapter/  blockly-bridge/  lessons/     (chép nguyên từ mybirobot_sdk)
content/          course.*.json, lessons/, labs/, banks/
policies/         mỗi policy một thư mục
tools/            kiểm tra nội dung, quét policy, nhập danh sách lớp
```

Quy tắc phụ thuộc, `npm run lint` kiểm tra theo `modules.json`:

- `contracts`, `scoring`, `lab2d` không phụ thuộc gì ngoài chính nó. Không dùng DOM, không dùng Node.
- `grading` dùng `contracts`, `scoring`, `lab2d` và SDK. Hai cửa vào riêng, `grading/lab2d` và `grading/lab3d`, để phòng 2D không kéo theo SDK.
- `ui` chỉ phụ thuộc `contracts`.
- `web` không được import `lessons/solutions`, vì đó là đáp án. Không được import `content/banks`.
- `api` không import SDK. Chỉ `grader` và `web` dùng SDK.

## Phiên bản

SDK đã khóa các bản sau, giữ nguyên: Node từ 22.18, TypeScript 7.1.2, Vite 7, three 0.180, blockly 13.5.1, `@mujoco/mujoco` 4.2.0, `onnxruntime-web` 1.31.1. Thư viện khác lấy bản ổn định hiện hành và khóa trong lockfile.

Khi nâng `@mujoco/mujoco` hoặc `onnxruntime-web`, kết quả mô phỏng có thể đổi. Phải chạy lại toàn bộ kiểm thử của SDK và quét lại policy.

## Bên trong web

Web chia thành module, danh sách và ranh giới nằm ở [ARCHITECTURE.md](../ARCHITECTURE.md). Trách nhiệm của ba phần nặng nhất:

| Phần | Trách nhiệm | Không làm |
|---|---|---|
| Phòng 2D | Màn con lắc và xe đẩy, điều khiển Worker, mỗi seed một Worker | Tự viết lại thuật toán học, vì nó nằm ở `packages/lab2d` |
| Phòng 3D | Khối lệnh, trình soạn code, khung 3D, nối SDK | Biết về vật lý |
| Kiểm định | Bảng kiểm định, phát lại | Tự chạy quét trên máy học sinh |

Dữ liệu từ máy chủ dùng một thư viện truy vấn có bộ nhớ đệm. Trạng thái trong một bài dùng reducer thuần, để kiểm thử được mà không cần trình duyệt.

### Đường dẫn

| Đường dẫn | Màn |
|---|---|
| `/dang-nhap` | Đăng nhập |
| `/` | Trang chủ |
| `/lo-trinh` | Lộ trình |
| `/hoc/:lessonId` | Bài lý thuyết, thực hành, kiểm định hoặc ôn chương, tùy `kind` |
| `/hoc/:lessonId/ket-qua` | Kết quả bài thực hành hoặc ôn chương |
| `/tai-khoan` | Tài khoản |
| `/giao-vien/...`, `/quan-tri/...` | Phần cho nhà trường, tải riêng, học sinh không tải về |

## Ba luồng chính

### Học một bài lý thuyết

```mermaid
sequenceDiagram
  participant H as Học sinh
  participant W as Web
  participant A as API
  W->>W: Tải lessons/id.json theo phiên bản nội dung
  H->>W: Chọn, bấm Kiểm tra
  W->>H: Phản hồi ngay, không chờ mạng
  W-->>A: Gửi lượt trả lời theo lô
  H->>W: Xong bước cuối
  W->>A: Hoàn thành bài
  A->>W: Tiến độ mới, bài kế tiếp
```

### Nộp một bài thực hành

```mermaid
sequenceDiagram
  participant W as Web
  participant A as API
  participant D as PostgreSQL
  participant G as Máy chấm
  W->>W: Chạy trong Worker, tính sao tạm
  W->>A: Gửi code hoặc khối lệnh, kèm sao tạm
  A->>D: Lưu, trạng thái provisional
  A->>W: Nhận bài, hiện kết quả tạm
  G->>D: Lấy bài kế tiếp
  G->>G: Chạy lại cùng cảnh và seed
  G->>D: Ghi sao chính thức, trạng thái verified
  W->>A: Hỏi lại sau 2, 5, 10 giây
  A->>W: Kết quả chính thức
```

### Ôn chương

Máy chủ chọn 8 câu, chỉ gửi đề. Học sinh trả lời từng câu, máy chủ trả đúng hoặc sai kèm giải thích. Hết 8 câu, máy chủ tính điểm chương.

## Tải trang

SDK nặng, nên chỉ tải khi mở bài 3D. Đo từ bản build web mẫu của SDK, sau khi nén gzip:

| Phần | Kích thước nén |
|---|---|
| onnxruntime (wasm) | 3,6 MB |
| MuJoCo (wasm) | 1,7 MB |
| Policy đi bộ, hai tệp | 1,2 MB |
| Mô hình robot tay và robot chân | 1,0 MB |
| Blockly, three.js và mã của trang | 0,4 MB |
| **Tổng** | **7,9 MB** |

Mục tiêu:

- Trang chủ và bài lý thuyết: dưới 300 KB JavaScript nén, dùng được trong 3 giây trên mạng 4G chậm.
- Vào bài nào cũng có thanh tải chạy ít nhất 1,1 giây. Bài tải song song bên dưới.
- Bài 3D: đề bài và khung soạn chương trình hiện trọn trước, rồi mới dựng khung 3D và nạp robot, kèm phần trăm. Lần sau lấy từ bộ nhớ đệm.
- Tải trước phần SDK khi học sinh đang ở bài ngay trước một bài 3D, sau khi câu hỏi đã hiện trọn và máy rảnh.
- Tệp tĩnh có mã băm trong tên, đặt `Cache-Control: immutable`. Bật nén cho `.wasm`, `.js`, `.xml`, `.onnx`, `.json`.
- Phông Be Vietnam Pro và JetBrains Mono để trên máy chủ của mình, không gọi Google Fonts, vì mạng trường có thể chặn.

## Bảo mật

| Rủi ro | Cách chặn |
|---|---|
| Code học sinh gọi mạng hoặc đọc dữ liệu | Worker riêng. Phản hồi HTTP của tệp Worker này có CSP riêng: `default-src 'none'; script-src 'unsafe-eval'; connect-src 'none'` |
| Code học sinh treo trang | `ProgramRunner` của SDK tắt Worker sau 2 giây không phản hồi. Worker 2D cần cơ chế tương tự |
| Học sinh sửa kết quả | Máy chủ chạy lại bài. Máy chấm đo kết quả trong tiến trình của nó, không nghe tiến trình chạy code |
| Code học sinh phá máy chấm | Container không mạng, hệ thống tệp chỉ đọc, giới hạn CPU, bộ nhớ và thời gian. Không để khóa cơ sở dữ liệu trong container chạy code |
| Chiếm được máy chấm là mở được mọi container | Máy chấm chạy trên một máy riêng, không chung với cơ sở dữ liệu hay API. Trên Cloudflare thì máy chấm không mở được container nào: người trông coi bên ngoài mở hộ, và code học sinh ở một máy ảo khác, xem [docs/15](15-dua-may-chu-len-mang.md). Tài khoản cơ sở dữ liệu của nó chỉ cần đọc, sửa ba bảng `submissions`, `lesson_progress`, `xp_awards` |
| Dò mật khẩu | Giới hạn 10 lần sai mỗi 15 phút cho mỗi tài khoản. Câu báo lỗi giống nhau cho sai trường, sai tên, sai mật khẩu |
| Lộ phiên trên máy chung | Cookie `HttpOnly`, `Secure`, `SameSite=Lax`, không có Ghi nhớ đăng nhập |
| Xem dữ liệu lớp khác | Mỗi truy vấn của giáo viên kiểm tra bảng `teacher_classes` ở máy chủ |

CSP của trang chính: `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'`. Nếu Blockly hoặc trình soạn code cần nới thêm thì ghi lý do vào `DECISIONS.md`.

SDK tự nói Worker của nó không phải hộp cát tuyệt đối. Vì vậy web không có chức năng cho học sinh chạy code của bạn khác.

## Khi có trục trặc

| Tình huống | Web làm gì |
|---|---|
| Mất mạng giữa bài | Vẫn học tiếp bài đang mở. Lượt trả lời xếp hàng trong IndexedDB, gửi lại khi có mạng, kể cả sau khi đóng tab. Hoàn thành bài thì cần mạng: hiện "Chưa lưu được bài" và nút Thử lại |
| Có câu trả lời đang kẹt trong máy | Dấu "Chờ mạng" ở thanh trên, không có trong màn học. Gửi xong thì tự biến mất |
| Hai học sinh dùng chung một máy | Mỗi người một hàng chờ. Việc của bạn trước chỉ gửi khi chính bạn đó đăng nhập lại |
| Đăng xuất lúc mất mạng | Về màn Đăng nhập ngay. Có mạng thì hủy phiên trên máy chủ trước khi cho ai vào |
| Máy không có WebGL | Hiện ảnh robot và câu "Máy này không mở được khung 3D." Vẫn cho chạy và xem kết quả bằng chữ |
| Tải SDK lỗi | Nút Thử lại, không mất code đang viết |
| Máy chấm chậm | Giữ kết quả tạm, ghi "Đang chấm lại". Quá 5 lần lỗi thì chuyển `failed` và báo cho người vận hành |
| Trình duyệt quá cũ | Kiểm tra WebAssembly, module worker, WebGL2 lúc đăng nhập. Thiếu thì hướng dẫn cập nhật |

## Vận hành

- Ba môi trường: phát triển, thử, thật. Mỗi phần một container. API và máy chấm dùng chung kho mã nên cùng phiên bản SDK.
- Ghi log dạng JSON có mã yêu cầu. Không ghi mật khẩu, họ tên hay nội dung code của học sinh.
- Sao lưu cơ sở dữ liệu hằng ngày, thử khôi phục trước khi mở cho trường.
- Theo dõi: số bài chờ chấm, thời gian chấm, tỉ lệ kết quả máy chủ khác trình duyệt, lỗi tải SDK.

Sức chứa của máy chấm, đo ngày 2026-12-29 trên máy 20 nhân với bốn tiến trình chấm, tính cả thời gian mở container: 40 bài 3D khó nhất (mỗi bài chạy lại năm lần) xong trong 32 giây, 40 bài viết hàm phần thưởng (mỗi bài ba lần huấn luyện) xong trong 53 giây. Máy ít nhân hơn thì phải đo lại.
