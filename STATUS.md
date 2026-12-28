# Đang ở đâu

Cập nhật: 2026-12-28, cuối phiên. Tệp này là bản bàn giao. Sửa nó mỗi khi xong một việc.

**Đang chờ: chủ dự án thử T8** trên nhánh `viec/t8-len-hang`. Duyệt xong thì gộp vào `dev`.

**Việc tiếp theo:** hết ticket trải nghiệm bài học, trừ T9 chủ dự án bảo để sau. Tiếp theo là giai đoạn 4, dựng máy chủ. Trước đó phải xong mục 3 bên dưới, và cần chủ dự án trả lời về gói `grading`.

| Bạn là | Đọc tiếp |
|---|---|
| AI viết mã | Mục "Việc tiếp theo cho AI viết mã" bên dưới |
| AI kiểm tra, dựng, review bài học | [docs/10-soan-bai-hoc.md](docs/10-soan-bai-hoc.md) |
| AI kiểm định phần việc của AI khác | [docs/11-kiem-dinh.md](docs/11-kiem-dinh.md) |

## Đã xong

Mọi thứ nằm ở nhánh `dev`. Kho chưa có remote. Nhánh `main` chưa tạo: chỉ tạo khi chủ dự án duyệt bản hoạt động đầy đủ đầu tiên.

| Giai đoạn trong [docs/09](docs/09-ke-hoach-dung.md) | Trạng thái |
|---|---|
| 0. Nền móng | Xong. CI đã viết cho GitHub Actions nhưng chưa chạy lần nào |
| 1. Khung web và bài lý thuyết | Xong, chủ dự án đã duyệt một lượt |
| 2. Thực hành 2D | Xong, đã duyệt ảnh. Học bằng mạng nơ-ron, hình Gymnasium. Còn thiếu đo trên máy thật và so trên WebKit |
| 3. Thực hành 3D, phần 1 | Xong, đã duyệt ảnh. Khung 3D và bài viết code (3.1, 3.4) |
| 3. Thực hành 3D, phần 2 | Xong, đã duyệt ảnh. Ghép khối cho robot hai chân (1.2, 1.3, 1.4, 1.5, 2.1, 2.4, 2.5) |
| 3. Thực hành 3D, phần 3 | Xong, đã duyệt ảnh. Robot tay (T1 tới T5), thanh trượt làm khó robot (1.6, 2.7), tải trước robot. Còn thiếu đo trên máy thật |
| 4, 5, 6 | Chưa làm |
| Nội dung | 69 trên 74 bài. Chưa có người chuyên môn duyệt |

## Phiên 2026-12-28 đã làm gì

- **Xong giai đoạn 3:** robot tay, thanh trượt làm khó robot, tải trước robot.
- **Làm lại phòng 2D** bằng mạng nơ-ron (DQN, PPO) và hình Gymnasium, thêm bài `thpt.c4.b4`.
- **Vá lưới hai robot bị thủng.** Robot chuyển động giống hệt bản cũ.
- **Trải nghiệm bài học:** sao rơi ở Lộ trình, và các ticket T1, T2, F1 tới F6 bên dưới.
- **Sửa lỗi gặp trên đường:** bấm Dừng ngay sau Chạy thì robot vẫn chạy hết, khoảng cách làm tròn gây hiểu nhầm, và kiểm thử kéo khối chập chờn.

## Ticket: trải nghiệm bài học

