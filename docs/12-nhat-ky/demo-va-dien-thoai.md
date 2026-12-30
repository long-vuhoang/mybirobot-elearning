# Ticket: demo đi giới thiệu, khóa Playground, lọc theo chủ đề

Mục lục: [docs/12](../12-nhat-ky-ticket.md).

Chủ dự án yêu cầu và duyệt phạm vi ngày 2026-12-29.

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| V1 | Nút Vào chơi cạnh nút Lưu ở màn trang trí, lưu xong mới sáng | `web/screens/robot`, `game/play` | Xong, đã duyệt |
| V2 | Khóa Playground tới khi học hết lộ trình, ổ khóa trên thanh trên | `game/play`, `web/shell`, `web/data` | Xong, đã duyệt |
| V3 | Thẻ lọc theo chủ đề ở Trang chủ, có Học tăng cường | `web/screens/home` | Xong, đã duyệt. Bảng bài nào thuộc chủ đề nào nên được người chuyên môn đọc lại |
| V4 | Ba tài khoản demo trọn vẹn, học ba bài, bài thứ ba chọn 2D hoặc 3D, và lời mời vào chơi khi học xong | `web/data`, `web/screens/login`, `web/app`, `contracts`, `api` | Xong, đã duyệt |
| V5 | Màn chờ có robot bước đi mỗi lần vào Playground, nút Tháo ra lắp lại từ đầu | `web/shell`, `web/app`, `game/play`, `web/screens/robot` | Xong, đã duyệt |
| V6 | Lắp pin thì kêu tách đúng lúc pin vào khớp | `game/build` | Xong, đã duyệt |
| V7 | Bàn tay làm mẫu kéo thả ở bàn lắp vỏ và bàn lắp mạch, lặp tới khi học sinh bấm vào màn hình. | `game/build`, `rules` | Xong, đã duyệt |
| V8 | Nút Qua bài trong bài 2D, 3D và kiểm định, chỉ cho tài khoản demo | `web/screens/lesson`, `web/data` | Xong, đã duyệt |
| V9 | Bóng đèn gợi ý hai nấc cho 22 bài thực hành, không trừ sao hay XP | `contracts`, `web/screens/lesson`, `web/player`, ba bộ nội dung, `rules` | Xong, đã duyệt. Câu gợi ý chưa có người chuyên môn đọc lại |
| V10 | Ghi vật liệu vỏ (nhựa ABS, in 3D) và pin (lithium-ion 36 V, 5 Ah) | `game/build` | Xong, đã duyệt |
| V11 | Bộ kiểm thử lùi, tiến cho mọi màn, và sửa các lỗi nó tìm ra | `web/shell`, `web/screens/lesson`, `game/play`, `web/screens/robot`, `rules` | Xong, đã duyệt |
| V12 | Gói đưa bản demo lên Cloudflare Pages | `rules` | Xong, đã duyệt |
| V13 | Bản vẽ ghi mã động cơ và mũi tên chỉ chỗ lắp | `game/build` | Xong, đã duyệt |
| V14 | Đổi robot ở màn trang trí bằng mũi tên hai bên | `web/screens/robot`, `web/scene3d` | Xong, đã duyệt |
| V15 | Bàn tay làm mẫu tô màu | `web/screens/robot`, `web/shell` | Xong, đã duyệt |
| V16 | Âm thanh mới ở 17 chỗ, vỗ tay thật khi có pháo giấy, và sửa lỗi tắt âm thanh mà phần lắp robot, Playground vẫn kêu | `web/celebrate` và các màn phát tiếng | Xong, chủ dự án đã nghe và chọn từng tiếng, đã duyệt |
| V17 | Âm thanh đúng nhịp với hiệu ứng, tiếng quan trọng thì tiếng khác nhỏ dần nhường loa, chỉ vỗ tay khi lên hạng | `web/celebrate` và các màn phát tiếng | Xong, đã duyệt |
| V18 | Phần chào và hướng dẫn có tiếng, bàn tay trắng dùng chung, robot trượt ngang | `web/welcome`, `web/tour`, `web/scene3d`, `web/shell` | Xong, đã duyệt |
| V19 | Hòm thư góp ý ở mọi màn, gửi qua Cloudflare | `web/shell`, `mailbox` mới, `contracts` và các màn | Xong, đã duyệt. Chưa gửi thư thật lần nào vì cần tài khoản Cloudflare và tên miền của chủ dự án |
| V20 | Tiếng giấy xẹt khi kéo khối lệnh, tiếng ghép, tách và bỏ thùng rác | `web/lab3d`, `web/celebrate` | Xong, đã duyệt |
| V21 | iPhone không mở được Playground và phòng 3D | `game/sim`, `game/build`, `game/play`, `web/lab3d` | Xong, đã duyệt. Chủ dự án đã thử trên iPhone thật |
| V22 | Lên hạng: bỏ vỗ tay, trở lại "ting ting". Biểu tượng thẻ trình duyệt thành chữ M | `web/celebrate`, `web/screens/lesson`, `rules` | Xong, đã duyệt |
| V23 | Bỏ logo trong trang, tên web bằng Space Grotesk cỡ to | `ui`, `web/shell`, `web/screens/login`, `rules` | Xong, đã duyệt |
| V24 | Playground: phím bấm đúng lúc ván bắt đầu không còn bị nhả mất trên máy chậm | `game/play` | Xong, đã duyệt |
| V25 | Lắp vỏ kiểm tra đạt thì khóa thao tác | `game/build` | Xong, đã duyệt |
| V26 | Tay cầm hai cần gạt, lùi, đi ngang, nút X Y A B để dành, quay nhanh hơn, cần gạt có tốc độ tối đa riêng | `game/build`, `game/play` | Xong, đã duyệt |
| V27 | Nút tràn màn hình khi nằm ngang, thêm được vào Màn hình chính | `web/shell`, `game/build`, `game/play`, `web/screens/lesson`, `rules` | Xong, đã duyệt. Chủ dự án đã thử trên iPhone thật |
| V28 | Phòng 2D, 3D trên điện thoại: vuốt đâu cũng cuộn được, chạy đúng thì tự cuộn tới nút Nộp bài | `web/lab2d`, `web/lab3d`, `web/celebrate` | Xong, đã duyệt |
| V29 | Tải lại trang trên iPhone không còn bị hỏi tải tệp về | `rules` | Xong, đã duyệt. Đã thử trên bản giả lập Cloudflare bằng nhân Safari |
| V30 | Bài lý thuyết trên điện thoại: nút không che lựa chọn | `web/player` | Xong, đã duyệt |
| V31 | Xưởng lắp ráp trên điện thoại: một khung 3D ra hết màn, hai ngón dời góc nhìn, mảnh nằm trên đầu ngón tay, tay cầm trong suốt | `game/build` | Xong, đã duyệt |
| V32 | Phòng 3D của bài học: khối vuông x, y, z để xoay góc nhìn, khung robot dính trên cùng và cuốn lên được | `web/lab3d` | Xong, đã duyệt |
| V33 | Tay nắm mở rộng khung robot và thu khung lập trình, cột khối hết đè lên robot | `web/lab3d` | Xong, đã duyệt |
| V34 | Thanh trên cùng luôn bấm được, hết bị khóa ngoài màn | `web/app`, `web/player`, `web/lab2d`, `web/lab3d`, `web/screens/lesson`, `web/screens/robot` | Xong, đã duyệt. Chủ dự án đã thử trên iPhone thật, hết lỗi |
| V35 | Chấm xong ở màn nào cũng thấy ngay nút đi tiếp | `web/lab2d`, `web/lab3d`, `web/screens/lesson` | Xong, đã duyệt |
| V36 | Màn trang trí trên điện thoại gọn lại, phần chọn đồ rộng ra | `web/screens/robot` | Xong, đã duyệt |
| V37 | Gửi góp ý không cần tên miền, đăng bản demo bằng lệnh | `mailbox` | Đã đăng lên https://gentle-wood-bc51.longvh1905.workers.dev ngày 2026-12-30. Đã gắn đoạn mã Google và gửi thử một góp ý thật, Google báo đã gửi. Đã duyệt |
