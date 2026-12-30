# Quyết định: phòng thực hành 3D

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Giai đoạn 3, phần 1: khung 3D và bài viết code

| Việc | Đã chọn | Vì sao |
|---|---|---|
| CSP của Worker mô phỏng | Nằm ở `/simulation/`, CSP riêng có thêm `'unsafe-eval'` | MuJoCo tự sinh hàm bằng `new Function`, dưới CSP của trang chính thì không nạp được. Worker này chỉ chạy mã của SDK. Trang chính vẫn cấm |
| Tải phòng 3D | `import()` riêng, trình soạn code lại tách thêm một lần | Trang chủ và bài lý thuyết không nặng thêm. Tải hỏng thì mời tải lại trang, không để màn trắng |
| Engine | Một robot dùng chung cho cả phiên, giải phóng sau 5 phút rời khu 3D | Đúng `docs/08`. Vào bài thứ hai không tải lại |
| Thanh tiến trình tải | Đếm byte trong Worker, trước khi nạp SDK | SDK không báo tiến trình, và không được sửa SDK |
| Chấm sao 2, sao 3 | Chạy lại cùng code trong cảnh khác, nhanh gấp 20 lần, không vẽ ra khung | Vẽ ra thì robot nhảy qua lại, và mất hình ảnh của lần chạy học sinh vừa xem |
| Hàm chấm | `apps/web/src/lab3d/grade.ts`, nhận bằng chứng từ ngoài | Máy chấm dùng lại được. Tới giai đoạn 4 thì chuyển sang gói chung, cùng với hàm của bài 2D |
| Trình soạn code | CodeMirror 6. Phím Tab để di chuyển, không thụt dòng | `docs/08` cần tô màu, gợi ý lệnh, tô dòng lỗi. Bắt phím Tab thì người dùng bàn phím bị kẹt trong khung code |
| Cảnh báo của SDK | Gộp các cảnh báo cùng loại, kèm số lần | Bài 3.4 có 82 cảnh báo vượt giới hạn trong một lần chạy |
| Màu robot, lưới, vệt đi | Số ở `apps/web/src/lab3d/palette.ts` | Chỉ three.js dùng và `ui` chưa có. Nên chuyển vào `ui` khi được duyệt sửa `ui` |
| Khung phòng 2D và 3D | Mỗi module một bộ CSS riêng, có phần giống nhau | Lớp CSS chỉ có một chủ. Muốn dùng chung thì phải đưa vào `ui` |

Chỗ khác ảnh mẫu:

| Màn | Khác | Lý do |
|---|---|---|
| Thực hành 3D, viết code | Không có tab "Bản đã sửa" | `docs/05` đã nêu |
| | Thêm số dòng, khung tin nhắn dưới code, nút tốc độ, đồng hồ | Lỗi được báo theo số dòng. Lời giải bài 3.1 dài 46 giây, không tăng tốc thì phải ngồi chờ |
| | Có hàng ba sao khi đã đạt | Bài có tới ba mức sao, học sinh cần biết còn thiếu gì |
| | Số hình mỗi giây | Chỉ ở bản duyệt, để đo trên máy thật |
| | Đường vận tốc thật mượt hơn | Lấy trung bình từng đoạn, vì robot rung theo bước chân |

## Giai đoạn 3, phần 2: ghép khối lệnh

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Màu khối | Gán từ phía web ở `apps/web/src/lab3d/blockColors.ts`, không sửa SDK | Mã màu cứng trong SDK thì không đổi được theo nền sáng, tối. Chủ dự án đã cho sửa SDK nhưng không cần dùng tới |
| Khối lặp, nếu, so sánh, cảm biến | Hai màu xanh ngọc đậm có sẵn trong token | Thiết kế chỉ có ba nhóm: khởi động, đi, xoay |
| Hình của Blockly | Chép vào `apps/web/public/blockly/`, bỏ tệp âm thanh | Không gọi ra máy chủ ngoài. `docs/05` chỉ cho tiếng khi trả lời đúng |
| Số khối | Đếm mọi khối, trừ ô số gắn sẵn | Đúng cách lời giải mẫu đếm: khởi động, đi, xoay, đi là 4 khối |
| Góc nhìn | Camera tự lùi tới khi thấy trọn robot và cờ | Mỗi bài đặt cờ một chỗ, và khung có thể rất hẹp |

