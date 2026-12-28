# 8. mybirobot_sdk và policy

## SDK có gì

| Gói | Việc | Web dùng ở đâu |
|---|---|---|
| `mybirobot-sdk` | Danh sách lệnh, `SimulationClient`, `ProgramRunner` | Phòng 3D |
| `sim-core` | MuJoCo, policy đi bộ, điều khiển tay và chân. Bản Worker và bản Node | Worker mô phỏng, máy chấm |
| `viewer-adapter` | `PoseBuffer` nội suy vị trí, `RobotView` dựng hình bằng three.js | Khung 3D, phát lại |
| `blockly-bridge` | Khối lệnh tiếng Việt sinh ra code | Bài khối lệnh |
| `lessons` | 27 bài, trong đó 16 bài chạy được, và hàm `checkRun` | Cảnh, khối, điều kiện sao 1 |

Hai robot: `biped` (hai chân, đi bằng policy) và `arms` (hai tay, điều khiển bằng động học ngược, không có policy). Hai robot là hai cảnh riêng, chưa ghép thành một humanoid.

Đọc `docs/integration.md`, `docs/architecture.md` và `docs/known-risks.md` trong kho SDK trước khi nối.

## Cấu hình Vite

```ts
worker: { format: 'es' },
optimizeDeps: { exclude: ['@mujoco/mujoco', 'onnxruntime-web'] },
```

Chép `node_modules/blockly/media` vào thư mục tĩnh và truyền đường dẫn `media` cho Blockly, nếu không nó tải hình từ máy chủ ngoài.

## Vòng đời ở trình duyệt

```ts
const simulation = new SimulationClient(new SimWorker(), { onPose, onWarning });
await simulation.init();                         // một lần, tải và nạp engine
const shapes = await simulation.load(scene);     // mỗi khi đổi bài
const programs = new ProgramRunner(simulation, () => new StudentWorker(), { onLog, onWarning });
const report = await programs.run(code, seed);   // tự đưa robot về đầu rồi chạy
const recording = await simulation.getRecording();
const result = checkRun(lesson.play.checks, { scene, report, recording, code });
```

- Giữ một `SimulationClient` cho cả phiên, vì `init` tải 7,7 MB. Rời khu vực 3D quá 5 phút thì gọi `dispose()`.
- `code` của bài khối lệnh lấy từ `generateCode(workspace)`. Học sinh thấy đúng đoạn code đó khi mở "Xem code của các khối".
- `programs.run` không ném lỗi của học sinh. Lỗi nằm trong `report.error`, có `message` tiếng Việt và số dòng. Hiện nguyên câu đó ở dải đáy, và tô dòng lỗi trong trình soạn code.
- Bài có `faultControls` thì hiện thêm thanh trượt để học sinh làm hỏng robot, giá trị đưa vào `scene.faults` rồi `load` lại.
- Seed khi học sinh bấm Chạy: 0. Máy chấm dùng cùng seed.

## Khung 3D

Dùng `PoseBuffer` và `RobotView`. Trục z hướng lên, nên camera cần `up = (0, 0, 1)`.

| Phần | Nền tối | Nền sáng |
|---|---|---|
| Nền và sương mù | `#131618` | `#EAF2FE` |
| Vỏ robot | `#59626B` | `#26282B` |
| Động cơ | `#A4ADB6` | `#6D737B` |
| Cờ, vòng đích | `--force` | `--force` |
| Vệt đường đi trên sàn | `#1187A0` | `#1187A0` |

Màu robot trong SDK đến từ mô hình. Muốn đổi theo nền thì duyệt `view.group` và đặt lại màu vật liệu ở phía web, không sửa SDK. Robot tay có khoảng 98.000 tam giác, nên đặt `setPixelRatio` tối đa 1,5 và chỉ vẽ khi có khung hình mới hoặc góc nhìn đổi.

Camera bám theo robot chân, học sinh kéo để xoay, không cho dời ngang.

## Khối lệnh và trình soạn code

