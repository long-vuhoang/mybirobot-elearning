# Chỉ dẫn review

Chỉ dùng khi review. Luật chung ở `AGENTS.md`, cách làm việc ở `CONTRIBUTING.md`. Viết nhận xét bằng tiếng Việt.

## Important nghĩa là gì ở đây

Chỉ dùng Important cho lỗi gây ra một trong các hậu quả sau:

- **Lộ đáp án:** câu trong `content/banks/` hoặc lời giải của SDK tới được trình duyệt.
- **Sai điểm hoặc sao:** tính sai, hoặc tin số do trình duyệt hay code học sinh gửi lên.
- **Code học sinh thoát khỏi chỗ cách ly:** chạy trong trang chính, trong tiến trình API, hoặc gọi được mạng.
- **Lộ dữ liệu học sinh:** thu thêm thông tin, ghi vào log, gửi cho bên thứ ba, hoặc cho xem lớp không phụ trách.
- **Lớp 5 thấy điểm bằng số,** kể cả khi con số chỉ nằm trong dữ liệu gửi xuống mà không hiện ra.
- **Mất tiến độ:** đổi mã bài hoặc mã bước đang có, khóa lại bài đã mở, giảm số sao đã đạt.
- **Dạy sai kiến thức:** đáp án, công thức, đơn vị hoặc con số trong bài không đúng.
- **Hỏng chức năng** mà học sinh đang dùng.
- **Nới luật để qua kiểm tra,** xem mục Phê duyệt bên dưới.

Đặt tên, cách viết, đề xuất tách hàm và tối ưu nhỏ cao nhất là Nit.

## Giới hạn Nit

Tối đa năm Nit mỗi lần review. Còn nữa thì ghi một dòng tổng số. Từ lần review thứ hai của cùng một thay đổi, chỉ báo Important.

## Cần bằng chứng

- Nhận định về hành vi phải kèm `tệp:dòng` của mã gây ra nó, không suy ra từ tên hàm.
- Nêu đầu vào hoặc thao tác cụ thể dẫn tới lỗi.
- Báo số trong bài học sai thì viết ra phép tính, dùng đúng tham số của hình trong tệp JSON đó.

## Không báo

- Những gì CI đã bắt: lỗi Biome, lỗi kiểu, import sai ranh giới, lớp CSS sai chủ, mã màu ngoài `packages/ui`, nội dung sai schema.
- Định dạng mã. Formatter tắt có chủ đích, dòng dài là bình thường.
- Nội dung của `reference/`, `package-lock.json`, `policies/**/*.f32`.
- Chất lượng mã bên trong SDK: `sdk/` và năm gói `mybirobot-sdk`, `sim-core`, `viewer-adapter`, `blockly-bridge`, `lessons`. Chỉ báo việc chúng bị sửa.
- Những lựa chọn đã ghi trong `ghi-chep/quyet-dinh/`, mục lục ở `DECISIONS.md`, và các việc `STATUS.md` ghi là chưa có hoặc đang chờ. Ví dụ: `web/data/fake.ts` là API giả, bản phát hành đang trống, đáp án "yếu nhất" của bài kiểm định còn nằm ở trình duyệt.

## Luôn kiểm tra

### Phê duyệt

- `check:scope` bỏ qua chính tệp `approvals.json`. Vì vậy, mỗi mục mới trong tệp đó phải có một nhận xét Important, nhờ chủ dự án xác nhận đã đồng ý đúng nhánh và đúng module đó.
- `modules.json`, `biome.json`, `tools/`, `.githooks/`, `.github/`: thay đổi có làm kiểm tra lỏng đi không, ví dụ thêm `uses`, mở rộng `entry`, tắt luật, bớt bước CI.
- Tệp trong SDK bị sửa mà `SDK-CHANGES.md` không ghi việc đó đã được duyệt.
- Kiểm thử bị xóa, bỏ qua, hoặc đổi giá trị mong đợi cho khớp với mã mới.

### Đáp án và nội dung công khai

