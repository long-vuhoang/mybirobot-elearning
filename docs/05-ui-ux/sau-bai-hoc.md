# UI: sau khi học xong

Mục lục và cách đọc số đo: [docs/05](../05-ui-ux.md).

## Kết quả

Hình, ba sao, tiêu đề, danh sách điều kiện đạt và chưa đạt kèm số đo, một câu nối với robot thật. Hai nút: làm lại, và Tiếp tục để sang màn kết thúc.
- Dưới hàng sao có một dòng: "Đang chấm lại", rồi "Đã chấm xong". Học sinh không phải chờ, bấm Tiếp tục lúc nào cũng được, sao và XP ở Lộ trình tự cập nhật.
- Máy chủ chấm khác với trên máy học sinh thì sao đổi theo, tiêu đề thành "Máy chủ chấm được 1 sao", danh sách số đo thay bằng câu nói vì sao.
- Máy chủ chấm 0 sao và bài chưa từng xong thì nút chính là Làm lại, nút phụ là Về Lộ trình. Đang ở màn kết thúc thì quay về màn này.

## Màn kết thúc

Mọi loại bài đều qua màn này rồi mới về Lộ trình. Từ trên xuống: hình của bài lơ lửng trên một cái bệ, "Xong bài rồi!", tên bài, XP, câu cổ vũ, một nút Tiếp tục.
- XP chạy từ 0 lên từng 1 kèm tiếng domino, dài nhất khoảng 2 giây. Chạy xong mới hiện một câu cổ vũ lấy ngẫu nhiên.
- Không được cộng XP thì thay bằng dòng "Em đã có XP cho bài này rồi."
- Ôn lại bài cũ thì tiêu đề là "Ôn lại xong rồi!".
- Chưa đủ điểm qua bài thì dùng cùng khung: "Còn 2 câu cần làm lại", nút Làm lại và nút Về Lộ trình.

## Màn chuỗi ngày

Hiện sau màn kết thúc của bài đầu tiên trong ngày làm chuỗi dài thêm, mỗi học sinh một lần mỗi ngày. Cùng khung với màn kết thúc: ngọn lửa xám và số cũ trong 0,75 giây, rồi lửa bùng sáng, số tăng 1, kèm tiếng chuông. Bên dưới là bảy ngày gần nhất như ở Trang chủ.

## Màn lên hạng

Hiện sau màn XP, và sau màn chuỗi ngày nếu có, khi bài vừa rồi đưa học sinh vượt lên trong lớp. Cùng khung với màn kết thúc nhưng không có hình: "Lên hạng 5!", một dòng nói hạng cũ, rồi một đoạn của bảng xếp hạng.
- Dòng của mình đứng ở chỗ cũ 0,8 giây rồi trượt lên từng bậc, khung nhìn lia theo. Mỗi bạn vượt qua là một tiếng vút cao dần, tới nơi thì pháo giấy bung cùng tiếng "ting ting". Cả đoạn không quá khoảng 3,5 giây.
- Tới hạng mới: pháo giấy tung ra từ dòng của mình, hào quang vàng `--star` lấp lánh quanh dòng khoảng 2 giây rồi vụt tắt, và hiện câu "Em rất cừ, tiếp tục cố gắng nhé!". Bớt chuyển động thì chỉ còn câu cổ vũ.
- Không vượt ai thì không có màn này.

## Phiếu ý kiến

Ảnh mẫu đã duyệt ở `docs/mau/phieu-rieng`, luật ở [docs/16](../16-do-hieu-qua.md). Một hộp giữa màn hình ở Trang chủ (sau 1,2 giây) hoặc Lộ trình (sau 3,2 giây, chờ hoạt cảnh xong bài).

- **Lời mời:** mèo con chắp tay năn nỉ, tiêu đề, ba dòng, nút Trả lời, Để sau, và Không trả lời phiếu này. Esc là Để sau.
- **Câu hỏi:** ngay trong hộp, không có mèo. Chọn một thì chạm là sang câu sau, chọn nhiều hoặc "Khác..." thì có nút Tiếp. Có Câu trước và Bỏ qua. Không chọn sẵn, không tô màu tốt xấu.
- **Hộp mời vào Playground** được ưu tiên. Mỗi lúc chỉ một hộp, mỗi lần vào màn chỉ hỏi một phiếu.
- **Điện thoại nằm ngang:** mèo bên trái, chữ bên phải, lựa chọn xếp hai cột.
