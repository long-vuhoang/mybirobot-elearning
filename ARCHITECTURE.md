# Kiến trúc mã nguồn

Tệp này mô tả mã đang có. Lý do chọn công nghệ và phần máy chủ chưa dựng nằm ở [docs/02](docs/02-kien-truc.md).

## Ý chính

Mã chia thành module. Mỗi module có một việc, một cổng vào, và danh sách module được phép dùng. Tất cả khai báo trong [modules.json](modules.json), và `npm run lint` báo lỗi khi mã không khớp với khai báo đó.

```mermaid
flowchart TD
  app[web/app] --> screens[web/screens/*]
  screens --> shell[web/shell]
  screens --> data[web/data]
  lesson[web/screens/lesson] --> player[web/player]
  lesson --> data
  app --> lesson
  lesson --> lab2dui[web/lab2d]
  lesson -.->|tải riêng| lab3dui[web/lab3d]
  lab3dui --> sdk
  lab3dui --> grading
  lab2dui --> lab2d[lab2d]
  lab2dui --> grading[grading]
  grading --> lab2d
  grading --> sdk
  grading --> scoring[scoring]
  data --> scoring
  player --> widgets[web/widgets]
  widgets --> pictures[web/pictures]
  screens --> celebrate[web/celebrate]
  screens --> rank[web/rank]
  shell --> data
  data --> lang[web/lang]
  data --> contracts[contracts]
  widgets --> ui[ui]
  player --> ui
  grader[grader] --> sdk[sdk]
  grader --> grading
  api[api] --> contracts
  api --> scoring
  api --> rules[rules: đọc nội dung]
```

Mũi tên là "được dùng". Không có đường ngược lại, và các màn không dùng lẫn nhau.

## Bảng module

