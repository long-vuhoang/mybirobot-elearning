# Quyết định: khung web

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Giai đoạn 1

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Màn Đăng nhập | Dựng sớm, dùng API giả | Màn đã duyệt hình, và người duyệt cần chỗ đổi giữa ba cấp học |
| Ba bản dựng | `dev`, `duyet`, phát hành | Bản phát hành ẩn chương chưa đủ nội dung nên hiện chưa có gì để xem. Bản duyệt hiện hết |
| Thư viện | `wouter` cho đường dẫn, React Query cho dữ liệu | Nhỏ. Cả web khoảng 106 KB nén, dưới mức 300 KB |
| Hình đang để thử, chưa phải câu trả lời | Kéo thì dải phản hồi vẫn giữ | Gợi ý bảo học sinh kéo và đọc số, nên không được biến mất khi đang kéo |
| Câu đoán trả lời sai | Vẫn đổi lựa chọn được | Bảng trong `docs/06` không loại trừ câu đoán |
| Khớp trên robot | Chưa chọn thì chưa khoanh | Màn mẫu khoanh sẵn khớp hông, đúng vào đáp án |
| Laptop màn thấp | Dưới 760 px thì thu hình lại | Ở 1366 × 650 các lựa chọn bị khuất, học sinh không biết phải cuộn |
| Lộ trình trên điện thoại | Khung nổi dính đáy màn hình | Màn mẫu đặt ở cuối trang, phải cuộn qua 25 bài mới thấy nút Học tiếp |
| Màu chữ trên vật nặng | Thêm `--on-force` trong `packages/ui/src/base.css` | Màn mẫu có dùng, `tokens.css` thiếu |

Chỗ khác ảnh mẫu, ngoài những chỗ `docs/05` đã nêu:

| Màn | Khác | Lý do |
|---|---|---|
| Mọi màn có thanh trên, Trang chủ | Thêm ngọn lửa và khung chuỗi ngày học | Chủ dự án yêu cầu sau khi duyệt lần một |
| Trang chủ | Thêm chữ "đang soạn" dưới tên bài | `docs/04` yêu cầu ở bản phát triển |
| Trang chủ, Lộ trình THPT | Bài thực hành không có "Bước 2 trên 3" | Bài thực hành không chia bước trong hợp đồng dữ liệu |
| Bài lý thuyết THPT, bước 2 | Cánh tay ngắn hơn, vai ở giữa khung | Theo màn mẫu thì tay bị cắt mất khi góc vượt khoảng 110° |
| Đăng nhập | Có khung "Bản duyệt" | Chỉ ở bản duyệt, bản phát hành không có |
| Tài khoản | Tên trường là "Trường dùng thử" | Màn mẫu để trống tên trường |

Còn lại của giai đoạn 1: chưa thử trên máy tính bảng thật, Firefox và Safari. Cảm ứng mới thử bằng giả lập trong Chrome.

## Sau lần duyệt thứ nhất

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Ngày nào được tính vào chuỗi | Có một câu trả lời đúng hoặc một bài nộp | Dễ đạt trong một tiết học. Bắt xong cả bài thì em học chậm dễ nản |
| Âm thanh | Tạo bằng Web Audio, không dùng tệp. Mặc định bật | Không phải tải thêm. Phòng máy đông thì tắt trong Tài khoản |
| Bài lý thuyết | 29 bài mới, mỗi bài 4 đến 5 bước, có bước kéo thử | Theo nhịp ở `docs/04`. Số liệu robot lấy từ cấu hình trong SDK và `mybirobot-docs` |
| Liên kết PhET | Đổi sang trang mô phỏng Cân bằng | Liên kết tìm kiếm cũ mở ra trang trống |
| Nguồn số hạng phần thưởng hai chân | Phụ lục B.1 của arXiv 2602.02481 | Bài báo chỉ liệt kê tên số hạng, không có trọng số, nên bài học cũng không nêu trọng số |
| Ngân hàng ôn chương | 15 chương, mỗi chương 16 câu | Đúng mức tối thiểu ở `docs/04`. Vị trí đáp án đúng được xáo |
| Mốc sao bài 3D | Đo bằng lời giải của SDK chạy trong mô phỏng | Bảo đảm ba sao là làm được |
| Bản phát hành | Ẩn thêm chương có loại bài chưa dựng màn | Nếu không, học sinh sẽ gặp màn trống. Danh sách ở `BUILT_KINDS` trong `apps/web/src/data/course.ts` |
| Nút "Bỏ qua để học bài sau" | Chỉ ở bản duyệt | Để người duyệt đi hết lộ trình khi phòng thực hành chưa dựng |

Năm bài chưa có nội dung vì cần công cụ chưa có:

