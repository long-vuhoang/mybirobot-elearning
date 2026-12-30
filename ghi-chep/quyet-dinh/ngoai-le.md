# Quyết định: trường hợp ngoại lệ và kiểm thử

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Sửa sau lần review mã

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Để web mở qua nửa đêm | Tiến độ tải từ hôm trước coi là cũ. Tải lại khi mở màn khác, khi quay lại trang, hoặc khi có câu đúng đầu tiên của ngày | Không cần hẹn giờ lúc nửa đêm. Trước đó web vẫn ghi "Hôm nay đã học" và không tăng chuỗi |
| Tải lại tiến độ bị lỗi | Dùng tiếp bản đang có | Mạng trường chập chờn không được đẩy học sinh ra khỏi bài đang học |

## Kiểm thử trường hợp ngoại lệ

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Lỗi tìm thấy mà chưa sửa | Kiểm thử tái hiện đánh dấu `todo`, để cùng nhánh | `docs/11` bảo để nhánh riêng vì CI sẽ hỏng. Có `todo` thì CI không hỏng, mà lần chạy nào cũng nhắc lỗi còn đó |
| Phạm vi | `grader` và `apps/web/tests` | Thêm kiểm thử vào `scoring`, `web/data` hay `grading` là sửa module Chung, phải duyệt trước |
| Thử quyền của code học sinh với máy chấm | Chỉ gửi tín hiệu 0 và chỉ xem tệp có đọc được không | Biết được lỗ hổng mà không tắt máy chấm, không in biến môi trường ra |
| Tin hỏng từ Worker phòng 2D | Dừng huấn luyện và báo "Code gửi ra dữ liệu lạ" | Bỏ qua thì học sinh không biết vì sao kết quả lạ. Vẽ ra thì cả màn trắng |
| Tin giả nhưng đúng khuôn | Cho qua | Sao ở trình duyệt chỉ là sao tạm, máy chủ chấm lại |
| Promise hỏng bị bỏ quên trong bài nộp | Máy chấm bỏ qua, như trình duyệt | Trình duyệt cho 3 sao mà máy chấm đánh trượt thì học sinh mất sao không hiểu vì sao. Kết quả vẫn đo trong mô phỏng nên không ai lợi dụng được |
| Không hoàn thành được bài | Màn "Chưa lưu được bài" ghép từ khung màn kết thúc, có nút Thử lại | Trước đây bấm Hoàn thành bài mà không có gì xảy ra |
| Đã đăng xuất ở tab khác | Mở Đăng nhập ở tab mới, tab đang học giữ nguyên | Chuyển ngay tab này thì mất câu trả lời chưa lưu |
| Lượt trả lời gửi hỏng | Giữ lại, gửi lần lượt ở lần sau. Giữa bài thì không báo | XP tính theo thứ tự các lượt. Báo giữa bài làm học sinh phân tâm mà không làm gì được |
| Bạn khác đăng nhập ở tab khác | API từ chối mọi việc của trang cũ, coi như đã đăng xuất | Câu trả lời và XP không được ghi vào tài khoản của bạn khác. Kiểm ngay lúc ghi, không kiểm trước rồi mới ghi |

## Đợt 2026-12-29 và 2026-12-30

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Kiểm thử đo thời gian thật: `sync.test.ts`, `lab2d.test.ts`, `heavy-file.test.ts` | Chạy lần lượt sau các kiểm thử trình duyệt khác, không chạy chung. Ngưỡng giữ nguyên | Máy đang bận thì đo sai |
