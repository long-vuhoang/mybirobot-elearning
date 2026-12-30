# UI: đăng nhập và làm quen

Mục lục và cách đọc số đo: [docs/05](../05-ui-ux.md).

## Đăng nhập

Hình robot bên trái, biểu mẫu bên phải: Mã trường, Tên đăng nhập, Mật khẩu. Dòng cuối: "Quên mật khẩu? Nhờ thầy cô chủ nhiệm đặt lại."

Chỉ ở bản dùng thử, bên dưới có thêm hai khung:

- **Demo trọn vẹn, đi giới thiệu:** ba nút Tiểu học, THCS, THPT. Mỗi lần bấm là một học sinh mới tinh: phần chào, hướng dẫn, ba bài ngắn, rồi mọi bài và Playground cùng mở. Ba bài gồm một bài lý thuyết, một bài ghép khối hoặc viết code, và một bài chọn trong hai: huấn luyện 2D hoặc thực hành 3D. Lúc đó thẻ bài đang học ở Trang chủ có thêm nút "Hoặc học: …". Danh sách ở `web/data/tours.ts`.
- **Học sinh mẫu:** ba lớp, vào thẳng chỗ đang học dở.

## Đặt mật khẩu lần đầu

Cùng khung với màn Đăng nhập: "Đặt mật khẩu của riêng em", Mật khẩu mới, Nhập lại mật khẩu mới, nút Lưu và vào học, nút phụ "Không phải Hà My? Đăng xuất". Chưa đặt xong thì mọi địa chỉ đều ra màn này. Vừa đăng nhập thì không hỏi lại mật khẩu nhà trường phát, tải lại trang mới hỏi.

## Chào học sinh mới

Chủ dự án duyệt bản mẫu ngày 2026-12-29. Hiện một lần, ngay sau khi đặt mật khẩu lần đầu. Xem lại từ Tài khoản, ở địa chỉ `/chao`.

- Mười ba slide: chào bằng tên, robot nhảy múa và đá bóng, robot chạy và đấm bốc, MyBipedal, MyBimanual, câu hỏi "Em có thích không?", mỗi chương một slide, tự tay lắp robot, Playground.
- Mỗi slide một tới ba phim ngắn tự lặp, một tiêu đề, nhiều nhất một câu. Slide chương mang màu của chương, phim quay từ chính bài học bằng `apps/web/tests/welcome-films.ts`.
- Phim của người khác thì ghi nguồn ngay dưới slide. Danh sách nguồn và tình trạng xin phép ở `apps/web/src/welcome/films/sources.json`.
- Nút Bỏ qua luôn ở góc phải trên. Bớt chuyển động thì phim đứng yên, bấm mới chạy.
- Slide Playground chạy ba phim quay từ chính trò Thi chạy, Sân bóng, Trượt patin. Đổi giao diện trò chơi thì quay lại bằng `apps/web/tests/playground-films.ts`.

## Hướng dẫn học sinh mới

Hiện một lần trên Trang chủ, ngay sau phần chào. Xem lại lời chào từ Tài khoản thì cũng đi qua phần này, ở địa chỉ `/huong-dan`.

- Bàn tay trắng, cùng hình với phần lắp robot, chạy tới bảy chỗ: nút học, các chương, Lộ trình, Xếp hạng, Playground, chuỗi ngày, Tài khoản. Chỗ được chỉ sáng lên, phần còn lại tối đi và không bấm được.
- Mỗi chỗ một tiêu đề, một câu, hai nút Đã hiểu và Bỏ qua. Phím Esc là Bỏ qua.
- Muốn chỉ vào chỗ khác thì đặt `data-tour` lên phần tử đó và thêm một dòng trong `web/tour/text.ts`.
- Cuối cùng chỉ có nút Vào học. Không mời trang trí robot ở đây: vừa chơi xong mà vào bài lý thuyết thì học sinh dễ hụt hẫng.