<!-- bảng module: sinh từ modules.json bằng npm run docs:modules -->
| Module | Mức | Việc | Được dùng |
|---|---|---|---|
| `contracts` | Chung | Hợp đồng dữ liệu: kiểu và schema của nội dung, API, policy | Không |
| `scoring` | Chung | Công thức điểm, sao và XP | Không |
| `lab2d` | Chung | Con lắc và xe đẩy học bằng mạng nơ-ron, kết quả giống nhau trên mọi máy | Không |
| `grading` | Chung | Chấm sao bài thực hành 2D và 3D, dùng chung cho web và máy chấm | `contracts`, `lab2d`, `scoring`, `sdk` |
| `ui` | Chung | Màu, phông, nút, thanh trượt, dải phản hồi | Không |
| `sdk` | Chung | Năm gói mybirobot_sdk và bộ kiểm thử của nó. Không sửa, chỉ ghi vào SDK-CHANGES.md | Không |
| `web/lang` | Chung | Xưng hô theo cấp, cách viết số, câu dùng ở nhiều phần | `contracts` |
| `web/data` | Chung | Dữ liệu cho các màn: API, bộ nhớ đệm, lộ trình, chuỗi ngày học, XP, xếp hạng | `contracts`, `scoring`, `web/lang` |
| `web/pictures` | Riêng | Hình minh họa tra theo tên | Không |
| `web/celebrate` | Riêng | Âm thanh phản hồi trong bài và pháo giấy | Không |
| `web/rank` | Riêng | Bảng xếp hạng và hiệu ứng lên hạng, chỉ phần vẽ | `contracts`, `ui` |
| `web/shell` | Riêng | Thanh trên, nút đổi nền, màn báo tin, màn chờ có robot bước đi, bàn tay làm mẫu | `contracts`, `ui`, `web/data`, `web/lang` |
| `web/widgets` | Riêng | Hình tương tác trong bài lý thuyết, mỗi loại một tệp | `contracts`, `ui`, `web/lang`, `web/pictures` |
| `web/player` | Riêng | Trình phát bài lý thuyết: máy trạng thái, dải phản hồi, giấy nháp | `contracts`, `ui`, `web/lang`, `web/widgets` |
| `web/lab2d` | Riêng | Phòng thực hành 2D: con lắc và xe đẩy học bằng phần thưởng, huấn luyện trong Worker | `contracts`, `grading`, `lab2d`, `ui`, `web/celebrate`, `web/lang` |
| `web/lab3d` | Riêng | Phòng thực hành 3D: robot trong mô phỏng, trình soạn code, đồ thị vận tốc, chấm sao | `contracts`, `grading`, `sdk`, `ui`, `web/celebrate`, `web/lang`, `web/pictures` |
| `web/scene3d` | Riêng | Vẽ robot 3D kèm đồ trang trí: tô màu, phụ kiện, sticker, cọ vẽ | `contracts` |
| `web/welcome` | Riêng | Phần chào học sinh mới: các slide và phim ngắn | `contracts`, `ui`, `web/celebrate`, `web/data`, `web/lang`, `web/shell` |
| `web/tour` | Riêng | Bàn tay chỉ từng chỗ trên Trang chủ cho học sinh mới | `ui`, `web/celebrate`, `web/lang`, `web/shell` |
| `web/screens/home` | Riêng | Màn Trang chủ | `contracts`, `ui`, `web/data`, `web/lang`, `web/pictures`, `web/shell` |
| `web/screens/path` | Riêng | Màn Lộ trình | `contracts`, `ui`, `web/celebrate`, `web/data`, `web/lang`, `web/pictures`, `web/shell` |
| `web/screens/lesson` | Riêng | Màn học: tra loại bài ra màn tương ứng, nối trình phát với dữ liệu | `contracts`, `ui`, `web/celebrate`, `web/data`, `web/lab2d`, `web/lab3d`, `web/lang`, `web/pictures`, `web/player`, `web/rank`, `web/shell` |
| `web/screens/account` | Riêng | Màn Tài khoản và cài đặt | `contracts`, `ui`, `web/celebrate`, `web/data`, `web/lang` |
| `web/screens/rank` | Riêng | Màn Xếp hạng trong lớp | `contracts`, `web/data`, `web/lang`, `web/rank`, `web/shell` |
| `web/screens/robot` | Riêng | Màn Robot của em: trang trí hai robot | `contracts`, `ui`, `web/celebrate`, `web/data`, `web/lang`, `web/scene3d`, `web/shell` |
| `web/screens/admin` | Riêng | Khu quản trị trường: nhập danh sách lớp từ Excel, in phiếu tài khoản, soạn phiếu khảo sát, xem kết quả học tập và ý kiến | `contracts`, `ui`, `web/data`, `web/lang`, `web/pictures`, `web/shell` |
| `web/screens/login` | Riêng | Màn Đăng nhập | `contracts`, `ui`, `web/data`, `web/lang`, `web/pictures`, `web/shell` |
| `web/app` | Riêng | Khởi động web và bảng đường dẫn, nơi duy nhất biết mọi màn | `contracts`, `game/play`, `ui`, `web/celebrate`, `web/data`, `web/lang`, `web/pictures`, `web/screens/account`, `web/screens/admin`, `web/screens/home`, `web/screens/lesson`, `web/screens/login`, `web/screens/path`, `web/screens/rank`, `web/shell`, `web/tour`, `web/welcome` |
| `game/play` | Riêng | MyBiRobot Playground: chọn robot, bốn trò chơi, luật chơi, sân 3D, bảng xếp hạng mẫu | `contracts`, `game/build`, `game/sim`, `ui`, `web/celebrate`, `web/data`, `web/lang`, `web/scene3d`, `web/screens/robot`, `web/shell` |
| `game/build` | Riêng | Tự tay lắp robot trước khi vào Playground: lắp vỏ, lắp mạch, pin và bật thử | `contracts`, `game/sim`, `ui`, `web/celebrate`, `web/data`, `web/lang`, `web/scene3d`, `web/shell` |
| `game/sim` | Riêng | Bộ mô phỏng của Playground: robot, cảnh và policy trên MuJoCo. Tách hẳn SDK bài học | Không |
| `api` | Riêng | Máy chủ API và cơ sở dữ liệu: đăng nhập, tiến độ, XP, xếp hạng, nhận bài nộp | `contracts`, `rules`, `scoring` |
| `grader` | Riêng | Máy chấm: lấy bài nộp từ hàng đợi, chạy lại trong container và tự đo số sao | `contracts`, `grading`, `lab2d`, `scoring`, `sdk` |
| `mailbox` | Riêng | Mã chạy trên Cloudflare: phát bản demo và gửi góp ý vào hòm thư | `contracts` |
| `cloud` | Riêng | Đưa web, API và máy chấm lên Cloudflare: đóng gói thành container, Worker trông coi chúng, và lệnh bật cả bộ trên một máy | Không |
| `content/lop5` | Riêng | Bài học lớp 5 | Không |
| `content/thcs` | Riêng | Bài học THCS | Không |
| `content/thpt` | Riêng | Bài học THPT | Không |
| `policies` | Riêng | Gói policy do dự án cung cấp | Không |
| `rules` | Chung | Luật của dự án: cấu hình, công cụ kiểm tra, CI, tài liệu đã chốt, phê duyệt | `contracts`, `sdk` |
| `notes` | Kèm | Nhật ký và kiểm thử trên trình duyệt, được sửa kèm mọi việc | `contracts`, `game/sim`, `rules`, `sdk` |
<!-- hết bảng module -->

