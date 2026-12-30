# Đang ở đâu

Cập nhật: 2026-12-31. Tệp này là bản bàn giao. Sửa nó mỗi khi xong một việc.

Demo đi giới thiệu, khóa Playground, thẻ lọc theo chủ đề, màn chờ có robot và bàn tay làm mẫu (V1 tới V7) đã duyệt và gộp vào `dev` ngày 2026-12-29. Phần lắp robot, lướt chương, cần gạt ảo và slide mới trong phần chào đã gộp vào `dev` ngày 2026-12-29. Nút Qua bài, gợi ý trong phòng thực hành, số liệu vỏ và pin (V8 tới V10) đã gộp cùng ngày. Âm thanh, hòm thư góp ý, tay cầm hai cần gạt và bố cục điện thoại (V13 tới V36) đã duyệt và gộp ngày 2026-12-30.

## Bắt đầu phiên sau từ đây

1. Chạy `npm ci`, rồi `npm run review` và mở http://localhost:4173.
2. Đọc mục "Vì sao phiên 2026-12-30 nhiều lỗi" trong [CONTRIBUTING.md](CONTRIBUTING.md) trước khi sửa giao diện.
3. Hỏi chủ dự án đã có góp ý nào từ người dùng thử chưa, và muốn làm việc nào. Việc 3 đã xong. Mọi việc còn lại trong bảng đều **chưa được duyệt**, đừng tự làm.

**Bản đang cho người ngoài dùng thử:** https://gentle-wood-bc51.longvh1905.workers.dev, đăng ngày 2026-12-30, cùng mã với `dev`. Sửa xong thì chủ dự án thử ở cổng 4173 trước, duyệt rồi mới đăng lại bằng lệnh trong [README.md](README.md). Máy của chủ dự án đã đăng nhập Cloudflare. **Đừng kéo thả thư mục lên trang quản trị:** mất mã nhận góp ý.

Không còn nhánh nào chờ duyệt, tính tới 2026-12-31. Việc đăng lên mạng **tạm dừng** theo ý chủ dự án ngày 2026-12-31, xem [docs/15](docs/15-dua-may-chu-len-mang.md). Các nhánh cũ đã gộp hết và xóa ngày 2026-12-30.

**Phiên 2026-12-30 kết thúc sạch:** trọn CI đạt, và một bản tải về thư mục trống, cài từ đầu, đã build đủ ba bản và đạt mọi kiểm thử không cần Docker.

| Thứ tự đề xuất | Việc | Cần duyệt module | Ghi chú |
|---|---|---|---|
| 1 | Đọc góp ý của những người đang dùng thử bản demo | Không | Bản demo ở https://gentle-wood-bc51.longvh1905.workers.dev. Góp ý tới hòm thư của chủ dự án, chủ dự án chuyển lại điều cần sửa. Cách đăng bản mới ở [README.md](README.md) |
| 2 | Sửa ngân hàng câu ôn | `content/lop5`, `content/thcs`, `content/thpt` | Ở 145 trên 240 câu, đáp án đúng là câu dài nhất nên dễ đoán. Phải xong trước khi học sinh thật dùng. Xem thêm mục "Việc nhỏ" |
| 3 | **Tài khoản và quản trị trường, việc A1 tới A24** | **Xong**, đã gộp ngày 2026-12-30 | Luật, bẫy và việc còn để ngỏ ở [docs/13](docs/13-tai-khoan-va-quan-tri.md), không ghi chi tiết ở đây |
| 4 | Gói triển khai máy chủ thật, việc S1 tới S5 | **Chạy được trên máy này**, đã gộp ngày 2026-12-31. Chưa đăng | `npm run share` để cho người khác vào thử, 0 đồng. Cách đăng, giá và việc còn lại ở [docs/15](docs/15-dua-may-chu-len-mang.md) |
| 5 | **Đo hiệu quả học tập, việc E1 tới E19** | Đợt 4 chưa duyệt | Phiếu và các màn xem kết quả (E1 tới E10, E15 tới E19) đã gộp ngày 2026-12-31. Kế tiếp là đợt 4, bắt đầu bằng E11, cũng là việc số 2 ở trên. Luật và chia việc ở [docs/16](docs/16-do-hieu-qua.md) |
| 5b | Phần giáo viên | Chưa chia ticket | Chủ dự án bảo để sau. Bắt đầu bằng ảnh thiết kế |
| 6 | Ghi ba trò mới vào `docs/05` | `rules` | Vài dòng. Bản soạn sẵn ở `test-results/docs-p5.patch`, chỉ có trên máy này, áp bằng `git apply`. Mất tệp thì viết lại từ `game/play/src/rules`. Sửa kèm câu "bốn trò chơi" của `game/play` trong `modules.json` thành bảy |