- Hộp khối lấy từ `play.blocks` của bài, bằng `buildToolbox(play.blocks, tên vật nếu có)`.
- Màu khối: SDK đặt bằng số trong `packages/blockly-bridge/src/blocks.ts`. Màu theo thiết kế là `--block-start`, `--block-move`, `--block-turn`. Đổi kiểu của trường `color` để nhận mã màu là một việc sửa SDK, ghi vào `SDK-CHANGES.md`.
- Lưu bản nháp khối hoặc code ở trình duyệt sau mỗi lần sửa, khôi phục khi mở lại bài.
- Trình soạn code: tô màu JavaScript, tự gợi ý các lệnh trong `COMMANDS`, tô dòng lỗi. Tải riêng, chỉ khi bài có `mode: 'code'`.
- Kéo khối trên màn hình cảm ứng chưa được SDK thử. Phải tự thử trên máy tính bảng thật ở giai đoạn 3.

## Chấm lại ở máy chủ

`reference/sdk/regrade.ts` và `program-host.ts` là bản chạy được, kèm kiểm thử. Đặt cả bốn tệp trong `reference/sdk` vào một thư mục của kho có các gói SDK rồi chạy `node --test regrade.test.ts`. Ý chính:

```mermaid
flowchart LR
  A[Tiến trình tin cậy<br/>giữ mô phỏng, tự đo kết quả] -->|code, trả lời lệnh| B[Tiến trình cách ly<br/>chỉ chạy code học sinh]
  B -->|lệnh robot| A
  A --> C[Sao chính thức]
```

Tiến trình cách ly chỉ gửi được lệnh robot. Nó tự báo "xong" hay "đạt" cũng không ảnh hưởng, vì sao được tính từ trạng thái mô phỏng ở tiến trình tin cậy.

Bản đang dùng ở `apps/grader`:

1. Mỗi lần chạy code học sinh là một container mới, dùng xong thì xóa: không mạng, chỉ đọc, không quyền đặc biệt, 1 nhân CPU, 256 MB. Trong đó chỉ có Node và `host.mjs`, không có tệp nào khác của kho, nhất là lời giải.
2. Bài khối lệnh: máy chấm nhận `workspace`, tự sinh code và tự đếm khối. Không dùng code trình duyệt gửi lên. Có khối không thuộc hộp khối của bài thì không có sao.
3. Bài 2D: `cards` và `sliders` chạy thẳng `lab2d` với tham số. Với `code`, container huấn luyện bằng hàm của học sinh và chỉ gửi ra các điểm thưởng theo thứ tự gọi. Máy chấm huấn luyện lại từ đầu bằng đúng những số đó rồi tự đo. Gửi số giả thì cũng chỉ là đổi phần thưởng.

Tính sao bằng gói `grading`, đúng gói mà web đang dùng: `gradeRun` cho bài 3D, `training` và `grade` cho bài 2D. Chương trình trong container gọi `shareTrig()` trước khi chạy hàm phần thưởng.

`blockly-bridge` chưa chạy thẳng bằng Node, nên `apps/grader/build.ts` đóng gói bản dành cho trình duyệt của Blockly. Bản đó cần trang web để xử lý ô số điền sẵn, vì vậy `blocks.ts` đổi các ô này thành khối thường trước khi đọc.

## Policy

Học sinh chỉ dùng policy có sẵn. Dự án cung cấp policy sau, theo gói:

```text
policies/walk-default/
  policy.json       mã, tên, robot, phiên bản, nguồn
  verify.json       số lần không ngã ở từng mức, tạo bằng verify-policy.ts
  shapes.json       hình để vẽ robot
  delayMs_3.f32     bản phát lại của từng ô
```

`reference/policies/walk-default` là gói thật của policy đi bộ đang nằm trong SDK. Dựng và kiểm thử màn Kiểm định bằng gói này.

### Màn Kiểm định đọc dữ liệu thế nào

