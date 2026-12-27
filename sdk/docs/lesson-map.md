# Bản đồ bài học

> File này được sinh tự động bằng `npm run docs`. Đừng sửa tay. Muốn đổi bài, xem [doi-bai-hoc.md](doi-bai-hoc.md).

## Bài → khối → lệnh

| Bài | Tên | Trạng thái | Cảnh | Khối đưa cho học sinh | Lệnh SDK trong lời giải | File |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Robot này là ai? | Mới có nội dung | – | – | – | `catalog/cap1.ts` |
| 1.2 | Bật robot đúng cách | Chạy được | robot chân | `robot_start`, `robot_move`, `robot_wait` | `start`, `moveBy` | `catalog/cap1.ts` |
| 1.3 | Đi tới lá cờ | Chạy được | robot chân, cờ | `robot_start`, `robot_move`, `robot_turn` | `start`, `moveBy`, `turnBy` | `catalog/cap1.ts` |
| 1.4 | Đi hình vuông | Chạy được | robot chân | `robot_start`, `controls_repeat_ext`, `robot_move`, `robot_turn` | `start`, `moveBy`, `turnBy` | `catalog/cap1.ts` |
| 1.5 | Tới gần thì dừng | Chạy được | robot chân, cờ | `robot_start`, `controls_whileUntil`, `logic_compare`, `robot_goal`, `math_number`, `robot_move` | `start`, `getGoal`, `moveBy` | `catalog/cap1.ts` |
| 1.6 | Điều gì làm robot ngã? | Chạy được | robot chân | `robot_start`, `robot_move` | `start`, `moveBy` | `catalog/cap1.ts` |
| T1 | Robot chào bạn | Chạy được | robot tay | `robot_start`, `arm_wave`, `robot_wait` | `start`, `wave` | `catalog/cap1.ts` |
| T2 | Đưa tay, kẹp, mở | Chạy được | robot tay | `robot_start`, `arm_move_to_point`, `arm_move_by`, `arm_close`, `arm_open`, `arm_home` | `start`, `moveGripper`, `closeGripper`, `openGripper`, `home` | `catalog/cap1.ts` |
| T3 | Nhặt khối vuông | Chạy được | robot tay, cube | `robot_start`, `arm_move_to_object`, `arm_close`, `arm_open`, `arm_move_by` | `start`, `moveGripperTo`, `closeGripper`, `moveGripperBy` | `catalog/cap1.ts` |
| 2.1 | Khớp xoay bao nhiêu? | Chạy được | robot chân, treo dây | `robot_start`, `leg_joint`, `robot_wait` | `start`, `setJoint` | `catalog/cap2.ts` |
| 2.2 | Lò xo và giảm chấn | Mới có nội dung | – | – | – | `catalog/cap2.ts` |
| 2.3 | Robot cảm thấy gì? | Mới có nội dung | – | – | – | `catalog/cap2.ts` |
| 2.4 | Lệnh khác kết quả | Chạy được | robot chân, cờ | `robot_start`, `robot_velocity`, `robot_wait`, `robot_stop`, `robot_sensor`, `show_number` | `start`, `setVelocity`, `wait`, `stop` | `catalog/cap2.ts` |
| 2.5 | Tự sửa đường đi | Chạy được | robot chân, cờ, lỗi cài sẵn | `robot_start`, `controls_whileUntil`, `controls_ifelse`, `logic_compare`, `robot_goal`, `math_number`, `robot_velocity`, `robot_wait`, `robot_stop` | `start`, `getGoal`, `setVelocity`, `wait`, `stop` | `catalog/cap2.ts` |
| 2.6 | Chấm điểm cho robot | Mới có nội dung | – | – | – | `catalog/cap2.ts` |
| 2.7 | Phòng phá hoại | Chạy được | robot chân | `robot_start`, `robot_velocity`, `robot_wait`, `robot_stop`, `robot_sensor`, `show_number` | `start`, `setVelocity`, `wait`, `stop` | `catalog/cap2.ts` |
| 2.8 | Bác sĩ robot | Mới có nội dung | – | – | – | `catalog/cap2.ts` |
| T4 | Nâng khay bằng hai tay | Chạy được | robot tay, tray | `robot_start`, `arm_move_to_object`, `arm_close`, `arm_open`, `arm_move_by`, `robot_wait` | `start`, `moveGripperTo`, `closeGripper`, `moveGripperBy`, `wait` | `catalog/cap2.ts` |
| T5 | Tự nghĩ ra tư thế | Chạy được | robot tay | `robot_start`, `arm_joint`, `arm_home`, `robot_wait`, `controls_repeat_ext` | `start`, `setJoint`, `home` | `catalog/cap2.ts` |
| 3.1 | Từ khối lệnh sang code | Chạy được | robot chân | code tay | `start`, `moveBy`, `turnBy` | `catalog/cap3.ts` |
| 3.2 | Robot thấy 42 con số | Mới có nội dung | – | – | – | `catalog/cap3.ts` |
| 3.3 | Viết bộ điều khiển PD | Mới có nội dung | – | – | – | `catalog/cap3.ts` |
| 3.4 | Bộ điều khiển đi tới đích | Chạy được | robot chân, cờ | code tay | `start`, `getGoal`, `setVelocity`, `wait`, `stop` | `catalog/cap3.ts` |
| 3.5 | Viết hàm phần thưởng | Mới có nội dung | – | – | – | `catalog/cap3.ts` |
| 3.6 | Tự train con lắc | Mới có nội dung | – | – | – | `catalog/cap3.ts` |
| 3.7 | Khoảng cách mô phỏng và đời thật | Mới có nội dung | – | – | – | `catalog/cap3.ts` |
| 3.8 | Đồ án: đưa robot vào thế giới lạ | Mới có nội dung | – | – | – | `catalog/cap3.ts` |

