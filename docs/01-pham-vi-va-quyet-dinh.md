# 1. Phạm vi và quyết định

## Người dùng

| Vai trò | Làm gì trên web | Đợt đầu |
|---|---|---|
| Học sinh | Học, thực hành, xem tiến độ và kết quả | Có, giao diện đã duyệt |
| Giáo viên | Xem tiến độ lớp, đặt lại mật khẩu, chấm phần viết của bài kiểm định | Có, chưa có thiết kế |
| Quản trị trường | Nhập danh sách lớp, phát tài khoản | Có, chưa có thiết kế |
| Người soạn bài (AI) | Soạn JSON, chạy bộ kiểm tra | Làm trong kho mã, không cần màn hình |

## Ba cấp học

| Mã | Lớp | Học gì |
|---|---|---|
| `lop5` | 5 | Khái niệm, không công thức |
| `thcs` | 6 đến 9 | Có số đo, công thức một phép nhân |
| `thpt` | 10 đến 12 | Viết code, học tăng cường |

Cấp học suy ra từ khối lớp trong tài khoản do trường cấp. Học sinh không tự chọn cấp. Lớp 1 đến 4 nằm ngoài phạm vi: nhập danh sách có các lớp này thì báo lỗi.

## Chủ dự án đã chốt

| Quyết định | Hệ quả khi dựng |
|---|---|
| Bố cục như template | Dựng đúng theo ảnh trong `reference/ui/man-hinh` |
| Mục Tài khoản nằm cạnh nút sáng/tối, góc phải thanh trên | Hai mục bên trái chỉ còn Trang chủ và Lộ trình |
| Mốc học trên lộ trình là ngôi sao | Không dùng hình động cơ hay hình khác làm mốc |
| Nền sáng có thêm màu cho thành phần | Màu theo chương, loại bài, đại lượng vật lý. Nền tối giữ một màu thương hiệu |
| Điểm chương: 40% ôn chương, 60% thực hành | Công thức trong `reference/scoring` |
| Tiểu học chỉ có lớp 5 | Không cần giọng đọc |
| Học sinh không nộp policy | Không có chức năng tải policy lên ở bất kỳ vai trò nào |
| Policy do dự án cung cấp sau | Dựng chỗ cắm theo khuôn gói policy, dùng policy đi bộ có sẵn để chạy thử |
| Lý thuyết lấy từ nguồn có sẵn, không tự nghĩ | Mỗi bài lý thuyết phải có mục `sources` |
| Màn học tối giản, nền tối hoặc trắng nhẹ | Luật 9 trong `AGENTS.md` |
| Xưng hô theo cấp | Tiểu học và THCS gọi học sinh là "em". THPT gọi là "bạn", học sinh tự xưng "mình". Không ghi gạch chéo. Bộ kiểm tra nội dung bắt lỗi này |
| Âm thanh phản hồi trong bài (2026-12-28) | Chọn đáp án: tiếng tạch khẽ. Đúng: hai nốt chuông. Sai: tiếng bụp mềm và trầm. Bấm Tiếp tục: tiếng búng tay nhẹ và trầm. Bản thân nút Em chưa biết và Kiểm tra không có tiếng Tắt được trong Tài khoản |
| Âm thanh mới (2026-12-30) | Mở rộng ra phòng thực hành, lắp robot, trang trí và Playground, danh sách ở `docs/05`. Chỉ vỗ tay khi nộp bài ôn chương. Tắt trong Tài khoản thì im ở mọi nơi |
| Hòm thư góp ý (2026-12-30) | Mọi màn của bản dùng thử, kể cả màn học. Gửi vào hòm thư của chủ dự án qua Cloudflare. Không kèm tên hay tài khoản |
| Tài khoản và quản trị trường (2026-12-30), **đang dựng** | Mỗi trường một quản trị, nhập danh sách bằng Excel, mật khẩu ban đầu chỉ hiện một lần, học sinh nghỉ thì khóa. Chi tiết ở `docs/13` |
| Có XP và bảng xếp hạng (2026-12-28), **đã dựng trên dữ liệu giả** | Công thức ở `docs/06`. Số XP nhảy ở góc màn học. Xếp hạng trong lớp, theo XP của tuần, đầu tuần tính lại từ 0, tên bạn khác chỉ hiện dạng "Hà My". Lớp 5 cũng thấy, vì XP không phải điểm học tập |
| Phải đủ điểm mới qua bài lý thuyết (2026-12-28) | Mặc định từ 50% điểm của các câu bắt buộc. Người soạn đặt được ngưỡng riêng (`passPercent`) và câu hỏi thêm (`bonus`) không ảnh hưởng tới việc mở bài. Chưa đủ thì làm lại những câu còn thiếu. Cách tính ở `docs/06` |
| Em chưa biết là bỏ qua câu, gợi ý mở bằng bóng đèn (2026-12-28) | Bỏ qua thì không có XP và vạch của câu đó không sáng |
| Ôn lại bài lý thuyết đã xong không cộng XP thật (2026-12-28) | Số trên màn vẫn nhảy. Bài thực hành được thêm sao thì vẫn cộng |
| Học được ngay từ Trang chủ, mỗi bài có mô tả và hình động (2026-12-28) | `purpose`, `outcome`, `demo` trong `course.<cấp>.json`, khuôn ở `docs/04` |
| Hỏi lại trước khi thoát bài (2026-12-28) | Nút X, nút Quay lại, tải lại và đóng trang |
| Câu hỏi hiện trọn rồi mới tải phần 3D (2026-12-28) | Áp dụng cho bài 3D và cho việc tải trước robot ở bài lý thuyết |
| Một ít pháo giấy khi xong bài | Bung một lần ở Lộ trình, và một lần khi lên hạng. Bỏ khi học sinh chọn Bớt chuyển động |
| Có chuỗi ngày học | Ở thanh trên, Trang chủ và màn riêng sau bài đầu tiên trong ngày. Không có trong màn học. Cách tính ở `docs/06` |
| AI dựng web soạn luôn bài học | Theo khuôn và quy định ở `docs/04` |
| Sửa gì chỉ chạm vào module đó, lan ra ngoài thì phải được duyệt | `modules.json`, `npm run check:scope`, cách làm ở `CONTRIBUTING.md` |
| Phần 2D chỉ gồm bài huấn luyện chạy được trên CPU | Không mở rộng 2D thành trò chơi hay mô phỏng khác |
| Mọi bài huấn luyện 2D dùng mạng nơ-ron thật, tham khảo CleanRL (2026-12-28) | Thay bảng Q. Thuật toán và kết quả chuẩn ở `docs/07` |
| Hình con lắc và xe đẩy giống hệt Gymnasium (2026-12-28) | Nền trắng ở cả hai nền web. Riêng hai hình này không theo nguyên tắc màu ở `docs/05` |

