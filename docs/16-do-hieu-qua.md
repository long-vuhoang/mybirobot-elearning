# 16. Đo hiệu quả học tập

Đọc tệp này nếu bạn được giao việc có mã **E1 tới E19**. Vẫn phải theo [AGENTS.md](../AGENTS.md) và [CONTRIBUTING.md](../CONTRIBUTING.md). Phần tài khoản và quyền của quản trị ở [docs/13](13-tai-khoan-va-quan-tri.md).

**Trạng thái (2026-12-31):** đợt 1, 2 và 5 đã gộp. Đợt 3, các màn xem kết quả (E5 tới E10, E19), cũng đã gộp ngày 2026-12-31. Còn lại là đợt 4, chưa duyệt module.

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
| Ô viết tự do | Phiếu cuối chương: không có, trẻ hay ghi tên, số điện thoại vào đó. Phiếu riêng của trường: có ô "Khác...", kèm ba lớp chặn ở mục bên dưới |
| Quản trị xem sao, điểm chương của từng em | Có. Đổi so với bản đầu của `docs/13` |
| Lớp 5 | Em vẫn không thấy điểm của mình. Quản trị thấy mức nhận xét như em thấy, không thấy số |
| Pháp lý | Ý kiến của trẻ em là loại dữ liệu mới. Người phụ trách pháp lý xem trước khi có học sinh thật |

## Phiếu ý kiến

Hỏi bằng một hộp giữa màn hình, ở Trang chủ hoặc Lộ trình, không bao giờ hiện trong bài. Bốn câu, mỗi câu một lần chạm:

| Câu | Lựa chọn |
|---|---|
| 1. Chương này với em thế nào? | Quá dễ, Vừa sức, Hơi khó, Quá khó |
| 2. Em có thích chương này không? | Rất thích, Thích, Bình thường, Không thích |
| 3. Em có muốn học tiếp về robot không? | Có, Để xem đã, Không |
| 4. Chương này có giúp em hiểu hơn bài ở lớp không? | Giúp nhiều, Giúp một ít, Chưa giúp, Em chưa học phần này ở lớp |

THPT thì xưng "bạn" và "mình", như phần còn lại của web.

**Luật**

1. Lớp chưa được mở phiếu thì em không thấy gì cả.
2. Hộp mở đầu có hình mèo con năn nỉ, ba nút Trả lời, Để sau (lần đăng nhập sau hỏi lại), Không trả lời phiếu này (không hỏi nữa), và dùng đúng lời chủ dự án viết ngày 2026-12-31. THPT thì đổi "em" thành "bạn":
   - Tiêu đề: "Em có thích thú với bài học vừa rồi không, dành 1 phút góp ý nhé!"
   - "Câu trả lời của em sẽ giúp cải thiện bài học tốt và hiệu quả hơn nữa."
   - "Tất cả đều ẩn danh, thầy cô không biết ai trả lời, chúng mình cứ mạnh dạn nhé."
   - "3 Không: Không chấm điểm, Không đánh giá và Không có đúng sai."
3. Bỏ qua được ở bất kỳ câu nào. Bỏ qua thì không lưu các câu đã chọn, và không hỏi lại chương đó.
4. Mỗi em một phiếu cho mỗi chương. Ôn lại chương thì không hỏi nữa.
5. Lớp được mở phiếu sau khi em đã xong chương thì vẫn hỏi, về chương xong gần nhất. Nhờ vậy thầy cô mở phiếu trong giờ là cả lớp trả lời được.
6. Không XP, không sao, không âm thanh thưởng. Chỉ có tiếng chạm khi chọn, như trong bài. Có thưởng thì em trả lời để lấy thưởng.
7. Không tô màu tốt hay xấu cho lựa chọn nào, và không chọn sẵn.
8. Mất mạng thì giữ trong máy và tự gửi lại, như câu trả lời trong bài.
9. **Ẩn danh thật, vì đã hứa với các em.** Lưu hai bảng rời nhau: một bảng chỉ ghi em nào đã trả lời hay bỏ qua chương nào, để không hỏi lại; một bảng ghi câu trả lời kèm lớp và chương, không có mã học sinh. Bảng câu trả lời không ghi giờ và không có số thứ tự tăng dần, vì dò theo đó là ra được em nào. Log cũng không ghi câu trả lời. Hệ quả:
   - Từ dữ liệu đã lưu thì không tra ngược được. Bảng câu trả lời chỉ **đếm** số phiếu giống hệt nhau, không giữ từng phiếu.
   - Xóa hẳn một em thì xóa được dòng "đã trả lời", còn phiếu thì ở lại vì không biết là của em nào.
   - Không so được ý kiến với kết quả học của từng em, chỉ so được theo lớp và chương.
