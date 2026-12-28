import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RankRow } from 'contracts';
import { climbOf, rowsAt } from './climb.ts';

const board = (mine: number, ...xps: number[]): RankRow[] => [...xps.map((xp, i) => ({ name: `Bạn ${i + 1}`, xp, me: false })), { name: 'Hà My', xp: mine, me: true }]
  .sort((a, b) => b.xp - a.xp).map((row, _, all) => ({ ...row, rank: row.xp > 0 ? 1 + all.filter(({ xp }) => xp > row.xp).length : null }));
const steps = (rows: RankRow[], gained: number) => { const climb = climbOf(rows, gained); return climb && [climb.from, climb.to, climb.rankBefore]; };

test('vượt hai bạn: từ vị trí 3 lên 1', () => assert.deepEqual(steps(board(55, 90, 50, 40, 10), 30), [3, 1, 4]));
test('không vượt ai, không được cộng XP, hoặc không có tên trên bảng thì không có gì', () => {
  assert.equal(climbOf(board(45, 90, 50, 40, 10), 3), null);
  assert.equal(climbOf(board(55, 50), 0), null);
  assert.equal(climbOf(board(0, 50, 0), 10), null, 'XP vừa cộng thuộc tuần trước');
  assert.equal(climbOf(board(55, 50).filter(({ me }) => !me), 10), null);
});
test('đuổi kịp và bằng XP cũng là lên hạng; đang bằng rồi hơn thì là vượt', () => {
  assert.deepEqual(steps(board(50, 90, 50), 20), [2, 1, 3]);
  assert.deepEqual(steps(board(55, 90, 50), 5), [2, 1, 2]);
});
test('điểm đầu tiên trong tuần: từ chưa có hạng', () => {
  assert.deepEqual(steps(board(30, 90, 20, 0), 30), [3, 1, null]);
  assert.equal(steps(board(30, 90, 50), 30), null, 'vẫn đứng cuối thì không có gì để xem');
});
test('qua tuần mới giữa bài: không tính ra XP âm', () => assert.equal(climbOf(board(10, 5), 40)?.xpBefore, 0));
test('dọc đường: hạng của mình và của các bạn luôn khớp nhau, tới nơi đúng bằng bảng thật', () => {
  const rows = board(55, 90, 50, 40, 10), climb = climbOf(rows, 30)!, at = (i: number) => { const { me, others } = rowsAt(climb, i); return [me.rank, me.xp, ...others.map(({ rank }) => rank)]; };
  assert.deepEqual([at(3), at(2), at(1)], [[4, 25, 1, 2, 3, 5], [3, 40, 1, 2, 4, 5], [2, 55, 1, 3, 4, 5]]);
});
