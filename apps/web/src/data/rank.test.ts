import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakeClassmates, mondayOf, rankRows } from './rank.ts';

const of = (name: string, xp: number, me = false) => ({ name, xp, me });
test('tuần bắt đầu từ thứ Hai, chủ nhật vẫn thuộc tuần trước', () => assert.deepEqual(['2026-12-28', '2026-12-30', '2027-01-03', '2027-01-04'].map(mondayOf), ['2026-12-28', '2026-12-28', '2026-12-28', '2027-01-04']));
test('cao xếp trước, bằng XP thì cùng hạng, hạng sau nhảy cách', () => {
  assert.deepEqual(rankRows([of('Vy', 10), of('An', 30), of('Bình', 20), of('Ánh', 20, true)]).map(({ rank, name }) => `${rank} ${name}`), ['1 An', '2 Ánh', '2 Bình', '4 Vy']);
});
test('chưa có XP thì chưa có hạng', () => assert.deepEqual(rankRows([of('An', 0), of('Bình', 5)]).map(({ rank }) => rank), [1, null]));
test('bạn cùng lớp giả giữ nguyên XP trong tuần, sang tuần thì đổi', () => {
  assert.deepEqual(fakeClassmates('8A', '2026-12-28'), fakeClassmates('8A', '2026-12-28'));
  assert.notDeepEqual(fakeClassmates('8A', '2026-12-28'), fakeClassmates('8A', '2027-01-04'));
  assert.ok(new Set(fakeClassmates('8A', '2026-12-28').map(({ xp }) => xp)).size > 8, 'XP phải khác nhau đủ nhiều để thử');
});
