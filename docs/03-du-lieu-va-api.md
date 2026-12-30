# 3. Dữ liệu và API

Kiểu dữ liệu nằm trong `reference/contracts.ts`, lược đồ bảng trong `reference/db/schema.sql`. Tài liệu này nói về cách dùng chúng.

## Bảng

| Bảng | Giữ gì |
|---|---|
| `schools`, `classes`, `users`, `teacher_classes` | Trường, lớp, tài khoản, giáo viên phụ trách lớp nào |
| `sessions` | Phiên đăng nhập, chỉ lưu mã băm của token |
| `login_tries` | Các lần thử mật khẩu trong 15 phút gần đây, để chặn dò. Đếm cả tên không có thật |
| `lesson_progress` | Mỗi học sinh một dòng cho mỗi bài đã mở: bước đang dở, số sao cao nhất, thời điểm xong |
| `step_attempts` | Nhật ký trả lời và bỏ qua câu ở bài lý thuyết. Không vào điểm chương, dùng để tính XP và xét qua bài |
| `xp_awards` | Sổ XP: mỗi lần được cộng là một dòng, có giờ kiếm được |
| `robot_looks` | Bộ trang trí robot của từng học sinh: màu, phụ kiện, sticker, nét vẽ. Chỉ là phần vẽ |
| `submissions` | Bài thực hành đã nộp, đồng thời là hàng đợi của máy chấm |
| `replies` | Câu trả lời của những yêu cầu ghi đã làm xong, theo `Idempotency-Key`, giữ bảy ngày |
| `review_attempts` | Mỗi lần ôn chương: 8 câu được chọn, câu trả lời, số câu đúng |
| `survey_done` | Em nào đã được hỏi ý kiến về chương nào, để không hỏi lại. Không cho biết em trả lời hay bỏ qua |
| `opinions` | Số phiếu ý kiến giống nhau theo lớp và chương. Ẩn danh: không có mã học sinh, không có giờ, xem [docs/16](16-do-hieu-qua.md) |
| `polls`, `poll_pictures`, `poll_classes` | Phiếu khảo sát trường tự soạn, hình trên lời mời, đang mở cho lớp nào và đã có mấy phiếu |
| `poll_votes`, `poll_others`, `poll_done` | Số lần chọn từng đáp án theo lớp, chữ ở ô "Khác...", và em nào đã được hỏi. Hai bảng đầu không có mã học sinh |
| `audit_log` | Việc giáo viên và quản trị đã làm |

Chuỗi ngày học cũng không lưu thành cột. Tính từ ngày của `step_attempts` có câu đúng và của `submissions`, câu truy vấn ở `apps/api/db/schema.sql`.

Điểm chương không lưu thành cột. Tính từ `review_attempts` (lần có nhiều câu đúng nhất) và `lesson_progress.best_stars` bằng `packages/scoring`, để đổi công thức không phải sửa dữ liệu.

XP thì ngược lại, có sổ riêng: xếp hạng theo tuần cần biết XP kiếm được lúc nào, và đổi công thức không được lấy lại XP đã cộng. Máy chủ tự xét đúng sai từ `answer`, không tin `correct` trình duyệt gửi, rồi tính bằng `stepXps`. XP của sao chỉ ghi sổ khi máy chấm đã chấm xong.

Mã bài như `thcs.c2.b2` không được đổi sau khi phát hành, vì tiến độ của học sinh gắn với nó. Đổi tên bài thì được. Thêm bài vào giữa chương thì dùng mã mới, không đánh số lại.

## API

Tiền tố `/api/v1`. JSON hai chiều. Lỗi trả về theo kiểu `ApiError`, `message` là câu tiếng Việt hiện được cho người dùng.

