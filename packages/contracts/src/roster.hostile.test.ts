/** Dữ liệu lạ, dữ liệu tấn công và dữ liệu bất thường đi qua bộ lọc danh sách lớp. Phần qua máy chủ ở apps/api/src/hostile.test.ts, phần tệp Excel hỏng ở apps/web/tests/admin-hostile.test.ts. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { checkRoster, easyPassword, nameDoubt, nameFault, planRoster, properName, roomName, tidy, usernameOf } from './roster.ts';

const seven = (): number => 7;
/** Lỗi của một dòng, bỏ phần "Dòng 2: ". Trống là được nhận. */
const faults = (displayName: string, grade = '8', className = '8A'): string[] => checkRoster([{ line: 2, displayName, grade, className }]).problems.map(({ message }) => message.replace('Dòng 2: ', ''));
const saved = (displayName: string, grade = '8', className = '8A') => { const { problems, pupils } = checkRoster([{ line: 2, displayName, grade, className }]); assert.deepEqual(problems, [], JSON.stringify([displayName, grade, className])); return pupils[0]!; };
const STRANGE = 'họ tên có ký tự lạ, chỉ dùng chữ cái.', NUMBER = 'họ tên không được có số.', LONG = 'họ tên dài quá 60 chữ.', ROOM = 'tên lớp không đúng, chỉ dùng chữ và số, ví dụ 8A, 10A1, 8/1.', GRADE = 'khối phải là số từ 5 tới 12.';

describe('họ tên: bộ lọc ký tự', () => {
  const BLOCKED: Record<string, string[]> = {
    'HTML và mã script': ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '"><svg/onload=alert(1)>', '&lt;b&gt;', 'javascript:alert', '{{constructor}}', '$' + '{7*7}', '<!--', '&xxe;'],
    SQL: ["Robert'); DROP TABLE users;--", "' OR '1'='1", "An'--", 'An; SELECT', "x' UNION SELECT password_hash FROM users--", 'An/**/OR', '\\x27'],
    'công thức Excel': ['=HYPERLINK("http://x")', '=cmd|A', '+An', '-An', '@SUM(A)', '\t=An+Na'],
    'đường dẫn, lệnh, định dạng': ['../../etc/passwd', 'An\\Na', 'An|ls', '$(whoami)', '`id`', '%s%n', '%00', 'An%20Na', '__proto__'],
    'biểu tượng cảm xúc': ['Lê Na 😀', '👨‍👩‍👧', '❤️ An', '🇻🇳', 'An ♥', '1️⃣ An'],
    'dấu câu': ['An.', 'An, Na', 'An (A)', 'An_Na', 'An/Na', 'An*', 'An&Na', '???', '---', "'''", "An'", "'An", 'An-', "An''Na", 'An--Na'],
    'chữ khác nhìn giống Latinh': ['\u0410n', 'L\u0435 Na', '\u0391n', '李小龙', 'Нгуен', 'علي', 'ชื่อ', '한국'],
    'ký tự cơ sở dữ liệu không lưu được': ['An\0', 'An\ud800', '\udc00An', 'An\u0007', 'An\u001b[31m'],
  };
  for (const [kind, names] of Object.entries(BLOCKED)) test(`chặn ${kind}`, () => { for (const name of names) assert.ok([STRANGE, NUMBER].includes(faults(name)[0]!), `${JSON.stringify(name)}: ${faults(name)[0] ?? 'được nhận'}`); });
  test('chặn số ở mọi dạng, nói đúng là vì có số', () => { for (const name of ['An 2', '2 An', 'An2', '123', 'Nguyễn Văn An 01', 'Lê ３ Na', 'An²', 'An ①', 'An ٣']) assert.deepEqual(faults(name), [NUMBER], name); });
  test('độ dài: 60 chữ thì được, 61 thì không; chuỗi dài hàng triệu chữ cũng không treo', () => {
    assert.deepEqual([faults('a'.repeat(60)), faults('a'.repeat(61)), faults('a '.repeat(31).trim())], [[], [LONG], [LONG]]);
    const began = performance.now();
    for (const name of ['a'.repeat(1e6), "a'".repeat(5e5), 'a-'.repeat(5e5), `${'a '.repeat(29)}!`, `A${'\u0301'.repeat(1e5)}`]) assert.ok(faults(name).length);
    assert.ok(performance.now() - began < 3000, 'bộ lọc chạy quá lâu');
  });
  test('dấu chồng dấu', () => assert.deepEqual(faults(`A${'\u0302\u0315'.repeat(8)}n`), [STRANGE]));
  test('nhận tên thật của các dân tộc, và tên một chữ', () => { for (const name of ['H’Hen Niê', "H' Hen Niê", 'Y-Moan Êban', 'Kră Jăn K’Đăm', 'A', 'Ma Seo Chứ', 'Đinh Ơ\u0306', 'Nguyễn Thị Minh Khai Hoàng Bảo Ngọc Phương Anh']) assert.deepEqual(faults(name), [], name); });
});

