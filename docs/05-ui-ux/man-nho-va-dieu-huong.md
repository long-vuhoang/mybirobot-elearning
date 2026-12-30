# UI: màn hình nhỏ, lùi và tiến

Mục lục và cách đọc số đo: [docs/05](../05-ui-ux.md).

## Màn hình nhỏ

| Bề rộng | Thay đổi |
|---|---|
| Trên 1000 px | Như ảnh |
| 721 đến 1000 px | Phòng thực hành và kiểm định xếp dọc, trang cuộn. Các màn khác giữ nguyên |
| Từ 1100 px trở xuống | Thanh trên ẩn tên lớp và chữ Tài khoản, giữ biểu tượng |
| Từ 720 px trở xuống | Lộ trình xếp dọc |
| Từ 930 px trở xuống | Bốn mục bên trái thanh trên chỉ còn biểu tượng |
| Từ 580 px trở xuống | Thanh trên bỏ tên web. Dưới 375 px bỏ thêm nút sáng/tối |

Không màn nào được tràn ngang ở bề rộng 390 px.

**Điện thoại, bài lý thuyết và ôn chương.** Không nút nào được đè lên lựa chọn. Hai nút ở đáy đứng cạnh nhau. Chật thì hình co lại trước, tới 84 px, rồi mới dồn khoảng cách, cuối cùng mới cho phần trên cuộn. Nằm ngang thì câu hỏi và lựa chọn bên trái, hình bên phải. Đo ngày 2026-12-30 trên cỡ iPhone 15 cầm dọc: 1 trên 150 câu còn phải cuộn, trước đó là 114. Nằm ngang còn 61.

**Điện thoại, phòng thực hành.** Vuốt dọc ở đâu cũng là cuộn trang, kể cả trên khung robot, khung khối và cột khối. Kéo ngang khối ra khỏi cột thì được khối. Khung khối và khung code cao theo nội dung nên bên trong không có gì để cuộn. Thanh trên cùng dính lại, nên nút thoát, qua bài, gợi ý, tràn màn lúc nào cũng bấm được. Khung robot dính ngay dưới thanh đó, có tay nắm dưới đáy như kéo rèm: kéo xuống thì khung lập trình thu lại còn dòng đề bài và khung robot mở rộng, kéo lên thì trở lại. Nằm ngang từ 641 px thì khung lập trình bên trái, khung robot bên phải.

**Điện thoại, chấm xong thì đi tiếp được ngay.** Phòng 2D và 3D chạy xong, đạt hay chưa đạt, trang tự cuộn tới dải kết quả. Các màn Kết quả, Điểm chương, Xong bài, Chuỗi ngày, Lên hạng ghim vào màn hình, nút luôn ở đáy, phần bên trên tự cuộn nếu dài.

**Điện thoại, trang trí robot.** Thẻ, món đồ, nút Lưu và Vào chơi nhỏ lại để phần chọn đồ chiếm hơn nửa bảng. Màn thấp thì robot bên trái, bảng đồ bên phải.

**Xoay góc nhìn ở phòng 3D,** mọi cỡ màn. Khung robot không nhận thao tác kéo. Góc phải có khối vuông với ba trục x đỏ, y xanh lá, z xanh dương, quay theo camera. Kéo khối thì camera xoay, bấm đúp thì về góc đầu, bàn phím dùng phím mũi tên. Dưới khối là nút + và −. Playground và xưởng lắp ráp không có khối này.

## Lùi và tiến

Nút Quay lại và Tiến của trình duyệt phải dùng được ở mọi màn. Kiểm thử ở `apps/web/tests/back.test.ts`, mã ở `web/shell/travel.tsx`.

- **Đóng một màn thì màn đó không nằm lại trong lịch sử.** Nút X, mũi tên lùi và Về Lộ trình dùng `UpLink` hoặc `leaveTo`, không dùng `navigate` hay `Link` thường. Bên dưới đã là nơi cần về thì lùi về đó, không thêm trang trùng.
- **Học xong hoặc thoát bài** thì về Lộ trình. Quay lại từ đó là về màn trước khi vào bài, không mở lại bài. Làm lại bao nhiêu lần, lịch sử cũng chỉ có một trang cho bài đó.
- **Đang học** mà bấm Quay lại thì hỏi, bấm bao nhiêu lần cũng chỉ một hộp hỏi và bài còn nguyên.
- **Đổi thẻ trong cùng một màn,** như thẻ xếp hạng của từng trò, hay bấm lại đúng mục đang mở trên thanh trên thì không thêm trang.
- **Bấm dồn dập** thì mỗi lúc nhiều nhất một màn chờ. Lùi, tiến về màn đã mở thì không tải lại mã hay nội dung. Rời bài hoặc trò chơi thì mọi Worker phải tắt, trừ robot mô phỏng của phòng 3D: nó được giữ năm phút để vào lại khỏi tải.
- **Màn trang trí:** rời đi bằng nút Quay lại cũng tự lưu như bấm X.
