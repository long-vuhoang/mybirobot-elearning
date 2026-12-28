import assert from 'node:assert/strict';
import test from 'node:test';
import { Network } from './network.ts';
import { cos, exp, random, sigmoid, sin } from './numbers.ts';

test('sin, cos, exp tự viết sát với hàm có sẵn', () => {
  for (let x = -3.14; x < 3.14; x += 0.01) { assert.ok(Math.abs(sin(x) - Math.sin(x)) < 1e-6); assert.ok(Math.abs(cos(x) - Math.cos(x)) < 1e-6); }
  for (let x = -30; x < 30; x += 0.37) assert.ok(Math.abs(exp(x) / Math.exp(x) - 1) < 1e-10, `exp(${x})`);
  assert.deepEqual([sigmoid(-1e9) < 1e-300, sigmoid(0), sigmoid(1e9)], [true, 0.5, 1]);
});

test('gradient tính tay khớp với đo bằng cách nhích từng trọng số', () => {
  const input = [0.3, -0.7, 1.1], goal = [0.2, -0.4], network = new Network(3, 6, 2, random(7), 1);
  const lossOf = (): number => network.run(input).reduce((sum, y, i) => sum + (y - goal[i]!) ** 2, 0), before = network.weights.slice(), measured = before.map((weight, i) => {
    network.weights[i] = weight + 1e-6; const up = lossOf(); network.weights[i] = weight - 1e-6; const down = lossOf(); network.weights[i] = weight;
    return (up - down) / 2e-6;
  });
  network.learn([...network.run(input)].map((y, i) => 2 * (y - goal[i]!)));
  // Bước Adam đầu tiên dài đúng bằng tốc độ học, ngược chiều gradient. Chỗ gradient bằng 0 thì đứng yên.
  network.update(0.001, Number.POSITIVE_INFINITY);
  network.weights.forEach((weight, i) => { const expected = Math.abs(measured[i]!) < 1e-5 ? 0 : -0.001 * Math.sign(measured[i]!); assert.ok(Math.abs(weight - before[i]! - expected) < 2e-6, `trọng số ${i}`); });
});

test('mạng học được một hàm đơn giản', () => {
  const next = random(1), network = new Network(1, 16, 1, next, 1);
  for (let i = 0; i < 3000; i++) { for (let k = 0; k < 8; k++) { const x = next() * 2 - 1; network.learn([(network.run([x])[0]! - Math.abs(x)) / 4]); } network.update(0.005, 10); }
  for (const x of [-0.8, -0.3, 0.4, 0.9]) assert.ok(Math.abs(network.run([x])[0]! - Math.abs(x)) < 0.06, `|${x}|`);
});