Việc chỉ chủ dự án làm được, như chơi thử trên máy yếu hay train policy thứ hai, ở mục "Đang chờ chủ dự án".

**Phần giáo viên tạm dừng** theo ý chủ dự án ngày 2026-12-29, để sau. Khi làm lại thì bắt đầu bằng ảnh thiết kế: tiến độ lớp, đặt lại mật khẩu, chấm phần kết luận của bài kiểm định, nhập danh sách lớp. Chưa có phần này thì học sinh chưa lấy được sao thứ ba của bài kiểm định.

| Bạn là | Đọc tiếp |
|---|---|
| AI viết mã | Mục "Việc tiếp theo cho AI viết mã" bên dưới |
| AI làm tài khoản và quản trị trường | [docs/13-tai-khoan-va-quan-tri.md](docs/13-tai-khoan-va-quan-tri.md) |
| AI kiểm tra, dựng, review bài học | [docs/10-soan-bai-hoc.md](docs/10-soan-bai-hoc.md) |
| AI kiểm định phần việc của AI khác | [docs/11-kiem-dinh.md](docs/11-kiem-dinh.md) |

## Đã xong

Làm việc ở nhánh `dev`. Nhánh `main` là bản ổn định, chủ dự án duyệt tạo ngày 2026-12-31 với nhãn `v0.1.0`. Chỉ đưa vào `main` bằng pull request do chủ dự án duyệt.

Kho: https://github.com/long-vuhoang/mybirobot-elearning. **Kho công khai,** chủ dự án quyết định ngày 2026-12-31 sau khi đã biết trong kho có đáp án 240 câu ôn, lời giải bài thực hành và bốn phim chưa xin phép. Vì vậy:

- **Không bao giờ đưa vào kho** dữ liệu học sinh, mật khẩu, `.dev.vars`, địa chỉ cơ sở dữ liệu hay tệp sao lưu. Đã đẩy lên là coi như lộ, xóa đi cũng không thu lại được.
- Trước khi học sinh thật dùng, ngân hàng câu ôn phải soạn lại và cất ngoài kho này, vì đáp án hiện tại ai cũng xem được.

| Giai đoạn trong [docs/09](docs/09-ke-hoach-dung.md) | Trạng thái |
|---|---|
| 0. Nền móng | Xong. CI chạy ở GitHub Actions khi đẩy `dev`, `main` hoặc mở pull request |
| 1. Khung web và bài lý thuyết | Xong, chủ dự án đã duyệt một lượt |
| 2. Thực hành 2D | Xong, đã duyệt ảnh. Học bằng mạng nơ-ron, hình Gymnasium. Còn thiếu đo trên máy thật và so trên WebKit |
| 3. Thực hành 3D, phần 1 | Xong, đã duyệt ảnh. Khung 3D và bài viết code (3.1, 3.4) |
| 3. Thực hành 3D, phần 2 | Xong, đã duyệt ảnh. Ghép khối cho robot hai chân (1.2, 1.3, 1.4, 1.5, 2.1, 2.4, 2.5) |
| 3. Thực hành 3D, phần 3 | Xong, đã duyệt ảnh. Robot tay (T1 tới T5), thanh trượt làm khó robot (1.6, 2.7), tải trước robot. Còn thiếu đo trên máy thật |
| 4. Máy chủ và chấm lại | Xong mã, đã duyệt. Đủ sáu tiêu chí trên máy này. Chưa triển khai lên máy chủ thật |
| 5. Ôn chương, kiểm định, giáo viên | Ôn chương: máy chủ (O1) đã gộp, web (O2) đã gộp. Kiểm định: ảnh đã duyệt, máy chủ (K1) đã gộp, web (K2) đã gộp. Phần giáo viên tạm dừng |
| 6 | Chưa làm |
| Nội dung | 69 trên 74 bài. Chưa có người chuyên môn duyệt |

## Phiên 2026-12-30 đã làm gì

