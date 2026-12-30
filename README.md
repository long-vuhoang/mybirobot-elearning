# MyBiRobot Học

Web học robot humanoid cho học sinh lớp 5, THCS và THPT. Phạm vi và luật dựng ở [AGENTS.md](AGENTS.md), kiến trúc ở [docs/](docs/).

| Muốn biết | Đọc |
|---|---|
| Đang ở đâu, việc tiếp theo | [STATUS.md](STATUS.md) |
| Mã chia thế nào, thêm thứ gì thì sửa ở đâu | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Cách làm việc, xin duyệt, kiểm tra | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Vì sao chọn như vậy | [DECISIONS.md](DECISIONS.md) |
| Chỗ dễ sai trước khi sửa mã | [ghi-chep/de-sai/](ghi-chep/de-sai/) |
| Tài khoản và quản trị trường | [docs/13-tai-khoan-va-quan-tri.md](docs/13-tai-khoan-va-quan-tri.md) |
| Hướng dẫn cho thầy cô quản trị | [docs/14-huong-dan-quan-tri.md](docs/14-huong-dan-quan-tri.md) |
| Đưa máy chủ thật lên mạng | [docs/15-dua-may-chu-len-mang.md](docs/15-dua-may-chu-len-mang.md) |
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

Mở http://localhost:4173 rồi bấm một trong ba lớp mẫu ở màn đăng nhập. Đây là bản đã đóng gói, chạy nhanh như bản thật. Khác bản phát hành ở chỗ hiện cả chương chưa đủ nội dung và có nút vào bằng học sinh mẫu. Tiến độ lưu trong trình duyệt. Muốn học lại từ đầu thì xóa dữ liệu của trang này. Đi giới thiệu thì bấm một trong ba nút ở khung "Demo trọn vẹn": mỗi lần bấm là bắt đầu lại từ đầu, đi hết phần chào, hướng dẫn, ba bài ngắn rồi tới Playground. Ba nút lớp mẫu vào thẳng. Đăng nhập bằng tay thì như học sinh thật: mã trường `THU`, tên `hamy.8a` (hoặc `quantri` để vào khu quản trị trường), mật khẩu ban đầu `lan-dau`, phải đặt mật khẩu mới, xem phần chào học sinh mới, và từ đó chỉ mật khẩu mới dùng được.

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

Địa chỉ: https://gentle-wood-bc51.longvh1905.workers.dev

**Mỗi lần có bản mới:**

```bash
npm run build:review
npx wrangler@latest login     # chỉ lần đầu, mở trình duyệt để đồng ý
npx wrangler@latest deploy --config apps/mailbox/wrangler.jsonc
```

Đừng kéo thả thư mục lên trang quản trị nữa: làm vậy thì mất đoạn mã nhận góp ý, nút Gửi sẽ báo chưa gửi được.

**Làm một lần để nhận được thư góp ý.** Không cần tên miền: đoạn mã trên Cloudflare chuyển góp ý cho một đoạn mã nhỏ trong tài khoản Google, đoạn đó gửi thư.

1. Mở https://script.google.com bằng tài khoản Google của bạn, bấm **New project**, dán cả tệp `apps/mailbox/google/gui-thu.gs` vào, bấm lưu.
2. Ở thanh trên, chọn hàm **thu** rồi bấm **Run**. Google hỏi quyền gửi thư thì đồng ý. Trong hòm thư sẽ có một lá "Thư thử".
3. Bấm **Deploy**, **New deployment**, loại **Web app**, **Execute as: Me**, **Who has access: Anyone**. Chép địa chỉ kết thúc bằng `/exec`.
4. Chạy `npx wrangler@latest secret put MAIL_URL --config apps/mailbox/wrangler.jsonc` rồi dán địa chỉ đó. Đây là bí mật, đừng đưa vào kho hay gửi cho người khác.

Google cho gửi 100 thư mỗi ngày với tài khoản thường. Thư không đi thì web báo chưa gửi được và giữ nguyên chữ đã viết. Xem lý do: `npx wrangler@latest tail --config apps/mailbox/wrangler.jsonc`.

Chặn người lạ, vì bốn phim báo chí trong phần chào chưa xin phép: mục **Zero Trust**, **Access**, tạo ứng dụng cho **cả hai địa chỉ** (tên miền riêng và `workers.dev`), chỉ cho phép email của người được mời. Xong thì mở bằng cửa sổ ẩn danh để chắc là bị hỏi.

