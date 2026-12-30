# 15. Đưa máy chủ lên mạng

Bản có tài khoản thật, khác bản demo. Lý do từng lựa chọn ở [ghi-chep/quyet-dinh/may-chu.md](../ghi-chep/quyet-dinh/may-chu.md), mục "S1 tới S5".

**Bản trên Cloudflare mới chạy thử trên máy của người dựng. Chưa đăng, chưa tốn tiền.**

## Chạy cả bộ trên máy mình, 0 đồng

```bash
npm run share                  # có địa chỉ tạm trên mạng để gửi cho người thử
npm run share -- --local       # chỉ mở trên máy này
npm run share -- --new-admin   # quên mật khẩu quản trị thì cấp lại
```

```mermaid
flowchart LR
  em[Trình duyệt của người thử] <-->|HTTPS| cf[Cloudflare: đường nối miễn phí]
  subgraph may[Máy của bạn]
    web[Cổng web] <-->|/api| api[API]
    api <--> db[(PostgreSQL)]
    g[Máy chấm] <-->|lấy bài, ghi sao| db
    g --> hop[Hộp chạy code: không mạng, xong là xóa]
  end
  cf <--> web
```

- Cần Docker. Ctrl+C là tắt hết và địa chỉ hết dùng được. Dữ liệu còn cho lần sau, muốn làm lại từ đầu thì `docker volume rm mybirobot-thu-nha`.
- Mỗi lần bật là một địa chỉ khác. Lệnh chỉ in địa chỉ khi nó dùng được. Có lúc Cloudflare công bố chậm vài phút.
- **Chỉ dùng tài khoản mẫu.** Máy chấm nằm chung máy với cơ sở dữ liệu, trái với [docs/02](02-kien-truc.md), và ai có địa chỉ cũng vào được.
- Đường nối này nhận tối đa 200 yêu cầu cùng lúc và Cloudflare không cam kết gì. Hợp cho nhóm nhỏ, không hợp cho cả trường.

## Dữ liệu đi thế nào

Giống nhau dù chạy ở đâu.

```mermaid
sequenceDiagram
  participant T as Trình duyệt
  participant A as API
  participant D as PostgreSQL
  participant G as Máy chấm
  Note over T,D: Đăng nhập
  T->>A: mã trường, tên đăng nhập, mật khẩu
  A->>D: lấy mã băm, so, ghi phiên 8 giờ
  A->>T: cookie phiên, tên, lớp
  Note over T,D: Học bài lý thuyết
  T->>T: biết đúng sai ngay, mất mạng thì giữ trong máy
  T->>A: các câu trả lời
  A->>D: lưu, cộng XP
  Note over T,G: Nộp bài robot
  T->>A: code hoặc khối lệnh, kèm sao tạm
  A->>D: lưu, chờ chấm
  G->>D: lấy bài, chạy lại trong hộp kín, ghi sao chính thức
  T->>A: hỏi kết quả sau 2, 5, 10 giây
  Note over T,D: Quản trị tạo tài khoản
  T->>T: đọc tệp Excel ngay trên máy
  T->>A: họ tên, lớp
  A->>D: lưu tài khoản, mật khẩu chỉ lưu mã băm
  A->>T: phiếu mật khẩu, chỉ hiện một lần
```

## Bản trên Cloudflare: các phần nằm ở đâu

```mermaid
flowchart LR
  em[Trình duyệt] -->|một địa chỉ, HTTPS| w[Cloudflare Worker: phát web]
  w -->|/api| c[Cloudflare Container: API]
  c --> db[(PostgreSQL thuê ngoài)]
  w -.->|có bài nộp thì đánh thức| g[Cloudflare Container: máy chấm]
  g <-->|lấy bài, ghi sao| db
  g <-->|lệnh robot| h[Cloudflare Container: hộp chạy code, mỗi lần một cái mới]
```

- Web và API phải chung một địa chỉ. Cookie đăng nhập không đi giữa hai tên miền con của `workers.dev`.
- Cloudflare không cho thuê PostgreSQL, nên phải thuê nơi khác. Bắt đầu bằng Neon Free, so giá ở dưới.
- Máy chấm có khóa cơ sở dữ liệu nên **không bao giờ chạy code học sinh**. Mỗi lần chạy code là một container mới: không mạng, không có khóa nào, xong là hủy. Mỗi container của Cloudflare là một máy ảo riêng.
- Máy chấm chỉ bật khi có bài nộp. Hết việc một phút thì tự tắt. Nhờ vậy Neon Free đủ giờ.