- **Âm thanh:** tiếng mới ở mọi khu, đi đúng nhịp với hình, tiếng quan trọng thì tiếng khác nhỏ dần. Có tiếng cho khối lệnh.
- **Tay cầm hai cần gạt** ở xưởng và Playground: lùi, đi ngang, nút X Y A B để dành cho đổi trạng thái và đổi policy.
- **Điện thoại:** làm lại bố cục bài lý thuyết, phòng 3D, xưởng lắp ráp, trang trí và các màn kết quả. Sửa các lỗi riêng của iPhone. Chủ dự án đã thử trên iPhone thật.
- **Phòng 3D:** xoay góc nhìn bằng khối vuông x, y, z, ở mọi cỡ màn.
- **Tên web** bằng Space Grotesk, bỏ logo.
- **Đưa bản demo lên Cloudflare,** góp ý tới hòm thư qua một đoạn mã trong tài khoản Google.

## Để sau, chờ điều kiện

- Mở khóa so sánh: chủ dự án train hai policy, một tốt một kém hơn. Khi đó làm cảnh có hai robot, trọng tài ảo, bảng kết quả, và máy chủ chấm lại để xếp hạng thật.
- Nét vẽ của học sinh: giáo viên thấy robot của em khi xem bài nộp, vẽ bậy thì nhắc nhở. Làm cùng phần giáo viên.
- Học sinh tự train policy trên máy chủ do ban tổ chức cấp. Thi đấu online, 10 bạn đá bóng, xếp hạng theo trường và tỉnh, MyBimanual.
- Trước khi phát hành cho trường: xin phép hoặc thay mọi clip báo chí.
- **T9, tài khoản admin** mở khóa mọi bài. Chủ dự án bảo để sau.

Ticket đã xong nằm ở [docs/12-nhat-ky-ticket.md](docs/12-nhat-ky-ticket.md), chỉ mở khi cần tra.

## Triển khai

Kiểm ngày 2026-12-30.

**Bản demo: đang chạy** ở địa chỉ ghi đầu tệp. Mỗi người xem có dữ liệu riêng trong trình duyệt của họ.

- Bốn phim của China Daily trong phần chào chưa xin phép, xem `apps/web/src/welcome/films/sources.json`. Chủ dự án quyết định ngày 2026-12-30: giữ trong bản demo. Bản cho học sinh thật thì phải xin phép hoặc thay phim.

**Bản cho học sinh thật: chưa đưa lên được.** Còn thiếu:

- [x] Gói chạy web và API trên Cloudflare: HTTPS, CSP, container, tự chạy lại khi hỏng. Đã thử trên máy này, chưa đăng.
- [ ] Thuê PostgreSQL và nâng gói Cloudflare: chủ dự án chọn và trả tiền. Đăng xong phải đo lại tải, vì bản chạy thử không nói được tốc độ thật.
- [x] Máy chấm trên Cloudflare: tự bật khi có bài, code học sinh chạy trong máy ảo riêng không mạng. Không cần thuê máy riêng. Đã thử trên máy này, chưa đăng.
- [x] Tạo trường, lớp, học sinh, và đặt lại mật khẩu: khu quản trị trường, xem [docs/13](docs/13-tai-khoan-va-quan-tri.md).
- [ ] Sao lưu cơ sở dữ liệu hằng ngày. Đã có lệnh sao lưu và khôi phục, cách dùng ở [README.md](README.md). Còn phải đặt lịch chạy trên máy chủ và chép tệp sang nơi khác.
- [ ] Đo máy chấm trên Cloudflare thật: thời gian mở hộp, và kết quả có trùng từng số không.
- [ ] Người chuyên môn duyệt bài học, sửa ngân hàng câu ôn, xin phép phim báo chí.
- [ ] Người phụ trách pháp lý xem phần dữ liệu trẻ em. Đặt máy ở nước ngoài thì có thể phải lập hồ sơ chuyển dữ liệu ra nước ngoài.
- [ ] Thử trên laptop yếu và máy tính bảng thật. iPhone thật đã thử bản demo, chưa thử bản nối máy chủ.
- [ ] Đường nhận góp ý cho bản có máy chủ. Hiện chỉ bản demo có phong bì.

## Việc tiếp theo cho AI viết mã

Làm theo thứ tự. Mỗi phần có giao diện thì chụp ảnh gửi chủ dự án duyệt trước khi gộp vào `dev`.

