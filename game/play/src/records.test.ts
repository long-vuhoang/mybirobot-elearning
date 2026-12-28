import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAMES, gameOf } from './games.ts';
import { bestOf, hasDecorated, keep, markDecorated } from './records.ts';

const race = gameOf('race')!, hop = gameOf('hop')!;
test('kỷ lục: giây thì nhỏ hơn mới tốt, cm thì lớn hơn mới tốt, bằng nhau không tính là phá', () => {
  assert.equal(bestOf('an', race), null);
  assert.deepEqual([keep('an', race, 9), keep('an', race, 9), keep('an', race, 10), keep('an', race, 8.5)], ['first', 'same', 'same', 'record']);
  assert.deepEqual([keep('an', hop, 9), keep('an', hop, 8), keep('an', hop, 9.1)], ['first', 'same', 'record']);
  assert.deepEqual([bestOf('an', race), bestOf('an', hop)], [8.5, 9.1]);
});
test('mỗi học sinh một kỷ lục riêng, đánh dấu đã trang trí không làm mất kỷ lục', () => {
  assert.equal(bestOf('binh', race), null);
  assert.equal(hasDecorated('an'), false);
  markDecorated('an');
  assert.deepEqual([hasDecorated('an'), hasDecorated('binh'), bestOf('an', race)], [true, false, 8.5]);
});
test('khoảng kết quả mẫu đúng chiều với luật từng trò', () => { for (const { low, sample: [best, worst], id } of GAMES) assert.ok(low ? best < worst : best > worst, id); });
