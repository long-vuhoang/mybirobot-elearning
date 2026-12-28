/** Điều kiện sao, và lỗi trong hàm phần thưởng của học sinh. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Lab2dLesson } from 'contracts';
import { cos, sin, wrap } from 'lab2d';
import { cartRewardOf, type CodeProblem, grade, pendulumRewardOf, problemOf, RewardProblem, shareTrig, training } from './index.ts';

const lessonOf = (id: string): Lab2dLesson => JSON.parse(readFileSync(new URL(`../../../../content/labs/${id}.json`, import.meta.url), 'utf8')) as Lab2dLesson;
const THCS = lessonOf('thcs.c5.b2'), THPT = lessonOf('thpt.c4.b3'), CART = lessonOf('thpt.c4.b4');
const code = (body: string) => pendulumRewardOf({ kind: 'lab2d', mode: 'code', code: body });
const problemIn = (run: () => unknown): CodeProblem => { try { run(); } catch (error) { assert.ok(error instanceof RewardProblem); return error.problem; } return assert.fail('phải báo lỗi'); };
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
test('hàm lượng giác dùng chung thay đúng Math.sin và Math.cos bằng bản của lab2d', () => {
  const before = [Math.sin, Math.cos] as const;
  try {
    shareTrig();
    for (const x of [0, 1, -2.5, 100, 1e4]) assert.deepEqual([Math.sin(x), Math.cos(x)], [sin(wrap(x)), cos(wrap(x))]);
  } finally { [Math.sin, Math.cos] = before; }
});
