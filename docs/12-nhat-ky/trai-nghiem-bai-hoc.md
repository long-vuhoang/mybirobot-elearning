# Ticket: trải nghiệm bài học

Mục lục: [docs/12](../12-nhat-ky-ticket.md).

Chủ dự án yêu cầu ngày 2026-12-28, theo mẫu Brilliant. Làm lần lượt, mỗi ticket một nhánh, duyệt xong mới sang ticket sau. Cột Module là phạm vi dự kiến, chưa phải phê duyệt.

| Ticket | Làm gì | Module | Trạng thái |
|---|---|---|---|
| T1. Viền xanh và rê chuột | Đúng thì viền xanh lá bao quanh bài. Nút ở đáy đổi khi rê chuột | `web/player` | Xong, đã duyệt |
| T2. Âm thanh trong bài | Chọn đáp án: "tạch" nhẹ. Sai: tiếng bụp mềm. Bấm Tiếp tục: búng tay nhẹ và trầm. Đúng: giữ ting ting | `web/celebrate`, `web/player`, `web/screens/lesson`, `rules` | Xong, đã duyệt |
| F1. Sửa: chuyển câu quá nhanh | Câu mới đang hiện ra khi tiếng búng tay chưa dứt. Cho câu cũ mờ đi trước, rồi câu mới trượt từ mép phải vào | `web/player` | Xong, đã duyệt |
| F2. Sửa: học ngay từ Trang chủ | Mỗi bài trong ngăn xếp chương có nút vào học hoặc học lại, không phải qua Lộ trình. Rê chuột hiện khung mô tả: hình động, bài để làm gì, học xong làm được gì | `web/screens/home`, `contracts`, `rules`, `content/lop5`, `content/thcs`, `content/thpt` | Xong, đã duyệt. Mới có ba bài có hình động, 71 bài còn lại dùng hình tĩnh. Mô tả chưa có người chuyên môn đọc lại |
| F3. Vào bài | Thanh tải bắt mắt và tiếng búng tay mỗi lần vào bài, bằng đường nào cũng vậy | `web/screens/lesson` | Xong, đã duyệt |
| F4. Hỏi trước khi thoát | Bấm X, Quay lại hoặc tải lại trang giữa bài thì hỏi lại có muốn thoát không | `web/screens/lesson` | Xong, đã duyệt |
| F5. Phần 3D tải sau câu hỏi | Màn câu hỏi hiện trọn rồi mới tải phần nặng. Phần 1: tải trước robot ở bài lý thuyết. Phần 2: khung 3D và robot trong chính bài 3D | Phần 1 `web/screens/lesson`, phần 2 thêm `web/lab3d` | Xong, đã duyệt |
| F6. Rê chuột vào bài | Chữ chuyển vàng, viền có hào quang nhạt dần. Áp dụng ở Trang chủ và Lộ trình | `web/screens/home`, `web/screens/path` | Xong, đã duyệt |
| T3. Tính XP | Công thức XP, chỗ lưu, API giả. Chưa có giao diện | `contracts`, `scoring`, `web/data`, `api`, `rules` | Xong, đã duyệt |
| T4. XP nhảy số trong bài | Góc phải, tăng từng 1 kèm tiếng domino. Lớp riêng, sang câu mới vẫn chạy tiếp | `web/celebrate`, `web/screens/lesson` | Xong, đã duyệt |
| F7. Bóng đèn gợi ý | Gợi ý mở bằng bóng đèn vàng ở góc phải màn hỏi. Nút Em chưa biết thành bỏ qua câu, không có XP | `web/player` | Xong, đã duyệt |
| F8. Ngưỡng qua bài, ôn lại không cộng XP thật | Đủ 50% điểm câu bắt buộc mới mở bài sau, người soạn đặt được ngưỡng riêng và câu hỏi thêm. Chưa đủ thì làm lại câu còn thiếu. Câu bỏ qua được ghi lại và không sáng vạch. Ôn lại bài đã xong: số vẫn nhảy, XP thật không đổi. Biểu tượng XP là ngôi sao bốn cánh màu xanh lá | `contracts`, `scoring`, `ui`, `rules`, `web/data`, `web/player`, `web/screens/lesson` | Xong, đã duyệt. Chưa bài nào dùng `bonus` hay `passPercent` |
| F9. Học lại thành Ôn lại | Đổi chữ ở mọi nút và câu nhắc | `web/screens/home`, `web/screens/path`, `web/screens/lesson` | Xong, đã duyệt |
| T5. Màn kết thúc bài | XP chạy lên, rồi một câu cổ vũ ngẫu nhiên. Dùng cho cả bài lý thuyết và thực hành. Ôn lại thì báo đã có XP | `web/screens/lesson`, `web/app` | Xong, đã duyệt |
| T6. Màn chuỗi ngày | Bài đầu tiên trong ngày: hiện chuỗi tăng 1 và các ngày trong tuần | `web/screens/lesson`, `web/data` | Xong, đã duyệt |
| T7. Bảng xếp hạng | Màn xem hạng theo XP | `contracts`, `web/data`, `api`, `rules`, `web/app`, `web/shell`, module mới `web/screens/rank` | Xong, đã duyệt. Bạn cùng lớp là dữ liệu giả ở `web/data/rank.ts`, bỏ khi có máy chủ |
| T8. Hiệu ứng lên hạng | Sau màn kết thúc bài, nếu lên hạng: khung nhìn lia theo tên học sinh đi lên | `web/rank` mới, `web/screens/rank`, `web/screens/lesson`, `web/celebrate`, `rules` | Xong, đã duyệt. Tới hạng mới thì có pháo giấy, hào quang vàng và câu cổ vũ |
| T9. Tài khoản admin | Tài khoản riêng, mở khóa mọi bài | `contracts`, `web/data`, `web/screens/login`, `api` | Chủ dự án bảo để sau |

Công thức XP ở `docs/06`, cách xếp hạng ở `docs/01`. Ticket nào có giao diện thì gửi ảnh hoặc cho chủ dự án thử ở http://localhost:4173 trước khi gộp.
