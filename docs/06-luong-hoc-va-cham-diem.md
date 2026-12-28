# 6. Luồng học và chấm điểm

## Máy trạng thái của một bước lý thuyết

```mermaid
stateDiagram-v2
  [*] --> ChuaTraLoi
  ChuaTraLoi --> DaChon: chọn hoặc kéo
  ChuaTraLoi --> GoiY: xin gợi ý
  DaChon --> GoiY: xin gợi ý
  GoiY --> ChuaTraLoi: Thử lại
  DaChon --> Dung: Kiểm tra, đúng
  DaChon --> Sai: Kiểm tra, sai
  Sai --> ChuaTraLoi: Thử lại
  Sai --> BuocSau: câu đoán, Tiếp tục
  Dung --> BuocSau: Tiếp tục
  ChuaTraLoi --> BuocSau: Em chưa biết
  DaChon --> BuocSau: Em chưa biết
  BuocSau --> [*]
```

| Trạng thái | Tiêu đề dải phản hồi | Nội dung | Nút |
|---|---|---|---|
| Đúng | Đúng rồi | `feedback.correct` | Tiếp tục, hoặc Hoàn thành bài ở bước cuối |
| Sai, câu đoán | Chưa phải, nhưng đoán là để học | `feedback.wrong` | Tiếp tục |
| Sai | Gần đúng rồi, thử lại nhé | `tooHigh` hoặc `tooLow` nếu có, không thì `wrong` | Thử lại |
| Gợi ý | Gợi ý | Như trên | Thử lại |

Chi tiết dễ sai:

- Nút Kiểm tra khóa tới khi học sinh chọn, hoặc với bài kéo là đã kéo ít nhất một lần.
- Bấm Thử lại thì bỏ lựa chọn nhưng giữ vị trí thanh kéo.
- Đổi lựa chọn khi đang ở trạng thái Sai thì dải phản hồi mất ngay.
- Đã Đúng thì không đổi lựa chọn được nữa.
- Mỗi lần bấm Kiểm tra ghi một `StepAttempt`. `usedHint` là đúng nếu đã xem gợi ý ở bước đó.
- Em chưa biết là bỏ qua câu: không hiện đáp án, không có XP, ghi một `StepAttempt` có `answer` là null. Ở câu cuối thì coi như học tới cuối bài.

## Hoàn thành và mở bài

| Loại bài | Xong khi |
|---|---|
| `theory` | Học tới câu cuối và đủ điểm, xem mục dưới |
| `lab2d`, `lab3d`, `verify` | Có ít nhất 1 sao, kể cả sao tạm |
| `review` | Nộp đủ 8 câu |

### Đủ điểm ở bài lý thuyết

Chủ dự án chốt ngày 2026-12-28: bỏ qua hết thì không được mở bài sau, đạt mức trung bình hoặc khá là được.

```text
phần trăm = tổng XP tốt nhất của các câu bắt buộc ÷ tổng XP tối đa của các câu đó
```

- Câu bắt buộc là mọi câu trừ câu đoán mở bài và câu hỏi thêm (`bonus`). Hai loại đó có XP nhưng không kéo phần trăm lên hay xuống.
- Ngưỡng mặc định là 50%. Người soạn đặt riêng cho từng bài bằng `passPercent`, xem `docs/04`.
- Đúng ngay được trọn điểm, đúng sau khi sai hoặc xem gợi ý được một nửa, bỏ qua được 0. Vì vậy ở mức 50%, ai trả lời đúng hết các câu bắt buộc thì luôn qua, dù phải thử lại bao nhiêu lần.
- Chưa đủ thì bài chưa xong. Học sinh làm lại những câu chưa trả lời được. Câu nào cũng trả lời được rồi mà vẫn thiếu thì làm lại những câu mới được một nửa.
- Thoát ra lúc chưa đủ thì lần sau vào lại ở câu đầu tiên phải làm lại.
- Không hiện phần trăm cho học sinh, chỉ nói còn mấy câu cần làm lại.

Cách tính nằm ở `stepsToRedo` trong `packages/scoring`.

