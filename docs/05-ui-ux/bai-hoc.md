# UI: trong bài học

Mục lục và cách đọc số đo: [docs/05](../05-ui-ux.md).

## Vào bài

Mọi đường vào bài đều qua màn tải: tên chương, tên bài, thanh màu có vằn, hình của bài nhảy trên đầu thanh. Chạy ít nhất 1,1 giây, kèm một tiếng búng tay nếu vào bằng cú bấm.

## Bài lý thuyết

Toàn màn hình. Trên cùng: nút thoát, vạch bước, nút sáng/tối. Khung chính bo 24, cột nội dung 728 px, căn giữa theo chiều dọc.
- Nút bút chì ở góc trái khung bật giấy nháp trong suốt phủ lên bài. Bấm lần nữa thì xóa và cất.
- Bóng đèn vàng ở góc phải khung mở gợi ý. Đã trả lời thì đèn mờ đi.
- Bên trái bóng đèn là số XP của các câu vừa làm, màu `--text` (trắng ở nền tối), kèm biểu tượng ngôi sao bốn cánh màu `--xp`. Trả lời đúng thì số tăng từng 1 mỗi 0,07 giây, sang câu mới vẫn chạy tiếp. Chưa có XP thì không hiện.
- Đáy khung: **Em chưa biết** (THPT: **Mình chưa biết**) và **Kiểm tra**. Nút Kiểm tra khóa tới khi học sinh có câu trả lời. Em chưa biết là bỏ qua, sang câu sau ngay.
- Vạch bước: câu đã trả lời thì sáng, câu bỏ qua thì không sáng, trông như câu chưa tới.
- Câu hỏi thêm có dòng "Câu hỏi thêm, bỏ qua cũng được." dưới đề.
- Trả lời đúng: viền xanh lá bao quanh khung và tỏa nhẹ ra mép màn. Sai thì khung giữ nguyên.
- Bấm Tiếp tục: câu cũ mờ đi trong 0,28 giây, rồi câu mới trượt từ mép phải vào trong 0,55 giây.
- Bấm thoát, Quay lại hoặc tải lại trang thì hỏi lại. Đồng ý thì về Lộ trình, giữ bước đang dở.

Âm thanh ở [am-thanh.md](am-thanh.md).

## Thực hành 2D

Trái: hình con lắc hoặc xe đẩy như Gymnasium, dòng ghi đích, 10 vòng tròn nhỏ cho 10 lần thử. Phải: phần thưởng, ba núm của mạng nơ-ron (chỉ THPT), nút Huấn luyện, đường cong học, đường sai số (chỉ THPT). Đáy: ba sao, nhận xét, nút Nộp bài khi có ít nhất một sao. Ba cách đặt phần thưởng:

| Cấp | Cách đặt |
|---|---|
| Lớp 5 | Chọn một trong ba thẻ |
| THCS | Ba thanh trượt |
| THPT | Viết hàm `reward` |

## Thực hành 3D

Khối lệnh: trái là khối, phải là khung 3D với nút Chạy, Làm lại, tốc độ 1×, 2×, 4×. Viết code: trái là trình soạn code, phải là khung 3D và đồ thị vận tốc lệnh so với vận tốc thật. Đáy là dải kết quả. Bài có thanh trượt làm khó robot thì đặt dưới khung 3D.

## Kiểm định policy

Chủ dự án duyệt ảnh ngày 2026-12-29.

- **Trái:** mỗi điều kiện một hàng, mỗi ô ghi số lần không ngã trên 10. Bấm một ô để xem lại lần chạy đó ở khung bên phải. Mở màn thì chọn sẵn ô đầu tiên. Không ghi ngưỡng ngã ở hàng nào, vì đó là đáp án.
- **Phải:** robot phát lại, tên ô đang xem, giây bị ngã, nút Xem lại. Bớt chuyển động thì hiện ngay lúc cuối, bấm Xem lại mới chạy.
- **Đáy:** ba câu, mỗi câu một sao. Câu 1 chọn điểm yếu nhất. Câu 2 hiện thêm ô "Ngã từ mức" ở từng hàng của bảng. Câu 3 viết kết luận cho thầy cô chấm. Câu 2 và 3 bỏ trống được.
- **Có từ hai gói policy:** đầu bảng có danh sách chọn. Câu hỏi luôn là về gói của bài, nên xem gói khác thì dải đáy đổi thành nút Về policy của bài.
- **Kết quả:** từng câu đúng hay chưa, kèm lời giải thích của máy chủ. Trả lời sai điểm yếu nhất thì chỉ nói cách tìm.

## Ôn chương

Chủ dự án duyệt ảnh ngày 2026-12-29.

**Làm bài:** khung của bài lý thuyết, 8 vạch bước. Dưới câu hỏi ghi "Ôn chương 2, câu 3 trên 8. Mỗi câu chỉ trả lời một lần." Không có bóng đèn gợi ý và nút Em chưa biết. Nút Kiểm tra nằm bên phải. Trả lời xong thì dải phản hồi hiện lời giải thích và nút Câu tiếp theo. Câu cuối là nút Xem điểm, lớp 5 là Xem kết quả. Mất mạng thì dải này báo chưa gửi được và có nút Thử lại, câu đã chọn vẫn còn.

**Điểm chương:** hình ngôi sao, con số lớn "7,0 trên 10", tên chương, hai dòng cho biết điểm từ đâu ra, những bài vừa trả lời sai để xem lại, nút Ôn lần nữa để nâng điểm và nút Tiếp tục. Còn bài thực hành đang chấm lại thì ghi "Điểm tạm" và tự cập nhật. Lần này kém hơn lần trước thì ghi cả hai số câu đúng. Laptop màn thấp thì bỏ hình.

**Lớp 5:** thay con số bằng lời nhận xét. Không có chữ "điểm" và không có con số nào trên màn.
