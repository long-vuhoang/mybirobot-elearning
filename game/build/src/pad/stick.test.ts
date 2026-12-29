import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readStick, REST } from './stick.ts';

test('cần gạt: giữa thì đứng yên, đẩy nhẹ thì ít, đẩy hết cỡ thì hết cỡ, kéo quá vành thì núm dừng ở vành', () => {
  assert.deepEqual(readStick(0, 0, 60, true).pushed, REST);
  assert.deepEqual(readStick(8, 6, 60, true).pushed, REST, 'ngón tay run nhẹ thì chưa tính');
  const half = readStick(-36, 0, 60, true).pushed, up = readStick(0, -200, 60, true);
  assert.ok(half.x < -0.3 && half.x > -0.7 && half.y === 0, String(half.x));
  assert.deepEqual([up.knob, up.pushed], [{ x: 0, y: 1 }, { x: 0, y: 1 }]);
  assert.equal(readStick(0, 200, 60, true).pushed.y, -1);
  const corner = readStick(300, -300, 60, true).knob;
  assert.ok(Math.abs(Math.hypot(corner.x, corner.y) - 1) < 1e-9);
});
test('đẩy lên mà tay hơi lệch thì vẫn đi thẳng; cần chỉ rẽ được thì đẩy lên không làm gì', () => {
  assert.equal(readStick(9, -58, 60, true).pushed.x, 0);
  assert.deepEqual(readStick(0, -60, 60, false).pushed, REST);
});
