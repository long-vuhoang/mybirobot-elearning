# Việc cần sửa trong SDK

Không sửa trực tiếp trong các gói SDK. Mỗi việc dưới đây chờ dự án duyệt.

| Việc | Vì sao | Khi nào cần | Trạng thái |
|---|---|---|---|
| `color` của khối nhận mã màu (`packages/blockly-bridge/src/blocks.ts`) | Màu khối theo thiết kế: `--block-start`, `--block-move`, `--block-turn` | Giai đoạn 3 | Không cần nữa. Web tự gán màu ở `apps/web/src/lab3d/blockColors.ts` |
| `blockly-bridge` chạy được trong Node | Máy chấm phải tự sinh code từ khối | Giai đoạn 4, có thể thay bằng bước đóng gói esbuild | Chờ duyệt |
| `init` nhận địa chỉ gói policy (`packages/sim-core/src/worker.ts`) | Đang cố định một policy | Khi có từ hai policy trở lên | Chờ duyệt |
| Bài 2.8 và 3.8 có cảnh với lỗi ẩn (`packages/lessons/src/catalog`) | Hai bài Bác sĩ robot và Đồ án: thế giới lạ chưa chạy được | Trước khi phát hành chương 5 của THCS và THPT | Chờ duyệt |
| Lưới hai robot bị thủng (`packages/sim-core/assets/biped.xml`, `arms.xml`, `sdk/tools/import_robots.py`) | `simplify_quadric_decimation` ép mỗi bộ phận xuống 3.000 tam giác làm mất 4,6% bề mặt ở `hip_yaw_link`, 13% ở thân. Robot tay cũng vậy: 12,5% ở đế bàn kẹp, 4,2% ở `hip_yaw_link`. Thay bằng cách giảm có giữ mép của PyMeshLab, 4.500 tam giác: còn 0,2%. Đã thử với robot chân: vật lý trùng từng số, tệp từ 1,0 thành 1,6 MB, robot từ 40.000 thành 60.000 tam giác | Chủ dự án báo ngày 2026-12-28 | Chờ duyệt |