### 1. Phòng 2D: chuyển sang mạng nơ-ron

Mã đã xong và đã gộp vào `dev`: DQN cho con lắc, PPO cho xe đẩy, hình Gymnasium, ba núm chỉnh, bài mới `thpt.c4.b4`. Còn lại:

- [ ] **Đo trên máy thật:** cần chủ dự án, xem mục cuối.

### 2. Giai đoạn 3, phần 3

Mã đã xong và đã gộp vào `dev`. Còn lại:

- [ ] **So trên WebKit, tức Safari:** kết quả phòng 2D và 3D có trùng từng số với Chrome và Firefox không. Máy này không cài được WebKit, nhưng ảnh Docker `mcr.microsoft.com/playwright:v1.66.1-noble` chạy được, cần sửa `apps/web/tests/browsers.ts` để dùng nó.
- [ ] **Đo trên máy thật:** cần chủ dự án, xem mục cuối.

### 3. Giai đoạn 4: máy chủ và chấm lại

Mỗi ticket một nhánh, duyệt xong mới sang ticket sau. Mọi ticket đã làm xong. Tiêu chí xong ở [docs/09](docs/09-ke-hoach-dung.md).

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| M1 | PostgreSQL, đăng nhập, đăng xuất, đổi mật khẩu, cài đặt, giới hạn số lần nhập sai mật khẩu | `api`, `rules` | Xong, đã duyệt. Cách chạy ở [README.md](README.md) |
| M2 | Tiến độ, lượt trả lời, qua bài, XP, chuỗi ngày, xếp hạng. Nhận bài thực hành với sao tạm. Bỏ qua lượt gửi trùng, bài đang khóa trả `403` | `api`, `rules` | Xong, đã duyệt |
| M3 | Web gọi máy chủ thật thay `fake.ts`. Mỗi yêu cầu phải kèm `X-User-Id`, máy chủ đã biết từ chối khi khác người đang đăng nhập. Mất mạng vẫn học tiếp, có mạng thì tự gửi lại | `web/data`, `web/shell`, `rules` | Xong, đã duyệt. Thử với máy chủ thật: xem [README.md](README.md) |
| M3b | Bắt đổi mật khẩu ở lần đăng nhập đầu | `contracts`, `api`, `web/data`, `web/app`, `web/screens/login`, `rules` | Xong, đã duyệt |
| M4 | Máy chấm tính sao chính thức, ghi XP của sao vào `xp_awards`, chạy code học sinh trong container không có mạng | `grader`, `api`, `rules` | Xong, đã duyệt. Cách chạy ở [README.md](README.md) |
| M5 | Web hiện "Đang chấm lại" rồi cập nhật sao chính thức. Thử 40 bài nộp cùng lúc | `web/data`, `web/screens/lesson`, `rules` | Xong, đã duyệt. 40 bài cùng lúc đã đo ở M4: 32 và 53 giây |

Đã nói với chủ dự án:

- Bản dùng thử ở cổng 4173 vẫn dùng dữ liệu giả, để xem giao diện mà không cần bật máy chủ.
- Giai đoạn này chỉ dùng tài khoản mẫu, không có dữ liệu học sinh thật.
- M1 thêm bốn thư viện, chỉ dùng ở máy chủ: `hono`, `@hono/node-server`, `postgres`, `@node-rs/argon2`.

Máy của chủ dự án có Docker và Podman, chưa cài PostgreSQL. `fake.ts` đang đóng vai máy chủ và có đủ các luật cần chép lại: qua bài, XP, chuỗi ngày, xếp hạng.

Lỗi tìm thấy khi review mã, phải xử lý trong lúc dựng máy chủ:

- [x] Máy chủ tĩnh gửi CSP riêng cho `/student/` và `/simulation/`: có trong `_headers` của mọi bản build.

### 4. Giai đoạn 5: ôn chương, kiểm định, giáo viên

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| O1 | Máy chủ chọn 8 câu, xáo lựa chọn, chấm từng câu, tính điểm chương | `contracts`, `api`, `rules` | Xong, đã duyệt |
| O2 | Hai màn trên web: làm 8 câu, và điểm chương. Bản dùng thử có dữ liệu giả | `web/player`, `web/data`, `web/screens/lesson`, `api`, `rules` | Xong, đã duyệt |
| K1 | Máy chủ chấm bài kiểm định: giấu đáp án khỏi tệp gửi xuống trình duyệt, tính sao 1 và 2, giữ phần kết luận chờ giáo viên | `contracts`, `api`, `rules` | Xong, đã duyệt |
| K2 | Màn Kiểm định trên web: bảng, xem lại, ba câu hỏi, kết quả | `web/lab3d`, `web/data`, `web/screens/lesson`, `api`, `rules` | Xong, đã duyệt |

