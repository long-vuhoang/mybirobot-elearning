import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayOf, shiftDay, streakOf, weekdaysTo } from './streak.ts';
import { firstStreakToday } from './streakSeen.ts';

const today = '2026-12-30'; // thứ tư
test('học liền ba ngày tới hôm nay', () => assert.deepEqual(streakOf(['2026-12-28', '2026-12-29', today], today), { days: 3, today: true, week: [false, false, false, false, true, true, true] }));
test('hôm nay chưa học thì chuỗi tới hôm qua vẫn còn', () => { const s = streakOf(['2026-12-28', '2026-12-29'], today); assert.deepEqual([s.days, s.today], [2, false]); });
test('nghỉ trọn một ngày thì bắt đầu lại', () => { assert.equal(streakOf(['2026-12-27', '2026-12-28'], today).days, 0); assert.equal(streakOf(['2026-12-27', '2026-12-28', today], today).days, 1); });
test('thứ của bảy ngày gần nhất, tới thứ tư', () => assert.deepEqual(weekdaysTo(today), [4, 5, 6, 0, 1, 2, 3]));
test('chưa học ngày nào', () => assert.equal(streakOf([], today).days, 0));
test('qua năm mới vẫn liền', () => { assert.equal(shiftDay('2027-01-01', -1), '2026-12-31'); assert.equal(streakOf(['2026-12-31', '2027-01-01'], '2027-01-01').days, 2); });
test('ngày tính theo giờ Việt Nam: 17 giờ 30 UTC đã là hôm sau', () => assert.deepEqual([dayOf(new Date('2026-12-28T16:30:00Z')), dayOf(new Date('2026-12-28T17:30:00Z'))], ['2026-12-28', '2026-12-29']));
test('màn chuỗi ngày: mỗi học sinh một lần mỗi ngày, kể cả khi trình duyệt chặn bộ nhớ', () => {
  const morning = new Date('2026-12-28T02:00:00Z'), night = new Date('2026-12-28T16:30:00Z'), nextDay = new Date('2026-12-28T17:30:00Z');
  const ask = (): boolean[] => [firstStreakToday('a', morning), firstStreakToday('a', night), firstStreakToday('b', night), firstStreakToday('a', nextDay)];
  // Node không có bộ nhớ trang, giống trình duyệt đang chặn.
  assert.deepEqual(ask(), [true, false, true, true]);
});