Mã ở `apps/cloud`: `src/gate.ts` là cửa vào và hạn mức, `src/keeper.ts` bật và trông container API, `src/foreman.ts` trông máy chấm, `src/room.ts` là hộp chạy code, `build.ts` gom ba ảnh, `wrangler.jsonc` là cấu hình. Đầu bên kia của đường nối là `apps/grader/src/hub.ts`.

## Thử trên máy

```bash
npm run build:server && npm run test:cloud
```

Cần Docker. Lệnh này mở Worker, container API và cơ sở dữ liệu tạm, chạy các kiểm thử web với máy chủ thật qua đúng một địa chỉ, rồi tắt ngang API, cơ sở dữ liệu, máy chấm và hộp chạy code giữa chừng. Chừng năm phút. Không nằm trong `npm run ci` vì phải tải wrangler từ mạng.

**Sửa `apps/cloud`, `server.ts` của API, hoặc `hub.ts`, `sandbox.ts` của máy chấm thì phải chạy lại lệnh này.**

Muốn chạy các bài thử code phá (`apps/grader/src/lab3d.test.ts`, `grade.test.ts`) bằng hộp của Cloudflare thay cho Docker: dựng ảnh bằng `node apps/cloud/build.ts --tests`, mở `wrangler dev`, nộp một bài để đánh thức, rồi đọc log của container máy chấm. Dòng cuối là `KET QUA: 0` thì đạt.

## Thuê PostgreSQL ở đâu

Tra ngày 2026-12-31 trên trang của từng hãng. Cả ba đều có PostgreSQL ở Singapore. Giá chưa gồm thuế.

| Nơi | Giá mỗi tháng | Sao lưu có sẵn | Hợp với mã hiện tại |
|---|---|---|---|
| **Neon, gói Launch (đề xuất)** | Theo giờ chạy: 0,106 USD mỗi giờ cho một đơn vị máy. Cỡ nhỏ nhất (1/4 đơn vị) chạy suốt tháng chừng 19 USD, vắng người thì tự tắt nên ít hơn. Dữ liệu tính riêng, vài GB là vài USD | Quay lại thời điểm bất kỳ trong 7 ngày, 0,20 USD mỗi GB | Dùng `verify-full` được ngay. Có bản 18 |
| DigitalOcean, gói nhỏ nhất | 15 USD cố định | Hằng ngày, giữ 7 ngày, không tính thêm | Có bản 18. Phải tải chứng chỉ riêng của họ, nên phải sửa thêm mã. Tối đa 22 kết nối |
| Supabase, gói Pro | 25 USD cố định | Hằng ngày, giữ 7 ngày | Phải tải chứng chỉ riêng của họ. Kèm nhiều thứ dự án không dùng. Chưa tra có bản 18 không |

Mức 19 USD là khi chạy suốt tháng. Máy chấm tự tắt khi hết việc, nên thực tế chỉ tính những giờ có người học.

Cộng với Cloudflare: gói 5 USD, và các container, xem bảng ước tính ở dưới.

Dữ liệu đặt ở Singapore nghĩa là đưa ra nước ngoài. Dùng tài khoản mẫu thì không sao. Có học sinh thật thì phải xong phần pháp lý trước.

**Bắt đầu bằng Neon Free**, chủ dự án chọn ngày 2026-12-31. Có 1 GB, dữ liệu của 500 em học hết lộ trình ước chừng 100 tới 150 MB. Mỗi tháng có 100 giờ máy, tức 400 giờ ở cỡ nhỏ nhất, hết thì cơ sở dữ liệu dừng tới tháng sau. Vì vậy phải khóa cỡ tối đa ở mức nhỏ nhất. Chỉ quay lại được trong 6 giờ, nên phải tự chạy `npm run api:backup` mỗi ngày.

## Ước tính mỗi tháng

Tính từ bảng giá ngày 2026-12-31, chưa gồm thuế, dùng Neon Free:

| | Nhóm nhỏ dùng thử | 500 em, 26 ngày, mỗi ngày mở 10 giờ và mỗi em nộp một bài |
|---|---|---|
| Gói Workers Paid | 5 USD | 5 USD |
| API, 1 GB | dưới 0,5 USD | chừng 2 USD |
| Máy chấm, 2 GB, chỉ khi bật | gần 0 | tối đa chừng 5 USD |
| Hộp chạy code và CPU | gần 0 | dưới 1 USD |
| **Tổng** | **5 tới 6 USD** | **chừng 8 tới 13 USD** |

## Đăng lần đầu

Chỉ làm khi chủ dự án đồng ý, vì bắt đầu tốn tiền. Dùng tài khoản mẫu, chưa đưa học sinh thật vào.