Chủ dự án yêu cầu ngày 2026-12-28, theo mẫu Brilliant. Làm lần lượt, mỗi ticket một nhánh, duyệt xong mới sang ticket sau. Cột Module là phạm vi dự kiến, chưa phải phê duyệt.

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| T1. Viền xanh và rê chuột | Đúng thì viền xanh lá bao quanh bài. Nút ở đáy đổi khi rê chuột | `web/player` | Xong, đã duyệt |
| T2. Âm thanh trong bài | Chọn đáp án: "tạch" nhẹ. Sai: tiếng bụp mềm. Bấm Tiếp tục: búng tay nhẹ và trầm. Đúng: giữ ting ting | `web/celebrate`, `web/player`, `web/screens/lesson`, `rules` | Xong, đã duyệt |
| F1. Sửa: chuyển câu quá nhanh | Câu mới đang hiện ra khi tiếng búng tay chưa dứt. Cho câu cũ mờ đi trước, rồi câu mới trượt từ mép phải vào | `web/player` | Xong, đã duyệt |
| F2. Sửa: học ngay từ Trang chủ | Mỗi bài trong ngăn xếp chương có nút vào học hoặc học lại, không phải qua Lộ trình. Rê chuột hiện khung mô tả: hình động, bài để làm gì, học xong làm được gì | `web/screens/home`, `contracts`, `rules`, `content/lop5`, `content/thcs`, `content/thpt` | Xong, đã duyệt. Mới có ba bài có hình động, 71 bài còn lại dùng hình tĩnh. Mô tả chưa có người chuyên môn đọc lại |
| F3. Vào bài | Thanh tải bắt mắt và tiếng búng tay mỗi lần vào bài, bằng đường nào cũng vậy | `web/screens/lesson` | Xong, đã duyệt |
| F4. Hỏi trước khi thoát | Bấm X, Quay lại hoặc tải lại trang giữa bài thì hỏi lại có muốn thoát không | `web/screens/lesson` | Xong, đã duyệt |
| F5. Phần 3D tải sau câu hỏi | Màn câu hỏi hiện trọn rồi mới tải phần nặng. Phần 1: tải trước robot ở bài lý thuyết. Phần 2: khung 3D và robot trong chính bài 3D | Phần 1 `web/screens/lesson`, phần 2 thêm `web/lab3d` | Xong, đã duyệt |
| F6. Rê chuột vào bài | Chữ chuyển vàng, viền có hào quang nhạt dần. Áp dụng ở Trang chủ và Lộ trình | `web/screens/home`, `web/screens/path` | Xong, đã duyệt |
| T3. Tính XP | Công thức XP, chỗ lưu, API giả. Chưa có giao diện | `contracts`, `scoring`, `web/data`, `api`, `rules` | Xong, đã duyệt |
| T4. XP nhảy số trong bài | Góc phải, tăng từng 1 kèm tiếng domino. Lớp riêng, sang câu mới vẫn chạy tiếp | `web/celebrate`, `web/screens/lesson` | Xong, đã duyệt |
| F7. Bóng đèn gợi ý | Gợi ý mở bằng bóng đèn vàng ở góc phải màn hỏi. Nút Em chưa biết thành bỏ qua câu, không có XP | `web/player` | Xong, đã duyệt |
| F8. Ngưỡng qua bài, ôn lại không cộng XP thật | Đủ 50% điểm câu bắt buộc mới mở bài sau, người soạn đặt được ngưỡng riêng và câu hỏi thêm. Chưa đủ thì làm lại câu còn thiếu. Câu bỏ qua được ghi lại và không sáng vạch. Ôn lại bài đã xong: số vẫn nhảy, XP thật không đổi. Biểu tượng XP là ngôi sao bốn cánh màu xanh lá | `contracts`, `scoring`, `ui`, `rules`, `web/data`, `web/player`, `web/screens/lesson` | Xong, đã duyệt. Chưa bài nào dùng `bonus` hay `passPercent` |
| F9. Học lại thành Ôn lại | Đổi chữ ở mọi nút và câu nhắc | `web/screens/home`, `web/screens/path`, `web/screens/lesson` | Xong, đã duyệt |
| T5. Màn kết thúc bài | XP chạy lên, rồi một câu cổ vũ ngẫu nhiên. Dùng cho cả bài lý thuyết và thực hành. Ôn lại thì báo đã có XP | `web/screens/lesson`, `web/app` | Xong, đã duyệt |
| T6. Màn chuỗi ngày | Bài đầu tiên trong ngày: hiện chuỗi tăng 1 và các ngày trong tuần | `web/screens/lesson`, `web/data` | Xong, đã duyệt |
| T7. Bảng xếp hạng | Màn xem hạng theo XP | `contracts`, `web/data`, `api`, `rules`, `web/app`, `web/shell`, module mới `web/screens/rank` | Xong, đã duyệt. Bạn cùng lớp là dữ liệu giả ở `web/data/rank.ts`, bỏ khi có máy chủ |
| T8. Hiệu ứng lên hạng | Sau màn kết thúc bài, nếu lên hạng: khung nhìn lia theo tên học sinh đi lên | `web/rank` mới, `web/screens/rank`, `web/screens/lesson`, `web/celebrate`, `rules` | Xong mã, chờ duyệt. Nhánh `viec/t8-len-hang` |
| T9. Tài khoản admin | Tài khoản riêng, mở khóa mọi bài | `contracts`, `web/data`, `web/screens/login`, `api` | Chủ dự án bảo để sau |