10. Mở và tắt phiếu của một lớp đều ghi vào Nhật ký.

**Mức 5 phiếu** tính cho đúng nhóm đang xem: một chương của một lớp có 4 phiếu thì không hiện, dù cả khối có 100. Khi kết quả cả khối mà trừ đi các lớp đã hiện ra được một lớp chưa đủ 5 phiếu, thì cũng không được hiện con số làm lộ lớp đó: màn cả khối ghi rõ gồm những lớp nào.

## Phiếu riêng của trường

Chủ dự án yêu cầu và duyệt ngày 2026-12-31. Trường tự soạn câu hỏi, tách hẳn với phiếu cuối chương. Phiếu cuối chương không cho sửa, vì hỏi giống nhau thì mới so được giữa các chương và các trường. Mọi luật ở mục "Đã chốt" vẫn áp dụng: có thầy cô, chỉ để nghiên cứu, ẩn danh, từ 5 phiếu mới hiện.

**Soạn**

11. Mỗi phiếu có tên và 1 tới 10 câu. Mỗi câu thuộc một trong ba loại: Có / Không, chọn một, chọn nhiều. Hai loại sau có 2 tới 8 đáp án do trường viết.
12. Ô "Khác..." bật cho từng câu chọn một hoặc chọn nhiều, em gõ tối đa 100 chữ.
13. Đang mở thì chưa sửa được, phải tắt ở mọi lớp trước. Có phiếu trả lời đầu tiên là khóa câu hỏi hẳn, muốn đổi thì nhân bản thành phiếu mới.
14. Mở và tắt theo từng lớp, vẫn xác nhận hai điều như phiếu cuối chương. Tạo, mở, tắt, xóa đều vào Nhật ký.
15. Màn soạn nhắc đừng hỏi điều riêng tư. Web không tự nhận ra được hết, nên đây là trách nhiệm của trường.

**Học sinh thấy gì**

16. Lời mời là một **hộp giữa màn hình ở Trang chủ**, không bao giờ hiện trong bài học. Câu hỏi hiện ngay trong hộp đó.
17. Trên lời mời có hình do trường chọn: mèo con năn nỉ (mặc định), robot, GIF trường tải lên, hoặc không hình. Hình chỉ có ở lời mời, không có cạnh câu hỏi, để không làm lệch câu trả lời.
18. Ba lựa chọn: Trả lời, Để sau (lần đăng nhập sau hỏi lại), Không trả lời phiếu này (không hỏi nữa). Mèo thì năn nỉ, nhưng nút từ chối phải luôn nhìn thấy và bấm được.
19. Mỗi lúc chỉ một hộp. Có cả phiếu cuối chương lẫn phiếu của trường thì hỏi phiếu cuối chương trước. Hộp mời vào Playground được ưu tiên hơn cả hai.
20. Dưới ô "Khác..." ghi rõ: thầy cô đọc được chữ em viết, đừng ghi tên hay số điện thoại.

**Ô "Khác..."**

