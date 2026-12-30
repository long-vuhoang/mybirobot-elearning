# Dễ sai: giao diện

Đọc trước khi sửa giao diện.

## Trong mã

- **Bố cục điện thoại nằm ở bốn chỗ.** Bài lý thuyết: `player.css` và `useFit.ts`, phần sau đo chỗ trống rồi mới thu hình. Phòng 3D: các mốc 1000, 720 px và chiều cao 500 px trong `lab3d.css`. Xưởng: `.lap[data-phone]` ở cuối `build.css`, cùng mốc với `usePhone.ts`. Trang trí: cuối `robot.css`.
- **Hai nơi giữ kích thước hình khi màn thấp.** `player.css` đặt biến `--widget-around`, `--widget-min`, `--image-around`. `widgets.css` đọc các biến đó. Thêm biến mới thì có giá trị mặc định ở nơi đọc.
- **Nút thoát đặt thêm một mốc trong lịch sử trình duyệt.** Nhờ vậy nút Quay lại mới hỏi được. Chuyển trang từ trong bài bằng cách khác thì xem lại `ExitButton.tsx`.
- **Biến CSS `--at` đã được đăng ký bằng `@property` trong `entry.css`.** Đăng ký có hiệu lực cho cả trang và biến này không kế thừa, nên nơi khác đặt trùng tên thì luôn ra 0.
- **Màn tải phải cao hơn mọi lớp của Blockly** (tới 99999), nếu không cột khối nổi lên trên.
- **Âm lượng của Web Audio mặc định mở hết.** Không đặt `gain.value` về gần 0 trước thì mỗi tiếng lẫn một tiếng lách tách.

## Vì sao phiên 2026-12-30 nhiều lỗi, và cách tránh

Phần lớn lỗi do chủ dự án tìm ra trên iPhone thật, sau khi mọi kiểm thử đã xanh.

**Gốc chung:** web được thiết kế và kiểm thử cho máy tính, còn điện thoại chỉ được kiểm "không tràn ngang". Kiểm thử chạy bằng Chrome trên máy tính nên không thấy được giới hạn của iPhone. Nhiều yêu cầu dồn vào một nhánh (`viec/ban-xoay-am-thanh`, 139 tệp), nên lỗi lộ ra muộn và sửa chỗ này đụng chỗ kia.

| Lỗi gì (What) | Vì sao (Why) | Tránh thế nào (How) |
|---|---|---|
| iPhone không mở được Playground và phòng 3D, web lại báo mất mạng | Bộ chạy policy xin sẵn 4 GB bộ nhớ, iOS từ chối, máy tính thì không. Mọi lỗi đều dùng chung câu "Kiểm tra mạng" nên che mất nguyên nhân | Thêm thư viện WASM thì xem nó xin bao nhiêu bộ nhớ. Màn báo lỗi phải nói đúng nguyên nhân kèm mã lỗi. Giữ `iphone.test.ts`, nó đóng giả giới hạn này |
| Tải lại `/playground` thì iPhone hỏi tải tệp về | Chỉ thử trên cấu hình tự viết, còn chủ dự án đăng bằng cách kéo thả, nơi không có cấu hình đó | Thử đúng cách mà người dùng sẽ đăng. Hỏi cách đăng trước khi viết hướng dẫn |
| Nút che hết đáp án khi cầm dọc | Kiểm thử đo ở 390 × 800 và chỉ xem có tràn ngang không. iPhone thật chỉ còn khoảng 660 px chiều cao vì có thanh trình duyệt | Đo ở 393 × 660, 780 × 340, 667 × 320, 360 × 600 và 490 × 361. Đo bốn điều: không đè nhau, không ra ngoài màn, bấm trúng được, không phải cuộn mới thấy nút chính |
| Cần gạt phải bị cắt, cột khối đè lên robot khi cuộn, robot nhỏ lại sau khi xoay máy | Chỉ chụp ảnh ở trạng thái đẹp nhất: đã bật điện, chưa cuộn, chưa xoay máy | Với mỗi màn, xem đủ: lúc mới vào, lúc bị khóa, đã cuộn xuống, đã xoay máy, và lúc hỏng |
| Thanh trên cùng trôi ra ngoài, không kéo về được | Khớp với hai thói quen của Safari: tự phóng to khi chạm ô chữ dưới 16 px, và giữ chỗ cuộn cũ khi đổi màn. Chrome không như vậy nên không tái hiện được, đây là suy luận. Sửa xong thì chủ dự án báo hết | Ô chữ trên màn cảm ứng từ 16 px. Màn cao đúng một màn thì ghim lại. Nút thoát và gợi ý luôn dính trên cùng |
| Mũi tên cuốn khung robot làm ngược ý | Yêu cầu hiểu được hai cách, và đã làm luôn theo cách mình đoán | Hiểu được hai cách thì hỏi một câu, hoặc nói rõ mình hiểu thế nào trước khi làm |
| Sửa cho màn này thì hỏng cỡ khác: thanh trên cùng ở 320 px, nút khi nằm ngang | Luật điện thoại viết thêm ở cuối tệp css nên đè lên luật cũ. Máy nhỏ nằm ngang khớp cả luật dọc lẫn luật ngang | Dùng `orientation` khi luật chỉ dành cho một chiều. Sửa css điện thoại thì chạy cả `phone.test.ts` và `mailbox.test.ts` |
| Quay nhanh hơn làm trò Sân bóng gần như không ghi bàn được | Một con số dùng chung cho nhiều trò, chỉ đo ở trò đua | Đổi số trong `game/play/src/rules/throttle.ts` thì chạy `rules.test.ts`. Đỏ thì đo lại, đừng nới kiểm thử |
| Phím bấm đúng lúc ván bắt đầu bị nhả mất | Nhả phím bằng `useEffect` nên chậm một nhịp. Lúc đầu tưởng là kiểm thử chập chờn vì chạy riêng thì đạt | Dọn trạng thái theo màn thì dùng `useLayoutEffect`. Một bài hỏng hai lần liền thì tìm nguyên nhân, không chạy lại cho tới khi xanh |
| Kiểm thử cuộn cho kết quả sai | Lệnh cuộn có sẵn của Chrome không cuộn được trang có vùng ghim, trong khi chạm thật thì cuộn được | Giả ngón tay bằng `Input.dispatchTouchEvent`, như hàm `swipe` trong `phone.test.ts` |
| Cột cuối của bảng quản trị mất chữ ở màn 320 px, mọi kiểm thử vẫn xanh | Khung danh sách có `overflow: hidden` nên phần thừa bị giấu, trang không tràn ngang | Đo từng ô so với khung chứa nó, như `effect.test.ts`, đừng chỉ đo cả trang |
