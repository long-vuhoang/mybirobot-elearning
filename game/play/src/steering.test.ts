import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEYS, readStick, REST, steer } from './steering.ts';

const FREE = { left: false, right: false, gas: false };
test('cần gạt: giữa thì đứng yên, đẩy sang bên thì rẽ dần, đẩy lên thì chạy, kéo quá vành thì núm dừng ở vành', () => {
  assert.deepEqual(readStick(0, 0, 60, true), REST);
  assert.equal(readStick(8, 0, 60, true).turn, 0, 'ngón tay run nhẹ thì chưa rẽ');
  const half = readStick(-36, 0, 60, true), full = readStick(-600, 0, 60, true);
  assert.ok(half.turn > 0.3 && half.turn < 0.7, String(half.turn));
  assert.deepEqual([full.turn, full.x, full.gas], [1, -1, false]);
  assert.equal(readStick(600, 0, 60, true).turn, -1);
  const up = readStick(20, -200, 60, true);
  assert.ok(up.gas && Math.abs(Math.hypot(up.x, up.y) - 1) < 1e-9);
  assert.equal(readStick(0, 60, 60, true).gas, false, 'kéo xuống không phải là chạy');
  assert.deepEqual(readStick(0, -60, 60, false), REST, 'trò không có chân ga thì đẩy lên không làm gì');
});
test('phím và cần gạt gộp làm một: phím được ưu tiên, bấm hai phím ngược nhau thì đi thẳng', () => {
  const stick = { x: -1, y: 0, turn: 1, gas: false };
  assert.deepEqual(steer(FREE, REST), { turn: 0, gas: false });
  assert.deepEqual(steer(FREE, stick), { turn: 1, gas: false });
  assert.deepEqual(steer({ ...FREE, right: true, gas: true }, stick), { turn: -1, gas: true });
  assert.equal(steer({ ...FREE, left: true, right: true }, stick).turn, 0);
  assert.deepEqual([KEYS.KeyA, KEYS.KeyD, KEYS.KeyW], [KEYS.ArrowLeft, KEYS.ArrowRight, KEYS.ArrowUp]);
});