21. Máy chủ từ chối chữ có số điện thoại, email hay đường dẫn, và nói em sửa lại.
22. Web nhắc ngay khi đang gõ và chưa cho đi tiếp. Câu em viết lưu riêng, không nối được với các câu trả lời khác của cùng một em. Hiện theo bảng chữ cái, không theo thứ tự gửi.
23. Quản trị xóa được câu không phù hợp. Xóa thì vẫn giữ số đếm "Khác".

**GIF trường tải lên**

24. Tối đa 2 MB, chỉ nhận GIF, PNG, WebP. Máy chủ xét nội dung tệp chứ không tin tên tệp. Không nhận SVG vì có thể chứa mã.
25. Phát từ chính máy chủ của mình, chỉ người của trường đó xem được. Trường chịu trách nhiệm về bản quyền, không dùng ảnh học sinh.

Lưu theo từng câu, đếm số lần chọn mỗi đáp án của mỗi lớp. **Không** lưu tổ hợp cả phiếu như phiếu cuối chương: nhiều câu tự soạn ghép lại thì đủ để đoán ra một em.

Ảnh mẫu: `docs/mau/phieu-rieng/index.html`. Hình mèo `meo.svg` tự vẽ cho dự án, không vướng bản quyền.

## Mã hiện có gì

| Thứ | Ở đâu |
|---|---|
| Bảng `survey_done`, `opinions`, cột `classes.survey_open` | `apps/api/db/schema.sql`, và `upgrade` trong `apps/api/src/db.ts` |
| Nhận phiếu, mở và tắt cho lớp | `apps/api/src/surveys.ts` |
| Có chương nào cần hỏi không | `Progress.survey`, tính ở `apps/api/src/progress.ts`. Màn điểm chương và Trang chủ cùng đọc số này |
| Hộp hỏi, dùng chung cho mọi loại phiếu | `apps/web/src/app/AskBox.tsx` |
| Lúc nào thì hỏi, hỏi phiếu nào | `apps/web/src/app/Ask.tsx`. Vào Trang chủ là hỏi lại máy chủ, vì thầy cô có thể vừa mở phiếu |
| Nhớ em bấm Để sau | `apps/web/src/data/putOff.ts`, quên khi đăng xuất |
| Mèo con | `apps/web/src/pictures/kitten.svg`. Thêm `#still` vào địa chỉ thì đứng yên |
| Nút mở, tắt cho lớp | `apps/web/src/screens/admin/SurveyBox.tsx`. Bước xác nhận dùng chung ở `Confirm.tsx` |
| Phiếu của trường: luật dùng chung cho máy chủ, màn soạn và bản dùng thử | `packages/contracts/src/poll.ts`, hàm thuần |
| Phiếu của trường: bảng `polls`, `poll_pictures`, `poll_classes`, `poll_done`, `poll_votes`, `poll_others` | `apps/api/src/polls.ts`, bài thử ở `polls.test.ts` |
| Danh sách, mở cho lớp, màn soạn | `apps/web/src/screens/admin/Polls.tsx`, `PollEditor.tsx` |
| Phiếu của trường trong hộp hỏi, và Xem thử | `apps/web/src/app/PollBox.tsx`. Khu quản trị nhận nó từ `App.tsx`, vì các màn không biết nhau |
| Giữ lời hứa ẩn danh | Bài thử trong `apps/api/src/surveys.test.ts`. Thêm cột vào `opinions` là bài thử hỏng, có chủ ý |

| Luật chung của các màn kết quả: mức 5 phiếu, cần để ý, thứ tự danh sách | `packages/contracts/src/report.ts`, hàm thuần, máy chủ và bản dùng thử dùng chung |
| Đọc kết quả học từ cơ sở dữ liệu, rồi tính | `apps/api/src/effect.ts` đọc, `learned.ts` tính. Đo: khối 504 em với 55.000 lượt trả lời hết 156 ms |
| Kết quả hai loại phiếu | `/school/opinions` ở `surveys.ts`, `/school/polls/:id/result` ở `polls.ts` |
| Các màn | `apps/web/src/screens/admin/`: `Effect.tsx`, `Opinions.tsx`, `ClassLearning.tsx`, `StudentLearning.tsx`, `PollResults.tsx` |
| Tệp Excel | `report.ts` xếp dòng, `xlsx.ts` ghi tệp, đều chạy trong trình duyệt |
| Số liệu bịa của bản dùng thử | `apps/web/src/data/fakeReports.ts`, và `samplePoll` ở `fakePolls.ts`. Không có trong bản phát hành |

