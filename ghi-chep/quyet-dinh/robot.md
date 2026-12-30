# Quyết định: lắp và trang trí robot

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Đợt 2026-12-29 và 2026-12-30

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Trang trí robot | Bạn cùng lớp thấy hết, kể cả nét vẽ | Giáo viên thấy robot khi xem bài nộp và nhắc nhở. Để sau, làm cùng phần giáo viên |
| Cách vẽ lên robot | Chiếu từng tam giác theo sáu hướng, mỗi hướng một ô trong ảnh | Lưới robot không có tọa độ ảnh. Cách này không phải dựng lại mô hình, và dùng được khi đổi robot |
| Lưu bộ trang trí | Lưu màu, món đồ, chỗ dán và đường cọ, không lưu ảnh | Vài KB mỗi robot. Màn nào có robot cũng vẽ lại được, kể cả Playground |
| Chuyển qua lại hai robot | Dựng cả hai một lần rồi giữ trong bộ nhớ, robot kia dựng sẵn lúc máy rảnh, kèm luôn đồ trang trí | Chủ dự án thấy khựng khi chuyển. Trước mất tới 363 ms và tải lại 2 tệp, giờ khoảng 50 ms và không tải gì |
| Chạm vào khung 3D lúc robot đang diễn | Động tác luôn chạy hết. Vẫn xoay, tô, dán, thay đồ được, riêng cọ vẽ chờ diễn xong | Chủ dự án thấy bấm vào là robot dừng ngang. Cọ vẽ trên robot đang đi thì nét bị lệch |
| Mô hình robot cho phần trang trí | Đóng gói sẵn từ SDK thành hai tệp nhị phân, 0,5 MB và 1 MB | Không phải tải bộ mô phỏng chỉ để ngắm robot. Có kiểm thử báo khi SDK đổi mô hình |
| `web/lab3d` có dùng chung phần vẽ mới không | Không, giữ nguyên | Phòng thực hành vẽ theo bộ mô phỏng, phần trang trí vẽ theo động tác mẫu. Tách ra thì phòng thực hành không bị ảnh hưởng |
| Biểu tượng trong màn Robot của em | Hình vẽ riêng thay cho emoji ở bản mẫu | Emoji mỗi máy một kiểu |
| Đường vào phần trang trí robot | Chỉ ở Playground, hiện khi vào lần đầu. Phần học và cuối phần hướng dẫn không mời trang trí | Chủ dự án chọn ngày 2026-12-29: vừa trang trí robot xong mà vào bài lý thuyết thì học sinh dễ hụt hẫng |
| Thoát khi chưa lưu | Tự lưu rồi thoát. Mất mạng thì ở lại và báo, bấm lần nữa mới bỏ | Không để học sinh mất công trang trí |
| Phải lắp robot trước khi trang trí và chơi | Mọi học sinh lắp một lần, kể cả em đã trang trí rồi. Đồ trang trí giữ nguyên | Chủ dự án duyệt ngày 2026-12-29. Có lắp thì mới hiểu robot gồm những gì |
| Nhớ đã lắp xong ở đâu | Ở tài khoản, dùng chung cột `users.seen` với giá trị `build`. Phần lắp dở nằm trong máy | Máy trường dùng chung. Không phải thêm cột hay API mới |
| Học sinh lắp mấy khối | Năm khối của chân trái, chân phải tự lắp theo | Chủ dự án duyệt ngày 2026-12-29. Mười lần kéo giống nhau thì lớp 5 dễ nản |
| Chữ trên chỗ trống của mạch | Ghi việc cần làm, như "Đo độ nghiêng" | Ghi luôn tên khối thì chỉ là ghép chữ với chữ |
| Thiếu nhiều thứ cùng lúc | Lời giải thích nói nguyên nhân chính, rồi kể đủ khối còn thiếu | Học sinh sửa một lần là xong, không phải thử từng khối |
| Thiếu công tắc mà pin 72 V | Không nổ, chỉ báo điện không vào được | Điện chưa qua công tắc thì chưa tới khối nào |
| Vật liệu vỏ và loại pin | Vỏ: nhựa ABS in 3D. Pin: lithium-ion 36 V, 5 Ah | Chủ dự án cho biết ngày 2026-12-29. Pin 12 V và 72 V chỉ để thử cho biết nên không ghi dung lượng |
| Cân nặng, điện áp động cơ | Lấy từ bài của OpenELab, ghi nguồn trong `parts.ts` | Chưa đối chiếu với tài liệu của hãng |
| Bản vẽ | Chiếu từ chính lưới 3D, vẽ một lần thành ảnh lúc tải | Lúc nào cũng khớp với robot, đổi mô hình không phải vẽ lại |
| Gợi ý chỗ lắp vỏ | Bỏ viền xanh. Lắp sai thoải mái, bấm Kiểm tra mới báo | Chủ dự án yêu cầu ngày 2026-12-29: phải để học sinh tự tìm |
| Khối hút vào chỗ sai cũng kêu như chỗ đúng | Có | Kêu khác nhau thì học sinh dò bằng tai, không cần nghĩ |
| Độ cao treo trên giá | Bàn chân cách sàn 6 cm | Đo: rơi từ 2 tới 8 cm policy đều đứng vững. 6 cm thì mắt thấy rõ là đang treo |
| Thả robot mất điện | Gối gập sẵn 0,08 rad | Chân thẳng tuyệt đối thì robot chống như cây gậy rồi lộn ngược, trông không thật |
| Sàn nhấp nháy khi robot đi | Gộp gạch, bóng và phần mờ xa vào một tấm, tấm trôi liên tục còn hoa văn trôi ngược lại | Trước đây hai lớp chồng nhau giành chỗ. Đo lại: hai khung hình liền nhau lệch 0 trên 255 |
| Tắt điện khi robot đã đi xa | Dời cả sàn lẫn robot về gốc đúng chẵn ô gạch rồi mới nhấc lên giá | Sàn lặp lại từng ô nên mắt không thấy, giá không phải chạy đi tìm robot |
| Hai chỗ gắn ở hông sát nhau | Thả quanh hông trái thì ưu tiên chỗ đúng của khối đó | Đo: trên màn hai chỗ chồng vùng hút lên nhau, thả đúng vùng vẫn hay vào nhầm. Đó không phải là điều học sinh cần học |
| Lưới và chỗ gắn động cơ | Lấy từ kho `mybipedal_rl_lab`, giảm còn 2.600 tam giác mỗi loại, tệp 70 KB. Đóng gói bằng `game/build/tools/motors.py` | Là lưới CAD thật của đúng robot 10 khớp, nên lắp vào là nằm trọn trong vỏ |
| Học sinh lắp động cơ thế nào | Là mảnh rời như khối vỏ, không bắt lắp trước hay sau | Chủ dự án yêu cầu ngày 2026-12-29. Bắt thứ tự thì phải gỡ cả chân ra mới sửa được một động cơ |
| Thẻ khối vỏ không ghi tên động cơ | Chỉ ghi khớp đó cần loại khỏe nhất, khỏe vừa hay nhỏ nhẹ | Ghi tên thì chỉ còn là ghép chữ với chữ. Đây là chỗ học sinh nối lực xoay với việc của khớp |
| Cẳng chân mang mấy động cơ | Hai: gối và cổ chân | Theo xml của `mybipedal_rl_lab`. Trước đây đang chờ hỏi chủ dự án |
| Lúc đang tải phần lắp robot | Không vẽ khung 3D, và ẩn hẳn 188 đốm lửa khói khi chưa cháy | Đo trên máy không có card đồ họa: trước quá 50 giây chưa tải xong, sau còn 2,5 giây và 17 ms mỗi khung |
| Bàn tay làm mẫu kéo thả hiện lúc nào | Mỗi lần mở bàn lắp vỏ hay lắp mạch mà chưa lắp khối nào. Lặp mãi, bấm vào màn hình mới dừng, rê chuột thì không | Chủ dự án yêu cầu ngày 2026-12-29. Đã lắp dở thì học sinh biết kéo rồi |
| Bàn tay thả khối vỏ ở đâu | Dưới thân robot, không trỏ vào khớp nào. Bàn mạch thì thả công tắc đúng chỗ của nó | Bàn vỏ phải để học sinh tự tìm chỗ. Bàn mạch có chữ ghi sẵn việc của từng chỗ, một khối làm mẫu không lộ gì thêm |
| Rời màn trang trí bằng nút Quay lại | Tự lưu ngầm. Mất mạng đúng lúc đó thì không báo được | Bấm X đã tự lưu từ trước. Không lưu thì mất công học sinh |
| Mã động cơ trên bản vẽ | Ghi cho chân trái ở cả ba cấp, chân phải thì không | Chủ dự án yêu cầu ngày 2026-12-30, thay cho cách cũ là để học sinh tự so. Chân phải tự lắp theo nên không cần |
| Bấm mũi tên đổi robot giữa lúc đang quay | Đưa ngay về đúng chỗ rồi quay tiếp | Bấm dồn không bị kẹt giữa chừng, và chỗ tô luôn trúng |
| Đổi robot ở màn trang trí | Trượt ngang, bỏ hiệu ứng quay | Chủ dự án yêu cầu ngày 2026-12-30 |
| Lắp vỏ xong | Kiểm tra đạt là khóa, không tháo ra được nữa, kể cả khi quay lại từ bước lắp mạch | Chủ dự án yêu cầu ngày 2026-12-30: lỡ tay tháo lúc chân phải đang tự lắp thì hiệu ứng dừng giữa chừng. Muốn lắp lại thì có nút Tháo ra lắp lại từ đầu |
