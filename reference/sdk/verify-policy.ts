/** Quét độ bền của policy đang nằm trong SDK, ghi số liệu và bản phát lại cho màn Kiểm định.
 *  Chạy: node verify-policy.ts <mã policy> <thư mục ra> [số seed]  (chỉ dùng API công khai của SDK)
 *  Kết quả: verify.json, shapes.json, và mỗi ô một tệp .f32 gồm các khung hình nối nhau, mỗi hình 7 số x y z qw qx qy qz. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runStudentProgram, type Faults } from 'mybirobot-sdk';
import { loadNodeEngine } from 'sim-core/node';

const [id = 'walk-default', out = 'out', seedArg = '10'] = process.argv.slice(2);
const SEEDS = Number(seedArg), REPLAY_SEED = 1, REPLAY_EVERY = 4; // 50 Hz / 4 = 12,5 khung hình mỗi giây
const PROGRAM = 'await robot.start(); await robot.setVelocity(0.5, 0); await robot.wait(8); await robot.stop();';
const AXES: { fault: Exclude<keyof Faults, 'jointOffset'>; label: string; unit: string; levels: number[] }[] = [
  { fault: 'friction', label: 'Độ bám của sàn', unit: '', levels: [1, 0.8, 0.6, 0.4, 0.3, 0.2, 0.1] },
  { fault: 'delayMs', label: 'Tín hiệu chậm', unit: 'ms', levels: [0, 10, 20, 30, 40, 50, 60] },
  { fault: 'kpScale', label: 'Độ cứng khớp', unit: '%', levels: [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4] },
  { fault: 'extraMass', label: 'Đeo thêm', unit: 'kg', levels: [0, 1, 2, 3, 4, 6, 8] },
];

const engine = await loadNodeEngine();
mkdirSync(out, { recursive: true });
const axes = [];

/** Hình để dựng robot bằng RobotView mà không cần tải MuJoCo ở màn Kiểm định. */
const base64 = (a: Float32Array | Uint32Array): string => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const model = engine.createSession({ robot: 'biped' });
const shapes = model.shapes.map(({ mesh, ...shape }) => (mesh ? { ...shape, mesh: { vertices: base64(mesh.vertices), indices: base64(mesh.indices) } } : shape));
await model.dispose();
writeFileSync(join(out, 'shapes.json'), JSON.stringify(shapes));

for (const { fault, label, unit, levels } of AXES) {
  const cells = [];
  for (const [i, level] of levels.entries()) {
    let survived = 0, replay: { file: string; fellAt: number | null } | null = null;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const frames: Float32Array[] = [];
      let tick = 0;
      const session = engine.createSession({ robot: 'biped', faults: { [fault]: level, sensorNoise: 1 } }, {
        onTick: () => { if (seed === REPLAY_SEED && tick++ % REPLAY_EVERY === 0) frames.push(session.readPoses().slice()); },
      });
      await session.reset(seed);
      let fell = false;
      try { await runStudentProgram(PROGRAM, (name, args) => session.execute(name, args), () => undefined); } catch { fell = true; }
      if (!fell) survived++;
      if (seed === REPLAY_SEED) {
        if (frames.some((f) => f.length !== shapes.length * 7)) throw new Error(`${fault} ${level}: số hình khác shapes.json.`);
        const file = `${fault}_${i}.f32`, size = frames[0]!.length, all = new Float32Array(size * frames.length);
        frames.forEach((frame, k) => all.set(frame, k * size));
        writeFileSync(join(out, file), Buffer.from(all.buffer));
        replay = { file, fellAt: fell ? +session.time.toFixed(1) : null };
      }
      await session.dispose();
    }
    cells.push({ level, survived, replay });
    console.log(label, level, `${survived}/${SEEDS}`);
  }
  axes.push({ fault, label, unit, cells });
}
writeFileSync(join(out, 'verify.json'), JSON.stringify({ policyId: id, seeds: SEEDS, program: PROGRAM, replayHz: 50 / REPLAY_EVERY, axes }, null, 1));
process.exit(0);