- **Riêng:** sửa thoải mái bên trong. Sửa cổng vào thì phải được duyệt nếu có nơi đang dùng.
- **Chung:** nhiều nơi dựa vào, sửa là phải được duyệt.
- **Kèm:** được sửa cùng với mọi việc.

## Bên trong một module web

| Tệp | Việc |
|---|---|
| `index.ts` | Cổng vào. Chỉ xuất ra, không có mã xử lý |
| `text.ts` | Câu chữ của riêng module. Câu dùng ở từ hai module trở lên nằm ở `web/lang` |
| `<tên>.css` | Kiểu dáng của riêng module. Mỗi lớp CSS có một chủ, màu lấy từ biến của `ui` |
| `*.test.ts` | Kiểm thử phần tính toán, đặt cạnh mã |

## Dữ liệu đi thế nào

1. `content/` là nguồn bài học. `apps/web/content-plugin.ts` phát phần công khai ở `/content/<mã băm>/`. Ngân hàng ôn chương không bao giờ được phát.
2. Màn gọi hàm của `web/data`, ví dụ `useCourse`. Màn không gọi `fetch` và không biết dữ liệu là thật hay giả.
3. `web/data/api.ts` là hợp đồng với máy chủ. `remote.ts` gọi máy chủ thật, `fake.ts` là dữ liệu giả của bản phát triển và bản dùng thử. Việc học đi qua hàng chờ ở `outbox.ts`: cất vào IndexedDB trước rồi mới gửi.
4. `web/player` nhận bài học và báo ra ngoài bằng `onPick`, `onAttempt`, `onStep`, `onFinish`. Nó không biết gì về dữ liệu, âm thanh hay đường dẫn. `web/screens/lesson/theory.tsx` nối các phần đó lại.
5. Mọi đường vào bài đi qua `web/screens/lesson/Entry.tsx`: màn tải và tiếng búng tay nằm ở đó, không đặt ở từng nút. Nó báo `opened` khi học sinh đã thấy trọn bài, và phần nặng chỉ được tải sau tín hiệu này.
6. `web/widgets` nhận tham số và giá trị. Hình không biết mình đang ở bài nào.
7. `apps/api`: `app.ts` gắn các nhóm đường dẫn, đổi lỗi thành `ApiError` và ghi log. Nhóm nào cần biết ai đang gọi thì gọi `sessionOf`. Lỗi báo cho người dùng thì ném `Failure`, lỗi khác đều thành câu chung và mã 500.
8. `apps/grader`: `queue.ts` lấy bài từ bảng `submissions` và ghi kết quả, `grade.ts` chọn cách chấm, `sandbox.ts` mở container. Mã trong `program-host.ts` là thứ duy nhất chạy cùng chỗ với code học sinh, không được tin gì nó gửi ra.