## Kiến trúc sư đã chọn, kèm lý do

Muốn đổi mục nào thì hỏi trước, vì các phần khác dựa vào nó.

| Chọn | Vì | Không chọn |
|---|---|---|
| Web một trang bằng React, TypeScript và Vite 7 | SDK là mã TypeScript và đã thử với Vite 7 | Next.js, vì SDK ghi rõ phần này chưa được thử |
| Một kho mã, SDK nằm trong `packages/` | Các gói SDK là gói riêng tư, không có trên npm | Cài SDK như thư viện ngoài |
| API và máy chấm chạy Node từ 22.18 | Máy chấm phải nạp chính SDK đó | Viết máy chủ bằng ngôn ngữ khác |
| PostgreSQL, dùng luôn làm hàng đợi chấm bài | Bớt một dịch vụ phải vận hành | Redis hoặc dịch vụ hàng đợi |
| Nội dung là tệp JSON trong kho mã, có phiên bản | Kiểm tra được bằng lệnh, xem lại được lịch sử, AI soạn được | Hệ quản trị nội dung ở đợt đầu |
| Mô phỏng 3D chạy trên máy học sinh, máy chủ chấm lại | Máy chủ chỉ tốn khoảng một giây cho mỗi bài nộp | Chạy mô phỏng trực tuyến ở máy chủ |
| Không cần SharedArrayBuffer | Nhiều trường không cấu hình được cross-origin isolation | Bật COOP và COEP |
| CSS thường với token, không dùng bộ giao diện có sẵn | Giao diện có hình dạng riêng, bộ có sẵn sẽ phải ghi đè gần hết | Material UI, Ant Design |

## Mặc định do kiến trúc sư đặt

Chủ dự án chưa nói tới những điểm này. Cứ dựng theo mặc định và để thành hằng số dễ đổi.

| Điểm | Mặc định |
|---|---|
| Lớp 5 thấy gì thay cho điểm | Ba mức nhận xét, không có con số |
| Mở bài tiếp theo | Học lần lượt. Bài thực hành cần ít nhất 1 sao |
| Mở chương tiếp theo | Nộp bài ôn chương là mở, không cần điểm tối thiểu |
| Bài đã xong | Mở lại học và làm lại tự do, giữ kết quả cao nhất |
| Chương chưa đủ nội dung | Ẩn cả chương |
| Kết quả trình duyệt và máy chủ khác nhau | Theo máy chủ, báo cho học sinh bằng một câu |
| Phiên đăng nhập | 8 giờ, hết khi đóng trình duyệt, vì trường dùng máy chung |
| Thiết bị chính | Laptop và máy tính bảng ngang. Điện thoại xem được, không tối ưu cho khối lệnh 3D |
| Ngôn ngữ | Chỉ tiếng Việt. Câu chữ gom vào `text.ts` của từng module và `web/lang` để dịch sau |

## Còn chờ dự án cung cấp

| Thứ cần | Cần trước giai đoạn | Trong lúc chờ |
|---|---|---|
| Kho `mybirobot_sdk` | 0 | Không làm được giai đoạn 0 |
| Người có chuyên môn duyệt nội dung bài học | Phát hành | Dùng bản đã soạn, đọc bằng `npm run content:print` |
| Gói policy | Phát hành bài kiểm định | Dùng `walk-default` |
| Tên miền, nơi đặt máy chủ | 6 | Chạy bằng container trên máy phát triển |
| Danh sách lớp thật để thử | 6 | Dùng dữ liệu giả |
| Duyệt các màn chưa có thiết kế, xem mục cuối của `docs/05` | Giai đoạn dùng tới màn đó | Gửi ảnh để duyệt |
