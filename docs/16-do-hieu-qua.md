# 16. Đo hiệu quả học tập

Đọc tệp này nếu bạn được giao việc có mã **E1 tới E14**. Vẫn phải theo [AGENTS.md](../AGENTS.md) và [CONTRIBUTING.md](../CONTRIBUTING.md). Phần tài khoản và quyền của quản trị ở [docs/13](13-tai-khoan-va-quan-tri.md).

**Trạng thái (2026-12-31):** chủ dự án đã duyệt nghiệp vụ. Đang ở đợt 1: ảnh mẫu, chờ duyệt. Chưa có mã.

## Mục tiêu

Biết nền tảng có làm được điều nó hứa không: học sinh **tiếp cận robot sớm** và **áp dụng được kiến thức ở trường**.

| Mục tiêu | Đo bằng | Nguồn |
|---|---|---|
| Tiếp cận sớm | Số em đã vào học, số em học mỗi tuần, số chương đã xong, theo khối và lớp | `lesson_progress`, `step_attempts`, `submissions`, `review_attempts` |
| Hiểu bài | Tỉ lệ đúng ngay lần đầu, số lần cần gợi ý, điểm chương | `step_attempts`, `review_attempts` |
| Áp dụng kiến thức ở lớp | Sao bài thực hành, và câu 4 của phiếu | `submissions`, phiếu ý kiến |
| Hứng thú | Câu 1, 2, 3 của phiếu | Phiếu ý kiến |

**Đừng nói quá những gì số liệu cho biết.** Chúng cho thấy các em học thế nào trên web. Chúng chưa chứng minh các em giỏi lên nhờ web: việc đó cần so trước và sau khi học (E13). Màn cho nhà trường phải ghi câu này.

## Đã chốt

Chủ dự án duyệt ngày 2026-12-31. Muốn đổi thì phải hỏi lại.

| Điều | Quyết định |
|---|---|
| Mục đích dùng phiếu | **Chỉ để nghiên cứu khoa học và làm bài học tốt hơn. Không thương mại, không trục lợi.** Không bán, không cho bên thứ ba dùng để quảng cáo, không trích lời hay số liệu của các em vào tài liệu bán hàng |
| Ai giám sát | Thầy cô. Phiếu mặc định tắt. Nhà trường tự mở cho từng lớp, và xác nhận có thầy cô ở đó khi các em trả lời |
| Nhà trường thấy gì ở phiếu | Chỉ kết quả gộp, và chỉ khi có từ 5 phiếu trở lên. Không bao giờ thấy em nào trả lời gì |
| Ô viết tự do | Không có. Trẻ hay ghi tên, số điện thoại vào đó |
| Quản trị xem sao, điểm chương của từng em | Có. Đổi so với bản đầu của `docs/13` |
| Lớp 5 | Em vẫn không thấy điểm của mình. Quản trị thấy mức nhận xét như em thấy, không thấy số |
| Pháp lý | Ý kiến của trẻ em là loại dữ liệu mới. Người phụ trách pháp lý xem trước khi có học sinh thật |

## Phiếu ý kiến

Hiện sau màn điểm chương, không bao giờ hiện trong bài. Bốn câu, mỗi câu một lần chạm:

| Câu | Lựa chọn |
|---|---|
| 1. Chương này với em thế nào? | Quá dễ, Vừa sức, Hơi khó, Quá khó |
| 2. Em có thích chương này không? | Rất thích, Thích, Bình thường, Không thích |
| 3. Em có muốn học tiếp về robot không? | Có, Để xem đã, Không |
| 4. Chương này có giúp em hiểu hơn bài ở lớp không? | Giúp nhiều, Giúp một ít, Chưa giúp, Em chưa học phần này ở lớp |

THPT thì xưng "bạn" và "mình", như phần còn lại của web.

**Luật**

1. Lớp chưa được mở phiếu thì em không thấy gì cả.
2. Màn đầu có nút Bỏ qua, và dùng đúng lời chủ dự án viết ngày 2026-12-31. THPT thì đổi "em" thành "bạn":
   - Tiêu đề: "Em có thích thú với bài học vừa rồi không, dành 1 phút góp ý nhé!"
   - "Câu trả lời của em sẽ giúp cải thiện bài học tốt và hiệu quả hơn nữa."
   - "Tất cả đều ẩn danh, thầy cô không biết ai trả lời, chúng mình cứ mạnh dạn nhé."
   - "3 Không: Không chấm điểm, Không đánh giá và Không có đúng sai."