### Mở bài

Bài kế tiếp mở khi bài trước xong. Bài đã mở thì không bao giờ khóa lại. Nếu máy chủ chấm lại và bài thực hành còn 0 sao, bài đó về trạng thái chưa xong, còn các bài phía sau vẫn mở.

`next` trong `Progress` là bài chưa xong đầu tiên theo thứ tự lộ trình. Nút Học tiếp luôn dẫn tới `next`, đúng bước đang dở.

## Chuỗi ngày học

Một ngày được tính khi có ít nhất một câu lý thuyết trả lời đúng hoặc một bài thực hành đã nộp, theo giờ Việt Nam. Chuỗi là số ngày liền nhau tính tới hôm nay. Hôm nay chưa học thì chuỗi tới hôm qua vẫn còn; nghỉ trọn một ngày thì bắt đầu lại từ 0. Chuỗi không cộng điểm, không so với bạn khác, và không nhắc nhở kiểu dọa mất chuỗi.

## XP

Chủ dự án chốt ngày 2026-12-28. XP không phải điểm học tập và không ảnh hưởng tới điểm chương. Công thức ở `packages/scoring`.

| Việc | XP |
|---|---|
| Câu đoán mở bài | 5 |
| Câu chọn đáp án | 10 |
| Câu kéo thanh trượt | 15 |
| Đã trả lời sai hoặc xem gợi ý ở câu đó | Một nửa |
| Mỗi sao mới ở bài thực hành | 20 |
| Bỏ qua bằng nút Em chưa biết | 0 |
| Làm lại câu của bài chưa xong, hoặc làm lại bài thực hành | Chỉ cộng phần hơn lần tốt nhất trước đó |
| Ôn lại bài lý thuyết đã xong | 0. Số trên màn vẫn nhảy như lần đầu |

Chi tiết dễ sai:

- Một nửa thì làm tròn lên: 3, 5, 8.
- Câu đoán trả lời sai vẫn đi tiếp, nên vẫn được một nửa. Chọn lại ngay cho đúng thì vẫn là một nửa.
- Thoát ra rồi vào lại câu đang sai thì câu đó vẫn tính là đã sai.
- Bỏ qua một câu rồi quay lại làm thì câu đó tính lại từ đầu.
- Ôn chương chưa có XP, vì bảng trên không nói tới.

Máy chủ tính XP chính thức, như điểm. Số trình duyệt tính chỉ để hiện tạm.

## Xếp hạng

- Trong một lớp, theo XP kiếm được từ 0 giờ thứ Hai, giờ Việt Nam. Sang tuần mới thì tính lại từ 0, tổng XP không đổi.
- Bằng XP thì cùng hạng, hạng sau nhảy cách: 1, 2, 2, 4.
- Tuần này chưa có XP thì chưa có hạng.
- Lớp 5 cũng thấy. Bạn khác chỉ hiện dạng "Hà My".
- Hạng cũ ở màn lên hạng tính từ bảng hiện tại trừ đi XP của bài vừa xong, không phải bảng lúc mở bài. Vì vậy màn này chỉ nói về phần học sinh vừa làm được.
- Không bao giờ báo xuống hạng.

## Sao của bài thực hành

Sao đo kết quả của robot, không đo số lần thử hay thời gian. Sao cộng dồn: sao 3 cần đạt cả ba nhóm điều kiện.

| Bài | 1 sao | 2 sao | 3 sao |
|---|---|---|---|
| Dựng con lắc lên đỉnh | Đứng vững 5 trên 10 lần | 8 trên 10 lần | Thêm: mô-men trung bình không quá 0,9 N·m |
| Viết hàm phần thưởng | Như trên, tính theo seed kém nhất trong ba seed | | |
| Con lắc trên xe | Giữ gậy trung bình từ 200 bước | Từ 475 bước | Thêm: seed nào trong ba seed cũng từ 475 bước |
| Dạy con lắc đứng lên (lớp 5) | Đứng vững 8 trên 10 lần thì được cả ba sao | | |
| Đi tới lá cờ | Dừng cách cờ dưới 30 cm | Dưới 15 cm | Thêm: dùng tối đa 4 khối |
| Bộ điều khiển đi tới đích | Dừng cách cờ dưới 25 cm | Đạt với ba vị trí cờ | Thêm: vẫn đạt khi tín hiệu chậm 20 ms |
| Kiểm định policy | Tìm đúng điều kiện yếu nhất | Nêu đúng ngưỡng ngã của cả bốn điều kiện | Thêm: kết luận kèm số liệu, giáo viên chấm |