Công thức XP ở `docs/06`, cách xếp hạng ở `docs/01`. Từ T4 trở đi có giao diện, nên gửi ảnh hoặc cho chủ dự án thử ở http://localhost:4173 trước khi gộp.

## Việc tiếp theo cho AI viết mã

Làm theo thứ tự. Mỗi phần có giao diện thì chụp ảnh gửi chủ dự án duyệt trước khi gộp vào `dev`.

### 1. Phòng 2D: chuyển sang mạng nơ-ron

Mã đã xong và đã gộp vào `dev`: DQN cho con lắc, PPO cho xe đẩy, hình Gymnasium, ba núm chỉnh, bài mới `thpt.c4.b4`. Còn lại:

- [ ] **Đo trên máy thật:** cần chủ dự án, xem mục cuối.

### 2. Giai đoạn 3, phần 3

Mã đã xong và đã gộp vào `dev`. Còn lại:

- [ ] **So trên WebKit, tức Safari:** phòng 2D và 3D. Chrome và Firefox đã trùng từng số. Máy này thiếu hai thư viện hệ thống nên WebKit không mở được: `sudo npx playwright-core install-deps webkit`, rồi `node apps/web/tests/browsers.ts`.
- [ ] **Đo trên máy thật:** cần chủ dự án, xem mục cuối.

### 3. Trước khi làm giai đoạn 4

Lỗi tìm thấy khi review mã, phải xử lý trong lúc dựng máy chủ:

- [ ] `apps/api/db/schema.sql`: không có cột hay ràng buộc nào để bỏ qua lượt gửi trùng và nhận `Idempotency-Key` như `docs/03` yêu cầu.
- [ ] `apps/api/db/schema.sql`: `step_attempts` chỉ có giờ máy chủ nhận, không có giờ trả lời thật (`at`). Học lúc mất mạng thì chuỗi ngày học tính sai ngày. XP cũng dựa vào bảng này: lượt gửi trùng hoặc sai thứ tự làm một câu từng sai được tính trọn XP.
- [ ] `apps/grader`: code học sinh đọc được biến môi trường và gửi được tín hiệu tới tiến trình cha. Phải đặt riêng tiến trình chạy code vào container. Chú thích đầu `regrade.ts` bảo đặt chung là chưa đủ. **Chưa sửa thì không cho học sinh thật dùng máy chấm.**
- [ ] `regrade` ném lỗi khi chính máy chấm hỏng. Hàng đợi phải bắt lỗi đó và chấm lại, không tính là bài sai.
- [ ] Đã đề nghị gói chung tên `grading`, chủ dự án chưa trả lời. Hàm chấm sao đang ở web: `apps/web/src/lab2d/stars.ts` và `apps/web/src/lab3d/grade.ts`. Máy chấm phải dùng đúng các hàm này, nên cần chuyển sang gói chung.
- [ ] Chấm một bài 2D ba seed tốn khoảng 4 giây. Cần nhiều tiến trình chấm song song.
- [ ] Máy chấm bài con lắc phải thay `Math.sin`, `Math.cos` y như `student-training.worker.ts`, nếu không điểm sẽ lệch với trình duyệt. Bài có ba núm thì gọi thêm `isNetworkFor` của `contracts/network`, vì schema không biết bài thuộc môi trường nào.
- [ ] Máy chủ tĩnh phải gửi CSP riêng cho `/student/` và `/simulation/`, chép từ `apps/web/vite.config.ts`.

Sau đó làm giai đoạn 4, 5, 6 theo `docs/09`.

### 4. Việc nhỏ, làm khi tiện

- [ ] `policies/walk-default/shapes.json` còn chép lưới robot chân cũ, bị thủng. Chạy lại `verify-policy.ts` trước khi dựng màn Kiểm định ở giai đoạn 5.
- [ ] Quay hình động cho 71 bài còn lại: `apps/web/tests/demos.ts`. Nên chờ giao diện bài học ổn định.
- [ ] `check:scope` bỏ qua chính `approvals.json`, nên một nhánh tự thêm phê duyệt mà không bị báo. Sửa ở `tools/modules.ts`, cần duyệt `rules`.
- [ ] Khung phòng 2D và 3D có phần CSS giống nhau, và màu robot nằm ở `web/lab3d/palette.ts`. Nên đưa vào `ui`, cần duyệt `ui`.
- [ ] Bộ kiểm tra nội dung chưa bắt câu ôn dễ đoán: đáp án đúng luôn dài nhất, hoặc dồn vào một vị trí. Nên thêm vào `content/validate.mjs` sau khi AI bài học sửa xong ngân hàng, cần duyệt `rules`.
- [ ] Tên thứ trong tuần (CN, T2...) đang nằm ở cả `web/screens/home` và `web/screens/lesson`. Nên đưa vào `web/lang`, cần duyệt module đó.
- [ ] Khi trình duyệt chặn bộ nhớ trang thì bản duyệt không đăng nhập được, vì API giả lưu ở đó. Hết khi có máy chủ thật.

