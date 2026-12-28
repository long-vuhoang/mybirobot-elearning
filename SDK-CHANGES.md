# Việc cần sửa trong SDK

Không sửa trực tiếp trong các gói SDK. Mỗi việc dưới đây chờ dự án duyệt.

| Việc | Vì sao | Khi nào cần | Trạng thái |
|---|---|---|---|
| `color` của khối nhận mã màu (`packages/blockly-bridge/src/blocks.ts`) | Màu khối theo thiết kế: `--block-start`, `--block-move`, `--block-turn` | Giai đoạn 3 | Không cần nữa. Web tự gán màu ở `apps/web/src/lab3d/blockColors.ts` |
| `blockly-bridge` chạy được trong Node | Máy chấm phải tự sinh code từ khối | Giai đoạn 4, có thể thay bằng bước đóng gói esbuild | Chờ duyệt |
| `init` nhận địa chỉ gói policy (`packages/sim-core/src/worker.ts`) | Đang cố định một policy | Khi có từ hai policy trở lên | Chờ duyệt |
| Bài 2.8 và 3.8 có cảnh với lỗi ẩn (`packages/lessons/src/catalog`) | Hai bài Bác sĩ robot và Đồ án: thế giới lạ chưa chạy được | Trước khi phát hành chương 5 của THCS và THPT | Chờ duyệt |
| Lưới hai robot bị thủng (`packages/sim-core/assets/biped.xml`, `arms.xml`, `sdk/tools/import_robots.py`) | Giảm tam giác làm rách lưới: mất 4,6% bề mặt ở `hip_yaw_link`, 13% ở thân. Bước bỏ mặt khuất cũng xóa nhầm tam giác lớn bị che ở giữa. Đổi sang cách giảm giữ mép của PyMeshLab, xét thêm góc và cạnh, và đo lại chỗ thủng: mọi bộ phận còn dưới 0,25% | Chủ dự án báo ngày 2026-12-28 | Đã sửa, chủ dự án duyệt ngày 2026-12-28. Khối lượng, quán tính, khớp và hình va chạm trùng bản cũ. Trạng thái robot giống hệt từng bit qua lời giải 16 bài. `sdk/tests/golden.json` ghi lại vì nó lưu tâm của lưới vẽ, dịch tối đa 3,7 mm |