| Lệnh | Ai | Việc |
|---|---|---|
| `GET /health` | Mọi người | Nơi chạy hỏi API còn sống không. `{ database }`, mất cơ sở dữ liệu thì `503` |
| `POST /auth/login` | Mọi người | Nhận `schoolCode`, `username`, `password`. Đặt cookie, trả `Me` |
| `POST /auth/logout` | Đã đăng nhập | Xóa phiên |
| `GET /me` | Đã đăng nhập | `Me` |
| `PATCH /me/settings` | Đã đăng nhập | Nền, cỡ chữ, chuyển động, âm thanh |
| `POST /me/seen` | Đã đăng nhập | Nhận `{ intro }`: `welcome` là phần chào, `tour` là phần hướng dẫn, `build` là đã tự tay lắp xong robot, `playground` là đã được mời vào chơi. Nhớ ở tài khoản, trả lại trong `Me.seen` |
| `POST /me/password` | Đã đăng nhập | Mật khẩu cũ và mới, tối thiểu 8 ký tự. Hủy các phiên khác |
| `GET /me/robots` | Học sinh | `RobotLooks`: bộ trang trí của robot chân và robot tay, null là chưa trang trí |
| `PUT /me/robots/:name` | Học sinh | Nhận `RobotLook`, thay bộ cũ. Giới hạn ở `ROBOT_LIMITS` trong `contracts` |
| `GET /me/progress` | Học sinh | `Progress`, đủ để vẽ Trang chủ và Lộ trình |
| `GET /me/rank` | Học sinh | `ClassRank`: XP tuần này của cả lớp. Về bạn khác chỉ có tên gọi và số XP |
| `PUT /me/lessons/:id/step` | Học sinh | Nhận `{ stepIndex }`, lưu bước đang dở |
| `POST /me/lessons/:id/attempts` | Học sinh | Nhận `{ attempts }`, một lô tới 500 `StepAttempt`, trả `XpGain`. Gửi trùng thì bỏ qua |
| `POST /me/lessons/:id/complete` | Học sinh | Học tới cuối bài lý thuyết. Máy chủ xét qua bài bằng `stepsToRedo`, trả `LessonFinish`: đã xong, hoặc danh sách câu phải làm lại |
| `POST /me/lessons/:id/submissions` | Học sinh | Nộp bài thực hành: `{ payload, stars }` gồm `SubmissionPayload` và số sao tạm. Trả 202 và `Submission`. Bài kiểm định thì API chấm ngay, không đọc `stars`, và `Submission` có thêm `verify`: từng câu đúng hay chưa |
| `GET /me/submissions/:id` | Học sinh | Trạng thái chấm |
| `POST /me/chapters/:id/reviews` | Học sinh | Bắt đầu ôn hoặc trả về lần ôn đang dở. Trả `Review`: 8 câu, và kết quả của những câu đã trả lời |
| `POST /me/reviews/:id/answers` | Học sinh | Nhận `{ questionId, answer }`, trả `ReviewAnswer`: đúng hay sai và lời giải thích. Chỉ nhận lần đầu, gửi lại thì nhận kết quả cũ |
| `POST /me/chapters/:id/opinion` | Học sinh | Phiếu ý kiến `{ opinion }`, `null` là bỏ qua. Lớp không mở phiếu thì `403`. Gửi trùng thì chỉ tính một lần |
| `GET /me/poll` | Học sinh | `{ poll }`: phiếu của trường đang chờ em, `null` là không có |
| `POST /me/polls/:id/answers` | Học sinh | `{ answers }`, `null` là không muốn trả lời. Gửi trùng thì chỉ tính một lần |
| `GET /polls/:id/picture` | Người của trường đó | Hình trường tải lên |
| `POST /me/reviews/:id/finish` | Học sinh | Nộp khi đủ 8 câu. Trả `ReviewFinish`: số câu đúng, những bài nên xem lại, và tiến độ có điểm chương |
| `GET /classes/:id/progress` | Giáo viên | Tiến độ và điểm từng em |
| `GET /classes/:id/submissions?status=needs_teacher` | Giáo viên | Bài cần chấm tay |
| `POST /submissions/:id/mark` | Giáo viên | Chấm phần viết của bài kiểm định |
| `POST /school/roster` | Quản trị trường | Nhận `RosterImport`, trả `RosterReply`. `save` là false thì chỉ kiểm tra. Còn lỗi thì không ghi dòng nào. Không nhận `Idempotency-Key`, vì câu trả lời có mật khẩu |
| `GET /school/classes` | Quản trị trường | `SchoolClass[]`, năm học mới nhất trước |
| `GET /school/overview?year=2026-2027` | Quản trị trường | `SchoolOverview` của năm học đó |
| `GET /school/students?class=<mã>` hoặc `?find=<chữ>` | Quản trị trường | `SchoolStudent[]`. Tìm thì từ 2 chữ, không phân biệt dấu, tối đa 50 em |
| `GET /school/students/:id` | Quản trị trường | `SchoolStudent` |
| `POST /school/students` | Quản trị trường | Nhận `NewStudent`, trả `AccountSlip` |
| `PATCH /school/students/:id` | Quản trị trường | Nhận `StudentChange`: họ tên, lớp, khóa. Khóa thì hủy mọi phiên |
| `POST /school/students/:id/password` | Quản trị trường | Đặt lại mật khẩu, trả `AccountSlip`. Hủy mọi phiên |
| `POST /school/students/:id/delete` | Quản trị trường | Nhận `{ displayName }`, phải đúng họ tên. Xóa hẳn mọi dữ liệu của em |
| `GET /school/audit?before=<mã>` | Quản trị trường | `AuditEntry[]`, mới nhất trước, mỗi lần 50 dòng |
| `GET`, `POST /school/polls`, `PUT /school/polls/:id` | Quản trị trường | Xem, tạo, sửa phiếu khảo sát. Đã có người trả lời thì không sửa được |
| `POST /school/polls/:id/copy`, `/delete` | Quản trị trường | Nhân bản, xóa hẳn |
| `POST /school/polls/:id/picture` | Quản trị trường | Thân yêu cầu là chính tệp GIF, PNG hoặc WebP, tối đa 2 MB |
| `POST /school/polls/:id/classes/:lớp` | Quản trị trường | Mở, tắt cho một lớp, cùng khuôn với phiếu cuối chương |
| `GET /school/polls/:id/result?class=<mã>` | Quản trị trường | `PollResult`. Không ghi lớp thì gộp mọi lớp. Dưới 5 phiếu thì `questions` là `null` |
| `POST /school/polls/:id/others/:câu/delete` | Quản trị trường | Bỏ một câu ở ô "Khác...", số đếm giữ nguyên |
| `GET /school/effect?class=<mã>` hoặc `?year=&grade=` | Quản trị trường | `Effect`: kết quả học của một lớp hoặc một khối |
| `GET /school/opinions?class=<mã>` hoặc `?year=&grade=` | Quản trị trường | `OpinionResult[]`, đủ mọi chương. Dưới 5 phiếu thì `counts` là `null` |
| `GET /school/learning/classes/:id`, `/school/learning/students/:id` | Quản trị trường | `ClassLearning`, `StudentLearning` |
| `POST /school/classes/:id/survey` | Quản trị trường | Mở phiếu ý kiến cho lớp: `{ open: true, supervised: true, parentsTold: true }`. Tắt: `{ open: false }` |
| `POST /school/classes/:id/slips` | Quản trị trường | Cấp lại phiếu cho các em còn dùng mật khẩu nhà trường phát, trả `AccountSlip[]` |

