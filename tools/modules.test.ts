import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, dependentsOf, importErrors, judge, matches, type Module, MODULES } from './modules.ts';

test('mã nguồn hiện tại đúng ranh giới', () => assert.deepEqual(check(), []));
test('mẫu đường dẫn', () => {
  assert.deepEqual([matches('a/*.ts', 'a/b.ts'), matches('a/*.ts', 'a/b/c.ts'), matches('a/**', 'a/b/c.ts'), matches('x/{a,b}/**', 'x/b/c'), matches('*.json', 'a/b.json')], [true, false, true, true, false]);
});

const errorsOf = (path: string, code: string): number => importErrors(path, code).length;
test('chặn màn này gọi màn kia, và chặn đi vòng qua cổng', () => {
  const home = 'apps/web/src/screens/home/Home.tsx';
  assert.equal(errorsOf(home, "import { x } from '../path/index.ts';"), 1);
  assert.equal(errorsOf(home, "import { x } from '../../data/fake.ts';"), 1);
  assert.equal(errorsOf(home, "import { x } from '../../data/index.ts';"), 0);
  assert.equal(errorsOf(home, "import _ from 'lodash';"), 1);
});
test('chặn trình phát bài gọi thẳng dữ liệu hay âm thanh', () => assert.equal(errorsOf('apps/web/src/player/Player.tsx', "import { a } from '../data/index.ts';\nimport { b } from '../celebrate/index.ts';"), 2));
test('chặn web lấy đáp án, chặn API dùng SDK, chặn gói thuần dùng DOM', () => {
  assert.ok(errorsOf('apps/web/src/app/App.tsx', "import { SOLUTIONS } from 'lessons/solutions';") > 0);
  assert.ok(errorsOf('apps/web/src/data/hooks.ts', "import bank from '../../../../content/banks/thcs.c2.b6.json';") > 0);
  assert.ok(errorsOf('apps/api/src/server.ts', "import { x } from 'sim-core/node';") > 0);
  assert.equal(errorsOf('packages/scoring/src/scoring.mjs', 'export const a = () => document.title;'), 1);
});
test('chú thích có chữ import thì bỏ qua', () => assert.equal(errorsOf('packages/scoring/src/scoring.mjs', "/* import x from 'react' */\n// import y from 'zod'\n"), 0));

const ids = (paths: string[], approved: string[] = []): string[] => judge(paths, approved).needApproval.map((n) => n.id);
test('sửa bên trong một module thì không cần duyệt', () => {
  assert.deepEqual(ids(['apps/web/src/widgets/Gears.tsx', 'apps/web/src/widgets/widgets.css', 'apps/web/tests/lesson.test.ts', 'STATUS.md']), []);
  assert.deepEqual(ids(['content/lessons/thcs.c1.b1.json', 'content/banks/thcs.c1.b5.json']), []);
});
test('lan sang module khác thì phải duyệt phần lan sang', () => {
  const paths = ['apps/web/src/screens/home/Home.tsx', 'apps/web/src/screens/home/home.css', 'apps/web/src/screens/path/Path.tsx'];
  assert.deepEqual(ids(paths), ['web/screens/path']);
  assert.deepEqual(ids(paths, ['web/screens/path']), []);
});
test('module dùng chung luôn phải duyệt', () => assert.deepEqual(ids(['packages/contracts/src/types.ts', 'apps/web/src/data/course.ts', 'package.json']), ['contracts', 'web/data', 'rules']));
test('sửa cổng của module đang có nơi dùng thì phải duyệt', () => {
  assert.deepEqual(ids(['apps/web/src/widgets/index.ts']), ['web/widgets']);
  assert.deepEqual(ids(['apps/web/src/screens/home/index.ts']), ['web/screens/home']);
});
test('tính đúng phần có thể bị ảnh hưởng', () => {
  assert.deepEqual(dependentsOf('web/widgets'), ['web/player', 'web/screens/lesson', 'web/app']);
  const loop: Module[] = [{ id: 'a', uses: ['b'] }, { id: 'b', uses: ['a'] }].map((m) => ({ ...m, what: '', paths: [], entry: [], npm: [] }));
  assert.ok(dependentsOf('a', loop).includes('a'));
  assert.ok(MODULES.length > 20);
});
