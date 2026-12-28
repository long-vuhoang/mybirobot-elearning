# Đang ở đâu

Cập nhật: 2026-12-28. **Chủ dự án đang tạm dừng công việc.** Tệp này là bản bàn giao. Sửa nó mỗi khi xong một việc.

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
| 2. Thực hành 2D | Bản dùng bảng Q đã xong và đang chạy. Chủ dự án chốt **làm lại bằng mạng nơ-ron và hình Gymnasium**, mới có thiết kế |
| 3. Thực hành 3D, phần 1 | Xong, đã duyệt ảnh. Khung 3D và bài viết code (3.1, 3.4) |
| 3. Thực hành 3D, phần 2 | Xong, đã duyệt ảnh. Ghép khối cho robot hai chân (1.2, 1.3, 1.4, 1.5, 2.1, 2.4, 2.5) |
| 3. Thực hành 3D, phần 3 | **Chưa làm** |
| 4, 5, 6 | Chưa làm |
| Nội dung | 68 trên 74 bài. Chưa có người chuyên môn duyệt |

## Việc tiếp theo cho AI viết mã

Làm theo thứ tự. Mỗi phần có giao diện thì chụp ảnh gửi chủ dự án duyệt trước khi gộp vào `dev`.

### 1. Phòng 2D: chuyển sang mạng nơ-ron

Yêu cầu mới của chủ dự án ngày 2026-12-28. Đọc mục "Bản mới: mạng nơ-ron" cuối [docs/07](docs/07-thuc-hanh-2d.md): đã có thuật toán, siêu tham số, kết quả mong đợi, số đo hình và tiêu chí xong.

**Xin duyệt trước khi viết mã:** `lab2d`, `contracts`, `ui`, `rules`, `web/lab2d`, `web/data`, `web/screens/lesson`, và nội dung `content/thpt`. Chủ dự án mới duyệt phần thiết kế, chưa duyệt sửa các module này.

- [ ] `lab2d`: mạng nơ-ron, DQN cho con lắc, PPO và vật lý cho xe đẩy. Có kiểm thử so kết quả.
- [ ] `contracts`: ba núm chỉnh, điều kiện sao theo số bước.
- [ ] `web/lab2d`: hình Gymnasium, chơi thử trong lúc train, đường loss, ba núm chỉnh cho THPT, nút Dừng, ba Worker cho ba seed.
- [ ] Mở bài `thpt.c4.b4` Con lắc trên xe.
- [ ] Chạy `node apps/web/tests/browsers.ts`, gửi ảnh cho chủ dự án duyệt.

### 2. Giai đoạn 3, phần 3

Dùng tiếp nhánh `viec/thuc-hanh-3d`, vì phê duyệt cho `web/lab3d`, `rules`, `web/data`, `web/screens/lesson` gắn với nhánh đó: `git switch viec/thuc-hanh-3d && git merge --ff-only dev`.

- [ ] **Robot tay:** T1, T2, T3, T4, T5, tức các bài `lop5.c1.b4`, `lop5.c3.b3`, `lop5.c3.b4`, `thcs.c2.b5`, `thcs.c1.b4`. Đang bị chặn ở `apps/web/src/screens/lesson/lab3d.tsx`. Gỡ điều kiện, rồi xem lại góc camera và màu bàn trong `scene3d.ts`. Phải thử T3 bằng lời giải của SDK, vì đó là tiêu chí của giai đoạn 3.
- [ ] **Thanh trượt làm hỏng robot:** 1.6 và 2.7, tức `lop5.c5.b4` và `thcs.c5.b3`. Lấy `play.faultControls`, đưa giá trị vào `scene.faults` rồi `load` lại. `SubmissionPayload` không có chỗ ghi giá trị thanh trượt, nên sao phải chấm bằng cảnh gốc của bài.
- [ ] **Thử nốt năm bài khối:** 1.2, 1.4, 1.5, 2.1, 2.4. Chúng dùng chung màn đã chạy được, nhưng mới có 1.3 và 2.5 được làm trọn tới ba sao trên trình duyệt.
- [ ] **Tải trước SDK** khi học sinh đang ở bài ngay trước một bài 3D và máy rảnh, theo `docs/02`.
- [ ] **Đo trên máy thật:** cần chủ dự án, xem mục cuối.

### 3. Trước khi làm giai đoạn 4

Lỗi tìm thấy khi review mã, phải xử lý trong lúc dựng máy chủ:

