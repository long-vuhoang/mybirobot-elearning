# Quyết định: trong bài học

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Trải nghiệm bài học, T1

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Viền xanh | Viền khung bài và ánh tỏa ra mép màn, đổi trong 0,25 giây | Theo mẫu chủ dự án gửi |
| Trả lời sai | Khung giữ nguyên | Chủ dự án chỉ muốn tiếng trầm nhẹ, không gây khó chịu |
| Rê chuột vào nút chính | Trộn với màu chữ của nền: nền tối sáng lên, nền sáng đậm lên | Làm nhạt ở nền sáng thì chữ trắng khó đọc |
| Phạm vi | Chỉ các nút ở đáy trình phát bài | Áp dụng cho mọi nút phải sửa `ui` |

## Trải nghiệm bài học, F1: chuyển câu

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nhịp chuyển | Câu cũ mờ đi 0,28 giây, câu mới trượt từ mép phải vào trong 0,55 giây | Tiếng búng tay dài 0,18 giây, chủ dự án muốn nghe hết tiếng rồi mới thấy câu mới |
| Mở bài lần đầu | Không trượt | Chưa bấm gì mà hình đã chạy thì rối |
| Bớt chuyển động | Vẫn chờ cùng một nhịp, chỉ không trượt | Tiếng vẫn kêu nên câu mới vẫn phải chờ |

## F3: vào bài

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chỗ đặt | Ở cửa vào màn học, không đặt ở từng nút | Mọi đường vào bài đều đi qua đó, thêm nút mới cũng tự có |
| Thời gian | Chạy ít nhất 1,1 giây, lâu hơn nếu bài chưa tải xong | Bài thường tải gần như ngay, không giữ nhịp thì chỉ thấy màn hình chớp |
| Trong lúc chạy | Bài đã nằm sẵn bên dưới nhưng chưa bấm được | Tải song song nên không mất thêm thời gian |
| Tiếng búng tay | Kêu lúc vào bài. Gõ thẳng địa chỉ hoặc tải lại trang thì không | Trình duyệt chặn tiếng khi chưa có cú bấm, rồi phát muộn ở lần bấm sau |
| Bớt chuyển động | Không giữ nhịp, tải xong là vào | Cùng luật với các hiệu ứng khác |

## F4: hỏi trước khi thoát

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Bấm X | Hộp hỏi của web, nói rõ phần đang làm có mất không | Học sinh biết chuyện gì xảy ra rồi mới chọn |
| Nút chọn sẵn | Học tiếp. Phím Esc và bấm ra ngoài cũng là ở lại | Lỡ tay thì không mất gì |
| Tải lại, đóng trang | Hộp hỏi của trình duyệt | Trình duyệt không cho web tự vẽ hộp này hay đổi câu chữ. Nó chỉ hiện khi đã có thao tác trên trang |
| Nút Quay lại của trình duyệt | Hỏi bằng hộp của web. Vào bài thì đặt thêm một mốc cùng địa chỉ trong lịch sử | Bấm Quay lại chỉ lùi khỏi mốc đó, bài còn nguyên trên màn để hỏi. Chưa bấm gì trong bài thì Chrome bỏ qua mốc và lùi hẳn ra |

## F5: phần 3D tải sau câu hỏi

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Tải trước robot | Bắt đầu khi màn tải đã đi hẳn và máy rảnh | Trước đó bắt đầu ngay lúc bấm vào bài, tranh máy với màn câu hỏi |
| Bài 3D | Đề bài và khung soạn chương trình hiện trọn, máy rảnh, rồi mới dựng khung 3D và nạp robot | CPU chậm 4 lần: lúc thanh tải chạy, khựng lâu nhất giảm từ 0,27 xuống 0,07 tới 0,13 giây. Đổi lại, robot sẵn sàng sau khi màn mở khoảng 1 giây thay vì có sẵn |
| Phòng 2D | Không đổi | Đo trên CPU chậm 4 lần: không tải gì nặng, không khựng |

## F7: bóng đèn gợi ý, Em chưa biết là bỏ qua

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Xem gợi ý | Vẫn còn một nửa XP như trước | Chủ dự án chỉ đổi chỗ bấm |
| Lúc nào bấm được | Khi chưa trả lời. Đã đúng hoặc đang sai thì đèn mờ đi | Lúc đó dải phản hồi đã nói cùng nội dung |
| Em chưa biết | Sang câu sau ngay, không hiện đáp án. Câu cuối thì xong bài | Chủ dự án bảo bỏ qua |
| Tiếng | Bỏ qua thì có tiếng búng tay, gợi ý thì không | Búng tay là tiếng của việc sang câu |
| Bỏ qua cả bài | Chưa qua bài, xem F8 | Chủ dự án chốt: 0 điểm thì không được |

## F8: ngưỡng qua bài, ôn lại

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Đo bằng gì | Phần trăm XP của các câu bắt buộc | Đã có sẵn, và phân biệt được đúng ngay với đúng sau khi thử lại |
| Ngưỡng mặc định | 50% | Chủ dự án chọn mức trung bình. Ở mức này, trả lời đúng hết là luôn qua |
| Câu đoán mở bài | Không tính vào ngưỡng | Trên màn đã ghi "câu này không tính điểm" |
| Chưa đủ thì sao | Chỉ làm lại những câu còn thiếu, không làm lại cả bài | Đỡ nản. Câu chưa trả lời được làm trước |
| Câu hỏi thêm | Tối đa 2 câu mỗi bài | Bài lý thuyết cần giữ ngắn |
| Câu bỏ qua | Ghi một lượt trả lời có `answer` là null | Máy chủ và ôn chương biết câu nào học sinh chưa biết |
| Số XP khi ôn lại | Máy chủ trả riêng `worth` để hiện và `gained` là phần cộng thật | Số trên màn vẫn vui mà XP thật không sai |
| Màu XP | Biểu tượng màu `--xp`, xanh lá. Số màu `--text`: trắng ở nền tối, chữ đậm ở nền sáng | Biểu tượng theo ảnh chủ dự án gửi. Chủ dự án xem rồi đổi số sang trắng. Nền sáng mà để số trắng thì không đọc được |

## Đợt 2026-12-29 và 2026-12-30

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Gợi ý ở bài thực hành có trừ sao hay XP không | Không | Chủ dự án chọn ngày 2026-12-29. Sao do kết quả chạy quyết định, và gợi ý không phải lời giải |
| Gợi ý nằm ở đâu | Trường `hints` trong tệp bài, bắt buộc đúng hai câu | Người soạn bài sửa được mà không đụng mã. SDK không có sẵn gợi ý |