1. Nâng gói Cloudflare lên Workers Paid, từ 5 USD mỗi tháng.
2. Thuê PostgreSQL 18, đặt ở Singapore. Địa chỉ phải kết thúc bằng `?sslmode=verify-full`. Mức `require` có mã hóa nhưng không kiểm chứng chỉ, nên không chống được kẻ đứng giữa.
3. Tạo bảng và tài khoản mẫu: `DATABASE_URL='...' npm run api:setup -- --demo`.
4. Đặt bí mật rồi đăng:

```bash
npm run build:server && npm run build:cloud
npx wrangler@4.177.0 deploy --config apps/cloud/wrangler.jsonc
npx wrangler@4.177.0 secret put DATABASE_URL --config apps/cloud/wrangler.jsonc
```

5. Mở `https://<địa chỉ>/api/v1/health`. Đúng thì thấy `{"database":true}`. Thấy lỗi 503 thì xem `npx wrangler@4.177.0 tail --config apps/cloud/wrangler.jsonc`.
6. Đo tải thật, lúc cơ sở dữ liệu chưa có trường nào ngoài trường mẫu: `DATABASE_URL='...' npm run api:load -- 250 https://<địa chỉ>`. Lệnh này để lại hai trường thử, đo xong thì tạo lại cơ sở dữ liệu trống.

Bản cho học sinh thật thì sửa `wrangler.jsonc`: `assets.directory` thành `../web/dist` (dựng bằng `npm run build`) và `SHOW_DRAFTS` thành `0`. Điều kiện để mở cho học sinh thật ở [STATUS.md](../STATUS.md), mục "Triển khai".

`DATABASE_URL` là bí mật: không đưa vào kho, không gửi qua chat.

## Khi có trục trặc

| Hỏng gì | Hệ thống tự làm gì | Em thấy gì |
|---|---|---|
| API chết giữa chừng | Bật lại ở yêu cầu kế tiếp. Trên máy thử hết chưa tới 1 giây | Học tiếp, câu trả lời tự gửi lại |
| Máy chấm chết giữa chừng | Bật lại sau tối đa 30 giây và nhận lại ngay những bài đang chấm dở | Sao chính thức tới chậm hơn |
| Hộp chạy code bị sập | Chấm lại trong hộp mới, tới ba lần. Ba lần đều sập thì coi là tại code | Không thấy gì |
| Cơ sở dữ liệu mất kết nối | API vẫn sống và tự nối lại | Học tiếp trong bài đang mở. Chưa đăng nhập được |
| Không ai dùng 20 phút | Tắt container cho đỡ tốn tiền | Người vào đầu tiên chờ thêm vài giây |
| Đăng bản mới | Cho container cũ trả lời nốt, tối đa 10 giây, rồi thay | Có thể chờ vài giây |
| Một địa chỉ mạng gửi quá dồn dập | Trả 429 | Câu nhắc chờ một phút |

## Số đo ngày 2026-12-31, trên máy của người dựng

500 em, hai trường, cùng bấm đăng nhập một lúc, rồi đặt mật khẩu, học một bài và xem xếp hạng:

| Container | Đăng nhập, giữa / lâu nhất | Đặt mật khẩu, lâu nhất | Bộ nhớ |
|---|---|---|---|
| 1 nhân | 6,2 / 12,6 giây | 22 giây | 176 MB |
| 2 nhân | 3,2 / 6,0 giây | 11,6 giây | 169 MB |
| **4 nhân (đang chọn)** | 1,2 / 2,1 giây | 3,8 giây | 166 MB |

Bảng trên gọi thẳng container. Đi qua Worker chạy thử trên máy thì không lỗi nào trong bốn lần đo, nhưng chậm hơn: đăng nhập chừng 5 giây. Đường nối của bản chạy thử chỉ qua được khoảng 140 yêu cầu mỗi giây, còn gọi thẳng container thì gần 7.000.

Máy chấm, cũng trên máy này: 40 bài robot nộp cùng lúc xong trong 22 giây, dùng tối đa 1,2 GB. Chấm qua hộp của Cloudflare và chấm bằng Docker ra **trùng từng số** ở cả 40 lần so, kể cả bản ghi chuyển động của robot.

**Chưa biết, phải đo sau khi đăng:** thời gian mở một hộp (tài liệu ghi 1 tới 3 giây), thời gian mỗi lệnh robot đi qua lại giữa hộp và máy chấm, tốc độ của đường nối đó trên Cloudflare thật, và khoảng cách tới cơ sở dữ liệu. Không ghim được vùng đặt container, chỉ gợi ý được "châu Á". Lúc dồn nhất, 500 em gửi chừng 120 yêu cầu mỗi giây.
