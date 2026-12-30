import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RosterRow } from 'contracts';
import { checkRoster } from './roster.ts';

const row = (line: number, displayName = 'Nguyễn Hà My', grade = '8', className = '8A'): RosterRow => ({ line, displayName, grade, className });
const says = (...rows: RosterRow[]): string[] => checkRoster(rows).problems.map(({ column, message }) => `${column}|${message}`);

test('danh sách đúng: dọn khoảng trắng, khối thành số', () => {
  assert.deepEqual(checkRoster([row(2, '  Nguyễn  Hà My ', ' 8 ', ' 8A '), row(3, 'Trần An', '08', '8A'), row(4, 'Lê Huy', '12', '12 Tin')]), { problems: [], pupils: [
    { line: 2, displayName: 'Nguyễn Hà My', grade: 8, className: '8A' }, { line: 3, displayName: 'Trần An', grade: 8, className: '8A' }, { line: 4, displayName: 'Lê Huy', grade: 12, className: '12 Tin' },
  ] });
});
test('có học sinh lớp 4: báo đúng dòng, và không trả về em nào', () => {
  const { problems, pupils } = checkRoster([row(6), row(7, 'Trần Gia Hân', '4', '4A')]);
  assert.deepEqual([problems, pupils], [[{ line: 7, column: 'grade', message: 'Dòng 7: chưa hỗ trợ lớp 4.' }], []]);
});
test('báo đủ mọi lỗi của mọi dòng, kể cả nhiều lỗi trên một dòng', () => assert.deepEqual(says(row(2, '', '', ''), row(3), row(9, 'Lê Khoa', '8', '7A')), [
  'displayName|Dòng 2: chưa có họ tên.', 'grade|Dòng 2: chưa có khối.', 'className|Dòng 2: chưa có lớp.', 'className|Dòng 9: khối 8 nhưng lớp ghi 7A.',
]));
test('khối gõ sai', () => {
  for (const grade of ['tám', '13', '0', '-8', '8.5', '8A', '808']) assert.deepEqual(says(row(2, 'An', grade)), ['grade|Dòng 2: khối phải là số từ 5 tới 12.'], grade);
  for (const grade of ['1', '2', '3', '4']) assert.deepEqual(says(row(2, 'An', grade, `${grade}A`)), [`grade|Dòng 2: chưa hỗ trợ lớp ${grade}.`]);
  for (let grade = 5; grade <= 12; grade++) assert.deepEqual(says(row(2, 'An', `${grade}`, `${grade}A`)), []);
});
test('tên lớp: khối 1 không khớp lớp 10, không bắt đầu bằng số, dài quá', () => {
  assert.deepEqual(says(row(2, 'An', '10', '1A')), ['className|Dòng 2: khối 10 nhưng lớp ghi 1A.']);
  assert.deepEqual(says(row(2, 'An', '8', 'Chuyên Toán')), ['className|Dòng 2: tên lớp phải bắt đầu bằng số khối, ví dụ 8A.']);
  assert.deepEqual(says(row(2, 'An', '8', `8${'A'.repeat(40)}`)), ['className|Dòng 2: tên lớp không đúng.']);
});
test('họ tên không có chữ, hoặc có ký tự cơ sở dữ liệu không lưu được', () => {
  for (const name of ['123', '---', 'An\0', 'An\ud800']) assert.deepEqual(says(row(2, name)), ['displayName|Dòng 2: họ tên không đúng.'], JSON.stringify(name));
});
test('hai em trùng họ tên và lớp: báo dòng sau, chỉ rõ dòng trước, dù viết hoa hay mã hóa dấu khác nhau', () => {
  const twin = 'null|Dòng 9: trùng họ tên và lớp với dòng 2. Để lại một dòng, em còn lại thêm riêng sau.';
  for (const [name, room] of [['Nguyễn Hà My', '8A'], ['NGUYỄN HÀ MY', '8a'], ['Nguyễn Hà My'.normalize('NFD'), '8 A']] as const) assert.deepEqual(says(row(2), row(9, name, '8', room)), [twin]);
  assert.deepEqual(says(row(2), row(9, 'Nguyễn Hà My', '8', '8B'), row(10, 'Nguyễn Hạ My')), [], 'khác lớp, hay khác dấu, là hai em khác nhau');
});
