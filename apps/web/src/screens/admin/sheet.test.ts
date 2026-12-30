import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Cell, rosterOf, schoolYearOf, type Sheet, yearsAround } from './sheet.ts';

const HEAD = ['Họ tên', 'Khối', 'Lớp'], sheet = (data: Cell[][], name = 'Khối 8'): Sheet => ({ sheet: name, data });
const rows = (...data: Cell[][]) => { const reading = rosterOf([sheet(data)]); return 'rows' in reading ? reading.rows.map(({ line, displayName, grade, className }) => [line, displayName, grade, className]) : reading.trouble; };
const day = (month: number, date: number): Date => new Date(Date.UTC(2026, month - 1, date));

test('đúng tệp mẫu: số dòng là số dòng trong Excel, khối dạng số thành chữ', () => assert.deepEqual(rows(HEAD, ['Nguyễn Hà My', 8, '8A'], ['Trần An', '8', '8B']), [[2, 'Nguyễn Hà My', '8', '8A'], [3, 'Trần An', '8', '8B']]));
test('có tên trường phía trên, cột thừa, cột đổi chỗ, tiêu đề viết khác, dòng trống xen giữa', () => assert.deepEqual(
  rows(['TRƯỜNG THCS NGUYỄN DU'], [], ['STT', 'LỚP', 'Họ và tên', 'Ngày sinh', 'Khối '], [1, '8A', '  Nguyễn  Hà My', day(1, 5), 8], [null, null, null, null, null], [2, '8A', 'Trần An', null, 8]),
  [[4, 'Nguyễn Hà My', '8', '8A'], [6, 'Trần An', '8', '8A']],
));
test('ngày sinh và cột thừa không bao giờ có trong dữ liệu gửi đi', () => {
  const reading = rosterOf([sheet([[...HEAD, 'Ngày sinh'], ['An', 8, '8A', '05/01/2013']])]);
  assert.deepEqual('rows' in reading && reading.rows, [{ line: 2, displayName: 'An', grade: '8', className: '8A' }]);
});
test('lớp 8/1 bị Excel đổi thành ngày: máy kiểu Việt hay kiểu Mỹ đều hiểu lại đúng', () => assert.deepEqual(rows(HEAD, ['An', 8, day(1, 8)], ['Bình', 8, day(8, 1)], ['Chi', 8, '8/2'], ['Dũng', 11, day(12, 11)]), [[2, 'An', '8', '8/1'], [3, 'Bình', '8', '8/1'], [4, 'Chi', '8', '8/2'], [5, 'Dũng', '11', '11/12']]));
test('lớp 10E1 bị Excel đổi thành số 100: hiểu lại đúng', () => assert.deepEqual(rows(HEAD, ['An', 10, 100], ['Bình', 10, 1000], ['Chi', 8, 80], ['Dũng', 10, '10E1'], ['Giang', 9, 9]), [[2, 'An', '10', '10E1'], [3, 'Bình', '10', '10E2'], [4, 'Chi', '8', '8E1'], [5, 'Dũng', '10', '10E1'], [6, 'Giang', '9', '9']]));
test('ô thiếu vẫn gửi lên để máy chủ báo đúng dòng', () => assert.deepEqual(rows(HEAD, ['An'], [null, 8, '8A']), [[2, 'An', '', ''], [3, '', '8', '8A']]));
test('thiếu cột nào thì nói đúng cột đó', () => {
  assert.match(String(rows(['Họ tên', 'Lớp'], ['An', '8A'])), /^Không thấy cột Khối\./);
  assert.match(String(rows(['An', 8, '8A'])), /^Không thấy cột Họ tên, Khối, Lớp\./);
  assert.match(String(rows()), /^Không thấy cột/);
});
test('chưa có em nào, hoặc quá 500 em', () => {
  assert.match(String(rows(HEAD, [null])), /chưa có học sinh nào/);
  assert.match(String(rows(HEAD, ...Array.from({ length: 501 }, (_, i) => [`Em ${i}`, 8, '8A']))), /^Tệp có 501 học sinh/);
  assert.equal(rows(HEAD, ...Array.from({ length: 500 }, (_, i) => [`Em ${i}`, 8, '8A'])).length, 500);
});
test('nhiều trang tính: đọc trang có đủ cột, và nói rõ trang nào bị bỏ qua', () => {
  const reading = rosterOf([sheet([['Ghi chú']], 'Hướng dẫn'), sheet([HEAD, ['An', 8, '8A']], '8A'), sheet([HEAD, ['Bình', 8, '8B']], '8B'), sheet([[null]], 'Trống')]);
  assert.deepEqual('rows' in reading && [reading.rows.length, reading.ignored], [1, ['Hướng dẫn', '8B']]);
});
test('năm học điền sẵn: từ tháng 7 là năm mới', () => {
  assert.deepEqual([new Date(2026, 11, 30), new Date(2027, 5, 30), new Date(2027, 6, 1)].map(schoolYearOf), ['2026-2027', '2026-2027', '2027-2028']);
  assert.deepEqual(yearsAround('2026-2027'), ['2025-2026', '2026-2027', '2027-2028']);
});
