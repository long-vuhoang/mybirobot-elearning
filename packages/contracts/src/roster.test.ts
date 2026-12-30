import assert from 'node:assert/strict';
import { randomInt } from 'node:crypto';
import { test } from 'node:test';
import { checkRoster, easyPassword, type Enrolled, planRoster, properName, roomName, tidy, usernameOf } from './roster.ts';
import type { RosterRow } from './types.ts';

const random = (below: number): number => randomInt(below);
/** Lần lượt trả các số đã cho, để kiểm được từng chữ. */
const picks = (...numbers: number[]) => (): number => numbers.shift() ?? 0;
const name = (displayName: string, number = 7): string => usernameOf(displayName, new Set(), picks(number));

test('tên, rồi chữ cái đầu của họ và tên đệm, bỏ dấu, rồi số', () => {
  const names: [string, string][] = [
    ['Vũ Hoàng Long', 'longvh07'], ['Nguyễn Hà My', 'mynh07'], ['Trần An', 'ant07'], ['An', 'an07'],
    ['Đỗ Thị Đoan Đức', 'ducdtd07'], ['Phạm Nguyễn Thuỳ Ưng', 'ungpnt07'], ['H’Hen Niê', 'nieh07'],
  ];
  for (const [displayName, wanted] of names) assert.equal(name(displayName), wanted, displayName);
  assert.equal(name('Vũ Hoàng Long', 36), 'longvh36');
});
test('dấu mã hóa kiểu tách rời và khoảng trắng thừa cho cùng một tên', () => {
  const messy = '  Nguyễn   Hà\u00a0My '.normalize('NFD');
  assert.equal(name(messy), 'mynh07');
  assert.equal(tidy(messy), 'Nguyễn Hà My'.normalize('NFC'));
});
test('trùng thì lấy số khác, trùng mãi thì số dài thêm', () => {
  assert.equal(usernameOf('Vũ Hoàng Long', new Set(['longvh20']), picks(20, 20, 41)), 'longvh41');
  assert.equal(usernameOf('Vũ Hoàng Long', new Set(['longvh20']), picks(20, 20, 20, 20, 20, 36)), 'longvh036');
});
test('một nghìn em trùng hẳn họ tên vẫn mỗi em một tên, phần lớn vẫn ngắn', () => {
  const taken = new Set<string>();
  for (let i = 0; i < 1000; i++) taken.add(usernameOf('Nguyễn Văn Anh', taken, random));
  assert.equal(taken.size, 1000);
  for (const one of taken) assert.match(one, /^anhnv\d{2,5}$/);
});
test('họ tên không có chữ Latinh, và họ tên rất dài, vẫn ra tên đăng nhập được', () => {
  assert.equal(name('李小龙'), 'hs07');
  assert.ok(name(`${'b '.repeat(60)}${'a'.repeat(80)}`).length <= 60);
});

test('mật khẩu ban đầu: đủ dài, không có ký tự dễ nhầm hay chữ bị bộ gõ tiếng Việt đổi, không lặp', () => {
  const many = Array.from({ length: 5000 }, () => easyPassword(8, random));
  for (const one of many) assert.match(one, /^[bcfghjkmnpqrstvxz2-9]{8}$/);
  assert.equal(new Set(many).size, many.length);
  assert.equal(new Set(many.join('')).size, 25, 'ký tự nào cũng phải có lúc được chọn');
});

const row = (line: number, displayName = 'Nguyễn Hà My', grade = '8', className = '8A'): RosterRow => ({ line, displayName, grade, className });
const says = (...rows: RosterRow[]): string[] => checkRoster(rows).problems.map(({ column, message }) => `${column}|${message}`);

