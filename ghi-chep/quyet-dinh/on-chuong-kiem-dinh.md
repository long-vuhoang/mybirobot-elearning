# Quyết định: ôn chương và kiểm định

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Ôn chương

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Mở chương sau | Nộp đủ 8 câu là mở, không cần đủ điểm | Chủ dự án chốt ngày 2026-12-29. Điểm chương đã cho thấy học tốt hay chưa |
| Lớp 5 | Máy chủ không gửi số câu đúng, chỉ gửi lời nhận xét | Chủ dự án chốt ngày 2026-12-29. Có số câu đúng và số sao là tính ra được điểm |
| Xáo lựa chọn | Tính ra từ mã lần ôn và mã câu, không lưu thứ tự | Quay lại lúc nào cũng ra đúng thứ tự cũ. Cơ sở dữ liệu giữ câu trả lời theo thứ tự gốc nên giáo viên thống kê được |
| Gửi lại câu trả lời khác | Trả kết quả của lần đầu, không báo lỗi | Mạng chập chờn làm web gửi hai lần. Báo lỗi thì học sinh kẹt giữa bài |
| Bài yếu | Tính cả câu bỏ qua ở lần đầu | `docs/06` chỉ nói sai và xem gợi ý, nhưng bấm Em chưa biết cũng là chưa biết |
| Ngân hàng vừa bỏ một câu của lần ôn dở | Xóa lần ôn dở, mở lần mới | Không xét được câu đã bỏ. Giữ lại thì học sinh không bao giờ nộp được |
| "Em nên xem lại" | Có, chủ dự án duyệt ngày 2026-12-29 | Biết điểm mà không biết sửa ở đâu thì điểm không giúp gì |
| Ôn chương lúc mất mạng | Báo và cho thử lại, không cho làm tiếp | Đáp án chỉ có ở máy chủ. Muốn chấm trong máy thì phải gửi đáp án xuống trước |
| Câu ôn ở bản dùng thử | Mượn câu của bài lý thuyết, không phải câu trong ngân hàng | Ngân hàng không được có trong bất kỳ bản dựng nào của web. Muốn xem câu thật thì dùng bản `may-chu` |
| Sau màn điểm chương | Về thẳng Lộ trình, không qua màn XP | Ôn chương chưa có XP. Màn đó sẽ nói "đã có XP cho bài này", là sai |
| Ôn lại kém hơn lần trước | Ghi cả hai số: lần này và lần tốt nhất | Chỉ hiện lần tốt nhất thì học sinh tưởng bài vừa làm bị mất |
| Nút "Ôn lần nữa để nâng điểm" | Đổi thành "Ôn chương lần nữa" khi đã đúng cả 8 câu, và với lớp 5 | Phần ôn đã trọn điểm thì ôn nữa không nâng được. Lớp 5 không thấy chữ điểm |

## Kiểm định policy

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Đáp án câu "Policy này yếu nhất ở điểm nào?" | Chỉ nằm ở máy chủ | Chủ dự án chốt ngày 2026-12-29. Câu này tính sao |
| Gói `walk-default` | Đo lại bằng `tools/verify-policy.ts`, `verify.json` giữ nguyên từng số | Hình cũ chép lưới robot bị thủng ở đùi, gối và cổ chân |
| Ngưỡng ngã | Mức đầu tiên mà robot ngã quá nửa số lần | Chủ dự án chốt ngày 2026-12-29. Tính từ lần ngã đầu tiên thì một lần xui trên mười cũng thành ngưỡng |
| Nơi giấu đáp án | Lọc lúc phát nội dung, tệp soạn bài giữ nguyên | Người soạn vẫn thấy câu hỏi và đáp án ở một chỗ. `find-leaks.ts` canh mọi bản dựng |
| Nơi chấm | API chấm ngay lúc nộp | Chỉ so số, không chạy code học sinh, nên không cần container hay hàng đợi |
| Viết kết luận khi chưa đủ hai sao | Không đưa cho thầy cô, báo cho học sinh biết | Sao cộng dồn nên chấm cũng không thêm được gì |
| Đang chờ thầy cô chấm | Điểm chương không ghi là điểm tạm | Có thể chờ nhiều ngày. Web cũng sẽ hỏi máy chủ mãi |
| Chọn mức ngã ở đâu | Ngay ở từng hàng của bảng, chỉ hiện từ câu 2 | Chủ dự án duyệt ảnh ngày 2026-12-29. Không phải nhìn qua lại giữa bảng và dải đáy |
| Có thêm lựa chọn "Không ngã" | Có, ở mọi hàng | Gói policy sau này có thể có điều kiện không bao giờ ngã |
| Bản dùng thử chấm thế nào | Suy ra điều kiện ngã sớm nhất từ bảng số liệu | Bản nào của web cũng không được mang đáp án. Lời giải thích vì vậy khác bản thật |
