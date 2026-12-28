import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Box, place } from './place.ts';

const NOTE = { width: 320, height: 160 }, VIEWS = [[1280, 800], [1366, 650], [820, 1000], [390, 844], [360, 640]] as const;
const apart = (a: Box, b: Box): boolean => a.left + a.width <= b.left || b.left + b.width <= a.left || a.top + a.height <= b.top || b.top + b.height <= a.top;

test('ở mọi cỡ màn, ô chữ nằm trọn trong màn và không che chỗ đang chỉ', () => {
  for (const [width, height] of VIEWS) for (const w of [44, 120, 200, 300]) for (const h of [40, 56, 90]) for (let left = 0; left + w <= width; left += 23) for (let top = 4; top + h <= height - 4; top += 19) {
    const target = { left, top, width: w, height: h }, note = { ...NOTE, width: Math.min(NOTE.width, width - 28) }, { hole, arrow, note: at } = place(target, note, { width, height }), where = JSON.stringify({ width, height, target, at });
    assert.ok(at.x >= 14 && at.x + note.width <= width - 14 && at.y >= 14 && at.y + note.height <= height, where);
    assert.ok(apart({ left: at.x, top: at.y, ...note }, hole), `che mất: ${where}`);
    assert.ok(arrow.x >= 0 && arrow.x + 92 <= width, where);
  }
});
test('đầu mũi tên chạm mép dưới của chỗ đang chỉ', () => {
  const { arrow } = place({ left: 300, top: 400, width: 200, height: 50 }, NOTE, { width: 1280, height: 800 });
  assert.deepEqual(arrow, { x: 420, y: 448 });
});
