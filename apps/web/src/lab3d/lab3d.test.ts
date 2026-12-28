/** Chấm sao và nhận xét, chạy bằng chính mô phỏng của SDK. */
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';
import type { Lab3dLesson } from 'contracts';
import { type Evidence, extraScenes, type Graded, gradeRun } from 'grading/lab3d';
import { LESSONS } from 'lessons';
import { SOLUTIONS } from 'lessons/solutions';
import { RobotError, runStudentProgram, type Scene } from 'mybirobot-sdk';
import { loadNodeEngine } from 'sim-core/node';
import { changedFaults, sceneWithFaults } from './faults.ts';
import { addMessage, type Message } from './messages.ts';
import { remarkOn, remarkOnFaults, resultOf } from './remark.ts';
import { DOWNLOAD_BYTES } from './robot.ts';
import { BLOCK_LABEL, TEXT } from './text.ts';
import { deadZoneOf, velocityCurve } from './velocity.ts';

const lessonOf = (id: string): Lab3dLesson => JSON.parse(readFileSync(new URL(`../../../../content/labs/${id}.json`, import.meta.url), 'utf8')) as Lab3dLesson;
const playOf = (lesson: Lab3dLesson) => LESSONS.find(({ id }) => id === lesson.sdkLesson)!.play!;
const engine = await loadNodeEngine();
after(() => setTimeout(() => process.exit(), 50));

async function simulate(scene: Scene, code: string, blocks: number | null = null): Promise<Evidence> {
  const session = engine.createSession(scene);
  await session.reset(0);
  const error = await runStudentProgram(code, (name, args) => session.execute(name, args), () => undefined).then(() => null, (cause: unknown) => RobotError.from(cause, 'STUDENT_CODE'));
  const report = session.report(), recording = session.recording;
  await session.dispose();
  return { scene, code, blocks, recording, report: { ...report, ok: !error && report.ok, error: error?.toData() ?? report.error } };
}
async function attempt(id: string, code: string, blocks: number | null = null): Promise<{ graded: Graded; first: Evidence; trials: number[]; checks: ReturnType<typeof playOf>['checks'] }> {
  const lesson = lessonOf(id), { scene, checks } = playOf(lesson), first = await simulate(scene, code, blocks), trials: number[] = [];
  return { graded: await gradeRun(lesson.stars, checks, first, (other) => simulate(other, code, blocks), (n) => trials.push(n)), first, trials, checks };
}
const CONTROLLER = lessonOf('thpt.c2.b3'), STARTER = playOf(CONTROLLER).starterCode!;