3. Bỏ qua được ở bất kỳ câu nào. Bỏ qua thì không lưu các câu đã chọn, và không hỏi lại chương đó.
4. Mỗi em một phiếu cho mỗi chương. Ôn lại chương thì không hỏi nữa.
5. Lớp được mở phiếu sau khi em đã xong chương: Trang chủ có một thẻ mời trả lời cho chương xong gần nhất. Nhờ vậy thầy cô mở phiếu trong giờ là cả lớp trả lời được.
6. Không XP, không sao, không âm thanh thưởng. Có thưởng thì em trả lời để lấy thưởng.
7. Không tô màu tốt hay xấu cho lựa chọn nào, và không chọn sẵn.
8. Mất mạng thì giữ trong máy và tự gửi lại, như câu trả lời trong bài.
9. **Ẩn danh thật, vì đã hứa với các em.** Lưu hai bảng rời nhau: một bảng chỉ ghi em nào đã trả lời hay bỏ qua chương nào, để không hỏi lại; một bảng ghi câu trả lời kèm lớp và chương, không có mã học sinh. Bảng câu trả lời không ghi giờ và không có số thứ tự tăng dần, vì dò theo đó là ra được em nào. Log cũng không ghi câu trả lời. Hệ quả:
   - Không ai tra ngược được, kể cả người quản lý máy chủ.
   - Xóa hẳn một em thì xóa được dòng "đã trả lời", còn phiếu thì ở lại vì không biết là của em nào.
   - Không so được ý kiến với kết quả học của từng em, chỉ so được theo lớp và chương.
10. Mở và tắt phiếu của một lớp đều ghi vào Nhật ký.

**Mức 5 phiếu** tính cho đúng nhóm đang xem: một chương của một lớp có 4 phiếu thì không hiện, dù cả khối có 100. Khi kết quả cả khối mà trừ đi các lớp đã hiện ra được một lớp chưa đủ 5 phiếu, thì cũng không được hiện con số làm lộ lớp đó: màn cả khối ghi rõ gồm những lớp nào.

## Màn cho nhà trường

| Màn | Có gì |
|---|---|
| Hiệu quả | Bốn con số ứng với bốn mục tiêu, số em học mỗi tuần, bảng theo chương, câu nhiều em vướng, tải Excel |
| Ý kiến học sinh | Bốn câu của một chương, theo khối hoặc lớp |
| Một lớp, tab Học tập | Từng em học tới đâu, lần học gần nhất, đúng lần đầu, sao, điểm chương. Ai cần để ý thì lên đầu |
| Một lớp, tab Tài khoản | Màn đang có |
| Một em, tab Học tập | Từng chương, và những bài nên học lại |

**Cần để ý** khi có một trong ba điều: đã đăng nhập mà 14 ngày chưa học, đúng lần đầu dưới 50% ở chương gần nhất, nộp một bài thực hành từ 3 lần mà vẫn 0 sao. Luôn nói rõ là vì điều gì.

**Cách nói:** đây là để giúp em, không phải để xếp loại. Không xếp hạng các lớp với nhau, không dùng chữ "yếu", "kém".

**Định nghĩa**, để mọi màn ra cùng một số:

- **Đúng ngay lần đầu:** trong các câu em đã trả lời ở bài lý thuyết, tỉ lệ câu có lượt đầu tiên đúng và không dùng gợi ý. Không tính câu đoán đầu bài.
- **Có học trong tuần:** như `activeThisWeek` ở Tổng quan.
- **Điểm chương trung bình:** chỉ tính những em đã có điểm chính thức, ghi rõ là bao nhiêu em.

## Chia việc

| Đợt | Mã | Việc | Trạng thái |
|---|---|---|---|
| 1. Ảnh | E1 | Ảnh phiếu ý kiến | Chờ duyệt |
| | E2 | Ảnh các màn cho nhà trường | Chờ duyệt |
| 2. Phiếu | E3 | Bảng lưu phiếu, lệnh gửi phiếu, mở và tắt cho từng lớp | |
| | E4 | Màn phiếu trên web, thẻ mời ở Trang chủ, tự gửi lại khi mất mạng | |
| 3. Màn cho trường | E5 | Tiến độ từng lớp | |
| | E6 | Kết quả từng lớp, câu nhiều em vướng | |
| | E7 | Trang học tập của một em | |
| | E8 | Kết quả phiếu | |
| | E9 | Màn Hiệu quả | |
| | E10 | Tải báo cáo ra Excel | |
| 4. Đo chắc hơn | E11 | Sửa ngân hàng câu ôn dễ đoán: 145 trên 240 câu có đáp án đúng là câu dài nhất. Chưa xong thì điểm chương chưa đáng tin | |
| | E12 | Ghi mỗi bài ứng với bài nào ở môn Khoa học tự nhiên, Toán, Vật lí | |
| | E13 | Vài câu hỏi trước chương, để so trước và sau | |
| | E14 | Báo cáo gộp mọi trường cho chủ dự án, không có tên học sinh | |

## Ảnh mẫu

Mở `docs/mau/hieu-qua/index.html` bằng trình duyệt, bấm qua lại được, cần `npm ci` trước. Ảnh ở `docs/mau/hieu-qua/anh`. Mọi học sinh và số liệu trong đó là bịa.
