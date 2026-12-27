# Việc cần sửa trong SDK

Không sửa trực tiếp trong các gói SDK. Mỗi việc dưới đây chờ dự án duyệt.

| Việc | Vì sao | Khi nào cần | Trạng thái |
|---|---|---|---|
| `color` của khối nhận mã màu (`packages/blockly-bridge/src/blocks.ts`) | Màu khối theo thiết kế: `--block-start`, `--block-move`, `--block-turn` | Giai đoạn 3 | Chờ duyệt |
| `blockly-bridge` chạy được trong Node | Máy chấm phải tự sinh code từ khối | Giai đoạn 4, có thể thay bằng bước đóng gói esbuild | Chờ duyệt |
| `init` nhận địa chỉ gói policy (`packages/sim-core/src/worker.ts`) | Đang cố định một policy | Khi có từ hai policy trở lên | Chờ duyệt |
