// Chạy: node --test pendulum.test.mjs. Các số dưới là kết quả chuẩn; bản dựng lại phải ra đúng như vậy.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CARDS, cos, sin, starsOf, train, weightedReward } from './pendulum.mjs';
const go = (w, seeds = [1]) => seeds.map((s) => train(weightedReward(w), s));
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} khác ${b}`);

test('sin, cos sai dưới 1e-6', () => { for (let x = -3.14; x < 3.14; x += 0.01) { assert.ok(Math.abs(sin(x) - Math.sin(x)) < 1e-6); assert.ok(Math.abs(cos(x) - Math.cos(x)) < 1e-6); } });
test('cùng seed cho cùng kết quả', () => assert.deepEqual(go({ up: 1, spin: 0.2, force: 0.1 })[0].curve, go({ up: 1, spin: 0.2, force: 0.1 })[0].curve));
test('lớp 5: chỉ thẻ Hướng lên trên làm con lắc đứng', () => assert.deepEqual(CARDS.map((c) => go(c.weights)[0].wins), [0, 0, 10]));
test('THCS: thưởng quay nhanh thì không đứng (trạng thái mở đầu của bài)', () => assert.equal(starsOf(go({ up: 0.2, spin: 0.6, force: 0 })), 0));
test('THCS: chỉ thưởng hướng lên thì được 2 sao vì tốn lực', () => { const r = go({ up: 1, spin: 0, force: 0 }); assert.equal(r[0].wins, 10); near(r[0].meanTorque, 1.10); assert.equal(starsOf(r), 2); });
test('THCS: cân ba trọng số thì được 3 sao', () => { const r = go({ up: 1, spin: 0.2, force: 0.1 }); assert.equal(r[0].wins, 8); near(r[0].meanTorque, 0.63); assert.equal(starsOf(r), 3); });
test('THPT: hàm mẫu đạt trên cả ba seed', () => {
  const reward = (angle, speed, torque) => 1.0 * ((1 + Math.cos(angle)) / 2) ** 2 + 0.4 * (speed / 8) ** 2 - 0.1 * (torque / 2) ** 2;
  assert.deepEqual([1, 2, 3].map((s) => train(reward, s).wins), [8, 10, 9]);
});
