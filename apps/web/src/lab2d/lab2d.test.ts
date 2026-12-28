import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Lab2dLesson } from 'contracts';
import { VOICES } from '../lang/index.ts';
import { remarkOn, resultOf } from './remark.ts';
import { cartRewardOf, pendulumRewardOf, type Problem, problemOf, RewardProblem, startPayload } from './reward.ts';
import { grade } from './stars.ts';
import { training } from './training.ts';

const lessonOf = (id: string): Lab2dLesson => JSON.parse(readFileSync(new URL(`../../../../content/labs/${id}.json`, import.meta.url), 'utf8')) as Lab2dLesson;
const KID = lessonOf('lop5.c5.b3'), THCS = lessonOf('thcs.c5.b2'), THPT = lessonOf('thpt.c4.b3'), CART = lessonOf('thpt.c4.b4');
const code = (body: string) => pendulumRewardOf({ kind: 'lab2d', mode: 'code', code: body });
const problemIn = (run: () => unknown): Problem => { try { run(); } catch (error) { assert.ok(error instanceof RewardProblem); return error.problem; } return assert.fail('phải báo lỗi'); };

const cart = (steps: number[]) => steps.map((n) => ({ env: 'cartpole' as const, steps: n })), pendulum = (wins: number, meanTorque: number) => ({ env: 'pendulum' as const, wins, meanTorque });

test('điều kiện sao của con lắc: ba nhóm cộng dồn, tính theo seed kém nhất', () => {
  assert.deepEqual([[4, 0.5], [5, 0.5], [8, 0.91], [8, 0.9], [10, 0.5]].map(([wins, torque]) => grade(THCS, [pendulum(wins!, torque!)]).stars), [0, 1, 2, 3, 3]);
  assert.equal(grade(THPT, [pendulum(10, 0.5), pendulum(4, 0.5)]).stars, 0);
});
test('điều kiện sao của xe đẩy: trung bình cho hai sao, seed kém nhất cho sao thứ ba', () => {
  assert.deepEqual([[199, 199, 199], [100, 100, 400], [500, 500, 425], [475, 500, 500]].map((steps) => grade(CART, cart(steps)).stars), [0, 1, 2, 3]);
});

test('lỗi trong hàm phần thưởng thành lý do nói được', () => {
  assert.equal(problemIn(() => code('function reward( {')).reason, 'syntax');
  assert.deepEqual(problemIn(() => code('function thuong() { return 1; }')), { reason: 'name', detail: 'reward' });
  assert.deepEqual(problemIn(() => code('function reward({ angle }) { return goc; }')), { reason: 'name', detail: 'goc' });
  assert.deepEqual(problemIn(() => code('const reward = 5;')), { reason: 'name', detail: 'reward' });
  for (const value of ['"1"', 'NaN', '1 / 0', 'undefined']) assert.equal(problemIn(() => code(`function reward() { return ${value}; }`)).reason, 'not-number', value);
  assert.deepEqual(problemIn(() => code('function reward() { throw new Error("hỏng"); }')), { reason: 'threw', detail: 'hỏng' });
  assert.deepEqual(problemOf(new ReferenceError("Can't find variable: goc")), { reason: 'name', detail: 'goc' }, 'cách viết của Safari');
});
test('chỉ hỏng ở vài trạng thái cũng bị phát hiện khi đang học', () => {
  const run = training('pendulum', { kind: 'lab2d', mode: 'code', code: 'function reward({ angle }) { return angle > 3.13 ? NaN : 1; }' }, 1);
  assert.equal(problemIn(() => { while (!run.next().done); }).reason, 'not-number');
});
test('hàm của xe đẩy nhận đủ năm số, sau mỗi bước', () => {
  const reward = cartRewardOf({ kind: 'lab2d', mode: 'code', code: 'function reward({ position, speed, angle, spin, force }) { return position + 10 * speed + 100 * angle + 1000 * spin + 10000 * force; }' });
  assert.equal(reward(1, 2, 3, 4, 5), 54321);
});

