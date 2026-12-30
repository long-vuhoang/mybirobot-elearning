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
| `web/screens/login` | Riêng | Màn Đăng nhập | `contracts`, `ui`, `web/data`, `web/lang`, `web/pictures`, `web/shell` |
| `web/app` | Riêng | Khởi động web và bảng đường dẫn, nơi duy nhất biết mọi màn | `contracts`, `game/play`, `ui`, `web/celebrate`, `web/data`, `web/lang`, `web/pictures`, `web/screens/account`, `web/screens/home`, `web/screens/lesson`, `web/screens/login`, `web/screens/path`, `web/screens/rank`, `web/shell`, `web/tour`, `web/welcome` |
| `game/play` | Riêng | MyBiRobot Playground: chọn robot, bốn trò chơi, luật chơi, sân 3D, bảng xếp hạng mẫu | `contracts`, `game/build`, `game/sim`, `ui`, `web/celebrate`, `web/data`, `web/lang`, `web/scene3d`, `web/screens/robot`, `web/shell` |
| `game/build` | Riêng | Tự tay lắp robot trước khi vào Playground: lắp vỏ, lắp mạch, pin và bật thử | `contracts`, `game/sim`, `ui`, `web/celebrate`, `web/data`, `web/lang`, `web/scene3d`, `web/shell` |
| `game/sim` | Riêng | Bộ mô phỏng của Playground: robot, cảnh và policy trên MuJoCo. Tách hẳn SDK bài học | Không |
| `api` | Riêng | Máy chủ API và cơ sở dữ liệu: đăng nhập, tiến độ, XP, xếp hạng, nhận bài nộp | `contracts`, `rules`, `scoring` |
| `grader` | Riêng | Máy chấm: lấy bài nộp từ hàng đợi, chạy lại trong container và tự đo số sao | `contracts`, `grading`, `lab2d`, `scoring`, `sdk` |
| `mailbox` | Riêng | Mã chạy trên Cloudflare: phát bản demo và gửi góp ý vào hòm thư | `contracts` |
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

- **Ôn chương không đi qua hàng chờ.** Đáp án chỉ có ở máy chủ nên mất mạng thì báo để thử lại. Bản dùng thử không được mang ngân hàng câu theo, nên `fakeReview.ts` mượn câu của bài lý thuyết.
- **Gói policy đi chung phiên bản với nội dung.** `tools/public-content.ts` tính cả thư mục `policies/`, và chỉ phát phần để xem. Bản dùng thử không có đáp án bài kiểm định, nên `fakeVerify.ts` suy ra từ bảng số liệu.
- **Trong `game/play`, luật và cảnh dùng chung một bộ số.** Cổng, bục, vạch đích vẽ theo hằng số của `rules`. Sửa số ở `rules` thì hình tự đổi theo, đừng ghi số riêng trong `scenery.ts`.
- **Worker của Playground xếp mọi việc thành một hàng.** Đụng tới mô phỏng ngoài hàm `queue` thì hai việc có thể chạy chồng nhau và robot giật.
- **`game/sim` đọc hướng thân trễ một nhịp vật lý, 2,5 ms.** Mã gốc lúc train cũng vậy. Gọi `refresh()` giữa hai bước để lấy số mới thì policy nghĩ khác bản gốc.
- **Đổi mô hình hay policy ở `game/sim`:** chạy lại `node game/sim/tools/import.ts <kho train>`, rồi `game/sim/tools/reference.py` để có lượt ghi mới cho kiểm thử.
- **Tệp robot ở `web/scene3d/robots` được đóng gói từ SDK.** Đổi mô hình trong SDK thì chạy lại `node apps/web/tests/robot-files.ts`, kiểm thử sẽ nhắc. Thêm phụ kiện thì sửa `dress.ts`, thêm tên trong `text.ts` của màn Robot, rồi chạy `node apps/web/tests/wear-pictures.ts`.
- **Bố cục điện thoại nằm ở bốn chỗ.** Bài lý thuyết: `player.css` và `useFit.ts`, phần sau đo chỗ trống rồi mới thu hình. Phòng 3D: các mốc 1000, 720 px và chiều cao 500 px trong `lab3d.css`. Xưởng: `.lap[data-phone]` ở cuối `build.css`, cùng mốc với `usePhone.ts`. Trang trí: cuối `robot.css`.
- **Tay cầm dùng chung ở `game/build/src/pad`.** Playground chỉnh hình của nó qua `[data-sticks]`, `[data-hand]`, `[data-buttons]`, vì lớp css thuộc `game/build`.
- **Tốc độ của cần gạt ở hai nơi:** `throttle.ts` cho Playground, đầu `Build.tsx` cho xưởng. Các số đều đã đo, lý do ở `DECISIONS.md`.
- **Hai tệp `smallMemory.ts` giống nhau có chủ đích,** một ở `game/sim`, một ở `web/lab3d`. Bỏ đi thì iPhone không mở được mô phỏng, mà kiểm thử trên máy tính vẫn chạy bình thường nếu thiếu `iphone.test.ts`.
- **Khung 3D của bài học không nhận thao tác kéo.** Xoay bằng `viewCube.ts`. Thêm lại thì trên điện thoại sẽ không cuộn được trang.
- **Hai nơi giữ kích thước hình khi màn thấp.** `player.css` đặt biến `--widget-around`, `--widget-min`, `--image-around`. `widgets.css` đọc các biến đó. Thêm biến mới thì có giá trị mặc định ở nơi đọc.
- **`sin`, `cos`, `exp` trong `lab2d` tự viết có chủ đích.** Thay bằng `Math.sin` thì kết quả học khác nhau giữa các trình duyệt.
- **Worker chạy code học sinh phải có tên bắt đầu bằng `student-`.** `vite.config.ts` xếp nó vào `/student/`, nơi máy chủ gắn CSP chặn mạng. Đặt tên khác thì code học sinh gọi được mạng.
- **Worker mô phỏng phải có tên bắt đầu bằng `simulation`.** Nó nằm ở `/simulation/`, nơi CSP cho MuJoCo sinh mã. Nếu không, robot không nạp được.
- **`web/lab3d` chỉ được `import()` từ `players.tsx`.** Import thường thì mọi trang phải tải three.js và SDK.
- **Dọn khung 3D bằng `useLayoutEffect`.** Dọn bằng `useEffect` thì khung vẽ đã rời khỏi trang, và `OrbitControls` ở xưởng, màn trang trí giữ lại cả màn cũ. Kiểm tra bằng `node apps/web/tests/memory.ts`.
- **Nút thoát đặt thêm một mốc trong lịch sử trình duyệt.** Nhờ vậy nút Quay lại mới hỏi được. Chuyển trang từ trong bài bằng cách khác thì xem lại `ExitButton.tsx`.
- **Biến CSS `--at` đã được đăng ký bằng `@property` trong `entry.css`.** Đăng ký có hiệu lực cho cả trang và biến này không kế thừa, nên nơi khác đặt trùng tên thì luôn ra 0.
- **Màn tải phải cao hơn mọi lớp của Blockly** (tới 99999), nếu không cột khối nổi lên trên.
- **Âm lượng của Web Audio mặc định mở hết.** Không đặt `gain.value` về gần 0 trước thì mỗi tiếng lẫn một tiếng lách tách.
- **`three` ghim ở 0.180.0** bằng `overrides` trong `package.json`.
- **`sdk/packages` và `sdk/node_modules` là liên kết tượng trưng.** Trên Windows cần `git config core.symlinks true`.
- **Bản phát hành ẩn cả chương còn bài đang soạn hoặc chưa có màn.** Xem giao diện bằng `npm run review`.
