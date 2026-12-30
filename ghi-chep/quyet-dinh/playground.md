# Quyết định: Playground

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Đợt 2026-12-29 và 2026-12-30

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Policy trong Playground | Trước mắt nạp policy có sẵn. Mục tiêu là học sinh tự train trên máy chủ | Đổi hướng so với "học sinh không nộp policy" ở `docs/01`. Vẫn chưa có chỗ tải tệp policy lên |
| So sánh hai policy | Khóa, chờ hai policy khác nhau | Cùng một policy thì kết quả giống hệt nhau |
| Xếp hạng | Trong một lớp. Đợt đầu là dữ liệu mẫu | Bảng mẫu phải ghi rõ là mẫu, để học sinh không tưởng là bạn thật |
| Lớp 5 | Thấy số đo của robot và hạng | Là số đo của robot, không phải điểm học tập |
| Playground và phần học | Tách hẳn: trò chơi riêng, bộ mô phỏng riêng, không ghép khối, không viết code | Nằm ngoài phạm vi học tập. Sửa SDK bài học thì bài học dễ hỏng theo |
| Mục Playground khi chưa có phần chơi | Mở thẳng màn trang trí robot, lần nào cũng vậy | Đã có thứ để chơi ngay. P3 làm màn chọn robot thì chỉ lần đầu mới qua màn này |
| Chạy policy của Playground bằng gì | onnxruntime-web, như phòng 3D | Policy nào xuất ra ONNX cũng chạy được, kể cả policy học sinh tự train sau này. Học sinh đã mở phòng 3D thì không phải tải lại |
| Mô hình robot của Playground | Chép từ kho train, bỏ lưới và cảm biến, còn 8 tới 10 KB | Hình va chạm chỉ là khối đơn giản. Lưới chỉ để vẽ, và đã có ở `web/scene3d` |
| Lấy gì làm chuẩn cho bộ mô phỏng mới | Một lượt ghi từ mã Python gốc, so từng 20 ms | So trung bình thì lỗi nhỏ như sai thứ tự đầu vào hay lệch một nhịp vẫn lọt |
| Thi chạy dài 8 m, không phải 4 m như bản mẫu | Policy đi bộ chạy trong `game/sim` đạt tới 1,6 m/s, phòng 3D thì chặn ở 0,5 | Một ván vẫn 7 tới 10 giây như bản mẫu, mà robot chạy nhanh thật |
| Tốc độ thi chạy | Giữ nút thì tăng dần tới 2,6 m/s, vượt xa mức an toàn | Đo mười lượt mỗi mức: 1,6 hiếm khi ngã, 1,9 ngã một nửa, 2,6 luôn ngã. Có chỗ để liều thì mới là trò chơi |
| Ra ngoài đường chạy | Thua ván đó | Robot tự lệch đường. Không tính thì không cần bẻ lái |
| Bản phát hành cho trường | Playground có đủ bốn trò, không có bảng xếp hạng và hạng | Bảng mới có dữ liệu mẫu, học sinh thật dễ tưởng là bạn mình |
| Chuyển sang tab khác giữa ván | Trò dừng, quay lại thì chạy tiếp | Trình duyệt ngừng vẽ tab ẩn, mà đồng hồ vẫn chạy thì học sinh bị thua oan |
| Leo dốc, địa hình, sân bóng | Mở cả ba, dùng policy đi bộ có sẵn | Đo được: leo 10° gần như chắc, 13° phải giữ đúng tốc độ, 16° chưa lượt nào lên. Gồ ghề 2 cm vẫn vững, 4 cm ngã một nửa. Đẩy được bóng 300 g vào khung |
| Chỗ đặt bóng | Lệch 20 cm sang bên | Đặt gần giữa thì chỉ cần giữ nút chạy là bóng vào sau 4,3 giây, không cần lái |
| Đường gồ ghề và chỗ đặt bóng | Lần nào cũng như nhau | Kết quả mới so được với nhau |
| Vượt địa hình mà ngã | Vẫn tính quãng đã đi | Đường càng xa càng khó nên ai cũng sẽ ngã. Trò này đo xem đi được bao xa |
| Khi nào Playground mở | Xong mọi bài đang hiện trong lộ trình, kể cả bài ôn và kiểm định. Chương bị ẩn thì không tính | Chủ dự án yêu cầu ngày 2026-12-29: học hết trước đã. Số sao không xét, xong bài là được |
| Khóa Playground ở đâu | Chỉ ở web | Playground không có điểm hay dữ liệu gì ở máy chủ để bảo vệ |
| Nhớ đã mời vào chơi | Dùng chung cột `users.seen` với giá trị `playground` | Máy trường dùng chung. Không phải thêm cột |
| Chuyển động của màn chờ Playground | Chỉ dùng transform | Trang chính bận dựng 3D thì card đồ họa vẫn tự chạy, robot không khựng. Trước đây dùng background-position và biến CSS nên đứng hình theo |
| Hộp mời vào chơi ở Lộ trình | Chờ 3,2 giây | Trước đây 1,5 giây, che mất lúc sao rơi và bài mới sáng lên |
| Báo lỗi khi Playground không mở được | Hết bộ nhớ thì nói là hết bộ nhớ, và luôn kèm mã lỗi | Trước đây lỗi nào cũng bảo kiểm tra mạng, nên không ai biết vì sao hỏng |
| Nhả phím lúc ván bắt đầu | Nhả ngay cùng lúc màn đổi, trước đây muộn một nhịp | Trên máy chậm, phím hay nút bấm đúng lúc ván bắt đầu bị nhả mất. Kiểm thử hỏng hai lần liền mới lộ ra |
| Cần gạt hết cỡ thì nhanh bao nhiêu | Playground: tiến 1,4, lùi 0,6, ngang 0,5 m/s. Xưởng: 0,6, 0,4, 0,4 | Đo mười lượt mỗi kiểu, vừa chạy vừa rẽ hoặc đi ngang hết cỡ: không lần nào ngã. Nút giữ để chạy vẫn lên được 2,6 m/s như cũ, vì nhanh quá thì ngã là luật của trò |
| Đi ngang chậm nhất 0,3 m/s | Lệnh nhỏ hơn thì đưa lên 0,3 | Đo: dưới mức đó policy đứng tại chỗ |
| Quay nhanh hơn | Playground: đứng yên quay tới 1,2 rad/s, đang đi 0,8, trước là 0,6 ở mọi tốc độ. Xưởng 1,4, trước là 0,8 | Quay 1,0 lúc đang đi thì trò Sân bóng khó hẳn: người chơi giả từ hơn nửa số ván có bàn xuống còn vài bàn. Bẻ lái giật cục thì dễ ngã nên lệnh quay tăng dần |
| Nút X Y A B | Vẽ sẵn, bấm thì nhắn là để dành | Chủ dự án muốn dành cho đổi trạng thái và đổi policy sau này |
| Lùi quá vạch xuất phát 1,5 mét | Tính là ra ngoài đường | Giờ robot biết lùi, không chặn thì đi mãi khỏi sân |