- Câu ôn ở bản dùng thử mượn từ bài lý thuyết, không phải câu thật. Muốn thử câu thật thì chạy `npm run review:server`, xem [README.md](README.md).
- **Bản phát hành không còn trống nữa.** Đã có màn ôn chương nên những chương đủ nội dung sẽ hiện ra: 4 chương lớp 5, 3 chương THCS, 3 chương THPT. Nội dung các chương đó chưa có người chuyên môn duyệt, nên chưa triển khai cho học sinh thật.

Phần còn lại của giai đoạn 5 và giai đoạn 6 theo `docs/09`.

### 5. Lỗi tìm thấy khi thử trường hợp ngoại lệ

Đã sửa hết. Lỗi mới mà chưa sửa thì viết kiểm thử tái hiện, đánh dấu `todo`, và ghi vào đây.

### 6. Việc nhỏ, làm khi tiện

- [ ] Lộ trình ở màn 320 px: tên bài dài như "Phần thưởng của robot hai chân" làm trang tràn ngang 2 px. Sửa ở `web/screens/path`.
- [ ] Trang chủ ở màn 320 px, cỡ chữ Lớn: dòng "Bước 2 trên 4" thò ra 5 px. Sửa ở `web/screens/home`.
- [ ] Học sinh đã về Lộ trình rồi máy chủ mới chấm ít sao hơn: sao tự đổi nhưng không có lời giải thích ở đó. Cần thiết kế và duyệt `web/screens/path`.
- [ ] Câu của máy chấm cho bài khối dùng tên lệnh, ví dụ "cần dùng: wave". Web có sẵn bảng đổi sang chữ trên khối, ở `web/lab3d`.
- [ ] Bài chuyển sang `failed` chỉ có một dòng log có `gaveUp`. Cần cách báo người vận hành, và lệnh cho chấm lại những bài đó.
- [ ] Vài luật nằm ở cả web và máy chủ: chuỗi ngày, xếp hạng, xét đúng sai một câu, loại bài đã có màn. Đã so 2.916 lần bằng thao tác ngẫu nhiên và trùng khớp, nhưng nên đưa vào một gói chung để sau này không lệch. Cần duyệt gói đó, `web/data` và `web/player`.
- [ ] Nộp bài thực hành khi đã đăng xuất ở tab khác: web nhắc "Kiểm tra mạng", nên nói rõ là đã đăng xuất. Bài làm không mất. Sửa ở `web/lab2d` và `web/lab3d`.
- [ ] Quay hình động cho 71 bài còn lại: `apps/web/tests/demos.ts`. Nên chờ giao diện bài học ổn định.
- [ ] `check:scope` bỏ qua chính `approvals.json`, nên một nhánh tự thêm phê duyệt mà không bị báo. Sửa ở `tools/modules.ts`, cần duyệt `rules`.
- [ ] Khung phòng 2D và 3D có phần CSS giống nhau, và màu robot nằm ở `web/lab3d/palette.ts`. Nên đưa vào `ui`, cần duyệt `ui`.
- [ ] **Sửa ngân hàng câu ôn trước khi cho học sinh thật dùng:** ở 145 trên 240 câu, đáp án đúng là lựa chọn dài nhất, nên cứ chọn câu dài nhất là đúng khoảng 60%. Nặng nhất: `lop5.c5`, `thcs.c5`, `thpt.c3`, `thpt.c4`, `thpt.c5`. Việc của AI bài học. Vị trí đáp án thì máy chủ đã xáo.
- [ ] Bộ kiểm tra nội dung chưa bắt câu ôn dễ đoán: đáp án đúng luôn dài nhất. Nên thêm vào `content/validate.mjs` sau khi AI bài học sửa xong ngân hàng, cần duyệt `rules`.
- [ ] Tên thứ trong tuần (CN, T2...) đang nằm ở cả `web/screens/home` và `web/screens/lesson`. Nên đưa vào `web/lang`, cần duyệt module đó.
- [ ] Điểm chương chỉ thấy ngay sau khi nộp bài ôn. Lộ trình và Trang chủ chưa hiện điểm các chương đã xong. Cần thiết kế, duyệt `web/screens/path`.
- [ ] Khi trình duyệt chặn bộ nhớ trang thì bản duyệt không đăng nhập được, vì API giả lưu ở đó. Hết khi có máy chủ thật.

