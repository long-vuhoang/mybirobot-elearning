# Quyết định: đo hiệu quả học tập

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md). Luật ở [docs/16](../../docs/16-do-hieu-qua.md).

## E3, E4: phiếu ý kiến

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Lưu câu trả lời | Đếm số phiếu giống hệt nhau, không lưu từng phiếu | Lưu từng dòng thì thứ tự dòng trong cơ sở dữ liệu cho biết ai gửi trước. Đếm theo cả bốn câu cùng lúc nên vẫn so được các câu với nhau, ví dụ thấy khó thì có thích không |
| Biết em đã trả lời | Bảng riêng, không ghi giờ, và không phân biệt trả lời với bỏ qua | Biết em nào bỏ qua cũng là một điều em không muốn thầy cô biết |
| Báo cho web có gì để hỏi | Một trường trong tiến độ | Màn điểm chương và Trang chủ dùng chung, không cần lệnh mới. Xong bài ôn là có ngay |
| Hỏi chương nào | Chương xong gần nhất | Hỏi về chương đã xong từ lâu thì em không nhớ, và em học nhanh sẽ bị hỏi dồn |
| Lớp tắt phiếu lúc phiếu của em còn trên đường gửi | Bỏ phiếu đó, không báo gì cho em | Chỉ thu khi thầy cô đang mở. Em không làm gì sai |
| Gửi phiếu | Không chờ, không báo lỗi. Đi qua hàng chờ như câu trả lời trong bài | Đây là việc phụ, không được giữ chân em. Gửi xong thì xóa khỏi máy, vì trường dùng máy chung |
| Em đã mở sẵn web khi thầy cô mở phiếu | Về Trang chủ là thấy | Trang chủ hỏi lại tiến độ mỗi lần mở, tốn thêm một yêu cầu nhỏ |

## E16 tới E18: phiếu của trường, và popup

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Hỏi bằng gì | Hộp giữa màn hình, thay cho thẻ mời và màn riêng của E4 | Chủ dự án muốn popup. Một hộp dùng cho cả hai loại phiếu thì các em chỉ phải quen một lần |
| Mèo con | Tự vẽ bằng SVG có chuyển động, không dùng GIF trên mạng | Không vướng bản quyền, nhẹ 5 KB, nét ở mọi cỡ màn, đứng yên được khi máy đặt giảm chuyển động |
| Lưu câu trả lời của phiếu trường | Đếm từng đáp án riêng, không giữ tổ hợp cả phiếu | Nhiều câu tự soạn ghép lại thì đủ để đoán ra một em |
| Chữ ở ô "Khác..." có số điện thoại | Từ 9 chữ số liền nhau trở lên mới tính | 8 chữ số thì bắt nhầm "2026 - 2027" |
| Tệp hình | Cất trong cơ sở dữ liệu, tối đa 2 MB | Container không có chỗ lưu lâu dài, và sao lưu cơ sở dữ liệu là có luôn hình |
| Trường được tạo mấy phiếu | Tối đa 100 | Đủ cho nhiều năm, và chặn được lỗi tạo mãi không dừng |
| Sửa phiếu đang mở mà chưa ai trả lời | Không được, phải tắt ở mọi lớp trước | Đổi thứ tự đáp án lúc có em đang trả lời dở thì câu trả lời bị ghi sang đáp án khác |