| Bài | Cần |
|---|---|
| Giữ thăng bằng cây gậy, Tự tay giữ con lắc | Chế độ điều khiển bằng tay, và một luật sao mới, ví dụ giữ được bao nhiêu giây |
| Viết PD cho con lắc | Chế độ `pd` với con lắc thả gần đỉnh |
| Bác sĩ robot, Đồ án: thế giới lạ | Bài 2.8 và 3.8 của SDK mới ở mức ý tưởng, ghi ở `SDK-CHANGES.md` |

## Sao rơi ở Lộ trình

Chủ dự án yêu cầu ngày 2026-12-28.

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Trình tự | Sao rơi 1 giây trên trục dọc của chỗ nó sẽ nằm, pháo giấy khi chạm chỗ, đường chảy 1,1 giây, rồi bài sau mới sáng | Đúng thứ tự chủ dự án mô tả |
| Bài cuối chương | Đứng ở chương cũ xem sao rơi, nghỉ một nhịp, rồi cuộn sang bài đầu chương sau | Hai chương không có đường nối |
| Khi nào diễn | Chỉ lần đầu xong bài. Học lại thì chỉ có pháo giấy như cũ | Học lại không có ngôi sao mới |
| Cuộn trang lúc đang diễn | Khóa, mở lại khi bài sau đã sáng | Chủ dự án yêu cầu. Cuộn giữa chừng thì ngôi sao trôi khỏi màn |
| Bớt chuyển động | Hiện ngay trạng thái cuối | Cùng luật với các hiệu ứng khác |

## F2: học ngay từ Trang chủ

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Khung mô tả | Màn từ 1280 px: nằm cạnh ngăn xếp. Hẹp hơn: đè lên bài bên dưới và không chắn chuột | Không che danh sách, và rê sang bài khác vẫn được |
| Lúc hiện | Dừng chuột 0,18 giây mới hiện | Lướt chuột qua cả danh sách thì không nhấp nháy |
| Hình động | Tệp riêng ở `content/demos`, chỉ tải khi mở khung | Trang chủ không nặng thêm. Người soạn bài tự thay được |
| Định dạng | GIF, WebP, MP4, WebM, tối đa 1.500 KB | Chủ dự án yêu cầu GIF. Bài 3D quay bằng GIF nặng 3,9 MB, MP4 chỉ 0,1 MB |
| Địa chỉ hình động | Gắn phiên bản nội dung lúc phát ra trình duyệt | Đổi hình là thấy ngay |
| Bài chưa có demo | Dùng hình của bài | 71 bài chưa có vẫn hiện đủ khung |

## F6: rê chuột vào bài học

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Màu chữ | Nền tối: vàng của ngôi sao. Nền sáng: vàng sẫm | Vàng tươi trên nền sáng không đủ tương phản để đọc |
| Hào quang | Viền vàng, tỏa hai lớp nhạt dần. Ở Lộ trình thì tỏa theo hình ngôi sao | Chủ dự án yêu cầu |
| Chọn bằng bàn phím | Cũng như rê chuột | Người không dùng chuột vẫn thấy mình đang ở bài nào |

## Đợt 2026-12-29 và 2026-12-30

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Thanh trên ở điện thoại | Bỏ logo từ 480 px trở xuống. Dưới 375 px bỏ thêm nút đổi nền | Thêm mục Playground thì không đủ chỗ. Trang chủ dẫn về cùng chỗ với logo, đổi nền vẫn có trong Tài khoản |
| Chủ đề của bài nằm ở đâu | Bảng riêng trong `web/screens/home` | Chỉ Trang chủ dùng. Đưa vào nội dung thì phải sửa khuôn bài học và cả ba bộ nội dung |
| Học xong bài rồi bấm Quay lại | Về màn trước khi vào bài | Chủ dự án chọn ngày 2026-12-29. Trước đây rơi lại vào bài vừa xong, tải lại từ đầu, rồi kẹt ở hộp hỏi Thoát |
| Biết bên dưới là trang nào bằng cách nào | Đọc danh sách trang của trình duyệt (Navigation API) | Không phải tự ghi sổ. Trình duyệt cũ không có thì vẫn không rơi vào bài, chỉ có thể thừa một trang trùng |
| Biểu tượng trên thẻ trình duyệt | Chữ M theo nét Space Grotesk, thay hình robot | Chủ dự án chọn ngày 2026-12-30. Chỉ là hình vẽ, web không tải phông này. Logo trong trang và phông tên web giữ nguyên, vì chủ dự án chưa duyệt sửa `ui` |
| Tên web thay logo | Space Grotesk 700, 24 px ở thanh trên, 38 px ở màn đăng nhập. Chữ khác vẫn là Be Vietnam Pro | Chủ dự án yêu cầu và duyệt sửa `ui` ngày 2026-12-30. Chỉ tải một độ đậm, bộ chữ Latin |
| Các mốc thu gọn của thanh trên | 1100, 930 và 580 px, trước là 1040, 810 và 480 | Tên web rộng hơn hình logo cũ. Đo từ 481 tới 1400 px với chuỗi 365 ngày và tên lớp dài: không chỗ nào tràn |
