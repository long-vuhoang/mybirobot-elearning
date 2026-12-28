// Bảng kết quả chuẩn ở docs/07. Đổi thuật toán thì các số này đổi theo, và máy chấm phải đổi cùng lúc.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CARDS, finish, PENDULUM_SETTINGS, type Reward, type Settings, trainPendulum, weightedReward } from './index.ts';

const go = (reward: Reward, seed = 1, change: Partial<Settings> = {}) => {
  const { rounds, result } = finish(trainPendulum(reward, seed, { ...PENDULUM_SETTINGS, ...change })), torques = result.flatMap(({ path }) => path.map(([, , torque]) => Math.abs(torque)));
  return { rounds, wins: result.filter(({ stood }) => stood).length, torque: torques.reduce((sum, torque) => sum + torque, 0) / torques.length };
};
const weights = ([up, spin, force]: readonly [number, number, number]): Reward => weightedReward({ up, spin, force });
const SAMPLE: Reward = (angle, speed, torque) => 1.0 * ((1 + Math.cos(angle)) / 2) ** 2 + 0.4 * (speed / 8) ** 2 - 0.1 * (torque / 2) ** 2;

test('lớp 5: chỉ thẻ Hướng lên trên làm con lắc đứng', () => assert.deepEqual(CARDS.map((card) => go(weightedReward(card.weights)).wins), [0, 0, 10]));
test('THCS: từng số một của ba bộ trọng số', () => {
  assert.deepEqual(([[0.2, 0.6, 0], [1, 0, 0], [1, 0.2, 0.1]] as const).map((w) => { const { wins, torque } = go(weights(w)); return [wins, torque.toFixed(4)]; }), [[0, '1.9340'], [10, '0.9230'], [10, '0.7650']]);
});
test('chia ba mươi đợt, mỗi đợt có đường chơi thử và sai số', () => {
  const { rounds } = go(weights([1, 0, 0]), 1, { games: 100 });
  assert.equal(rounds.length, 30);
  assert.equal(rounds.at(-1)!.share, 1);
  assert.equal(rounds.at(-1)!.games, 100);
  assert.ok(rounds.every(({ path, loss, score }) => path.length === 200 && Number.isFinite(loss) && score >= 0 && score <= 10));
});
test('THPT: hàm mẫu đứng vững trên cả ba seed', () => assert.deepEqual([1, 2, 3].map((seed) => go(SAMPLE, seed).wins), [10, 10, 10]));
test('THPT: phần thưởng gốc của Gymnasium đứng vững nhưng tốn lực', () => {
  const { wins, torque } = go((angle, speed, torque) => -(angle ** 2 + 0.1 * speed ** 2 + 0.001 * torque ** 2));
  assert.equal(wins, 10);
  assert.ok(torque > 0.9, String(torque));
});
test('THPT: mỗi núm vặn sai đều làm hỏng việc học', () => {
  for (const change of [{ hidden: 4 }, { learningRate: 0.0001 }, { learningRate: 0.05 }, { games: 30 }]) assert.equal(go(SAMPLE, 1, change).wins, 0, JSON.stringify(change));
});