test('danh sách đúng: dọn khoảng trắng, khối thành số', () => {
  assert.deepEqual(checkRoster([row(2, '  Nguyễn  Hà My ', ' 8 ', ' 8A '), row(3, 'Trần An', '08', '8A'), row(4, 'Lê Huy', '12', '12 Tin')]), { problems: [], pupils: [
    { line: 2, displayName: 'Nguyễn Hà My', grade: 8, className: '8A' }, { line: 3, displayName: 'Trần An', grade: 8, className: '8A' }, { line: 4, displayName: 'Lê Huy', grade: 12, className: '12TIN' },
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
  assert.deepEqual(says(row(2, 'An', '8', 'Chuyên Toán')), ['className|Dòng 2: tên lớp phải bắt đầu bằng số khối, ví dụ 8A hay 10A1.']);
  assert.deepEqual(says(row(2, 'An', '8', `8${'A'.repeat(40)}`)), ['className|Dòng 2: tên lớp không đúng, chỉ dùng chữ và số, ví dụ 8A, 10A1, 8/1.']);
});
test('họ tên có số hay ký tự lạ thì từ chối, nói rõ vì sao', () => {
  for (const name of ['Nguyễn Văn An 2', '123', 'An1', 'Lê ３ Na']) assert.deepEqual(says(row(2, name)), ['displayName|Dòng 2: họ tên không được có số.'], name);
  for (const name of ['---', 'An (A)', 'Lê Na @', 'An_Bình', 'Lê, Na', 'An\0', 'An\ud800', 'Lê Na 🙂']) assert.deepEqual(says(row(2, name)), ['displayName|Dòng 2: họ tên có ký tự lạ, chỉ dùng chữ cái.'], JSON.stringify(name));
  for (const name of ['H’Hen Niê', "H'Hen Niê", 'Y-Moan Êban', 'Nguyễn Hà My'.normalize('NFD'), 'An']) assert.deepEqual(says(row(2, name)), [], name);
});
test('họ tên và tên lớp được viết lại cho đúng kiểu', () => {
  for (const [typed, wanted] of [['NGUYỄN HÀ MY', 'Nguyễn Hà My'], ['nguyễn  hà my', 'Nguyễn Hà My'], ['đỗ thị ÁNH', 'Đỗ Thị Ánh'], ['NGuyễn hÀ My', 'Nguyễn Hà My'], ["H'HEN NIÊ", "H'Hen Niê"], ['Y-MOAN êban', 'Y-Moan Êban'], ['ĐẶNG ƯNG'.normalize('NFD'), 'Đặng Ưng']] as const) assert.equal(properName(typed), wanted.normalize('NFC'));
  for (const [typed, wanted] of [['10 a1', '10A1'], ['10A2', '10A2'], [' 10 D 1 ', '10D1'], ['8a', '8A'], ['12 tin', '12TIN'], ['11đ', '11Đ'], ['8 / 1', '8/1']] as const) assert.equal(roomName(typed), wanted);
  assert.deepEqual(checkRoster([row(2, 'TRẦN an', '10', '10 a1')]).pupils, [{ line: 2, displayName: 'Trần An', grade: 10, className: '10A1' }]);
});
test('lớp 10A1, 10A2, 10D1, 10A10 đều là khối 10; xếp theo số chứ không theo chữ', () => {
  const rooms = ['10D1', '10 a10', '10A2', '10a1', '9A1'], { problems, pupils } = checkRoster(rooms.map((room, i) => row(i + 2, 'Lê Na', String(Number.parseInt(room, 10)), room)));
  assert.deepEqual([problems, planRoster(pupils, [], '2026-2027').classes.map(({ name }) => name)], [[], ['9A1', '10A1', '10A2', '10A10', '10D1']]);
  for (const room of ['10A@', '10A1!', '10_A1']) assert.match(says(row(2, 'An', '10', room))[0]!, /tên lớp không đúng/);
});
test('hai em trùng họ tên và lớp: báo dòng sau, chỉ rõ dòng trước, dù viết hoa hay mã hóa dấu khác nhau', () => {
  const twin = 'null|Dòng 9: trùng họ tên và lớp với dòng 2. Để lại một dòng, em còn lại thêm riêng sau.';
  for (const [name, room] of [['Nguyễn Hà My', '8A'], ['NGUYỄN HÀ MY', '8a'], ['Nguyễn Hà My'.normalize('NFD'), '8 A']] as const) assert.deepEqual(says(row(2), row(9, name, '8', room)), [twin]);
  assert.deepEqual(says(row(2), row(9, 'Nguyễn Hà My', '8', '8B'), row(10, 'Nguyễn Hạ My')), [], 'khác lớp, hay khác dấu, là hai em khác nhau');
});

const YEAR = '2026-2027', at = (displayName: string, className: string, schoolYear = YEAR): Enrolled => ({ displayName, className, schoolYear });
const plan = (rows: RosterRow[], enrolled: Enrolled[]) => planRoster(checkRoster(rows).pupils, enrolled, YEAR);
test('so với trường: em đã có thì giữ, dù lần trước hay lần này gõ khác kiểu', () => {
  const { classes, added, warnings } = plan([row(2, 'NGUYỄN HÀ MY', '8', '8a'), row(3, 'Lê Na', '8', '8 a')], [at('nguyễn hà MY', '8 a')]);
  assert.deepEqual([classes, added.map(({ line }) => line), warnings], [[{ name: '8A', grade: 8, added: 1, kept: 1 }], [3], []]);
});
test('trùng họ tên với em ở lớp khác: cảnh báo, trừ khi em kia vẫn có mặt trong tệp, hoặc khác khối', () => {
  assert.deepEqual(plan([row(2, 'Nguyễn Hà My', '8', '8B')], [at('Nguyễn Hà My', '8A')]).warnings, [{ line: 2, message: 'Dòng 2: Nguyễn Hà My đã có tài khoản ở lớp 8A. Nếu em chuyển lớp thì đừng tạo thêm.' }]);
  assert.deepEqual(plan([row(2, 'Nguyễn Hà My', '8', '8B'), row(3)], [at('Nguyễn Hà My', '8A')]).warnings, []);
  assert.deepEqual(plan([row(2), row(3, 'Nguyễn Hà My', '8', '8B')], []).warnings, [], 'hai em mới cùng tên ở hai lớp là chuyện thường');
  assert.deepEqual(plan([row(2)], [at('Nguyễn Hà My', '11B')]).warnings, [], 'khác khối thì không phải chuyển lớp');
});
test('chọn nhầm năm học: cảnh báo một lần cho cả tệp, nói rõ bao nhiêu em', () => {
  const { warnings, added } = plan([row(2), row(3, 'Lê Na'), row(4, 'Em Mới')], [at('Nguyễn Hà My', '7A', '2025-2026'), at('Lê Na', '7A', '2025-2026'), at('Trần An', '7A', '2025-2026')]);
  assert.equal(added.length, 3);
  assert.deepEqual(warnings.map(({ line, message }) => [line, message.slice(0, 72)]), [[null, '2 học sinh trùng họ tên với học sinh đã có ở năm học 2025-2026. Tạo tiếp']]);
});