Bài kiểm định do API chấm ngay lúc nộp, không qua máy chấm:

- **Ngưỡng ngã** là mức đầu tiên mà robot ngã quá nửa số lần. Chủ dự án chốt ngày 2026-12-29. Với `walk-default` là độ bám 0,1; chậm 30 ms; độ cứng 60%; đeo 8 kg. Điều kiện không bao giờ ngã thì học sinh phải nói rõ là không ngã.
- **Phần kết luận** chỉ vào danh sách chờ thầy cô khi đã có hai sao, vì thiếu sao trước thì chấm cũng không thêm được sao nào. Hai sao đã có là chính thức và được cộng XP ngay, không ghi là điểm tạm.
- Trả lời sai thì nói cách tìm, không nói đáp án. Làm lại không giới hạn.

Lời giải mẫu của SDK cho bài 1.3 dừng cách cờ 6 cm, và lời giải bài 3.4 đạt với cả ba vị trí cờ lẫn độ trễ 20 ms. Vậy ba sao là làm được.

Làm lại không giới hạn, giữ số sao cao nhất. Không trừ sao khi làm lại kém hơn.

## Ôn chương

1. Máy chủ chọn 8 câu từ ngân hàng của chương.
2. Ưu tiên câu thuộc bài mà học sinh từng trả lời sai lần đầu hoặc xem gợi ý. Bỏ qua câu đoán khi xét. Còn thiếu thì lấy đều các bài.
3. Lần ôn sau tránh các câu của lần ngay trước.
4. Mỗi câu chỉ nhận câu trả lời đầu tiên. Trả lời xong hiện đúng hay sai và lời giải thích, rồi sang câu kế.
5. Thoát giữa chừng thì lần sau quay lại đúng câu đang dở.
6. Giữ lần có nhiều câu đúng nhất.
7. Máy chủ xáo thứ tự lựa chọn riêng cho mỗi lần ôn. Quay lại giữa chừng thì thứ tự vẫn như cũ. Vì vậy không viết lựa chọn kiểu "Cả A và B" hay "Câu trên".
8. Nộp đủ 8 câu là mở chương sau, không xét điểm. Nộp xong thì chỉ ra những bài vừa trả lời sai để xem lại.
9. Lớp 5: máy chủ không gửi số câu đúng, chỉ gửi lời nhận xét.

## Điểm chương

```text
điểm = 4 × (câu đúng ÷ 8) + 6 × (tổng sao ÷ (3 × số bài thực hành trong chương))
```

Làm tròn một chữ số thập phân, chỉ làm tròn ở bước cuối. Ví dụ: đúng 6 trên 8 câu và 7 trên 9 sao thì được 3,0 + 4,67 = 7,7.

| Trường hợp | Hiện gì |
|---|---|
| Chưa nộp ôn chương | "Chưa có điểm" |
| Còn bài thực hành đang chấm lại | Điểm tạm, ghi "Đang chấm lại" |
| Lớp 5 | Từ 8: Hoàn thành tốt. Từ 5: Hoàn thành. Dưới 5: Chưa hoàn thành. Không có con số ở bất kỳ đâu, kể cả trong dữ liệu gửi xuống trình duyệt |
| THCS, THPT | Số từ 0 đến 10, dấu phẩy thập phân |

Bài lý thuyết không có điểm. Giáo viên thấy bước nào nhiều em sai ở lần đầu, không thấy điểm số cho phần này.

Web chỉ tính điểm học tập trong khóa. Trường muốn đưa điểm này vào học bạ thì phải tự đối chiếu với quy định đánh giá học sinh đang áp dụng.
