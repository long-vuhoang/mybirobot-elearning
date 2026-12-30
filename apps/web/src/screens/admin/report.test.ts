import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Effect, OpinionResult, SchoolClass } from 'contracts';
import { strFromU8, unzipSync } from 'fflate';
import { viewingOf } from './group.ts';
import { goalsOf, reportSheets } from './report.ts';
import { xlsxOf } from './xlsx.ts';

const counts = { fit: { too_easy: 0, right: 5, hard: 1, too_hard: 0 }, liking: { love: 6, like: 0, neutral: 0, dislike: 0 }, more: { yes: 3, maybe: 3, no: 0 }, helps: { a_lot: 1, a_little: 1, not_yet: 2, not_taught: 2 } };
const full: OpinionResult = { chapterId: 'c1', title: 'Khớp', votes: 6, counts, leftOut: [] }, few: OpinionResult = { chapterId: 'c2', title: 'Mô-men', votes: 0, counts: null, leftOut: ['8A'] };
const effect: Effect = { students: 10, signedIn: 8, first: 71, weeks: [{ from: '2026-12-21', students: 3 }, { from: '2026-12-28', students: 4 }], chapters: [{ id: 'c1', title: 'Khớp', finished: 6, first: 80, mark: '7,4' }], hard: [], rooms: [] };

test('áp dụng chỉ tính những em đã học phần đó ở lớp; chưa có phiếu thì chưa có số', () => {
  assert.deepEqual(goalsOf([full, few]), { applied: 50, keen: 50 });
  assert.deepEqual(goalsOf([few]), { applied: null, keen: null });
  assert.deepEqual(goalsOf([{ ...full, counts: { ...counts, helps: { a_lot: 0, a_little: 0, not_yet: 0, not_taught: 6 } } }]).applied, null);
});

test('tệp Excel: đủ bốn trang, dưới 5 phiếu thì không ghi số, tên lớp lạ không thành công thức hay làm hỏng tệp', () => {
  const sheets = reportSheets([{ name: '=1+1<&"\u0001' }], [{ effect, opinions: [full, few] }]), files = unzipSync(xlsxOf(sheets)), read = (no: number): string => strFromU8(files[`xl/worksheets/sheet${no}.xml`]!);
  assert.deepEqual(sheets.map(({ name }) => name), ['Theo lớp', 'Theo chương', 'Ý kiến học sinh', 'Cách đọc']);
  assert.deepEqual(sheets[0]!.rows[1]!.slice(1), [10, 8, 4, 71, 50, 50]);
  assert.deepEqual(sheets[2]!.rows.at(-1)!.slice(1), ['2. Mô-men', 'Dưới 5 phiếu', null, null, null, null]);
  assert.equal(sheets[2]!.rows.length, 1 + 4 + 4 + 3 + 4 + 1);
  assert.ok(read(1).includes('=1+1&lt;&amp;&quot;</t>'));
  assert.ok(!Object.values(files).some((file) => strFromU8(file).includes('<f>')));
  assert.ok(read(1).includes('<c r="B2"><v>10</v></c>'), 'số là số, để thầy cô tính tiếp được');
});

test('đang xem lớp hay khối nào lấy từ địa chỉ; địa chỉ lạ thì về khối đầu tiên', () => {
  const room = (id: string, grade: number, schoolYear = '2026-2027'): SchoolClass => ({ id, name: id, grade, schoolYear, students: 1, onFirstPassword: 0, surveyOpen: false }), all = [room('8A', 8), room('8B', 8), room('9A', 9), room('7A', 7, '2025-2026')];
  const seen = (search: string) => { const viewing = viewingOf(all, search)!; return [viewing.group, viewing.rooms.map(({ id }) => id)]; };
  assert.deepEqual(seen(''), [{ year: '2026-2027', grade: 8 }, ['8A', '8B']]);
  assert.deepEqual(seen('lop=9A'), [{ classId: '9A' }, ['9A']]);
  assert.deepEqual(seen('nam=2025-2026&khoi=7'), [{ year: '2025-2026', grade: 7 }, ['7A']]);
  assert.deepEqual(seen('lop=da-xoa&khoi=99'), [{ year: '2026-2027', grade: 8 }, ['8A', '8B']]);
  assert.equal(viewingOf([], 'lop=9A'), null);
});
