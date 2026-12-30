import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tidy, usernameOf } from './naming.ts';
import { firstPassword, MIN_PASSWORD } from './password.ts';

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
  for (let i = 0; i < 1000; i++) taken.add(usernameOf('Nguyễn Văn Anh', taken));
  assert.equal(taken.size, 1000);
  for (const one of taken) assert.match(one, /^anhnv\d{2,5}$/);
});
test('họ tên không có chữ Latinh, và họ tên rất dài, vẫn ra tên đăng nhập được', () => {
  assert.equal(name('李小龙'), 'hs07');
  assert.ok(name(`${'b '.repeat(60)}${'a'.repeat(80)}`).length <= 60);
});

test('mật khẩu ban đầu: đủ dài, không có ký tự dễ nhầm hay chữ bị bộ gõ tiếng Việt đổi, không lặp', () => {
  const many = Array.from({ length: 5000 }, firstPassword);
  for (const one of many) assert.match(one, /^[bcfghjkmnpqrstvxz2-9]{8}$/);
  assert.ok(many[0]!.length >= MIN_PASSWORD);
  assert.equal(new Set(many).size, many.length);
  assert.equal(new Set(many.join('')).size, 25, 'ký tự nào cũng phải có lúc được chọn');
});