Không chạy mô phỏng trên máy học sinh. Màn đọc `verify.json` để vẽ bảng, `shapes.json` để dựng robot bằng `RobotView`, và tải tệp `.f32` khi học sinh bấm một ô. Mỗi khung hình có `số hình × 7` số thực 32 bit, phát ở `replayHz` khung hình mỗi giây, nội suy bằng `PoseBuffer`. Hình đầu tiên là mặt sàn, ẩn đi nếu web vẽ sàn riêng. Trong `shapes.json`, mảng của lưới được mã hóa base64: `vertices` là `Float32Array`, `indices` là `Uint32Array`.

Các tệp này được phát ở `/content/<phiên bản>/policies/<mã>/`. Tệp khác trong gói, ví dụ mạng nơ-ron, không được phát. `verify.json` khi phát bỏ `program`, vì có dòng trùng với lời giải của bài điều khiển robot, và thay bằng `seconds`. Danh sách gói tự sinh từ thư mục `policies/`.

Có từ hai gói policy trở lên thì đầu bảng thêm danh sách chọn policy. Có một gói thì không hiện.

Số liệu của `walk-default`, mỗi mức 10 seed, đi 8 giây ở lệnh 0,5 m/s:

| Điều kiện | Không ngã trên 10 lần, theo bảy mức |
|---|---|
| Độ bám 1; 0,8; 0,6; 0,4; 0,3; 0,2; 0,1 | 10, 10, 10, 10, 10, 10, 0 |
| Tín hiệu chậm 0 đến 60 ms, bước 10 | 10, 10, 9, 0, 0, 0, 0 |
| Độ cứng khớp 100% đến 40%, bước 10 | 10, 10, 10, 10, 4, 0, 0 |
| Đeo thêm 0, 1, 2, 3, 4, 6, 8 kg | 10, 10, 10, 10, 10, 10, 0 |

### Khi nhận policy mới

1. Kiểm tra loại. SDK hiện chỉ nạp được policy đi bộ của robot hai chân, đúng dạng: hai mạng ONNX, bộ mã hóa nhận 420 số (42 số quan sát × 10 bước) và trả 3 số, bộ điều khiển nhận 48 số và trả 10 góc khớp, chạy 50 Hz.
2. Đúng dạng: chạy `python3 tools/import_policy.py <kho policy>` của SDK, rồi `npm test` của SDK. SDK kiểm tra kích thước và mã CRC, nhưng không phát hiện được thứ tự quan sát sai. Phải nhìn robot đi thật trong mô phỏng.
3. Chạy `node verify-policy.ts <mã> policies/<mã> 10`. Mất khoảng hai phút trên máy hai nhân.
4. Khác dạng, ví dụ policy cho robot tay hoặc thêm thành phần quan sát mới: cần viết thêm vào SDK. Dừng lại và báo dự án.

Người giao policy cần gửi kèm: tệp ONNX, tệp cấu hình ghi thứ tự 42 số quan sát và hệ số của từng nhóm, `kp`, `kd`, giới hạn mô-men, tư thế mặc định, tần số chạy, mô hình robot đã dùng khi train, giấy phép.

## Việc cần sửa trong SDK

Ghi vào `SDK-CHANGES.md`, chờ dự án duyệt.

| Việc | Vì sao | Khi nào cần |
|---|---|---|
| `init` nhận địa chỉ gói policy | `sim-core/src/worker.ts` đang cố định một policy | Có từ hai policy trở lên |
| `blockly-bridge` chạy được trong Node | Máy chấm phải tự sinh code từ khối | Có thể thay bằng bước đóng gói |
| `color` của khối nhận mã màu | Màu khối theo thiết kế | Giai đoạn 3 |

## Giấy phép

Tệp `NOTICE` của SDK ghi: robot chân và policy theo MulanPSL-2.0, robot tay theo Apache-2.0 và dựa trên OpenArm Isaac Lab của Enactic, hình của Blockly theo Apache-2.0. Giữ nguyên tệp này và đưa vào trang giới thiệu của web.
