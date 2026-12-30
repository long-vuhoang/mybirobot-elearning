# 15. Đưa máy chủ lên mạng

Bản có tài khoản thật, khác bản demo. Lý do từng lựa chọn ở [ghi-chep/quyet-dinh/may-chu.md](../ghi-chep/quyet-dinh/may-chu.md), mục "S1 tới S5".

**Hiện chỉ chạy thử trên máy của người dựng. Chưa đăng, chưa tốn tiền.**

## Các phần nằm ở đâu

```mermaid
flowchart LR
  em[Trình duyệt] -->|một địa chỉ, HTTPS| w[Cloudflare Worker: phát web]
  w -->|/api| c[Cloudflare Container: API]
  c --> db[(PostgreSQL thuê ngoài)]
  g[Máy chấm: máy riêng có Docker] --> db
```

- Web và API phải chung một địa chỉ. Cookie đăng nhập không đi giữa hai tên miền con của `workers.dev`.
- Cloudflare không cho thuê PostgreSQL, nên phải thuê nơi khác. **Chưa chọn**, so giá ở dưới.
- Máy chấm chạy code của học sinh nên phải có máy riêng có Docker. Không đặt trong Cloudflare Container: tài liệu của họ nói tiến trình trong đó có quyền như `root` dù chạy bằng người dùng nào. Máy chấm chưa có thì học sinh vẫn học và nộp bài được, chỉ chưa có sao chính thức.

Mã ở `apps/cloud`: `src/gate.ts` là cửa vào và hạn mức, `src/keeper.ts` bật và trông container, `build.ts` gom ảnh, `wrangler.jsonc` là cấu hình.

## Thử trên máy

```bash
npm run build:server && npm run test:cloud
```

Cần Docker. Lệnh này mở Worker, container API và cơ sở dữ liệu tạm, chạy 21 kiểm thử web với máy chủ thật qua đúng một địa chỉ, rồi tắt ngang API và cơ sở dữ liệu giữa lúc một em đang học. Chừng hai phút. Không nằm trong `npm run ci` vì phải tải wrangler từ mạng.

**Sửa `apps/cloud`, hoặc `server.ts` của API, thì phải chạy lại lệnh này.**

## Thuê PostgreSQL ở đâu

Tra ngày 2026-12-31 trên trang của từng hãng. Cả ba đều có PostgreSQL ở Singapore. Giá chưa gồm thuế.

| Nơi | Giá mỗi tháng | Sao lưu có sẵn | Hợp với mã hiện tại |
|---|---|---|---|
| **Neon, gói Launch (đề xuất)** | Theo giờ chạy: 0,106 USD mỗi giờ cho một đơn vị máy. Cỡ nhỏ nhất (1/4 đơn vị) chạy suốt tháng chừng 19 USD, vắng người thì tự tắt nên ít hơn. Dữ liệu tính riêng, vài GB là vài USD | Quay lại thời điểm bất kỳ trong 7 ngày, 0,20 USD mỗi GB | Dùng `verify-full` được ngay. Có bản 18 |
| DigitalOcean, gói nhỏ nhất | 15 USD cố định | Hằng ngày, giữ 7 ngày, không tính thêm | Có bản 18. Phải tải chứng chỉ riêng của họ, nên phải sửa thêm mã. Tối đa 22 kết nối |
| Supabase, gói Pro | 25 USD cố định | Hằng ngày, giữ 7 ngày | Phải tải chứng chỉ riêng của họ. Kèm nhiều thứ dự án không dùng. Chưa tra có bản 18 không |

Máy chấm hỏi cơ sở dữ liệu liên tục, nên khi máy chấm bật thì Neon không tự tắt được: tính theo mức 19 USD.

Cộng với Cloudflare: gói 5 USD, và container 1 GB chừng 6 USD nếu bật suốt tháng, ít hơn nếu đêm tắt, chưa kể CPU. **Tổng chừng 20 tới 35 USD mỗi tháng, chưa có máy chấm.**

Dữ liệu đặt ở Singapore nghĩa là đưa ra nước ngoài. Dùng tài khoản mẫu thì không sao. Có học sinh thật thì phải xong phần pháp lý trước.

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

**Chưa biết, phải đo sau khi đăng:** tốc độ của đường nối đó trên Cloudflare thật, và khoảng cách tới cơ sở dữ liệu. Không ghim được vùng đặt container, chỉ gợi ý được "châu Á". Lúc dồn nhất, 500 em gửi chừng 120 yêu cầu mỗi giây.