- [ ] `apps/api/db/schema.sql`: không có cột hay ràng buộc nào để bỏ qua lượt gửi trùng và nhận `Idempotency-Key` như `docs/03` yêu cầu.
- [ ] `apps/api/db/schema.sql`: `step_attempts` chỉ có giờ máy chủ nhận, không có giờ trả lời thật (`at`). Học lúc mất mạng thì chuỗi ngày học tính sai ngày.
- [ ] `apps/grader`: code học sinh đọc được biến môi trường và gửi được tín hiệu tới tiến trình cha. Phải đặt riêng tiến trình chạy code vào container. Chú thích đầu `regrade.ts` bảo đặt chung là chưa đủ. **Chưa sửa thì không cho học sinh thật dùng máy chấm.**
- [ ] `regrade` ném lỗi khi chính máy chấm hỏng. Hàng đợi phải bắt lỗi đó và chấm lại, không tính là bài sai.
- [ ] Hàm chấm sao đang ở web: `apps/web/src/lab2d/stars.ts` và `apps/web/src/lab3d/grade.ts`. Máy chấm phải dùng đúng các hàm này, nên cần chuyển sang gói chung.
- [ ] Khi phòng 2D dùng mạng nơ-ron, chấm một bài ba seed tốn khoảng 4 giây. Cần nhiều tiến trình chấm song song.
- [ ] Máy chấm bài con lắc phải thay `Math.sin`, `Math.cos` y như `student-training.worker.ts`, nếu không điểm sẽ lệch với trình duyệt.
- [ ] Máy chủ tĩnh phải gửi CSP riêng cho `/student/` và `/simulation/`, chép từ `apps/web/vite.config.ts`.

Sau đó làm giai đoạn 4, 5, 6 theo `docs/09`.

### 4. Việc nhỏ, làm khi tiện

- [ ] `check:scope` bỏ qua chính `approvals.json`, nên một nhánh tự thêm phê duyệt mà không bị báo. Sửa ở `tools/modules.ts`, cần duyệt `rules`.
- [ ] Khung phòng 2D và 3D có phần CSS giống nhau, và màu robot nằm ở `web/lab3d/palette.ts`. Nên đưa vào `ui`, cần duyệt `ui`.
- [ ] Bộ kiểm tra nội dung chưa bắt câu ôn dễ đoán: đáp án đúng luôn dài nhất, hoặc dồn vào một vị trí. Nên thêm vào `content/validate.mjs` sau khi AI bài học sửa xong ngân hàng, cần duyệt `rules`.
- [ ] Khi trình duyệt chặn bộ nhớ trang thì bản duyệt không đăng nhập được, vì API giả lưu ở đó. Hết khi có máy chủ thật.

## Những điều dễ mất thời gian

- **Bước nào trong `npm run ci` cũng độc lập,** trừ kiểm thử trình duyệt phải chờ hai bản build. Chạy song song thì xong trong khoảng một phút trên máy 20 nhân.
- **Kiểm thử trình duyệt đọc bản build,** nên sửa mã xong phải chạy `npm run build:review` trước, nếu không là thử mã cũ.
- **Vẽ 3D trong máy kiểm thử rất chậm** vì chạy bằng CPU. Kiểm thử về luồng học nên tắt WebGL, xem `apps/web/tests/robot-lab.ts`.
- **Xem ảnh cả lúc chưa bấm gì.** Lỗi robot vẽ dồn một chỗ từng lọt qua vì chỉ xem ảnh sau khi chạy.
- Các chỗ dễ sai khác ở cuối [ARCHITECTURE.md](ARCHITECTURE.md). Lý do từng quyết định ở [DECISIONS.md](DECISIONS.md).

## Duyệt nội dung

AI phụ trách bài học ghi vào bảng này. Chuẩn và mẫu phiếu ở [docs/10](docs/10-soan-bai-hoc.md). Bài không có trong bảng là chưa ai review.

Tạm để lại `thpt.c3.b2`, `thpt.c3.b3`, `thpt.c3.b4`, `thpt.c3.b5`: phần nhắc tới bảng Q sẽ phải viết lại khi phòng 2D chuyển sang mạng nơ-ron.

| Bài | Ngày | Kết luận | Người review | Còn lại |
|---|---|---|---|---|

## Kiểm định

AI kiểm định ghi vào bảng này. Cách kiểm, mức lỗi và việc đang chờ ở [docs/11](docs/11-kiem-dinh.md).

| Phần | Nhánh hoặc commit | Ngày | Kết luận | Lỗi còn lại |
|---|---|---|---|---|

## Đang chờ chủ dự án

- **Thử phòng 3D trên một laptop yếu và một máy tính bảng thật.** Bấm Chạy rồi ghi lại số hình mỗi giây ở góc khung 3D. Thử luôn kéo khối bằng tay. Đây là tiêu chí còn thiếu của giai đoạn 3.
- Người có chuyên môn đọc lại bài học: `npm run content:print`.
- Ba việc còn lại trong [SDK-CHANGES.md](SDK-CHANGES.md).
- Đáp án câu "Policy này yếu nhất ở điểm nào?" đang nằm trong tệp gửi xuống trình duyệt. Muốn giấu thì phải đổi `contracts`, quyết trước giai đoạn 5.
- `Progress` của lớp 5 không có điểm, nhưng vẫn có số câu đúng và số sao, đủ để tính ra điểm. Cần quyết như vậy có trái `docs/06` không, trước giai đoạn 5.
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

Kết quả đúng khi bàn giao: `npm test` đạt 84, `npm run test:build` đạt 114, `npm run test:grader` đạt 18, `npm run test:sdk` đạt 119. So kết quả giữa ba trình duyệt: `node apps/web/tests/browsers.ts`. Đo rò bộ nhớ phòng 3D: `node apps/web/tests/memory.ts`. Thiếu `CHROME_PATH` thì phần trình duyệt của SDK tự bỏ qua.