Bốn quy tắc chung:

- `Me.mustChangePassword` là đúng thì chỉ gọi được phần tài khoản. Các lệnh học trả `403 FORBIDDEN` tới khi đổi mật khẩu, vì mật khẩu nhà trường phát được in ra giấy.
- Web gửi tiêu đề `X-User-Id` là `Me.id` của người đang hiện trên trang. Khác người đang đăng nhập thì máy chủ trả `401`, vì các tab dùng chung một phiên và bạn khác có thể vừa đăng nhập ở tab kia.
- Bài đang khóa trả `403 LOCKED`. Máy chủ tự tính bài nào mở, không tin trình duyệt.
- Gửi lượt trả lời và nộp bài nhận tiêu đề `Idempotency-Key`, vì web sẽ gửi lại khi mạng chập chờn. Cùng khóa thì nhận đúng câu trả lời cũ trong bảy ngày. Lưu bước và hoàn thành bài làm lại bao nhiêu lần cũng như nhau nên không cần khóa.

Giờ của lượt trả lời lấy từ `at` do máy học sinh ghi, để học lúc mất mạng vẫn tính đúng ngày. Lệch quá bảy ngày về trước hoặc nằm ở tương lai thì coi là đồng hồ sai, dùng giờ máy chủ.

Nội dung bài học không đi qua API. Web tải từ tệp tĩnh: `/content/<phiên bản>/course.lop5.json`, `/content/<phiên bản>/lessons/<id>.json`, `/content/<phiên bản>/labs/<id>.json`. `phiên bản` là mã băm của thư mục `content`. Bước build phải bỏ `banks/` ra khỏi phần công khai.

## Tài khoản do trường cấp

Không có đăng ký, không có đăng nhập bằng mạng xã hội, không thu email hay số điện thoại của học sinh.

Quản trị trường nhập danh sách lớp từ tệp Excel. Luật tạo tài khoản, quyền và danh sách việc ở [docs/13](13-tai-khoan-va-quan-tri.md).

## Dữ liệu cá nhân của học sinh

Người dùng là trẻ em, nên thu càng ít càng tốt: họ tên, lớp, trường, tên đăng nhập, kết quả học, và phiếu ý kiến cuối chương. Không thu gì thêm.

- Phiếu ý kiến chỉ thu khi thầy cô mở và có mặt, chỉ dùng để nghiên cứu, không thương mại. Luật ở [docs/16](16-do-hieu-qua.md).
- Không gắn công cụ phân tích hay quảng cáo của bên thứ ba.
- Trường yêu cầu thì xóa toàn bộ dữ liệu của một học sinh: nút Xóa hẳn trong khu quản trị. Xuất dữ liệu của một em thì chưa có.
- Code học sinh viết được lưu để chấm lại. Đặt hạn xóa sau khi hết năm học.

Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 có hiệu lực từ 01/01/2026 và có quy định riêng cho trẻ em. Việc xin đồng ý của phụ huynh và vai trò của nhà trường cần người phụ trách pháp lý xác nhận trước khi mở cho học sinh thật. Đây là việc của dự án, không phải của AI dựng web.
