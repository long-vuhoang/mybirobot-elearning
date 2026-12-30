# Quyết định: XP và xếp hạng

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## T3: tính XP

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Một nửa của số lẻ | Làm tròn lên: 5 còn 3, 15 còn 8 | XP nhảy từng 1 ở T4 nên phải là số nguyên. Làm tròn lên thì có lợi cho học sinh |
| Câu đoán trả lời sai | Được một nửa, tức 3 XP | Câu đoán sai vẫn đi tiếp, và bảng ở `docs/06` ghi "đã trả lời sai thì một nửa" |
| Ôn chương | Chưa có XP | Bảng ở `docs/06` không nói tới |
| Ranh giới giữa hai lần làm | Trả lời đúng, hoặc đã sang câu khác | Chỉ cần nhật ký trả lời là tính được. Thoát ra vào lại không xóa được lần sai |
| Chỗ lưu | Sổ `xp_awards`, mỗi lần cộng một dòng có giờ | Xếp hạng theo tuần cần biết kiếm lúc nào. Đổi công thức thì XP cũ còn nguyên. Khóa chính chặn cộng trùng |
| Số hiện trên web | Lấy từ câu trả lời của máy chủ, trình duyệt không tự tính | Chỉ một nơi tính. Riêng XP từ sao tạm là số tạm |
| Học sinh mẫu | Bắt đầu từ 0 XP | Các bài đã xong của học sinh mẫu không có nhật ký trả lời |

## T4: XP nhảy số trong bài

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Số nào | XP của các câu vừa làm, bắt đầu từ 0 | Học sinh thấy ngay câu vừa rồi được bao nhiêu |
| Lúc chưa có XP | Không hiện gì | Màn học không có gì thừa. Học lại mà không hơn lần trước thì cũng không hiện số 0 |
| Chỗ đặt | Góc phải khung bài, bên trái bóng đèn gợi ý | Ở mọi cỡ màn đã thử đều không đè lên câu hỏi |
| Nhịp | Chờ hai nốt chuông xong rồi tăng 1 mỗi 0,07 giây, câu 15 XP mất khoảng 1 giây | Đếm ngay thì tiếng domino lẫn vào chuông |
| Tiếng domino | Bốn độ cao xoay vòng, nhỏ hơn tiếng chuông | Mọi quân kêu y hệt thì nghe như máy đếm |
| Bớt chuyển động | Hiện ngay số cuối, một tiếng domino | Cùng luật với các hiệu ứng khác |
| Phòng thực hành | Chưa có số nhảy | XP ở đó chỉ có khi nộp bài, lúc đã sang màn Kết quả. Để T5 |

## T5: màn kết thúc bài

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chỗ đặt | Đường dẫn riêng `/hoc/<mã bài>/xong`, trước khi về Lộ trình | Tải lại trang vẫn còn, và T6, T8 nối tiếp được vào đó |
| Bài thực hành | Màn Kết quả trước, rồi tới màn kết thúc | Học sinh xem sao và chỗ chưa đạt trước, còn muốn làm lại thì làm ngay |
| Làm lại từ màn Kết quả | XP của các lần nộp liền nhau được cộng dồn vào màn kết thúc | Được 2 sao rồi làm lại thành 3 sao thì thấy đủ 60 XP |
| Số XP hiện ra | XP thật được cộng từ lúc mở bài | Khác với ô ở góc màn học, ô đó đếm cả khi ôn lại |
| Hình | Hình của bài | Dự án chưa có nhân vật riêng như ảnh mẫu của Brilliant |
| Số lớn | Đếm nhanh hơn, dài nhất khoảng 2 giây, tiếng domino thưa bớt | 60 XP mà đếm chậm thì phải chờ hơn 4 giây |

## T6: màn chuỗi ngày

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Lúc hiện | Sau màn XP của bài đầu tiên trong ngày làm chuỗi dài thêm | Mỗi ngày một lần thì mới đáng chờ. Ôn lại bài cũ cũng tính |
| Nhớ đã xem | Trên máy, theo tên đăng nhập | Đổi máy thì cùng lắm thấy lại một lần. Không cần thêm dữ liệu ở máy chủ |
| Các ngày trong tuần | Bảy ngày gần nhất, hôm nay ở cuối | Giống khung chuỗi ngày ở Trang chủ |
| Chuyển động | Hiện số cũ 0,75 giây, rồi tăng 1, lửa bùng sáng kèm tiếng chuông | Thấy số cũ rồi mới thấy nó tăng |
| Câu chữ | "Mai gặp lại nhé", không nói gì về mất chuỗi | `docs/06` cấm nhắc kiểu dọa |

## T7: bảng xếp hạng

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chưa có XP tuần này | Không có hạng, hiện dấu gạch | Sáng thứ Hai cả lớp đều 0 XP, để vậy thì ai cũng hạng nhất |
| Bằng XP | Cùng hạng, hạng sau nhảy cách, xếp theo tên | Cách xếp hạng quen thuộc ở trường |
| Dữ liệu về bạn khác | Chỉ tên gọi và số XP, không có mã | Trình duyệt không cần biết thêm |
| Dòng của mình | Dính ở mép màn khi cuộn | Lớp đông vẫn thấy ngay mình ở đâu |
| Tải lại | Mỗi lần mở màn hoặc quay lại trang | Bạn cùng lớp học thêm lúc nào không biết |
| Bạn cùng lớp ở bản dùng thử | 15 tên giả, XP cố định theo lớp và theo tuần | Mở lại không nhảy lung tung, vẫn thử được việc sang tuần |
| Thanh trên | Từ 640 px trở xuống chỉ còn biểu tượng, từ 900 px thì ẩn tên lớp | Thêm một mục thì chữ không vừa |

## T8: hiệu ứng lên hạng

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Hạng cũ | Bảng hiện tại trừ đi XP của bài vừa xong | Không phải tải bảng lúc mở bài, và bạn khác học thêm cùng lúc cũng không làm sai |
| Bằng XP | Trước bài thì đứng sau bạn đó, sau bài thì đứng trước | Thấy được mình vượt lên |
| Chưa tải kịp bảng | Bỏ qua màn này | Mạng chậm thì không bắt học sinh chờ một hiệu ứng |
| Vượt nhiều bạn | Mỗi bạn trượt nhanh hơn, cả đoạn không quá khoảng 3,5 giây | Vượt 14 bạn mà trượt chậm thì phải chờ hơn 6 giây |
| Chỗ đặt mã | Module mới `web/rank`, chỉ vẽ | Màn học và màn Xếp hạng không được import lẫn nhau |
| Xuống hạng | Không bao giờ báo | Màn này để vui, không để gây áp lực |
| Ăn mừng | Chỉ bắt đầu khi dòng của mình đã tới hạng mới | Chủ dự án yêu cầu pháo giấy, hào quang vàng rồi vụt tắt, và câu "rất cừ, tiếp tục cố gắng nhé". Đang trượt mà đã nổ thì không nhìn được mình vượt ai |
