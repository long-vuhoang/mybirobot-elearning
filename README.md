# MyBiRobot Học

Web học robot humanoid cho học sinh lớp 5, THCS và THPT. Phạm vi và luật dựng ở [AGENTS.md](AGENTS.md), kiến trúc ở [docs/](docs/).

| Muốn biết | Đọc |
|---|---|
| Đang ở đâu, việc tiếp theo | [STATUS.md](STATUS.md) |
| Mã chia thế nào, thêm thứ gì thì sửa ở đâu | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Cách làm việc, xin duyệt, kiểm tra | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Vì sao chọn như vậy | [DECISIONS.md](DECISIONS.md) |
| Kiểm tra, dựng, review bài học | [docs/10-soan-bai-hoc.md](docs/10-soan-bai-hoc.md) |
| Kiểm định phần việc của AI khác | [docs/11-kiem-dinh.md](docs/11-kiem-dinh.md) |

## Chạy

Cần Node từ 22.18.

```bash
npm install
npm run dev
```

## Duyệt giao diện

```bash
npm run review
```

Mở http://localhost:4173 rồi bấm một trong ba lớp mẫu ở màn đăng nhập. Đây là bản đã đóng gói, chạy nhanh như bản thật. Khác bản phát hành ở chỗ hiện cả chương chưa đủ nội dung và có nút vào bằng học sinh mẫu. Tiến độ lưu trong trình duyệt. Muốn học lại từ đầu thì xóa dữ liệu của trang này. Đi giới thiệu thì bấm một trong ba nút ở khung "Demo trọn vẹn": mỗi lần bấm là bắt đầu lại từ đầu, đi hết phần chào, hướng dẫn, ba bài ngắn rồi tới Playground. Ba nút lớp mẫu vào thẳng. Đăng nhập bằng tay thì như học sinh thật: mã trường `THU`, tên `hamy.8a`, mật khẩu ban đầu `lan-dau`, phải đặt mật khẩu mới, xem phần chào học sinh mới, và từ đó chỉ mật khẩu mới dùng được.

| Lệnh | Việc |
|---|---|
| `node apps/web/tests/shots.ts` | Chụp các màn, ghép cạnh ảnh mẫu nếu có, ghi vào `test-results/man-hinh` |
| `node apps/web/tests/smooth.ts` | Đo số hình mỗi giây khi CPU chậm 6 lần, và thời gian tải trên 4G chậm |
| `node apps/web/tests/browsers.ts` | So kết quả phòng 2D và 3D giữa Chrome, Firefox và WebKit. Cần `npx playwright-core install firefox webkit` |
| `node apps/web/tests/demos.ts <mã bài>` | Quay hình động cho khung mô tả bài ở Trang chủ. Cần `ffmpeg` |
| `node apps/web/tests/memory.ts` | Đổi bài 3D 20 lần, xem bộ nhớ có tăng mãi không |

Các lệnh này cần `npm run build:review` trước.

## Đưa bản demo lên mạng

Bản demo đặt trên Cloudflare, miễn phí: tệp tĩnh, và một đoạn mã nhỏ ở `apps/mailbox` gửi góp ý vào hòm thư. Mỗi người xem có dữ liệu riêng trong trình duyệt của họ.

**Làm một lần, trên trang quản trị Cloudflare:**

1. Đưa tên miền vào Cloudflare (đổi nameserver theo hướng dẫn của họ).
2. Trong tên miền đó, mở **Email Routing**, bật lên, thêm `richardvukales@gmail.com` làm địa chỉ đích. Cloudflare gửi một thư xác nhận, mở ra và bấm đồng ý.
3. Sửa `FROM` trong `apps/mailbox/wrangler.jsonc` thành một địa chỉ của tên miền, ví dụ `gop-y@<tên miền>`. Địa chỉ này không cần có hòm thư thật.

**Cách nhanh, không cần dòng lệnh:** chạy `npm run build:review` rồi kéo thả thư mục `apps/web/dist-duyet` lên trang quản trị Cloudflare. Xem web, học và chơi đều được. Riêng nút góp ý không gửi được thư, vì mã nhận thư chỉ lên theo cách bên dưới.

**Mỗi lần có bản mới:**

```bash
npm run build:review
npx wrangler@latest login     # chỉ lần đầu, mở trình duyệt để đồng ý
npx wrangler@latest deploy --config apps/mailbox/wrangler.jsonc
```

Lệnh in ra địa chỉ `mybirobot-demo.<tài khoản>.workers.dev`. Mở ra, bấm phong bì ở góc phải trên, gửi thử một góp ý rồi xem hòm thư. Gắn tên miền: vào dự án **mybirobot-demo**, mục **Domains**, thêm ví dụ `demo.<tên miền>`.