## Những điều dễ mất thời gian

- **Chạy đủ bộ kiểm thử một lần đạt chưa chắc là sạch.** Kiểm thử mới thì chạy lặp 5 tới 10 lần, cả lúc máy bận, rồi mới commit.
- **Kiểm thử trong bài học phải chờ:** `entered(page)` cho màn tải, `arrived(page)` cho câu mới trượt vào, `leave(page)` để thoát. Đo vị trí hay độ tương phản khi còn đang chuyển động là sai.
- **Lệnh của Playwright được tính là thao tác của người dùng.** Thử chuyện "chưa bấm gì" như chặn âm thanh thì phải để yên trang.
- **Bước nào trong `npm run ci` cũng độc lập,** trừ kiểm thử trình duyệt phải chờ hai bản build. Chạy song song thì xong trong khoảng một phút trên máy 20 nhân.
- **Kiểm thử trình duyệt đọc bản build,** nên sửa mã xong phải chạy `npm run build:review` trước, nếu không là thử mã cũ.
- **Vẽ 3D trong máy kiểm thử rất chậm** vì chạy bằng CPU. Kiểm thử về luồng học nên tắt WebGL, xem `apps/web/tests/robot-lab.ts`.
- **Xem ảnh cả lúc chưa bấm gì.** Lỗi robot vẽ dồn một chỗ từng lọt qua vì chỉ xem ảnh sau khi chạy.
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

- **Thử phòng 3D trên một laptop yếu và một máy tính bảng thật.** Bấm Chạy rồi ghi lại số hình mỗi giây ở góc khung 3D. Thử luôn kéo khối bằng tay. Đây là tiêu chí còn thiếu của giai đoạn 3.
- **Đo phòng 2D trên cùng hai máy đó:** mở `thpt.c4.b3`, chọn 64 nơ-ron và 300 ván, bấm Huấn luyện rồi bấm giờ. Cần dưới 30 giây.
- **Cài thư viện cho WebKit** để kiểm trên Safari: `sudo npx playwright-core install-deps webkit`.
- Người có chuyên môn đọc lại bài học: `npm run content:print`, và mô tả của 74 bài trong `content/course.<cấp>.json`.
- Trả lời đề nghị tạo gói `grading` cho giai đoạn 4, xem mục 3 ở trên.
- Ba việc còn lại trong [SDK-CHANGES.md](SDK-CHANGES.md).
- Đáp án câu "Policy này yếu nhất ở điểm nào?" đang nằm trong tệp gửi xuống trình duyệt. Muốn giấu thì phải đổi `contracts`, quyết trước giai đoạn 5.
- `Progress` của lớp 5 không có điểm, nhưng vẫn có số câu đúng và số sao, đủ để tính ra điểm. Cần quyết như vậy có trái `docs/06` không, trước giai đoạn 5.
- Bài ôn chương có cần đủ điểm mới mở chương sau không. `docs/06` đang ghi nộp đủ 8 câu là xong. Quyết trước giai đoạn 5.
- Các màn chưa có thiết kế ở cuối `docs/05`.
- Đưa kho lên GitHub, để CI chạy và `/code-review` tự đọc [REVIEW.md](REVIEW.md).

## Chạy trên máy mới

Cần Node từ 22.18 và Git.

```bash
npm ci
npx playwright-core install chromium   # nếu máy chưa có Chrome
export CHROME_PATH=...                 # đường dẫn tới tệp chrome, nếu không nằm ở /usr/bin
npm run ci
npm run review                         # http://localhost:4173
```

Kết quả đúng khi bàn giao: `npm test` đạt 140, `npm run test:build` đạt 182, `npm run test:grader` đạt 18, `npm run test:sdk` đạt 119. So kết quả giữa ba trình duyệt: `node apps/web/tests/browsers.ts`. Đo rò bộ nhớ phòng 3D: `node apps/web/tests/memory.ts`. Thiếu `CHROME_PATH` thì phần trình duyệt của SDK tự bỏ qua.