describe('họ tên: tự chuẩn hóa', () => {
  test('khoảng trắng và ký tự ẩn chép từ web, Word, Excel', () => { for (const name of ['  Nguyễn Hà My  ', 'Nguyễn\u00a0Hà\u2003My', 'Nguyễn\nHà\r\nMy', 'Nguyễn\tHà   My', '\ufeffNguyễn Hà My', 'Nguyễn \u200bHà My\u200e', '\u202aNguyễn Hà My\u202c', 'Ngu\u00adyễn Hà My', '\u3000Nguyễn Hà My']) assert.equal(saved(name).displayName, 'Nguyễn Hà My', JSON.stringify(name)); });
  test('chữ hoa, chữ thường, dấu tách rời, chữ toàn khổ', () => { for (const name of ['NGUYỄN HÀ MY', 'nguyễn hà my', 'nGUYỄN hÀ mY', 'NGUYỄN HÀ MY'.normalize('NFD'), 'nguyễn hà my'.normalize('NFKD'), 'Ｎguyễn Hà Ｍｙ']) assert.equal(saved(name).displayName, 'Nguyễn Hà My', name); });
  test('mọi kiểu dấu nháy là một', () => { for (const mark of "'’‘ʼ`´′＇") assert.equal(saved(`h${mark}hen niê`).displayName, "H'Hen Niê", mark); });
  test('bỏ dấu trong tên đăng nhập: đủ 67 chữ có dấu, cả hoa lẫn thường, cả hai cách mã hóa', () => {
    const table: Record<string, string> = { a: 'àáảãạăằắẳẵặâầấẩẫậ', e: 'èéẻẽẹêềếểễệ', i: 'ìíỉĩị', o: 'òóỏõọôồốổỗộơờớởỡợ', u: 'ùúủũụưừứửữự', y: 'ỳýỷỹỵ', d: 'đ' };
    let count = 0;
    for (const [plain, marked] of Object.entries(table)) for (const letter of marked) for (const one of [letter, letter.toUpperCase()]) for (const form of ['NFC', 'NFD'] as const) { count++; assert.equal(usernameOf(`Lê B${one}n`.normalize(form), new Set(), seven), `b${plain}nl07`, one); }
    assert.equal(count, 67 * 4);
  });
});

describe('lớp và khối', () => {
  test('tên lớp tự chuẩn hóa về một kiểu', () => { for (const [wanted, typed] of [['10A1', ['10A1', '10a1', '10 a1', ' 10 A 1 ', '010A1', '10A1\u200b', '１０Ａ１', '10\nA1']], ['8/1', ['8/1', '8 / 1', '08/1', '８／１']], ['11Đ', ['11đ', '11 Đ']], ['8', ['8', '08', ' 8 ']]] as const) for (const one of typed) assert.equal(saved('An', /^\d+/.exec(wanted)![0], one).className, wanted, JSON.stringify(one)); });
  test('chặn tên lớp lạ', () => { for (const room of ['8A!', '8A@', '8_A', '8A.', '8//1', '8.....', '8/../../etc', '8\u0410', '8😀', '8<b>', "8'; DROP TABLE classes;--", '8=1+1', '8A\0', `8${'A'.repeat(30)}`, `8${'A-'.repeat(1e5)}!`]) assert.deepEqual(faults('An', '8', room), [ROOM], JSON.stringify(room.slice(0, 40))); });
  test('khối sai kiểu dữ liệu', () => { for (const grade of ['tám', 'VIII', '8.0', '8,5', '1e1', '0x8', '+8', '-8', '8A', '0', '13', '99', '008', '1000000', 'NaN', 'Infinity', 'true', 'null', '=8', '😀', '8 8']) assert.deepEqual(faults('An', grade), [GRADE], grade); });
  test('khối và lớp không khớp: thử đủ 8 khối với 14 kiểu lớp', () => {
    for (let grade = 5; grade <= 12; grade++) for (let room = 1; room <= 14; room++) assert.deepEqual(faults('An', `${grade}`, `${room}A1`), grade === room ? [] : [`khối ${grade} nhưng lớp ghi ${room}A1.`]);
    assert.deepEqual(faults('An', '10', '101').length, 1, 'thiếu chữ hay dấu gạch giữa khối và số lớp');
  });
  test('lớp chỉ khác cách gõ là một lớp, em chỉ khác cách gõ là một em', () => {
    const rows = [['Nguyễn Hà My', '8A'], ['NGUYỄN HÀ MY', '8 a'], ['nguyễn hà my'.normalize('NFD'), '08A'], ['Nguyễn\u00a0Hà My\u200b', '８Ａ']] as const, { problems } = checkRoster(rows.map(([displayName, className], i) => ({ line: i + 2, displayName, grade: '8', className })));
    assert.deepEqual(problems.map(({ line, column }) => [line, column]), [[3, null], [4, null], [5, null]]);
  });
});

