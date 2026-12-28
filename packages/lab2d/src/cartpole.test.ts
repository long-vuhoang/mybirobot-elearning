// Bảng kết quả chuẩn ở docs/07, bài Con lắc trên xe.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CARTPOLE_SETTINGS, type CartReward, type CartState, finish, meanSteps, type Settings, stepCart, trainCart } from './index.ts';

const go = (change: Partial<Settings> = {}, reward: CartReward = () => 1): number[] => [1, 2, 3].map((seed) => meanSteps(finish(trainCart(reward, seed, { ...CARTPOLE_SETTINGS, ...change })).result));

test('một bước vật lý trùng CartPole-v1', () => {
  // Tính bằng công thức trong cartpole.py với số thực 64 bit.
  const [x, v, angle, spin] = [0.01, -0.02, 0.03, 0.04], s = Math.sin(angle), c = Math.cos(angle), temp = (10 + 0.05 * spin * spin * s) / 1.1, turn = (9.8 * s - c * temp) / (0.5 * (4 / 3 - (0.1 * c * c) / 1.1)), slide = temp - (0.05 * turn * c) / 1.1;
  stepCart([x, v, angle, spin] as CartState, 10).forEach((value, i) => { assert.ok(Math.abs(value - [x + 0.02 * v, v + 0.02 * slide, angle + 0.02 * spin, spin + 0.02 * turn][i]!) < 1e-6); });
});
test('mặc định giữ được gậy trên cả ba seed, từng số một', () => assert.deepEqual(go(), [500, 496.4, 500]));
test('bốn nơ-ron và 50 ván, trạng thái mở bài, thì gậy đổ ngay', () => assert.ok(go({ hidden: 4, games: 50 }).every((steps) => steps < 50)));
test('ít ván hoặc học quá chậm thì chưa đạt sao nào', () => { for (const change of [{ games: 50 }, { learningRate: 0.0001 }] as const) { const steps = go(change); assert.ok(steps.reduce((a, b) => a + b) / 3 < 200, JSON.stringify([change, steps])); } });
test('phạt mọi bước thì máy học cách cho gậy đổ sớm', () => assert.ok(go({}, () => -1).every((steps) => steps < 20)));
test('thưởng giữ gậy thẳng và phạt ra xa giữa ray đều dạy được', () => {
  for (const reward of [(_x, _v, angle) => 1 - Math.abs(angle) / 0.2, (x) => 1 - Math.abs(x) / 2.4] satisfies CartReward[]) assert.ok(go({}, reward).every((steps) => steps >= 475));
});