Đừng bật Web Analytics hay các tính năng tự chèn mã của Cloudflare: CSP của web chặn mã lạ và báo lỗi.

Thử trên máy: `npx wrangler@latest dev --config apps/mailbox/wrangler.jsonc`. Bản ở cổng 4173 không có mã nhận thư nên bấm Gửi sẽ báo chưa gửi được.

## Cho người khác vào thử bản có tài khoản

`npm run share` bật cả bộ trên máy này với tài khoản mẫu và in ra một địa chỉ tạm. Cần Docker. Chi tiết ở [docs/15](docs/15-dua-may-chu-len-mang.md).

## Chạy với máy chủ thật

Xem web chạy với máy chủ thật. Cần Docker. Chỉ xem giao diện thì dùng `npm run review` ở trên, không cần bật gì.

```bash
docker run --detach --rm --name mybirobot-db --publish 127.0.0.1:5432:5432 --env POSTGRES_HOST_AUTH_METHOD=trust postgres:18-alpine
export DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres
npm run api:setup -- --demo    # tạo bảng và ba học sinh mẫu, in ra mật khẩu
npm run api:setup -- --first-login hamy.8a    # tùy chọn: xem màn đặt mật khẩu lần đầu và phần chào
npm run api:setup -- --add-school THU "Trường dùng thử"    # tùy chọn: tài khoản quản trị của trường mẫu, in ra mật khẩu
npm run api:setup -- --reset-admin THU    # quản trị quên mật khẩu
SHOW_DRAFTS=1 npm run api      # http://127.0.0.1:3001/api/v1, hiện cả chương chưa đủ nội dung như bản duyệt
npm run grader                 # ở cửa sổ khác: máy chấm. Cần ảnh node:22.18.0-bookworm, hoặc đặt SANDBOX_IMAGE
npm run review:server          # ở cửa sổ khác: http://localhost:4174, bấm một lớp mẫu là vào
docker stop mybirobot-db       # tắt là mất hết dữ liệu thử
```

## Sao lưu

Cần Docker và `DATABASE_URL`. Tệp sao lưu có họ tên và bài làm của học sinh, chưa mã hóa: để nơi chỉ người vận hành đọc được.

```bash
npm run api:backup -- /duong-dan/sao-luu          # ghi một tệp mới, đọc thử lại, giữ 14 tệp gần nhất
npm run api:restore -- /duong-dan/sao-luu/<tệp>   # chỉ vào cơ sở dữ liệu trống
```

Cơ sở dữ liệu thuê ngoài thì thêm `?sslmode=verify-full` vào cuối `DATABASE_URL`.

Muốn tự chạy mỗi đêm thì đặt lệnh đầu vào `cron` của máy chủ. Mỗi học kỳ khôi phục thử một lần sang cơ sở dữ liệu trống rồi đăng nhập thử.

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
| `npm run api:load` | Thử tải: hai trường, 1.000 em cùng lúc, soi xem có lẫn dữ liệu không. Cần Docker |
| `npm run test:grader` | Máy chấm: chạy lại bài trong container, tính sao, hàng đợi. Cần Docker |
| `npm run test:sdk` | Toàn bộ kiểm thử của SDK |
| `npm run ci` | Tất cả các kiểm tra |

Máy chưa có Chrome thì chạy `npx playwright-core install chromium`, rồi đặt `CHROME_PATH` tới tệp `chrome` vừa tải. Thiếu `CHROME_PATH` thì kiểm thử trình duyệt của SDK tự bỏ qua.

## Thư mục

| Thư mục | Có gì |
|---|---|
| `apps/` | `web`, `api`, `grader`, `mailbox` |
| `game/` | Playground: `play`, `build`, `sim` |
| `packages/` | `contracts`, `scoring`, `lab2d`, `grading`, `ui` và năm gói SDK (không sửa) |
| `sdk/` | Kiểm thử, công cụ, web mẫu và tài liệu của SDK |
| `content/`, `policies/` | Nội dung bài học và gói policy |
| `docs/` | Tài liệu đã chốt |
| `ghi-chep/` | Quyết định khi dựng và chỗ dễ sai, chia theo phần |
| `reference/` | Bản tham khảo gốc, chỉ để đối chiếu |

Quyết định khi dựng ghi ở [DECISIONS.md](DECISIONS.md), việc cần SDK đổi ghi ở [SDK-CHANGES.md](SDK-CHANGES.md).