test('từ tục và chữ gõ tạm: nhắc xem lại chứ không chặn; tên thật gần giống thì không nhắc', () => {
  for (const name of ['Địt Mẹ', 'NGUYỄN VĂN LỒN'.normalize('NFD'), 'fuck you', 'Lê Chó']) assert.equal(nameDoubt(name), 'có từ không phù hợp', name);
  for (const name of ['Test', 'NULL', 'undefined', 'Học Sinh', 'Không có']) assert.equal(nameDoubt(name), 'không giống họ tên thật', name);
  for (const name of ['Nguyễn Văn Dũng', 'Lê Thị Bích', 'Trần Phúc', 'Đỗ Lớn', 'Nguyen Van Dung', 'Bùi Thị Bưởi', 'Trần Cặn', 'Admina Niê', 'Lê Buổi']) assert.equal(nameDoubt(name), null, name);
  const { pupils } = checkRoster([{ line: 5, displayName: 'test', grade: '8', className: '8A' }]);
  assert.deepEqual(planRoster(pupils, [], '2026-2027').warnings, [{ line: 5, message: 'Dòng 5: họ tên "Test" không giống họ tên thật. Xem lại trước khi tạo.' }]);
});

test('40.000 chuỗi ngẫu nhiên: không bao giờ văng lỗi, và đã nhận thì luôn sạch', () => {
  // Số ngẫu nhiên có gốc cố định, hỏng là chạy lại ra đúng chuỗi đó. Muốn tìm thêm thì đặt SEED khác.
  let state = Number(process.env.SEED ?? 20_261_230);
  const next = (below: number): number => { state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0; return Math.floor((state / 2 ** 32) * below); };
  const PIECES = [...'aAăĂâđĐêôơưeinouyNHTlm', ' ', '  ', "'", '’', '-', '\u0301', '\u0323', '\u200b', '\u00a0', '\ufeff', '\n', '0', '8', '１', '<', '=', ';', '\0', '\ud83d', '😀', '\u0410', 'ß', 'İ', 'ŉ', 'ﬁ', 'ǆ', '/', '.', 'constructor', '__proto__'];
  const random = (longest: number): string => Array.from({ length: next(longest) }, () => (next(12) ? PIECES[next(PIECES.length)]! : String.fromCharCode(next(65_536)))).join('');
  let accepted = 0;
  for (let i = 0; i < 40_000; i++) {
    // Một nửa bắt đầu từ dữ liệu đúng rồi chèn thêm một chút, để có đủ cả hai phía.
    const half = i % 2, typed = half ? `Lê ${random(4)}Na` : random(12), room = half ? `8A${random(2)}` : `${next(15)}${random(4)}`, grade = half ? '8' : random(3), { problems, pupils } = checkRoster([{ line: 2, displayName: typed, grade, className: room }]);
    assert.equal(properName(properName(typed)), properName(typed), JSON.stringify(typed));
    assert.equal(roomName(roomName(room)), roomName(room), JSON.stringify(room));
    assert.equal(tidy(tidy(typed)), tidy(typed), JSON.stringify(typed));
    if (problems.length) { assert.equal(pupils.length, 0); continue; }
    accepted++;
    const { displayName, className, grade: level } = pupils[0]!, why = JSON.stringify([typed, grade, room]);
    assert.equal(nameFault(displayName), null, why);
    assert.doesNotMatch(displayName, /[<>&"=;\\/\p{N}\p{C}\p{S}]|\s{2}|^\s|\s$/u, why);
    assert.doesNotMatch(className, /[<>&"'=;\\\s\p{C}\p{S}]/u, why);
    assert.ok(level >= 5 && level <= 12 && className.startsWith(String(level)), why);
    assert.match(usernameOf(displayName, new Set(), seven), /^[a-z]{1,50}\d{2}$/, why);
  }
  assert.ok(accepted > 2000 && accepted < 38_000, `chỉ có ý nghĩa khi có cả hai phía, nhận ${accepted}`);
});
test('tên đăng nhập và mật khẩu khi bộ chọn số cho ra hai đầu mút', () => {
  for (const pick of [() => 0, (below: number) => below - 1]) { assert.match(easyPassword(8, pick), /^[a-z0-9]{8}$/); assert.match(usernameOf('Nguyễn Hà My', new Set(), pick), /^mynh\d{2}$/); }
});
