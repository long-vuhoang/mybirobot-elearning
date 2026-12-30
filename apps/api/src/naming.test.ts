import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tidy, usernameOf } from './naming.ts';
import { firstPassword, MIN_PASSWORD } from './password.ts';

const name = (displayName: string, className = '8A', taken: string[] = []): string => usernameOf(displayName, className, new Set(taken));

test('tên đệm cuối và tên, bỏ dấu, nối tên lớp', () => {
  const names: [string, string, string][] = [
    ['Nguyễn Hà My', '8A', 'hamy.8a'], ['Trần Minh An', '5A', 'minhan.5a'], ['Lê Quang Huy', '11B', 'quanghuy.11b'],
    ['Đỗ Thị Đoan Đức', '9C', 'doanduc.9c'], ['Phạm Nguyễn Thuỳ Ưng', '7A', 'thuyung.7a'], ['H’Hen Niê', '6A', 'nie.6a'],
  ];
  for (const [displayName, className, wanted] of names) assert.equal(name(displayName, className), wanted, displayName);
});
test('không có tên đệm thì chỉ lấy tên, một chữ thì lấy chính nó', () => assert.deepEqual([name('Trần An'), name('An')], ['an.8a', 'an.8a']));
test('dấu mã hóa kiểu tách rời và khoảng trắng thừa cho cùng một tên', () => {
  const messy = '  Nguyễn   Hà\u00a0My '.normalize('NFD');
  assert.equal(name(messy), 'hamy.8a');
  assert.equal(tidy(messy), 'Nguyễn Hà My'.normalize('NFC'));
});
test('trùng thì thêm số, bỏ qua số đã có người dùng', () => {
  assert.equal(name('Lê Hà My', '8A', ['hamy.8a']), 'hamy2.8a');
  assert.equal(name('Lê Hà My', '8A', ['hamy.8a', 'hamy2.8a', 'hamy3.8a']), 'hamy4.8a');
  assert.equal(name('Lê Hà My', '8B', ['hamy.8a']), 'hamy.8b', 'khác lớp thì không trùng');
});
test('tên lớp có dấu, khoảng trắng hay gạch ngang', () => assert.deepEqual([name('Lê Hà My', '10 Toán'), name('Lê Hà My', '8A-1')], ['hamy.10toan', 'hamy.8a1']));
test('họ tên không có chữ Latinh, và họ tên rất dài, vẫn ra tên đăng nhập được', () => {
  assert.equal(name('李小龙'), 'hs.8a');
  assert.ok(name(`Lê ${'a'.repeat(190)}`, 'x'.repeat(200), []).length <= 60);
});

test('mật khẩu ban đầu: đủ dài, không có ký tự dễ nhầm hay chữ bị bộ gõ tiếng Việt đổi, không lặp', () => {
  const many = Array.from({ length: 5000 }, firstPassword);
  for (const one of many) assert.match(one, /^[bcfghjkmnpqrstvxz2-9]{8}$/);
  assert.ok(many[0]!.length >= MIN_PASSWORD);
  assert.equal(new Set(many).size, many.length);
  assert.equal(new Set(many.join('')).size, 25, 'ký tự nào cũng phải có lúc được chọn');
});
