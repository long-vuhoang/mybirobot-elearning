import assert from 'node:assert/strict';
import { test } from 'node:test';
import { percent, votesToShow, watchOf } from './report.ts';

const rooms = (...votes: number[]) => votes.map((n, i) => ({ name: `L${i + 1}`, votes: n })), names = (list: { name: string }[]): string => list.map(({ name }) => name).join();
test('gộp phiếu của cả khối: không bao giờ trừ ra được một nhóm dưới 5 phiếu', () => {
  for (const [votes, shown, leftOut] of [[[20, 3], 'L1', 'L2'], [[20, 3, 2], 'L1,L2,L3', ''], [[3, 1], '', 'L1,L2'], [[2, 2, 1], 'L1,L2,L3', ''], [[5], 'L1', ''], [[4], '', 'L1'], [[0, 9], 'L2', ''], [[], '', '']] as const) {
    const result = votesToShow(rooms(...votes));
    assert.deepEqual([names(result.shown), names(result.leftOut)], [shown, leftOut], votes.join());
  }
  // Thử mọi cách chia: tổng đang hiện trừ đi những lớp tự xem được (từ 5 phiếu) phải bằng 0 hoặc từ 5 trở lên.
  for (let n = 0; n < 9 ** 4; n++) {
    const votes = [n % 9, Math.floor(n / 9) % 9, Math.floor(n / 81) % 9, Math.floor(n / 729)], { shown } = votesToShow(rooms(...votes)), sum = (list: { votes: number }[]): number => list.reduce((total, one) => total + one.votes, 0), rest = sum(shown) - sum(shown.filter((one) => one.votes >= 5));
    assert.ok(rest === 0 || rest >= 5, votes.join());
  }
});
test('cần để ý: lâu không học, nộp mãi chưa có sao, đúng ít; mới trả lời vài câu thì chưa kết luận', () => {
  const fine = { daysAgo: 2, now: { no: 2, right: 8, answered: 10 }, stuck: null };
  assert.equal(watchOf(fine), null);
  assert.deepEqual(watchOf({ ...fine, daysAgo: 14 }), { why: 'idle', days: 14 });
  assert.equal(watchOf({ ...fine, daysAgo: 13 }), null);
  assert.deepEqual(watchOf({ ...fine, stuck: { lesson: 'Con lắc', tries: 3 } }), { why: 'stuck', lesson: 'Con lắc', tries: 3 });
  assert.equal(watchOf({ ...fine, stuck: { lesson: 'Con lắc', tries: 2 } }), null);
  assert.deepEqual(watchOf({ ...fine, now: { no: 2, right: 4, answered: 10 } }), { why: 'hard', percent: 40, chapter: 2 });
  assert.equal(watchOf({ ...fine, now: { no: 2, right: 0, answered: 3 } }), null);
  assert.equal(watchOf({ daysAgo: null, now: null, stuck: null }), null, 'chưa học gì thì chưa có gì để lo');
  assert.deepEqual([percent(1, 3), percent(0, 0)], [33, null]);
});
