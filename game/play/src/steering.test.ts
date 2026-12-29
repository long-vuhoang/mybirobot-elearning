import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FREE, KEYS, steer } from './steering.ts';

const REST = { x: 0, y: 0 }, STILL = { turn: 0, gas: false, ahead: 0, side: 0 };
test('hai cần gạt: cần trái tiến lùi và rẽ, cần phải tiến lùi và đi ngang', () => {
  assert.deepEqual(steer(FREE, REST, REST), STILL);
  assert.deepEqual(steer(FREE, { x: -1, y: 0.5 }, REST), { ...STILL, turn: 1, ahead: 0.5 });
  assert.deepEqual(steer(FREE, REST, { x: 1, y: -1 }), { ...STILL, ahead: -1, side: -1 });
  assert.equal(steer(FREE, { x: 0, y: 1 }, { x: 0, y: 1 }).ahead, 1, 'đẩy cả hai cần cũng không nhanh hơn mức tối đa');
});
test('phím được ưu tiên hơn cần gạt, bấm hai phím ngược nhau thì triệt tiêu', () => {
  const pushed = { x: -1, y: 0 };
  assert.deepEqual(steer({ ...FREE, right: true, gas: true }, pushed, REST), { ...STILL, turn: -1, gas: true });
  assert.equal(steer({ ...FREE, left: true, right: true }, pushed, REST).turn, 0);
  assert.deepEqual(steer({ ...FREE, back: true, sideLeft: true }, REST, REST), { ...STILL, ahead: -1, side: 1 });
  assert.equal(steer({ ...FREE, back: true, gas: true }, REST, REST).ahead, 0);
  assert.deepEqual([KEYS.KeyA, KEYS.KeyD, KEYS.KeyW, KEYS.KeyS], [KEYS.ArrowLeft, KEYS.ArrowRight, KEYS.ArrowUp, KEYS.ArrowDown]);
});