## Những điều dễ mất thời gian

- **Thêm hay bớt một gói trong `apps/`, `packages/`, `game/` thì chạy `npm install` để cập nhật `package-lock.json`,** rồi thử `npm ci` trên một bản `git clone` vào thư mục trống. Trên máy đang làm, thư viện đã cài sẵn nên thiếu cũng không thấy: ngày 2026-12-31 kho từng không cài được từ đầu vì vậy.
- **Chạy đủ bộ kiểm thử một lần đạt chưa chắc là sạch.** Kiểm thử mới thì chạy lặp 5 tới 10 lần, cả lúc máy bận, rồi mới commit.
- **Kiểm thử trong bài học phải chờ:** `entered(page)` cho màn tải, `arrived(page)` cho câu mới trượt vào, `leave(page)` để thoát. Đo vị trí hay độ tương phản khi còn đang chuyển động là sai.
- **Lệnh của Playwright được tính là thao tác của người dùng.** Thử chuyện "chưa bấm gì" như chặn âm thanh thì phải để yên trang.
- **Bước nào trong `npm run ci` cũng độc lập,** trừ kiểm thử trình duyệt phải chờ hai bản build và phải tránh `test:api`, `test:server`, `test:grader`. Chạy song song thì xong trong khoảng một phút trên máy 20 nhân.
- **Đừng chạy `test:api`, `test:server` hay `test:grader` cùng lúc với kiểm thử trình duyệt khác.** Docker mở hay tắt container thì mạng của máy đổi, Chrome ngắt các tải đang dở và báo `ERR_NETWORK_CHANGED`.
- **Kiểm thử trình duyệt đọc bản build,** nên sửa mã xong phải chạy `npm run build:review` trước, nếu không là thử mã cũ.
- **Thử Safari mà không cần cài thư viện:** ảnh Docker `mcr.microsoft.com/playwright:v1.66.1-noble` có sẵn WebKit. Nó không có các giới hạn bộ nhớ của iPhone, nên mở được ở đó chưa chắc iPhone mở được.
- **Vẽ 3D trong máy kiểm thử rất chậm** vì chạy bằng CPU. Kiểm thử về luồng học nên tắt WebGL, xem `apps/web/tests/robot-lab.ts`.
- **Đừng chạy việc nặng khác trong lúc chạy `test:build`,** kể cả `npm test`. Các trang 3D mở quá giờ và báo lỗi oan. Bài nào chỉ đo chữ và nút ở màn 3D thì tắt phần tô hình, xem `withoutDrawing` trong `apps/web/tests/game.test.ts`.
- **`sync.test.ts`, `lab2d.test.ts` và `heavy-file.test.ts` đo thời gian thật** nên `test:build` chạy chúng sau cùng, từng tệp một. Viết kiểm thử mới có đo thời gian thì xếp vào đợt đó.
- **Đóng một màn thì dùng `UpLink` hoặc `leaveTo` của `web/shell`,** đừng dùng `navigate` hay `Link` thường, nếu không bấm Quay lại sẽ mở lại màn vừa đóng. `back.test.ts` bắt lỗi này.
- **Làm trò chơi thì đo trước, đặt luật sau.** Cho người chơi giả lái chậm tay chừng 0,2 giây, và thử cả cách lười nhất. Cách đó đã bắt được trò bóng cứ giữ nút là ghi bàn, và cổng patin đặt gần quá không ai qua nổi.
- **`docs/**` và `modules.json` thuộc `rules`.** Việc nào có sửa tài liệu thì xin duyệt `rules` luôn từ đầu.
- **Xem ảnh cả lúc chưa bấm gì.** Lỗi robot vẽ dồn một chỗ từng lọt qua vì chỉ xem ảnh sau khi chạy.
- **Đo chuyển động thì bấm và ghi ngay trong trang** bằng `page.evaluate`. Gọi từ ngoài vào thì lúc máy bận, chuyển động đã xong trước khi lệnh tới nơi.
- **Học xong một bài thì có thể qua thêm hai màn:** chuỗi ngày và lên hạng. Kiểm thử dùng `onward(page)` để về Lộ trình.
- **`apps/web/tests/browsers.ts` không nằm trong CI,** nên dễ cũ đi mà không ai biết. Chạy mất vài phút, đặt chạy ở nền.
- Các chỗ dễ sai khác ở cuối [ARCHITECTURE.md](ARCHITECTURE.md). Lý do từng quyết định ở [DECISIONS.md](DECISIONS.md).