## Lệnh SDK → bài dùng tới

| Lệnh | Việc | Robot | Làm thời gian trôi | Khối gọi lệnh này | Bài |
| --- | --- | --- | --- | --- | --- |
| `start` | Khởi động robot, đưa về tư thế sẵn sàng | chân, tay | có | `robot_start` | 1.2, 1.3, 1.4, 1.5, 1.6, T1, T2, T3, 2.1, 2.4, 2.5, 2.7, T4, T5, 3.1, 3.4 |
| `wait` | Chờ | chân, tay | có | `robot_wait` | 2.4, 2.5, 2.7, T4, 3.4 |
| `moveBy` | Đi tới hoặc lùi một quãng, tự sửa sai số | chân | có | `robot_move` | 1.2, 1.3, 1.4, 1.5, 1.6, 3.1 |
| `turnBy` | Xoay một góc, tự sửa sai số. Dương là xoay trái | chân | có | `robot_turn` | 1.3, 1.4, 3.1 |
| `setVelocity` | Đặt vận tốc, robot giữ tới khi có lệnh khác | chân | không | `robot_velocity` | 2.4, 2.5, 2.7, 3.4 |
| `stop` | Dừng di chuyển | chân | có | `robot_stop` | 2.4, 2.5, 2.7, 3.4 |
| `getGoal` | Khoảng cách và hướng tới đích | chân | không | `robot_goal` | 1.5, 2.5, 3.4 |
| `moveGripper` | Đưa tay kẹp tới tọa độ trên bàn | tay | có | `arm_move_to_point` | T2 |
| `moveGripperTo` | Đưa tay kẹp tới một vật | tay | có | `arm_move_to_object` | T3, T4 |
| `moveGripperBy` | Dời tay kẹp so với chỗ đang đứng | tay | có | `arm_move_by` | T3, T4 |
| `closeGripper` | Kẹp lại | tay | có | `arm_close` | T2, T3, T4 |
| `openGripper` | Mở kẹp | tay | có | `arm_open` | T2 |
| `wave` | Vẫy tay chào | tay | có | `arm_wave` | T1 |
| `home` | Đưa hai tay về tư thế sẵn sàng | tay | có | `arm_home` | T2, T5 |
| `getObject` | Tọa độ của một vật trên bàn | tay | không | `arm_object_position` | – |
| `setJoint` | Xoay một khớp tới góc cho trước | chân, tay | có | `leg_joint`, `arm_joint` | 2.1, T5 |
| `setPose` | Xoay nhiều khớp cùng lúc | chân, tay | có | – | – |
| `getState` | Đọc trạng thái robot | chân, tay | không | `robot_sensor` | – |

## Khối → bài dùng tới

| Khối | Chữ trên khối | Bài |
| --- | --- | --- |
| `robot_start` | khởi động robot | 1.2, 1.3, 1.4, 1.5, 1.6, T1, T2, T3, 2.1, 2.4, 2.5, 2.7, T4, T5 |
| `robot_wait` | chờ ▢ giây | 1.2, T1, 2.1, 2.4, 2.5, 2.7, T4, T5 |
| `robot_move` | đi ▢ ▢ cm | 1.2, 1.3, 1.4, 1.5, 1.6 |
| `robot_turn` | xoay ▢ ▢ độ | 1.3, 1.4 |
| `robot_velocity` | đặt vận tốc: tới ▢ cm/s, xoay trái ▢ độ/s | 2.4, 2.5, 2.7 |
| `robot_stop` | dừng lại | 2.4, 2.5, 2.7 |
| `robot_goal` | ▢ | 1.5, 2.5 |
| `robot_sensor` | ▢ | 2.4, 2.7 |
| `leg_joint` | xoay khớp ▢ tới ▢ độ | 2.1 |
| `arm_wave` | vẫy tay ▢ | T1 |
| `arm_home` | đưa hai tay về chỗ sẵn sàng | T2, T5 |
| `arm_move_to_object` | đưa tay ▢ tới ▢ | T3, T4 |
| `arm_move_to_point` | đưa tay ▢ tới x ▢ y ▢ z ▢ cm | T2 |
| `arm_move_by` | dời tay ▢ ▢ ▢ cm | T2, T3, T4 |
| `arm_close` | kẹp tay ▢ | T2, T3, T4 |
| `arm_open` | mở tay ▢ | T2, T3, T4 |
| `arm_object_position` | vị trí ▢ của ▢ (cm) | – |
| `arm_joint` | xoay khớp ▢ tới ▢ độ | T5 |
| `show_number` | hiện ▢ | 2.4, 2.7 |
