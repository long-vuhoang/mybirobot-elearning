# 9. Kế hoạch dựng

Làm theo thứ tự. Mỗi giai đoạn kết thúc bằng một bản chạy được. Không sang giai đoạn sau khi còn tiêu chí chưa đạt.

## Giai đoạn 0: nền móng

**Làm:** tạo kho mã theo `docs/02`, chép các gói SDK, đưa `contracts`, `scoring`, `lab2d` vào `packages`, đưa `content` và `policies` mẫu vào, dựng CI.

**Xong khi:**
- [ ] `npm test` của SDK đạt trong kho mới.
- [ ] Kiểm thử của `scoring` (7) và `lab2d` (7) đạt.
- [ ] `node content/validate.mjs` báo không có lỗi, và CI từ chối khi nội dung sai.
- [ ] Bản build công khai không chứa `banks` hay `lessons/solutions`. Có một kiểm thử tìm hai thứ này trong thư mục build.
- [ ] Web trống mở được, đổi được nền tối và sáng bằng `tokens.css`, phông tải từ máy chủ của mình.

## Giai đoạn 1: khung web và bài lý thuyết

**Làm:** thành phần giao diện, Trang chủ, Lộ trình, trình phát bài lý thuyết với 7 loại hình, Tài khoản. API dùng dữ liệu giả.

**Xong khi:**
- [ ] Bản phát triển hiện đủ lộ trình của ba cấp: 25, 25 và 24 bài. Bản phát hành ẩn chương chưa đủ nội dung.
- [ ] Ba bài lý thuyết mẫu học được từ đầu tới cuối bằng chuột, bằng bàn phím và bằng cảm ứng.
- [ ] Mọi dòng trong bảng trạng thái của `docs/06` có kiểm thử.
- [ ] Mục Tài khoản nằm ngay cạnh nút sáng/tối. Mốc học là ngôi sao.
- [ ] Ảnh từng màn khớp với `reference/ui/man-hinh` ở cả hai nền. Chỗ khác nhau có lý do ghi lại.
- [ ] Không tràn ngang ở 390, 820 và 1280 px.
- [ ] Công cụ kiểm tra tiếp cận tự động không báo lỗi nghiêm trọng.

## Giai đoạn 2: thực hành 2D

**Làm:** Worker con lắc, ba cách đặt phần thưởng, chấm sao, màn Kết quả.

**Xong khi:**
- [ ] Kết quả trong Chrome, Firefox và Safari trùng với bảng kết quả chuẩn ở `docs/07`.
- [ ] Trang không khựng khi huấn luyện: thao tác kéo thanh trượt vẫn mượt.
- [ ] Hàm phần thưởng lặp vô tận bị tắt và trang vẫn dùng được.
- [ ] Hàm phần thưởng thử gọi `fetch` thì bị chặn bởi CSP của Worker, không chỉ bởi việc xóa tên hàm.

## Giai đoạn 3: thực hành 3D

**Làm:** nối SDK, vùng ghép khối, trình soạn code, khung 3D, đồ thị vận tốc, chấm sao tại chỗ.

**Xong khi:**
- [ ] Bài 1.3 (khối), 3.4 (code), T3 (robot tay) chạy đúng với lời giải của SDK và báo đúng khi làm sai.
- [ ] Vào bài 3D thứ hai không tải lại engine.
- [ ] Lỗi code chỉ đúng dòng. Quên `await` có cảnh báo.
- [ ] Đổi bài 20 lần liên tiếp, bộ nhớ không tăng mãi.
- [ ] Đã thử trên một laptop yếu và một máy tính bảng thật. Ghi lại số khung hình mỗi giây.

## Giai đoạn 4: máy chủ và chấm lại

**Làm:** PostgreSQL, API, đăng nhập, tiến độ, máy chấm, hàng chờ khi mất mạng.

**Xong khi:**
- [ ] Sáu kiểm thử của `regrade` đạt trong container không có mạng.
- [ ] Gửi số sao giả từ trình duyệt thì máy chủ sửa lại đúng.
- [ ] Tắt máy chấm: học sinh vẫn học và nộp. Bật lại: các bài chờ được chấm hết.
- [ ] 40 bài nộp cùng lúc được chấm xong trong hai phút.
- [ ] Ngắt mạng giữa bài lý thuyết rồi nối lại: không mất lượt trả lời, không ghi trùng.
- [ ] Học sinh gọi API của bài đang khóa thì nhận `403`.

## Giai đoạn 5: ôn chương, kiểm định, giáo viên

**Làm trước:** ảnh các màn chưa có thiết kế, chờ duyệt.

**Làm:** bài ôn, điểm chương, màn Kiểm định đọc gói policy, tiến độ lớp, đặt lại mật khẩu, chấm tay, nhập danh sách lớp.

**Xong khi:**
- [ ] Không phản hồi API nào chứa đáp án của câu chưa trả lời.
- [ ] Tài khoản lớp 5 không nhận con số điểm trong bất kỳ phản hồi API nào.
- [ ] Màn Kiểm định chạy với `walk-default` mà không tải MuJoCo.
- [ ] Thêm một gói policy thứ hai vào thư mục thì hiện lên, không sửa mã của màn.
- [ ] Nhập tệp có một học sinh lớp 4: không ghi dòng nào, báo đúng số dòng.
- [ ] Giáo viên không xem được lớp mình không phụ trách.

## Giai đoạn 6: đưa cho trường thử

**Xong khi:**
- [ ] Nội dung thật đã thay bài mẫu ở những chương được phát hành.
- [ ] Đã thử trên mạng và máy của trường, gồm lần tải SDK đầu tiên với cả lớp cùng lúc.
- [ ] Đã khôi phục thử từ bản sao lưu.
- [ ] Người phụ trách pháp lý đã xác nhận phần dữ liệu học sinh.
- [ ] Có hướng dẫn một trang cho giáo viên và một trang cho người vận hành.

## Kiểm thử

| Lớp | Dùng cho | Khi nào chạy |
|---|---|---|
| Đơn vị | `scoring`, `lab2d`, reducer của trình phát bài, từng điều kiện sao | Mỗi lần sửa |
| Nội dung | `validate.mjs`, và mỗi bài mẫu giải được bằng đáp án của nó | Mỗi lần sửa |
| SDK | Bộ kiểm thử có sẵn của SDK | Khi đổi phiên bản hoặc policy |
| API | Với PostgreSQL thật trong container | Mỗi lần sửa |
| Trình duyệt | Đăng nhập, học một bài, huấn luyện con lắc, chạy robot, nộp, xem điểm | Trước khi gộp |
| So ảnh | 29 màn trong `man-hinh` | Trước khi gộp |

## Chia việc nếu nhiều AI cùng làm

Sau giai đoạn 0, bốn phần này làm song song được, vì chỉ gặp nhau ở `contracts`:

| Phần | Sở hữu |
|---|---|
| Khung web và trình phát bài | `apps/web/routes`, `player`, `packages/ui` |
| Phòng thực hành | `apps/web/labs` |
| Máy chủ | `apps/api`, `apps/grader`, lược đồ |
| Nội dung | `content/`, không đụng vào mã |

Đổi `contracts` thì phải báo cho cả bốn phần và sửa trong một lần gộp riêng.
