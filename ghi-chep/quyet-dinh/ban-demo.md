# Quyết định: bản demo và góp ý

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Đợt 2026-12-29 và 2026-12-30

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Clip báo chí trong bản demo | Cứ dùng, sửa sau | Chủ dự án tự chịu rủi ro. Danh sách nguồn vẫn phải có để thay về sau |
| Bài học của tài khoản demo | Ba bài: lý thuyết chương 1, ghép khối hoặc viết code, rồi chọn huấn luyện 2D hoặc thử robot 3D. Xong thì các bài khác được tính là xong | Chủ dự án yêu cầu ngày 2026-12-29 rút từ bốn còn ba cho buổi giới thiệu ngắn. Chỉ có ở bản dùng thử, máy chủ thật không biết các tài khoản này |
| Bấm nút demo | Xóa tiến độ, robot và phần lắp dở của đúng học sinh demo đó | Buổi sau luôn bắt đầu như nhau. Học sinh mẫu khác không bị đụng tới |
| Nút Qua bài | Bài được tính là xong mà không có sao | Đi giới thiệu chỉ cần đi tiếp. Máy chủ thật không có tài khoản demo nên không ai qua bài kiểu này được |
| Đặt bản demo ở đâu | Cloudflare Pages, tải thư mục lên bằng tay | Chủ dự án duyệt ngày 2026-12-30. Trang tĩnh, miễn phí. Kho chưa ở trên GitHub nên chưa tự triển khai được |
| Tệp `_headers` | Vite tự sinh từ ba chuỗi CSP có sẵn, chỉ ở bản duyệt | Một chỗ khai báo thì không lệch. Đã đi trọn demo trên bản giả lập của Cloudflare, không lỗi nào |
| Gửi góp ý bằng gì | Mã trên Cloudflare, chỉ gửi được tới đúng một địa chỉ đã khóa trong cấu hình | Miễn phí, không qua bên thứ ba, địa chỉ email không lộ ra trang |
| Góp ý ở bản có máy chủ thật | Chưa có, nút không hiện | Máy chủ thật chưa có đường nhận thư. Làm cùng gói triển khai |
| Tải lại `/playground` thì iPhone hỏi tải tệp về | Bản demo có sẵn một tệp HTML cho từng địa chỉ | Đăng kiểu kéo thả thì Cloudflare không biết đây là web một trang, trả về trang rỗng không ghi kiểu. Đã tái hiện trên bản giả lập. Có tệp thật thì đăng ở đâu cũng mở được |
| Gửi góp ý khi chưa có tên miền | Cloudflare chuyển cho một đoạn mã nhỏ trong tài khoản Google của chủ dự án, đoạn đó gửi thư. Không lưu góp ý ở đâu | Cloudflare chỉ cho gửi thư từ một tên miền trong tài khoản. Chủ dự án chưa có tên miền và chọn chỉ gửi thư, ngày 2026-12-30. Đoạn mã Google chỉ gửi được tới đúng một địa chỉ |
| Máy chủ thật cho đợt dùng thử | Chưa đăng, dùng bản demo | Máy chủ cần PostgreSQL và Docker để chấm bài, Cloudflare Workers không chạy được. Vài người dùng thử thì bản demo là đủ, mỗi người có dữ liệu riêng trong trình duyệt |
