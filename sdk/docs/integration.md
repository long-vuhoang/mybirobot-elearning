# Nhúng vào web

Các gói là mã nguồn TypeScript, dùng trong cùng một workspace npm với web của bạn. Đã thử với **Vite 7**.
Next.js cần khai báo `transpilePackages`, phần này chưa được thử.

## Cài đặt

1. Chép thư mục `packages/` vào repo web và khai báo `"workspaces": ["packages/*"]`.
2. Với Vite, thêm vào `vite.config.ts`:

```ts
worker: { format: 'es' },
optimizeDeps: { exclude: ['@mujoco/mujoco', 'onnxruntime-web'] },
```

3. Chép `node_modules/blockly/media` vào thư mục tĩnh và truyền `media` cho Blockly. Nếu không, Blockly tải hình từ máy chủ ngoài.
4. Bật gzip hoặc brotli cho `.wasm`, `.js`, `.xml`.

## Vòng đời

```ts
import { ProgramRunner, SimulationClient } from 'mybirobot-sdk/client';
import SimWorker from 'sim-core/worker?worker';
import StudentWorker from 'mybirobot-sdk/student-worker?worker';

const simulation = new SimulationClient(new SimWorker(), { onPose, onWarning });
await simulation.init();                       // nạp engine, mô hình và policy, một lần
const shapes = await simulation.load(scene);   // dựng cảnh, gọi lại khi đổi bài
const programs = new ProgramRunner(simulation, () => new StudentWorker(), { onLog, onWarning });

const report = await programs.run(code, seed); // tự reset rồi chạy
programs.stop();
await simulation.dispose();                    // khi rời trang
```

| Bước trong yêu cầu | Trong SDK |
|---|---|
| `init`, `loadPolicy` | `init()`. Policy nạp cùng engine vì hai thứ phải khớp nhau |
| `loadModel` | `load(scene)` |
| `step` | Không mở ra ngoài. Thời gian trôi theo lệnh có thời lượng, ví dụ `wait` |
| `reset` | `reset(seed)` |
| `dispose` | `dispose()` |

Đổi bài thì gọi lại `load()`, không cần tạo `SimulationClient` mới.

## Vẽ 3D

```ts
const poses = new PoseBuffer();
const view = new RobotView();            // view.group là một THREE.Group
view.setShapes(shapes);
// onPose: (frame) => poses.push(frame, performance.now())
// mỗi khung hình:
const current = poses.sample(performance.now());
if (current) view.applyPoses(current);
```

Với React Three Fiber, đặt `<primitive object={view.group} />` và gọi hai dòng cuối trong `useFrame`.

## Chấm điểm

```ts
const recording = await simulation.getRecording();
checkRun(lesson.play.checks, { scene, report, recording, code });
```

Kết quả tính trên trình duyệt thì học sinh có thể sửa. Bài lấy điểm thật phải **chạy lại trên máy chủ** bằng `sim-core/node`:
cùng code và seed cho cùng kết quả. Máy chủ phải tự cách ly code học sinh, `sim-core/node` không làm việc này.

Đừng import `lessons/solutions` vào web, vì đó là đáp án.