test('bản nháp hỏng hoặc khác chế độ thì lấy trạng thái đầu của bài', () => {
  const start = startPayload(THCS);
  assert.deepEqual(start, { kind: 'lab2d', mode: 'sliders', weights: { up: 0.2, spin: 0.6, force: 0 } });
  for (const bad of [null, 'x', { mode: 'code', code: 'x' }, { mode: 'sliders' }, { mode: 'sliders', weights: { up: 9, spin: 0, force: 0 } }]) assert.deepEqual(startPayload(THCS, bad), start);
  const saved = { kind: 'lab2d', mode: 'sliders', weights: { up: 1, spin: -0.5, force: 0.1 } };
  assert.deepEqual(startPayload(THCS, saved), saved);
  assert.deepEqual(startPayload(KID, { mode: 'cards', card: 'khong-co' }), { kind: 'lab2d', mode: 'cards', card: 'spin' });
  const network = THPT.start.network!;
  assert.deepEqual(startPayload(THPT, { mode: 'code', code: '' }), { kind: 'lab2d', mode: 'code', code: '', network });
  assert.deepEqual(startPayload(THPT, { mode: 'code', code: '', network: { ...network, hidden: 16 } }), { kind: 'lab2d', mode: 'code', code: '', network: { ...network, hidden: 16 } });
  assert.deepEqual(startPayload(CART, { mode: 'code', code: '', network }), { kind: 'lab2d', mode: 'code', code: '', network: CART.start.network }, 'mức của con lắc không dùng được cho xe đẩy');
});

test('nhận xét theo hành vi của con lắc', () => {
  const said = (lesson: Lab2dLesson, wins: number, meanTorque: number, meanSpeed = 0, highest = 1, kid = false) => remarkOn(lesson, { env: 'pendulum', meanSpeed, highest }, grade(lesson, lesson.seeds.map(() => pendulum(wins, meanTorque))), kid, kid ? VOICES.lop5 : lesson === THPT ? VOICES.thpt : VOICES.thcs);
  assert.match(said(THCS, 0, 1, 3.6)[0], /quay tít/);
  assert.match(said(THCS, 0, 1, 0, -0.1)[0], /nằm im/);
  assert.match(said(THCS, 3, 1)[0], /Mới đứng vững 3 trên 10/);
  assert.match(said(THCS, 5, 0.5)[1], /ít nhất 8 lần/);
  assert.match(said(THCS, 9, 1.1)[1], /1,10 N·m.*không quá 0,9 N·m/);
  assert.match(said(THCS, 8, 0.63)[0], /lại ít tốn lực/);
  assert.match(said(THPT, 8, 0.66)[0], /Cả ba lần huấn luyện/);
  assert.match(said(THPT, 5, 0.66)[1], /kém nhất trong ba/);
  assert.match(said(THPT, 0, 1, 4)[1], /thứ bạn thật sự muốn/);
  const kid = [said(KID, 10, 1, 0, 1, true), said(KID, 0, 1, 5, 1, true), said(KID, 0, 0, 0, -1, true)].flat().join(' ');
  assert.doesNotMatch(kid, /N·m|mô-men/, 'lớp 5 không thấy đơn vị mô-men');
});

test('màn Kết quả liệt kê từng điều kiện kèm số đo', () => {
  const result = resultOf(grade(THCS, [pendulum(10, 1.1)]), false);
  assert.equal(result.stars, 2);
  assert.deepEqual(result.lines.map(({ value, passed }) => [value, passed]), [['10 lần', true], ['10 lần', true], ['1,10 N·m', false]]);
  assert.equal(resultOf(grade(KID, [pendulum(10, 1)]), true).lines.length, 1);
  const onCart = resultOf(grade(CART, cart([500, 500, 430])), false);
  assert.equal(onCart.title, 'Xe đã giữ được gậy');
  assert.deepEqual(onCart.lines.map(({ label, value, passed }) => [label, value, passed]), [['Giữ gậy trung bình từ 200 bước', '477 bước', true], ['Giữ gậy trung bình từ 475 bước', '477 bước', true], ['Seed nào cũng giữ từ 475 bước', '430 bước', false]]);
});
test('nhận xét của xe đẩy', () => {
  const said = (steps: number[]) => remarkOn(CART, { env: 'cartpole' }, grade(CART, cart(steps)), false, VOICES.thpt).join(' | ');
  assert.match(said([10, 10, 10]), /Gậy đổ sau trung bình 10 bước \| .*từ 200/);
  assert.match(said([300, 300, 300]), /trung bình 300 trên 500 bước \| .*từ 475 bước/);
  assert.match(said([500, 500, 430]), /Seed kém nhất mới được 430 bước/);
  assert.match(said([500, 496.4, 500]), /Cả ba seed đều giữ được gậy từ 496 bước/);
});