## Muốn thêm thứ gì thì sửa ở đâu

| Việc | Sửa | Cần duyệt |
|---|---|---|
| Sửa câu chữ, bố cục một màn | Module của màn đó | Không |
| Sửa một hình đang có | Tệp của hình trong `web/widgets` | Không |
| Thêm hình mới | Tệp mới và một dòng trong `web/widgets/registry.tsx`; kiểu, schema và `slider.ts` trong `contracts` | `contracts` |
| Sửa hoặc thêm bài học | `content/<cấp>` | Không |
| Thêm hình động minh họa cho một bài | Tệp ở `content/demos`, trường `demo` trong `course.<cấp>.json`. Quay từ web bằng `apps/web/tests/demos.ts` | Không |
| Thêm hay đổi âm thanh | `web/celebrate/sounds.ts`; nơi gọi là `web/screens/lesson` | Không, nếu chỉ sửa một module |
| Thêm loại bài có màn riêng, ví dụ con lắc 2D | Module mới, một dòng trong `web/screens/lesson/players.tsx`, thêm loại vào `BUILT_KINDS` ở `web/data` và ở `apps/api/src/content.ts` | `rules`, `web/data`, `web/screens/lesson`, `api` |
| Thêm màn mới | Module mới dưới `screens/`, một dòng trong `web/app/App.tsx` | `rules`, `web/app` |
| Sửa phần lắp robot | Khối và số liệu ở `game/build/src/parts.ts`, kết quả khi bật điện ở `rules.ts`, chỗ của khối mạch và đường dây ở `boards.tsx`, câu chữ ở `text.ts` | Không, nếu chỉ sửa một module |
| Thêm trò cho Playground | Luật mới trong `game/play/src/rules`, một mục trong `games.ts`, cảnh trong `arena/scenery.ts`, câu chữ trong `text.ts` | Không, nếu chỉ sửa một module |
| Thêm policy hay robot cho Playground | Tệp trong `game/sim/assets`, một mục trong `skills.ts` hoặc `robots.ts` của `game/sim` | Không, nếu chỉ sửa một module |
| Thêm một lệnh API | `apps/api`, `docs/03`; ở web là `api.ts`, `remote.ts` và `fake.ts` của `web/data` | `web/data`, `rules` |
| Đổi màu, nút, thanh trượt | `ui` | `ui` |

Quên một mắt xích thì máy báo: thiếu hình trong bảng đăng ký hoặc thiếu màn cho một loại bài là lỗi kiểu, còn thiếu khai báo module là lỗi lint.

## Những chỗ dễ sai

| Sắp sửa | Đọc trước |
|---|---|
| Giao diện, css, bố cục điện thoại, âm thanh | [ghi-chep/de-sai/giao-dien.md](ghi-chep/de-sai/giao-dien.md) |
| Phòng 2D, phòng 3D, lắp robot, Playground, Worker | [ghi-chep/de-sai/mo-phong.md](ghi-chep/de-sai/mo-phong.md) |

Dữ liệu, nội dung và SDK:

- **Ôn chương không đi qua hàng chờ.** Đáp án chỉ có ở máy chủ nên mất mạng thì báo để thử lại. Bản dùng thử không được mang ngân hàng câu theo, nên `fakeReview.ts` mượn câu của bài lý thuyết.
- **Gói policy đi chung phiên bản với nội dung.** `tools/public-content.ts` tính cả thư mục `policies/`, và chỉ phát phần để xem. Bản dùng thử không có đáp án bài kiểm định, nên `fakeVerify.ts` suy ra từ bảng số liệu.
- **`sdk/packages` và `sdk/node_modules` là liên kết tượng trưng.** Trên Windows cần `git config core.symlinks true`.
- **Bản phát hành ẩn cả chương còn bài đang soạn hoặc chưa có màn.** Xem giao diện bằng `npm run review`.