**Mức 5 phiếu chặn ở máy chủ, không phải ở web.** Thêm lệnh mới trả về kết quả phiếu thì phải đi qua `votesToShow`.

**Mức 5 phiếu chưa che được hai trường hợp:**

- Mở kết quả nhiều lần trong lúc các em đang trả lời: từ phiếu thứ 6, so hai lần xem là biết phiếu vừa thêm chọn gì. Ai đứng cạnh em lúc đó thì đoán ra được.
- Cả lớp chọn giống hệt nhau thì biết em nào cũng chọn như vậy.

Chủ dự án biết hai trường hợp này và quyết định ngày 2026-12-31: không bắt tắt phiếu rồi mới xem được kết quả.

## Màn cho nhà trường

| Màn | Có gì |
|---|---|
| Hiệu quả, tab Học tập | Bốn con số ứng với bốn mục tiêu, số em học mỗi tuần, bảng theo chương, câu nhiều em vướng, tải Excel |
| Hiệu quả, tab Ý kiến | Bốn câu của một chương, theo khối hoặc lớp |
| Một lớp, tab Học tập | Từng em học tới đâu, lần học gần nhất, đúng lần đầu, sao, điểm chương. Ai cần để ý thì lên đầu |
| Một lớp, tab Quản lý | Màn quản lý tài khoản |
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
| 1. Ảnh | E1 | Ảnh phiếu ý kiến | Đã duyệt |
| | E2 | Ảnh các màn cho nhà trường | Đã duyệt |
| 2. Phiếu | E3 | Bảng lưu phiếu, lệnh gửi phiếu, mở và tắt cho từng lớp | Đã gộp |
| | E4 | Màn phiếu trên web, thẻ mời ở Trang chủ, tự gửi lại khi mất mạng | Đã gộp |
| 3. Màn cho trường | E5 | Tiến độ từng lớp | Đã gộp |
| | E6 | Kết quả từng lớp, câu nhiều em vướng | Đã gộp |
| | E7 | Trang học tập của một em | Đã gộp |
| | E8 | Kết quả phiếu | Đã gộp |
| | E9 | Màn Hiệu quả | Đã gộp |
| | E10 | Tải báo cáo ra Excel | Đã gộp |
| 4. Đo chắc hơn | E11 | Sửa ngân hàng câu ôn dễ đoán: 145 trên 240 câu có đáp án đúng là câu dài nhất. Chưa xong thì điểm chương chưa đáng tin | |
| | E12 | Ghi mỗi bài ứng với bài nào ở môn Khoa học tự nhiên, Toán, Vật lí | |
| | E13 | Vài câu hỏi trước chương, để so trước và sau | |
| | E14 | Báo cáo gộp mọi trường cho chủ dự án, không có tên học sinh | |
| 5. Phiếu của trường | E15 | Ảnh mẫu phiếu riêng của trường | Đã duyệt |
| | E16 | Máy chủ: lưu phiếu, mở tắt theo lớp, nhận câu trả lời, GIF | Đã gộp |
| | E17 | Màn soạn và xem thử | Đã gộp |
| | E18 | Hộp mời và trả lời của học sinh. Đổi thẻ mời của phiếu cuối chương thành hộp này | Đã gộp |
| | E19 | Kết quả, làm chung với E8 | Đã gộp |

## Ảnh mẫu

Mở `docs/mau/hieu-qua/index.html` bằng trình duyệt, bấm qua lại được, cần `npm ci` trước. Ảnh ở `docs/mau/hieu-qua/anh`. Mọi học sinh và số liệu trong đó là bịa.