- `PUBLIC` trong `tools/public-content.ts` là danh sách cho phép. Mẫu mới không được khớp với `banks/`.
- `tools/find-leaks.ts` tìm tên đề ôn chương và lời giải SDK trong bản build. Nó không thấy đáp án đi qua phản hồi API, nên phần đó phải đọc mã.
- Phản hồi cho câu ôn chưa trả lời chỉ có các trường của `ReviewQuestion`.

### Điểm, sao và mô phỏng

- Điểm chỉ tính bằng `packages/scoring`, sao của bài thực hành chỉ tính bằng `packages/grading`. Không chép công thức sang nơi khác. Chỉ làm tròn ở bước cuối.
- Không dùng tổng phần thưởng do học sinh viết làm thước đo.
- `packages/lab2d/src` không dùng `Math.sin`, `Math.cos`, `Math.exp`, `Math.log`, `Math.tanh`, `Math.pow`, `**` hay `Math.random`, trừ trong tệp kiểm thử. Đổi số chuẩn trong `pendulum.test.ts`, `cartpole.test.ts` là Important, vì kết quả phải giống nhau trên mọi máy.
- `apps/grader/src/regrade.ts`: kết quả đo từ mô phỏng của tiến trình cha. Tin nhắn từ tiến trình con chỉ được là lệnh robot hoặc báo đã dừng. Mọi tin phải qua `readMessage`, không quay lại `fork` hay `process.send`. Giữ `env: {}`, các giới hạn thời gian và kích thước, và bước tắt tiến trình con.
- Nâng `@mujoco/mujoco`, `onnxruntime-web` hoặc `three`: phải có kết quả `npm run test:sdk`. Với hai gói đầu, phải quét lại cả policy.

### Web

- Màn không gọi `fetch` trực tiếp. Dữ liệu đi qua `web/data`.
- Worker chạy code học sinh có CSP riêng chặn mạng, và bị tắt khi không trả lời. Xóa tên `fetch` trong Worker không tính là chặn.
- CSP trong `apps/web/vite.config.ts` bị nới thì phải có lý do trong `DECISIONS.md`.
- Màn học không có thông báo, quảng bá, số người học hay chuỗi ngày học. Số XP ở góc màn thì được.
- Phần nặng của SDK chỉ tải khi mở bài 3D hoặc đang ở bài ngay trước, và luôn sau khi câu hỏi hay đề bài đã hiện trọn.
- Câu chữ nằm trong `text.ts`, xưng hô lấy qua `useVoice`.

### Bài học trong `content/`

Bộ kiểm tra chỉ xem cấu trúc, không biết bài đúng hay sai. Hãy đọc như một giáo viên:

- Tính lại từng con số từ tham số của `widget`. `armSlider` và `seesaw` lấy g = 10, `armAngle` lấy g = 9,8.
- `answer` đúng với câu hỏi, và không có lựa chọn thứ hai cũng đúng.
- `feedback.wrong` cũng là câu gợi ý, nên không được nói ra đáp án. `tooLow` và `tooHigh` phải chỉ đúng hướng.
- `sources` là trang có thật và nói về đúng ý của bài. Không mở được trang thì ghi là chưa kiểm chứng, không kết luận là sai.
- Lớp 5 không có công thức, không có đơn vị mô-men.

### Máy chủ trong `apps/api`

- Mỗi truy vấn của học sinh giới hạn theo người đang đăng nhập, của giáo viên theo `teacher_classes`, của quản trị theo trường.
- Máy chủ tự tính bài nào đang mở và trả `403 LOCKED` cho bài khóa.
- `client_stars` chỉ để hiện tạm, không bao giờ chép sang `stars` hay `best_stars`.
- Lệnh ghi của học sinh nhận `Idempotency-Key` và gửi lại không tạo bản ghi trùng.
- Log và thông báo lỗi không có mật khẩu, họ tên hay code của học sinh. Đăng nhập sai luôn trả cùng một câu.
- Thay đổi lược đồ không làm mất dữ liệu đang có.

## Tóm tắt

Mở đầu bằng một dòng đếm, ví dụ `2 Important, 3 Nit`. Không có Important thì nói rõ ngay ở dòng đó. Sau đó ghi những phần chưa kiểm chứng được, ví dụ nguồn không mở được hoặc chưa chạy trên thiết bị thật.