## Duyệt nội dung

AI phụ trách bài học ghi vào bảng này. Chuẩn và mẫu phiếu ở [docs/10](docs/10-soan-bai-hoc.md). Bài không có trong bảng là chưa ai review.

Bài mới `thpt.c4.b4`, và phần vừa sửa theo mạng nơ-ron ở `thpt.c3.b3`, `thpt.c3.b5` (câu q11), cần được review trước.

| Bài | Ngày | Kết luận | Người review | Còn lại |
|---|---|---|---|---|

## Kiểm định

AI kiểm định ghi vào bảng này. Cách kiểm, mức lỗi và việc đang chờ ở [docs/11](docs/11-kiem-dinh.md).

| Phần | Nhánh hoặc commit | Ngày | Kết luận | Lỗi còn lại |
|---|---|---|---|---|

## Đang chờ chủ dự án

- **Xác nhận thư góp ý đã vào hộp chính,** không nằm trong Spam. Thư thử có tiêu đề "[MyBiRobot] Trải nghiệm: Kiểm tra hòm thư".
- **Chuyển góp ý của người dùng thử** cho phiên sau.
- **Đối chiếu số liệu động cơ Robstride** trong `game/build/src/parts.ts` với tài liệu của hãng.
- **Thử phòng 3D trên một laptop yếu và một máy tính bảng thật.** Bấm Chạy rồi ghi lại số hình mỗi giây ở góc khung 3D. Thử luôn kéo khối bằng tay. Đây là tiêu chí còn thiếu của giai đoạn 3.
- **Đo phòng 2D trên cùng hai máy đó:** mở `thpt.c4.b3`, chọn 64 nơ-ron và 300 ván, bấm Huấn luyện rồi bấm giờ. Cần dưới 30 giây.
- **Chơi thử Playground trên cùng hai máy đó,** xem có giật không. Hai máy cùng mạng Wi-Fi thì mở `http://<IP máy chạy web>:4173`.
- **Train thêm một policy khác hẳn** cho cùng một trò, một tốt một kém hơn, để mở khóa thi đấu hai robot.
- Người có chuyên môn đọc lại bài học: `npm run content:print`, và mô tả của 74 bài trong `content/course.<cấp>.json`.
- Ba việc còn lại trong [SDK-CHANGES.md](SDK-CHANGES.md).
- Các màn chưa có thiết kế ở cuối `docs/05`.

## Chạy trên máy mới

Cần Node từ 22.18 và Git.

```bash
git clone -b dev https://github.com/long-vuhoang/mybirobot-elearning.git mybirobot-hoc
```

`test-results/` không đi theo kho, gồm cả `docs-p5.patch` của việc số 6.

Kho cũ kéo bản mới về cũng phải chạy lại `npm ci`, vì có thêm gói `packages/grading`, `game/sim`, `game/play` và `apps/mailbox`.

```bash
npm ci
npx playwright-core install chromium   # nếu máy chưa có Chrome
export CHROME_PATH=...                 # đường dẫn tới tệp chrome, nếu không nằm ở /usr/bin
npm run ci
npm run review                         # http://localhost:4173
```

Kết quả đúng khi bàn giao: `npm test` đạt 355, `npm run test:build` đạt 526 (hai đợt cộng lại), `npm run test:server` đạt 24, `npm run test:api` đạt 179, `npm run test:grader` đạt 91, `npm run test:sdk` đạt 119, `npm run test:cloud` đạt hết. So kết quả giữa ba trình duyệt: `node apps/web/tests/browsers.ts`. Đo rò bộ nhớ phòng 3D: `node apps/web/tests/memory.ts`. Thiếu `CHROME_PATH` thì phần trình duyệt của SDK tự bỏ qua.
