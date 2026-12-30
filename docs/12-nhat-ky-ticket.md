# Nhật ký ticket

Mọi ticket đã làm xong từ 2026-12-28 tới 2026-12-30, chuyển từ `STATUS.md` sang ngày 2026-12-30 cho tệp đó gọn lại. Chỉ mở khi cần tra một việc đã làm thế nào. Việc đang chờ thì ở [STATUS.md](../STATUS.md), lý do từng quyết định ở [DECISIONS.md](../DECISIONS.md).

| Tệp | Ticket |
|---|---|
| [trai-nghiem-bai-hoc.md](12-nhat-ky/trai-nghiem-bai-hoc.md) | T1 tới T9, F1 tới F9: học, XP, chuỗi ngày, xếp hạng |
| [hoc-sinh-moi-robot-playground.md](12-nhat-ky/hoc-sinh-moi-robot-playground.md) | N1 tới N5, R1 tới R6, P1 tới P6 |
| [lap-rap-robot.md](12-nhat-ky/lap-rap-robot.md) | H1, P7, N6, N7, L1 tới L13: lướt chương, joystick, lắp ráp |
| [demo-va-dien-thoai.md](12-nhat-ky/demo-va-dien-thoai.md) | V1 tới V37: demo, khóa Playground, âm thanh, điện thoại, góp ý |

## Phiên 2026-12-29 đã làm gì

- **Ôn chương và kiểm định:** xong cả máy chủ lẫn web (O1, O2, K1, K2).
- **Học sinh mới:** 12 slide chào, mũi tên hướng dẫn bảy chỗ (N1 tới N5).
- **Robot của em:** tô màu, phụ kiện, sticker, cọ vẽ, lưu theo tài khoản (R1 tới R6). Chỉ vào từ Playground.
- **Playground:** bộ mô phỏng riêng ở `game/sim`, bảy trò ở `game/play` (P1 tới P6). Policy đi bộ có sẵn đi được tới 1,6 m/s, nhanh gấp ba mức phòng 3D đang cho.
- **Thanh trên:** thêm mục Playground và đo lại các mốc thu gọn, vừa từ 320 px.

## Phiên 2026-12-28 đã làm gì

- **Xong giai đoạn 3:** robot tay, thanh trượt làm khó robot, tải trước robot.
- **Làm lại phòng 2D** bằng mạng nơ-ron (DQN, PPO) và hình Gymnasium, thêm bài `thpt.c4.b4`.
- **Xong các ticket trải nghiệm bài học:** T1 tới T8 và F1 tới F9 bên dưới. Học sinh giờ có XP, bóng đèn gợi ý, ngưỡng qua bài, màn kết thúc, chuỗi ngày, bảng xếp hạng và hiệu ứng lên hạng.
- **Tách gói `grading`:** web và máy chấm dùng chung một cách tính sao. Cách chấm không đổi, Chrome và Firefox trùng từng số.
