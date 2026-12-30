# Ticket: lướt chương, joystick, lắp ráp robot

Mục lục: [docs/12](../12-nhat-ky-ticket.md).

Chủ dự án yêu cầu ngày 2026-12-29. Ảnh mẫu và phạm vi module của L1 tới L6 được duyệt cùng ngày, làm chung ở nhánh `viec/lap-robot`.

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| H1 | Trang chủ: mũi tên, hàng chấm, phím mũi tên và vuốt ngang để lướt thẻ của từng chương. Nút Xem các bài mở đúng chương đó ở danh sách bên dưới | `web/screens/home` | Xong, đã duyệt |
| P7 | Playground: phím mũi tên và WASD, nút trên màn có ghi phím và sáng theo phím. Máy cảm ứng thì hiện cần gạt ảo và nút Chạy. Đẩy nhẹ rẽ ít, đẩy mạnh rẽ nhiều | `game/play` | Xong, đã duyệt |
| N6 | Slide Playground trong phần chào: phim quay từ chính trò Thi chạy, Sân bóng, Trượt patin, bỏ nhãn "Sắp mở". Quay lại phim: `node apps/web/tests/playground-films.ts` | `web/welcome` | Xong, đã duyệt |
| N7 | Phần chào: thêm slide Tự tay lắp robot trước slide Playground, ba phim quay từ chính màn lắp ráp. Quay lại phim: `node apps/web/tests/build-films.ts` | `web/welcome` | Xong, đã duyệt |
| L1 | Lắp robot: ảnh thiết kế các màn lắp vỏ, lắp mạch, bật thử. Ảnh ở `test-results/lap-robot/anh`, chỉ có trên máy này | Không sửa mã | Xong, đã duyệt |
| L2 | Luật của phần lắp ráp: thứ tự, chỗ hút vào, mạch thiếu gì thì ra kết quả nào. Hàm thuần, có kiểm thử | `game/build` mới, `rules` | Xong, đã duyệt |
| L3 | Bước 1, lắp vỏ: kéo khối 3D, thẻ thông tin, bản vẽ | `game/build`, `web/scene3d` | Xong, đã duyệt |
| L4 | Bước 2, lắp mạch và bỏ mạch vào robot | `game/build` | Xong, đã duyệt |
| L5 | Bước 3, pin và bật thử: đứng vững, ngã, nổ, tay cầm. Ngã và bước đi dùng mô phỏng thật | `game/build`, `game/sim`, `web/celebrate` | Xong, đã duyệt |
| L6 | Nhớ ở tài khoản là đã lắp xong, khóa phần trang trí và Playground cho tới lúc đó | `contracts`, `api`, `web/data`, `game/play`, `rules` | Xong, đã duyệt |
| L7 | Góp ý ngày 2026-12-29 sau khi thử: tải trước một lần, khay hình 3D, tự tìm chỗ và được lắp sai, bản vẽ phóng to, khay mạch trong khung, pin vào từ sau lưng, nút Bước trước, bảng lỗi giữa màn, sàn hết nhấp nháy, cảnh giá đỡ, phím WASD. Mục 1.5 chủ dự án cho bỏ vì gõ nhầm | `game/build` | Xong, đã duyệt |
| L8 | Đổi pin: pin cũ ra khỏi màn, pin mới là cục khác hẳn. Tách tay cầm và bàn phím thành hai phần | `game/build` | Xong, đã duyệt |
| L9 | Giá đỡ: chân đế sắt vuông dài hơn, bốn bánh xe lăn thật. Thả khối quanh hông thì vào đúng chỗ của nó | `game/build` | Xong, đã duyệt |
| L10 | Khối đang kéo không chui qua sàn, không ra khỏi tầm nhìn | `game/build` | Xong, đã duyệt |
| L11 | Lắp cả năm động cơ của chân trái vào đúng khớp, lưới thật của RS02, RS00, RS05. Vỏ trong mờ khi cần thấy động cơ | `game/build` | Xong, đã duyệt |
| L12 | Giá đỡ có hai thanh chống xiên. Nổ xong thì lửa cháy, khói bốc cho tới khi robot được nhấc lên | `game/build` | Xong, đã duyệt |
| L13 | Màn chuyển từ lắp ráp sang trang trí: robot bước đi trên thanh tải | `game/play` | Xong, đã duyệt |