Chỗ khác ảnh mẫu:

| Màn | Khác | Lý do |
|---|---|---|
| Thực hành 3D, khối lệnh | Vùng ghép kéo thả thay cho bốn khối cố định | `docs/05` đã nêu |
| | Khung bên trái rộng hơn, và rộng theo bài | Phải chứa cả cột khối để kéo lẫn chỗ ghép |

## Giai đoạn 3, phần 3: robot tay và thanh trượt làm khó robot

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chấm bài có thanh trượt | Lần chạy học sinh xem dùng cảnh đã làm khó. Sao thì chạy lại ngầm trong cảnh gốc | Bài nộp không ghi giá trị thanh trượt, nên máy chấm chỉ biết cảnh gốc. Hai nơi phải ra cùng số sao |
| Robot ngã ở hai bài này | Dải đáy vẫn xanh, ghi "Robot bị ngã ở giây…" và mức vừa thử | Tìm ra chỗ robot ngã là mục đích của bài, không phải làm sai |
| Đổi nhiều thanh cùng lúc | Vẫn cho, nhưng nhắc thử từng thứ một | Đúng ý bài 2.7, và học sinh tự thấy vì sao |
| Chưa kéo thanh nào vẫn được ba sao | Tạm giữ, chủ dự án đồng ý ngày 2026-12-28 | Muốn bắt buộc thì bài nộp phải ghi giá trị thanh trượt, tức là sửa `contracts` |
| Giá trị thanh trượt | Không lưu vào bản nháp | Bản nháp cùng khuôn với bài nộp, khuôn đó chưa có chỗ |
| Camera robot tay | Lùi tới khi thấy trọn hai tay giơ cao và phần bàn đặt vật | Số lấy từ đo lúc chạy lời giải năm bài. Lúc vẫy, tay cao tới 1,54 m |
| Mặt bàn | Hai màu theo nền, ở `palette.ts` | Màu gỗ của SDK là mảng sáng nhất màn ở nền tối, lấn át vật cần nhìn |
| Thiếu khối bắt buộc | Nhắc bằng chữ trên khối, ví dụ "vẫy tay" | SDK nhắc bằng tên lệnh như `wave`, học sinh ghép khối không thấy tên đó |
| Khoảng cách đo được | Một chữ số lẻ | Làm tròn hẳn thì có lúc báo "cách cờ 10 cm" mà chưa đạt "dưới 10 cm" |
| Tải trước | Nạp cả robot, không chỉ tải tệp, khi bài sau là bài 3D và máy rảnh. Rời bài 5 phút mà không vào phòng 3D thì giải phóng | Nạp MuJoCo cũng mất thời gian, không riêng việc tải |

Sửa một lỗi có từ phần 1: bấm Dừng ngay sau Chạy, lúc cảnh còn đang dựng, thì lệnh dừng bị bỏ qua và robot chạy hết chương trình.

## Đợt 2026-12-29 và 2026-12-30

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Xoay góc nhìn ở phòng 3D của bài học | Chỉ xoay bằng khối vuông x, y, z, bỏ kéo thẳng trên robot, ở mọi cỡ màn | Chủ dự án yêu cầu ngày 2026-12-30: chạm vào khung robot lúc cuộn trang rất khó chịu |
| Chạy chưa đạt cũng cuộn tới dải kết quả | Có | Lời nhận xét vì sao chưa đạt nằm ở đó, trước đây phải tự cuộn mới thấy |