Chặn người lạ, vì bốn phim báo chí trong phần chào chưa xin phép: mục **Zero Trust**, **Access**, tạo ứng dụng cho **cả hai địa chỉ** (tên miền riêng và `workers.dev`), chỉ cho phép email của người được mời. Xong thì mở bằng cửa sổ ẩn danh để chắc là bị hỏi.

Đừng bật Web Analytics hay các tính năng tự chèn mã của Cloudflare: CSP của web chặn mã lạ và báo lỗi.

Thử cả phần gửi thư ngay trên máy, không gửi thật: `npx wrangler@latest dev --config apps/mailbox/wrangler.jsonc`, nội dung thư in ra cửa sổ lệnh. Bản ở cổng 4173 không có mã nhận thư nên bấm Gửi sẽ báo chưa gửi được.

## Chạy với máy chủ thật

Xem web chạy với máy chủ thật. Cần Docker. Chỉ xem giao diện thì dùng `npm run review` ở trên, không cần bật gì.

```bash
docker run --detach --rm --name mybirobot-db --publish 127.0.0.1:5432:5432 --env POSTGRES_HOST_AUTH_METHOD=trust postgres:18-alpine
export DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres
npm run api:setup -- --demo    # tạo bảng và ba học sinh mẫu, in ra mật khẩu
npm run api:setup -- --first-login hamy.8a    # tùy chọn: xem màn đặt mật khẩu lần đầu và phần chào
SHOW_DRAFTS=1 npm run api      # http://127.0.0.1:3001/api/v1, hiện cả chương chưa đủ nội dung như bản duyệt
npm run grader                 # ở cửa sổ khác: máy chấm. Cần ảnh node:22.18.0-bookworm, hoặc đặt SANDBOX_IMAGE
npm run review:server          # ở cửa sổ khác: http://localhost:4174, bấm một lớp mẫu là vào
docker stop mybirobot-db       # tắt là mất hết dữ liệu thử
```

## Kiểm tra

| Lệnh | Việc |
|---|---|
| `npm run lint` | Lỗi mã và ranh giới giữa các module |
| `npm run check:scope` | Thay đổi có nằm gọn trong một module không |
| `npm run impact -- <module>` | Sửa module này thì nơi nào có thể bị ảnh hưởng |
| `npm run check:content` | Nội dung bài học đúng khuôn |
| `npm run content:print` | In toàn bộ bài học kèm đáp án ra `test-results/noi-dung.md` để duyệt câu chữ |
| `npm run typecheck` | Kiểu dữ liệu |
| `npm test` | Kiểm thử đơn vị và nội dung |
| `npm run build`, `npm run build:review`, `npm run build:server`, rồi `npm run test:build` | Không lộ đáp án. Học trọn cả 32 bài lý thuyết, ba bài mẫu thử thêm bằng phím và cảm ứng. Không tràn ngang, đạt kiểm tra tiếp cận |
| `npm run test:api` | Máy chủ API trên PostgreSQL thật. Tự mở một container Docker rồi tắt khi xong. Có sẵn máy chủ khác thì đặt `TEST_DATABASE_URL` |
| `npm run build:server`, rồi `npm run test:server` | Web với máy chủ và cơ sở dữ liệu thật: mất mạng, hết phiên, máy dùng chung. Cần Docker |
| `npm run test:grader` | Máy chấm: chạy lại bài trong container, tính sao, hàng đợi. Cần Docker |
| `npm run test:sdk` | Toàn bộ kiểm thử của SDK |
| `npm run ci` | Tất cả các kiểm tra |

Máy chưa có Chrome thì chạy `npx playwright-core install chromium`, rồi đặt `CHROME_PATH` tới tệp `chrome` vừa tải. Thiếu `CHROME_PATH` thì kiểm thử trình duyệt của SDK tự bỏ qua.

## Thư mục

| Thư mục | Có gì |
|---|---|
| `apps/` | `web`, `api`, `grader` |
| `packages/` | `contracts`, `scoring`, `lab2d`, `ui` và năm gói SDK (không sửa) |
| `sdk/` | Kiểm thử, công cụ, web mẫu và tài liệu của SDK |
| `content/`, `policies/` | Nội dung bài học và gói policy |
| `reference/` | Bản tham khảo gốc, chỉ để đối chiếu |

Quyết định khi dựng ghi ở [DECISIONS.md](DECISIONS.md), việc cần SDK đổi ghi ở [SDK-CHANGES.md](SDK-CHANGES.md).
