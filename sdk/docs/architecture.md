# Kiến trúc

```mermaid
flowchart LR
  subgraph page[Trang web, luồng chính]
    blocks[Khối Blockly] -->|sinh code| code[Code JavaScript]
    typed[Code tay] --> code
    runner[ProgramRunner] <--> client[SimulationClient]
    view[Three.js] 
  end
  subgraph student[Worker của học sinh, tạo mới mỗi lần chạy]
    program[Chương trình] --> api[RobotApi]
  end
  subgraph sim[Worker mô phỏng]
    session[SimSession: kiểm tra lệnh, giữ thời gian] --> robot[BipedRobot / ArmsRobot]
    robot --> mujoco[MuJoCo WASM]
    robot --> policy[Policy ONNX]
  end
  code --> runner --> program
  api -->|lệnh| runner
  client <-->|lệnh, kết quả| session
  session -->|vị trí, tối đa 60 lần/giây| view
```

## Chu kỳ thời gian

| Tên | Robot chân | Robot tay |
|---|---|---|
| `physics_dt` | 1 ms | 2 ms |
| `policy_dt` | 20 ms (50 Hz, đúng lúc train) | không có policy |
| Nhịp mô phỏng (`TICK_SECONDS`) | 20 ms | 20 ms |
| Gửi vị trí sang trang | sau mỗi nhịp, cách nhau ít nhất 15 ms | như bên |
| Vẽ | theo màn hình, nội suy giữa hai khung hình | như bên |

## Điều luôn phải đúng

1. **Một nguồn sự thật về lệnh.** `COMMANDS` định nghĩa mọi lệnh. Khối, code tay và kiểm thử đều đi qua `RobotApi` rồi `validateCommand`.
2. **Thời gian chỉ trôi khi có lệnh đang chạy.** Cùng cảnh, seed và chuỗi lệnh cho cùng kết quả, dù máy nhanh hay chậm.
3. **Mỗi lúc chỉ một lệnh có thời lượng.** Lệnh thứ hai bị từ chối với `BUSY`, thường do quên `await`.
4. **Không có NaN tới động cơ.** Giá trị hỏng bị chặn ở `validateCommand`, vận tốc khớp bất thường làm phiên dừng với `PHYSICS_ERROR`.
5. **`reset(seed)` xóa sạch:** dữ liệu MuJoCo, lịch sử 10 bước của policy, bộ lọc, hàng đợi trễ, bộ sinh số ngẫu nhiên, đồng hồ, bản ghi.
6. **Policy và cấu hình là một bộ.** `walk_policy.json` có mã CRC của hai file ONNX. Lệch thì không nạp.

## Khi giá trị sai thì sao

| Trường hợp | Hành vi |
|---|---|
| NaN, Infinity, sai kiểu, thiếu tham số | Từ chối, `INVALID_VALUE`, robot không động |
| Vận tốc hoặc góc khớp vượt giới hạn | Kẹp về biên, gửi cảnh báo `CLAMPED` |
| Quãng đường, tọa độ, thời gian vượt giới hạn | Từ chối, `INVALID_VALUE` |
| Tay không với tới | Kiểm tra trước khi động, `UNREACHABLE` kèm gợi ý |
| Robot ngã, vật lý mất ổn định | Dừng phiên, phải `reset` |
| Code lặp vô tận không nghỉ | Tắt Worker sau 2 giây, `STUDENT_TIMEOUT` |
| Lặp có `await` nhưng không có lệnh nào tốn thời gian | Dừng sau 2.000 lần gọi, `NO_PROGRESS` |
| Chạy quá 180 giây mô phỏng | `TIMEOUT` |

## Dữ liệu qua lại giữa các Worker

| Dữ liệu | Chủ sở hữu | Tần suất | Cách gửi |
|---|---|---|---|
| Lệnh và kết quả | bên gửi | theo chương trình | `postMessage` |
| Vị trí để vẽ, khoảng 0,6 KB | chuyển hẳn sang trang | tối đa khoảng 60 lần/giây | transfer, không sao chép |
| Bản ghi cả lần chạy | Worker mô phỏng | một lần, khi kết thúc | `postMessage` |

## Lý do chọn

- **Học sinh không thấy vật lý.** `moveBy`, `turnBy` tự bù sai số, `moveGripperTo` tự tính góc khớp và đường đi.
- **Không dùng SharedArrayBuffer.** Mỗi khung hình chỉ khoảng 0,6 KB, còn SharedArrayBuffer đòi máy chủ bật cross-origin isolation, nhiều trường không cấu hình được.
- **Tay dùng động học ngược**, vì repo tay không kèm policy đã train.
- **Robot nhập thẳng từ file gốc** bằng `tools/import_robots.py`: MJCF của robot chân, URDF của robot tay. Khớp, khối lượng, quán tính trùng file gốc. Lưới STL (74 MB) được bỏ mặt khuất và giảm tam giác để tải nhanh, còn khoảng 1 MB khi nén. Script đo lại từng bộ phận, chỗ thủng không quá 0,25% bề mặt.
- **URDF tay được thêm** động cơ, điểm đầu kẹp, và cột đỡ cùng bàn trong `packages/sim-core/src/arms/scene.ts`, vì URDF không có những thứ này.
- **Hai robot riêng.** Tay và chân gắn cùng một vị trí trên thân, nên chưa thể ghép thành humanoid nếu không có thiết kế và policy mới.