test('bài 3.4: lời giải của SDK được ba sao, có thử ba vị trí cờ và tín hiệu chậm', async () => {
  const { graded, first, trials, checks } = await attempt('thpt.c2.b3', SOLUTIONS['3.4']!);
  assert.equal(graded.stars, 3);
  assert.deepEqual(trials, [1, 2, 3, 4]);
  assert.equal(deadZoneOf(first.recording), null);
  assert.match(remarkOn(graded, first, checks).title, /^Đạt! Robot dừng cách cờ [\d,]+ cm$/);
  assert.deepEqual(resultOf(graded, first, checks).lines.map(({ value }) => value).slice(1), ['3 trên 3 chỗ', 'đạt']);
});
test('bài 3.4: code cho sẵn không đạt, chỉ ra vùng chết, không chạy thử thêm', async () => {
  const { graded, first, trials, checks } = await attempt('thpt.c2.b3', STARTER), remark = remarkOn(graded, first, checks);
  assert.equal(graded.stars, 0);
  assert.deepEqual(trials, []);
  assert.equal(remark.title, 'Robot dừng cách cờ 51 cm, cần dưới 25 cm.');
  assert.match(remark.text, /vùng chết/);
  const zone = deadZoneOf(first.recording)!;
  assert.ok(zone.command > 0.1 && zone.command < 0.2 && zone.to - zone.from > 3, JSON.stringify(zone));
});
test('bài 3.4: chỉ đúng với một vị trí cờ thì được một sao', async () => {
  const code = 'await robot.start(); await robot.turnBy(deg(135)); await robot.moveBy(1.13); await robot.getGoal(); if (false) await robot.setVelocity(0, 0);';
  const { graded, first, checks } = await attempt('thpt.c2.b3', code);
  assert.equal(graded.stars, 1);
  assert.deepEqual(graded.lines.map(({ passed, measured }) => [passed, measured === null]), [[true, false], [false, false], [false, true]]);
  assert.match(remarkOn(graded, first, checks).text, /^Muốn thêm sao: vẫn tới khi cờ ở 3 chỗ khác nhau\. Lần thử hỏng: Robot dừng cách cờ/);
  assert.deepEqual(resultOf(graded, first, checks).lines.at(-1), { passed: false, label: 'Vẫn đạt khi tín hiệu chậm 20 ms', value: 'chưa thử' });
});
test('bài 3.1: thiếu await thì báo đúng lỗi, sửa xong được ba sao', async () => {
  const lesson = lessonOf('thpt.c1.b3'), broken = await attempt('thpt.c1.b3', playOf(lesson).starterCode!), fixed = await attempt('thpt.c1.b3', SOLUTIONS['3.1']!);
  assert.equal(broken.graded.stars, 0);
  assert.match(remarkOn(broken.graded, broken.first, broken.checks).title, /quên "await"/);
  assert.equal(fixed.graded.stars, 3);
  assert.equal(resultOf(fixed.graded, fixed.first, fixed.checks).lines[0]!.label, 'Về chỗ xuất phát, lệch dưới 40 cm');
});
test('số khối và khoảng cách tới cờ', async () => {
  const code = 'await robot.start(); await robot.moveBy(1); await robot.turnBy(deg(90)); await robot.moveBy(1);';
  assert.equal((await attempt('lop5.c4.b2', code, 4)).graded.stars, 3);
  const tooMany = (await attempt('lop5.c4.b2', code, 6)).graded;
  assert.equal(tooMany.stars, 2);
  assert.equal(tooMany.lines.at(-1)!.measured, 6);
});
test('lỗi cố ý cộng thêm vào lỗi có sẵn của cảnh', () => {
  const scene: Scene = { robot: 'biped', faults: { jointOffset: { left_knee: 0.1 } } };
  assert.deepEqual(extraScenes({ rule: 'passesWithFaults', faults: { delayMs: 20 } }, scene)[0]!.faults, { jointOffset: { left_knee: 0.1 }, delayMs: 20 });
});
test('robot ngã khi bị làm khó: nhận xét theo lần vừa xem, sao theo cảnh gốc', async () => {
  const lesson = lessonOf('lop5.c5.b4'), { scene, checks, faultControls } = playOf(lesson), code = SOLUTIONS['1.6']!, controls = faultControls!;
  const slippery = sceneWithFaults(scene, controls, { friction: 0.1 }), fallen = await simulate(slippery, code, 2), plain = await simulate(scene, code, 2);
  assert.equal(fallen.report.error?.code, 'FELL');
  const graded = await gradeRun(lesson.stars, checks, plain, (other) => simulate(other, code, 2));
  assert.equal(graded.stars, 3);
  const remark = remarkOnFaults(graded, fallen, checks, controls);
  assert.equal(remark.tone, 'ok');
  assert.match(remark.title, /^Robot bị ngã ở giây [\d,]+$/);
  assert.match(remarkOnFaults(graded, plain, checks, controls).text, /Mọi thứ đang bình thường/);
});
test('thanh trượt ở mức bình thường thì dùng đúng cảnh gốc', () => {
  const { scene, faultControls } = playOf(lessonOf('thcs.c5.b3')), controls = faultControls!;
  assert.equal(sceneWithFaults(scene, controls, {}), scene);
  assert.equal(sceneWithFaults(scene, controls, { friction: 1, delayMs: 0 }), scene);
  assert.deepEqual(changedFaults(controls, sceneWithFaults(scene, controls, { friction: 1, delayMs: 20 })).map(({ control, value }) => [control.fault, value]), [['delayMs', 20]]);
});
test('mọi lệnh bài khối bắt buộc dùng đều có chữ trên khối', () => {
  const needed = LESSONS.flatMap(({ play }) => (play?.mode === 'blocks' ? play.checks.flatMap((check) => (check.kind === 'useCommands' ? check.commands : [])) : []));
  assert.deepEqual(needed.filter((command) => !BLOCK_LABEL[command]), []);
  assert.equal(TEXT.inBlocks('Bài này cần dùng: start, moveBy.'), 'Bài này cần dùng: "khởi động robot", "đi".');
  assert.equal(TEXT.inBlocks('Robot dừng cách cờ 67 cm, cần dưới 30 cm.'), 'Robot dừng cách cờ 67 cm, cần dưới 30 cm.');
});
test('đồ thị gọn lại mà vẫn giữ trung bình', () => {
  const recording = Array.from({ length: 1000 }, (_, i) => ({ time: (i + 1) / 50, x: 0, y: 0, heading: 0, tilt: 0, vx: i % 2 ? 0.4 : 0.2, vy: 0, wz: 0, commandVx: 0.5, commandWz: 0 })), curve = velocityCurve(recording);
  assert.ok(curve.length <= 110);
  assert.equal(curve.at(-1)!.time, 20);
  assert.ok(curve.every(({ real, command }) => Math.abs(real - 0.3) < 1e-9 && command === 0.5));
  assert.deepEqual(velocityCurve([]), []);
});
test('cảnh báo lặp lại thì gộp và đếm, chữ học sinh in ra thì giữ đủ', () => {
  let messages: Message[] = [];
  for (const text of ['setVelocity: wz = 1,2 vượt giới hạn', 'setVelocity: wz = 1,1 vượt giới hạn', 'setVelocity: vx = 0,9 vượt giới hạn']) messages = addMessage(messages, 'warning', text);
  assert.deepEqual(messages.map(({ count }) => count), [2, 1]);
  for (let i = 0; i < 150; i++) messages = addMessage(messages, 'log', 'xong');
  assert.equal(messages.length, 100);
});
test('thanh tiến trình tính đúng dung lượng các tệp phải tải', () => {
  const files = ['sim-core/assets/biped.xml', 'sim-core/assets/arms.xml', 'sim-core/assets/walk_policy.json', 'sim-core/assets/walk_actor.onnx', 'sim-core/assets/walk_encoder.onnx', '@mujoco/mujoco/mujoco.wasm', 'onnxruntime-web/dist/ort-wasm-simd-threaded.wasm'];
  const bytes = files.reduce((sum, file) => sum + statSync(fileURLToPath(new URL(`../../../../node_modules/${file}`, import.meta.url))).size, 0);
  assert.ok(Math.abs(bytes - DOWNLOAD_BYTES) < 50_000, `đổi DOWNLOAD_BYTES thành ${bytes}`);
});
