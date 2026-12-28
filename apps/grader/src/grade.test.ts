/** Từ bài nộp tới số sao chính thức, với nội dung thật và container thật. Số sao phải bằng đúng số sao học sinh thấy trên trình duyệt, xem docs/06 và docs/07. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, describe, test } from 'node:test';
import type { Lab2dLesson, SubmissionPayload } from 'contracts';
import { cartRewardOf, pendulumRewardOf, training } from 'grading/lab2d';
import { finish, trainCart, trainPendulum } from 'lab2d';
import { SOLUTIONS } from 'lessons/solutions';
import { gradeSubmission } from './grade.ts';
import { replay } from './lab2d.ts';

after(() => setTimeout(() => process.exit(), 50));
const lab = (id: string): Lab2dLesson => JSON.parse(readFileSync(new URL(`../../../content/labs/${id}.json`, import.meta.url), 'utf8')) as Lab2dLesson;
const starsOf = async (id: string, payload: SubmissionPayload): Promise<number> => (await gradeSubmission(id, payload)).stars;

// ───────────── Bài ghép khối. Cùng các chương trình với apps/web/tests/lab3d-lessons.test.ts ─────────────
interface Block { type: string; fields?: object; inputs?: object }
const num = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } });
const stack = (blocks: Block[]): object => blocks.reduceRight<object | null>((next, block) => ({ ...block, ...(next && { next: { block: next } }) }), null)!;
const program = (...blocks: Block[]): SubmissionPayload => ({ kind: 'lab3d', mode: 'blocks', workspace: { blocks: { languageVersion: 0, blocks: [{ x: 20, y: 20, ...stack([{ type: 'robot_start' }, ...blocks]) }] } } });
const move = (DISTANCE: number): Block => ({ type: 'robot_move', inputs: { DISTANCE: num(DISTANCE) } }), turn = (ANGLE: number): Block => ({ type: 'robot_turn', inputs: { ANGLE: num(ANGLE) } });
const wait = (SECONDS: number): Block => ({ type: 'robot_wait', inputs: { SECONDS: num(SECONDS) } }), velocity = (FORWARD: number): Block => ({ type: 'robot_velocity', inputs: { FORWARD: num(FORWARD), TURN: num(0) } });
const code = (text: string): SubmissionPayload => ({ kind: 'lab3d', mode: 'code', code: text });
const FLAG = 'lop5.c4.b2', near = { type: 'logic_compare', fields: { OP: 'LT' }, inputs: { A: { block: { type: 'robot_goal', fields: { WHAT: 'distance' } } }, B: num(30) } };

describe('bài 3D', { concurrency: 4 }, () => {
  const SOLVED: [string, SubmissionPayload][] = [
    [FLAG, program(move(100), turn(90), move(100))],
    ['lop5.c4.b3', program({ type: 'controls_repeat_ext', inputs: { TIMES: num(4), DO: { block: stack([move(50), turn(90)]) } } })],
    ['lop5.c4.b4', program({ type: 'controls_whileUntil', fields: { MODE: 'UNTIL' }, inputs: { BOOL: { block: near }, DO: { block: move(20) } } })],
    ['lop5.c3.b4', program({ type: 'arm_move_to_object', fields: { ARM: 'left', OBJECT: 'cube' } }, { type: 'arm_close', fields: { ARM: 'left' } }, { type: 'arm_move_by', fields: { ARM: 'left', DIRECTION: 'up' }, inputs: { DISTANCE: num(12) } })],
    ['thcs.c3.b3', program(velocity(50), wait(4.9), { type: 'robot_stop' })],
    ['thpt.c1.b3', code(SOLUTIONS['3.1']!)],
    ['thpt.c2.b3', code(SOLUTIONS['3.4']!)],
  ];
  for (const [id, payload] of SOLVED) test(`${id}: lời giải được ba sao`, async () => { const verdict = await gradeSubmission(id, payload); assert.equal(verdict.stars, 3, verdict.message); });
  test('thừa khối thì mất sao thứ ba: máy chấm tự đếm khối', async () => assert.equal(await starsOf(FLAG, program(move(50), move(50), turn(90), move(100))), 2));
  test('khối không có trong hộp khối của bài, dữ liệu không phải khối, gửi code cho bài khối: không sao, không làm hỏng máy chấm', async () => {
    const strange: SubmissionPayload[] = [program(move(100), turn(90), move(100), wait(1)), code(SOLUTIONS['1.3']!), ...[null, 5, 'x', [], {}, { blocks: { blocks: [{ type: 'khong_co' }] } }, { blocks: { blocks: 'x' } }].map((workspace): SubmissionPayload => ({ kind: 'lab3d', mode: 'blocks', workspace }))];
    let deep: object = { type: 'robot_start' };
    for (let i = 0; i < 20_000; i++) deep = { type: 'robot_start', next: { block: deep } };
    for (const payload of [...strange, { kind: 'lab3d', mode: 'blocks', workspace: { blocks: { languageVersion: 0, blocks: [deep] } } } as SubmissionPayload]) assert.equal(await starsOf(FLAG, payload), 0);
  });
  test('code cho sẵn của bài 3.4 chưa đạt, và có câu nói vì sao', async () => assert.match((await gradeSubmission('thpt.c2.b3', code('await robot.start();'))).message, /cách cờ/));
});

// ───────────── Bài 2D ─────────────
const START = lab('thpt.c4.b3').start, CART = lab('thpt.c4.b4').start;
const reward = (text: string, network = START.network): SubmissionPayload => ({ kind: 'lab2d', mode: 'code', code: text, ...(network && { network }) });
const sliders = (up: number, spin: number, force: number): SubmissionPayload => ({ kind: 'lab2d', mode: 'sliders', weights: { up, spin, force } });

test('huấn luyện lại từ danh sách điểm thưởng cho đúng từng số như huấn luyện thẳng', () => {
  const payload = { kind: 'lab2d', mode: 'code', code: 'function reward({ angle, spin = 0 }) { return Math.cos(angle) - spin * spin; }' } as const, seed = 2;
  const direct = (env: 'pendulum' | 'cartpole') => { const run = training(env, payload, seed); for (;;) { const step = run.next(); if (step.done) return step.value; } };
  const note = <A extends number[]>(reward: (...state: A) => number, into: number[]) => (...state: A): number => { const points = reward(...state); into.push(points); return points; };
  const swing: number[] = [], cart: number[] = [];
  finish(trainPendulum(note(pendulumRewardOf(payload), swing), seed));
  finish(trainCart(note(cartRewardOf(payload), cart), seed));
  const pendulum = direct('pendulum'), cartpole = direct('cartpole');
  assert.ok(pendulum.env === 'pendulum' && cartpole.env === 'cartpole');
  assert.deepEqual(replay('pendulum', swing, seed), { env: 'pendulum', wins: pendulum.wins, meanTorque: pendulum.meanTorque });
  assert.deepEqual(replay('cartpole', cart, seed), { env: 'cartpole', steps: cartpole.steps });
  for (const wrong of [swing.slice(1), swing.slice(0, -1), [...swing, 0], []]) assert.throws(() => replay('pendulum', wrong, seed), /dữ liệu lạ/);
});
describe('bài 2D: đúng số sao ở docs/07', { concurrency: 3 }, () => {
  test('thẻ của lớp 5', async () => assert.deepEqual([await starsOf('lop5.c5.b3', { kind: 'lab2d', mode: 'cards', card: 'spin' }), await starsOf('lop5.c5.b3', { kind: 'lab2d', mode: 'cards', card: 'up' })], [0, 3]));
  test('thanh trượt của THCS', async () => assert.deepEqual([await starsOf('thcs.c5.b2', sliders(0.2, 0.6, 0)), await starsOf('thcs.c5.b2', sliders(1, 0, 0)), await starsOf('thcs.c5.b2', sliders(1, 0.2, 0.1))], [0, 2, 3]));
  test('hàm mẫu của THPT chạy trong container', async () => assert.equal(await starsOf('thpt.c4.b3', reward(START.code!)), 3));
  test('phần thưởng gốc của Gymnasium được hai sao', async () => { const { start } = lab('thpt.c3.b3'); assert.equal(await starsOf('thpt.c3.b3', reward(start.code!, start.network)), 2); });
  test('xe đẩy: cấu hình cho sẵn chưa có sao, cấu hình tốt được ba', async () => assert.deepEqual([await starsOf('thpt.c4.b4', reward(CART.code!, CART.network)), await starsOf('thpt.c4.b4', reward(CART.code!, { hidden: 32, learningRate: 0.0025, games: 200 }))], [0, 3]));
});
describe('bài 2D: bài nộp hỏng hoặc gian lận', { concurrency: 3 }, () => {
  const CASES: [string, string, RegExp][] = [
    ['sai cú pháp', 'function reward( {', /sai cú pháp/],
    ['trống', '', /Không có gì tên là "reward"/],
    ['NaN ở vài trạng thái', 'function reward({ angle }) { return angle > 3.13 ? NaN : 1; }', /phải trả về một con số/],
    ['ném vật lạ lúc đang học', 'let n = 0; function reward() { if (++n > 9999) throw Object.create(null); return 1; }', /./],
    ['tự thoát', 'function reward() { process.exit(0); }', /dừng đột ngột/],
    ['tự gửi danh sách bịa', `const fs = process.getBuiltinModule('node:fs'); fs.writeSync(1, JSON.stringify({ kind: 'trained', rewards: Array(30735).fill(1) }) + '\\n'); function reward() { return 1; }`, /./],
    ['tự báo ba sao', `process.getBuiltinModule('node:fs').writeSync(1, JSON.stringify({ kind: 'trained', stars: 3, wins: 10, rewards: [] }) + '\\n'); function reward() { return 1; }`, /dữ liệu lạ/],
  ];
  for (const [name, text, says] of CASES) test(name, async () => { const verdict = await gradeSubmission('thpt.c4.b3', reward(text)); assert.equal(verdict.stars, 0); if (name !== 'tự gửi danh sách bịa') assert.match(verdict.message, says); });
  test('mức mạng của môi trường khác, mạng gửi cho bài không có núm, thẻ lạ, sai chế độ', async () => {
    // Mạng 32 nơ-ron chỉ có ở bài xe đẩy. Với con lắc nó học rất tốt, nên không chặn là được sao.
    const network = { hidden: 32, learningRate: 0.005, games: 150 } as const;
    assert.deepEqual([await starsOf('thpt.c4.b3', reward(START.code!, network)), await starsOf('lop5.c5.b3', { kind: 'lab2d', mode: 'cards', card: '__proto__' }), await starsOf('thcs.c5.b2', reward(START.code!)), await starsOf('thcs.c5.b2', code('x'))], [0, 0, 0, 0]);
  });
});
test('bài không có thật hoặc mã bài lạ là lỗi của máy chấm, không phải bài trượt', async () => {
  for (const id of ['thcs.c9.b9', '../../package', 'thcs.c2.b2', '']) await assert.rejects(gradeSubmission(id, code('x')));
});
