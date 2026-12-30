# Quyết định: phòng thực hành 2D

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Giai đoạn 2: con lắc 2D

| Việc | Đã chọn | Vì sao |
|---|---|---|
| CSP của Worker chạy code học sinh | Tệp Worker có tên `student-*` được dựng vào `/student/`. Máy chủ gắn CSP chặn mạng cho cả thư mục đó | Gắn theo thư mục thì không phụ thuộc mã băm trong tên tệp. Lúc phát triển (`npm run dev`) không có CSP, giống trang chính |
| Kết quả huấn luyện | Đổi phần thưởng thì sao cũ mất hiệu lực, phải huấn luyện lại mới nộp được. Đường cong cũ vẫn còn để so | Nếu không, học sinh nộp một phần thưởng khác với cái đang thấy |
| Bản nháp | Giữ trong `sessionStorage` theo tài khoản và bài | Bấm Làm lại hay tải lại trang không mất code. Đóng trình duyệt là hết, vì trường dùng máy chung |
| Màn Kết quả | Số liệu đi theo lịch sử trình duyệt, ở `/hoc/:id/ket-qua` | Hợp đồng `Submission` chỉ có số sao và một câu, không có từng điều kiện. Mở thẳng đường dẫn khi chưa nộp thì vào bài |
| Hàm chấm từng điều kiện sao | `apps/web/src/lab2d/stars.ts` | `docs/04` yêu cầu web và máy chấm dùng chung. Tới giai đoạn 4 phải chuyển sang gói chung, cùng với việc thay `Math.sin`, `Math.cos` |
| Tiếng ting ting | Kêu khi huấn luyện xong mà có ít nhất một sao | `docs/05`: đúng thì có tiếng. Không có sao thì không kêu |
| Bài nhiều seed chưa đủ ba sao | Thêm câu "Sao tính theo lần kém nhất trong ba lần huấn luyện" | Mười vòng tròn là của seed đầu, có thể đẹp hơn số sao |

Chỗ khác ảnh mẫu:

| Màn | Khác | Lý do |
|---|---|---|
| Thực hành 2D, Kết quả | "Mô-men trung bình", "không quá 0,9 N·m" thay cho "Lực trung bình", "dưới 0,9 N·m" | `docs/06` ghi như vậy, và N·m là đơn vị của mô-men |
| Thực hành 2D | Lúc mới mở chưa có kết quả | `docs/05` đã nêu |
| Laptop màn thấp | Thu nhỏ ô code, thanh trượt và đồ thị | Để thấy đường cong học mà không phải cuộn |

## Phòng 2D bằng mạng nơ-ron

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Tốc độ học của DQN | Giảm dần về 0, khác `dqn.py` và khác bản thiết kế | Không giảm thì mô-men trung bình lúc cuối là chuyện may rủi, kéo theo sao thứ ba |
| Phần thưởng của xe đẩy | Nhân 0,02 sau khi chuẩn hóa | Thử 8 seed: từ 392 tới 500 bước thành gần 500 ở mọi seed |
| Sao 1, sao 2 của xe đẩy | Trung bình của cả ba seed | Thiết kế chỉ ghi "trung bình". Sao 3 mới xét seed kém nhất |
| Hàm của xe đẩy | Gọi sau mỗi bước, với trạng thái mới | Giống Gymnasium: phần thưởng tính sau khi xe đã di chuyển |
| Ván đủ 500 bước | Vẫn cộng giá trị ước lượng của phần sau | Hết giờ không phải là đổ. Coi như đổ thì mạng học sai |
| Vùng "Đích" | Một dòng chữ xanh trên hình, không vẽ vào hình | Hình phải giống hệt Gymnasium |
| Ba núm chỉnh | Thanh trượt đi qua các mức cho sẵn, dùng thanh trượt của `ui` | Không phải thêm thành phần mới |
| Đường sai số | Không ghi số trên trục | Độ lớn tùy hàm phần thưởng, so hai hàm bằng con số này là sai |
| Trạng thái mở bài xe đẩy | 4 nơ-ron, 50 ván | Gậy đổ sau khoảng 10 bước ở cả ba seed, có chỗ để cải thiện |
| Câu ôn `q11` chương 3 THPT | Đổi từ đếm số ô bảng Q sang hỏi đầu ra của mạng | Con lắc trong bài không còn dùng bảng |
