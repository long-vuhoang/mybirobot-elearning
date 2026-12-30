# UI: âm thanh

Mục lục và cách đọc số đo: [docs/05](../05-ui-ux.md).

## Âm thanh

Chủ dự án nghe thử và duyệt từng tiếng ngày 2026-12-30. Tạo bằng Web Audio ở `web/celebrate`, riêng tiếng vỗ tay là bản thu thật nặng 18 KB. Tắt trong Tài khoản thì im ở mọi nơi. Tiếng chỉ kêu khi học sinh làm được một việc hoặc vừa bấm, không kêu khi rê chuột, chuyển màn hay chờ tải.

| Ở đâu | Khi nào | Tiếng |
|---|---|---|
| Trong bài | Chọn đáp án | "Tạch" khẽ |
| | Đúng | Chuông. Đúng liền mấy câu thì giai điệu cao dần, bốn bản. Sai thì về bản đầu, câu bỏ qua không tính |
| | Sai | "Bụp" mềm và trầm |
| | Tiếp tục, Em chưa biết, vào bài | Búng tay nhẹ và trầm |
| | XP tăng thêm 1 | Một quân domino, bắt đầu sau khi chuông kêu xong |
| | Bóng đèn, Kiểm tra | Nút không có tiếng |
| Phòng thực hành | Chạy xong và có sao | Mỗi sao bật ra là một nốt, ba sao có thêm lấp lánh |
| Khối lệnh | Đang kéo | Giấy xẹt theo tay: kéo nhanh thì xẹt dày, đứng tay thì im |
| | Ghép vào khối khác | Hai nốt khớp vào nhau |
| | Tách khỏi khối khác | Bóc giấy, một nốt trầm hơn |
| | Bỏ vào thùng rác | Vò giấy rồi rơi xuống |
| Sau bài học | XP chạy xong | Mộc cầm ba nốt trên nền ấm |
| | Nộp bài ôn chương | Mộc cầm chạy lên, vỗ tay khẽ phía sau. Đây là chỗ duy nhất vỗ tay |
| | Ngọn lửa chuỗi ngày sáng | Lửa bùng, hợp âm ấm |
| | Vượt một bạn trên bảng xếp hạng | Tiếng vút, bạn sau cao hơn bạn trước |
| | Lên hạng | "Ting ting" hai nốt cao, cùng lúc pháo giấy bung |
| Lộ trình | Đường chảy tới nơi, bài mới sáng lên | "Ting" một cái. Sao rơi và pháo giấy thì im |
| Chào và hướng dẫn | Tiếp tục, Quay lại, Bỏ qua, Đã hiểu | Búng tay, như Tiếp tục trong bài |
| Mời vào chơi | Hộp mời hiện ra | Ổ khóa bật, rồi lấp lánh |
| Lắp robot | Gắn khối vỏ, đặt mạch | Nhựa khớp vào nhau |
| | Gắn động cơ | Kim loại, ngân nhẹ |
| | Pin vào khoang | Búng tay |
| | Robot đứng vững | Chuông |
| | Lắp sai điện áp | Nổ kiểu hoạt hình |
| Trang trí | Chọn màu | Giọt nước |
| | Dán sticker | Miết giấy rồi "bụp" êm |
| | Bấm mũi tên đổi robot | Gió lướt dài đúng bằng lúc trượt, tới nơi thì dừng êm |
| | Lưu xong | Lấp lánh |
| Playground | Đếm ngược | Ba tiếng "tút", rồi một tiếng dài |
| | Qua cổng patin | Mỗi cổng liền nhau một nốt cao hơn |
| | Chân chạm đất sau cú nhảy | "Bịch" trầm, êm |
| | Ghi bàn | Bóng chạm lưới, mộc cầm |
| | Ngã hoặc chưa đạt | Ba nốt trầm xuống |

**Tiếng đi cùng hình.** Mỗi tiếng phát trong cùng nhịp với hiệu ứng của nó, kiểm thử ở `apps/web/tests/sync.test.ts` đo từng cặp và cho lệch nhiều nhất vài chục mili giây. Hiệu ứng nào có nhiều nhịp thì hình và tiếng dùng chung một con số, như `STAR_GAP_MS`.

**Nhường loa.** Tiếng chia ba bậc: tiếng bấm, tiếng báo kết quả, tiếng ăn mừng hoặc màn vừa mở. Tiếng bậc bằng hoặc cao hơn vừa lên thì những tiếng đang kêu nhỏ dần còn khoảng một phần năm trong 0,12 giây, rồi trả lại từ từ, không bao giờ tắt phụt. Tiếng bậc thấp vào giữa lúc đó thì tự nhỏ. Bảng bậc ở `MIX` trong `web/celebrate/sounds.ts`.
