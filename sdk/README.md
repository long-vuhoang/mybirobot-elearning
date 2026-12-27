# mybirobot_sdk

Mô phỏng robot MyBipedal trên trình duyệt để dạy lập trình robot, không cần GPU và không cần cài đặt.

- **Robot chân** đi bằng policy đã train sẵn trong `Mybipedal-deploy`.
- **Robot tay** gắn trên cột, đứng trước bàn: vẫy chào, đưa tay tới vật, kẹp, nâng. Học sinh chỉ gọi lệnh, SDK tự tính góc khớp.
- **Khối lệnh và code tay** dùng chung một bộ lệnh.

Cả hai robot nhập thẳng từ MJCF và URDF gốc, có vỏ thật. SDK chỉ dành cho mô phỏng, không điều khiển robot thật.

## Chạy thử

Cần Node 22.18 trở lên.

```bash
npm install
npm run dev     # mở phòng lab mẫu trên trình duyệt
npm test        # kiểm tra kiểu, build và toàn bộ kiểm thử; kết quả ghi vào test-results/
```

## Học sinh viết gì

```js
await robot.start();
await robot.moveGripperTo("left", "cube");
await robot.closeGripper("left");
await robot.moveGripperBy("left", 0, 0, cm(12));
```

## Muốn làm gì thì xem ở đâu

| Việc | Xem |
|---|---|
| **Đổi, thêm, xóa bài học** | [docs/doi-bai-hoc.md](docs/doi-bai-hoc.md) |
| Bài nào dùng khối nào, lệnh nào | [docs/lesson-map.md](docs/lesson-map.md) (sinh tự động) |
| Nhúng vào web lớn | [docs/integration.md](docs/integration.md) |
| Hiểu cách hoạt động | [docs/architecture.md](docs/architecture.md) |
| Những chỗ dễ sai nhất | [docs/known-risks.md](docs/known-risks.md) |

## Các gói

| Gói | Việc | Phụ thuộc |
|---|---|---|
| `packages/mybirobot-sdk` | Danh sách lệnh, kiểm tra giá trị, API cho học sinh, điều khiển Worker | Không |
| `packages/sim-core` | MuJoCo, policy, điều khiển tay và chân, chạy trong Worker | mybirobot-sdk |
| `packages/blockly-bridge` | Khối kéo thả sinh ra lệnh SDK | mybirobot-sdk, Blockly |
| `packages/viewer-adapter` | Nội suy vị trí và dựng hình bằng Three.js | mybirobot-sdk |
| `packages/lessons` | Nội dung bài học, điều kiện đạt, lời giải để kiểm thử | mybirobot-sdk |
| `examples/minimal-web` | Trang web mẫu ghép tất cả lại | Tất cả |
