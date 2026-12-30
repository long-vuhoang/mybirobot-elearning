# UI: Playground

Mục lục và cách đọc số đo: [docs/05](../05-ui-ux.md).

## Mời vào chơi

Hiện một lần, trên Trang chủ hoặc Lộ trình, khi học sinh vừa xong hết lộ trình: "Em học xong hết rồi! Playground vừa mở. Em có muốn vào chơi với robot không?" Hai nút Vào chơi luôn và Để sau, phím Esc là Để sau. Không hiện trong màn học.

## Màn chờ vào Playground

Bấm vào Playground từ trang nào thì robot bước đi trên đầu thanh tải cũng hiện ngay: "Robot đang ra đón em". Playground tải và dựng bên dưới, xong mới hé ra, ít nhất 0,7 giây. Quá 8 giây thì mở ra để thấy tiến độ tải của chính màn đó. Dùng chung với màn chuyển từ lắp ráp sang trang trí, mã ở `web/shell/Walk.tsx`. Màn nào còn đang tải thì đặt `data-loading`.

## Playground còn khóa

Học sinh phải xong mọi bài đang hiện trong lộ trình thì Playground mới mở. Chưa mở thì mọi địa chỉ trong Playground đều ra màn này: hình robot mờ có ổ khóa, thanh số bài đã xong, "Còn 19 bài nữa" và nút Về học tiếp.

## Playground

Chủ dự án duyệt bản mẫu ngày 2026-12-29. Là trò chơi, tách hẳn phần học: không sao, không XP, không ảnh hưởng tiến độ. Mã ở `game/play`, luật ở `game/play/src/rules`.

- **Chọn robot:** MyBipedal mang đồ của học sinh, xoay chậm. Ba nút: Chơi với robot này, Trang trí, Tháo ra lắp lại từ đầu. MyBimanual ghi Sắp mở.
- **Chọn trò:** bốn trò chơi được, mỗi thẻ có hình, một câu, kỷ lục và hạng. Leo dốc, Vượt địa hình, Sân bóng ghi Sắp mở.
- **Màn chơi:** sân 3D chiếm hết màn, không có thanh trên. Bảng cách chơi, đếm ngược 3 2 1, chơi, rồi bảng kết quả. Chữ và nút luôn có nền riêng vì sân có nhiều màu. Bảng nổi hiện ra thì sân dời sang bên để robot không bị che.
- **Máy tính:** mũi tên hoặc WASD để lái, phím cách để chạy, nhảy, bắt đầu và chơi lại. Nút trên màn có ghi phím và sáng viền vàng theo phím đang bấm. S hoặc mũi tên xuống là lùi, Q và E là đi ngang, ở ba trò đi bộ tự do.
- **Cảm ứng:** cùng tay cầm với xưởng lắp ráp. Thi chạy, vượt địa hình, sân bóng có đủ hai cần. Trượt patin chỉ có cần trái để rẽ. Leo dốc chỉ có nút Chạy tròn. Đẩy nhẹ thì ít, đẩy hết cỡ thì hết cỡ, có mức tối đa riêng nên không ngã vì quá tốc. Bốn nút X Y A B để dành cho việc đổi trạng thái và đổi policy, bấm vào thì nhắn là chưa dùng. Laptop cảm ứng thì theo thứ vừa dùng.
- **Tràn màn hình:** điện thoại nằm ngang có nút tràn màn ở góc phải trên, bấm lần nữa hoặc rời màn là ra. iPhone không cho trang web gọi lệnh này, nên hiện lớp mời vuốt lên để Safari giấu thanh địa chỉ. Mở web từ Màn hình chính thì luôn tràn màn.
- Bảng cách chơi có một dòng chỉ cách điều khiển, đúng với thứ học sinh đang cầm.

| Trò | Người chơi làm gì | Kết quả |
|---|---|---|
| Thi chạy 8 m | Giữ nút thì tăng tốc, thả ra thì chậm lại, bẻ lái. Vùng đỏ của thang tốc độ là chỗ robot hay ngã. Ra khỏi đường chạy cũng là thua | Giây |
| Nhảy cao | Bấm đúng lúc kim lực, ba lượt | cm, lượt cao nhất |
| Nhảy qua khe | Chọn khe 10 tới 50 cm, ba lượt | cm, khe rộng nhất qua được |
| Trượt patin | Chọn một trong ba mức tốc độ, bẻ lái qua 5 cổng | Giây, trượt mỗi cổng cộng 2 |

- **Xếp hạng:** một lớp, từng trò một. Bạn cùng lớp là dữ liệu mẫu, có ghi rõ, và chỉ có ở bản dùng thử. Bấm một bạn thì thấy robot của bạn đó. Thi đấu còn khóa.
- **Kỷ lục** chỉ nằm trong máy, theo từng tài khoản. Lên máy chủ khi máy chủ chấm lại được kết quả.
