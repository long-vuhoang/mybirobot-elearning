/** Web đặt trên Cloudflare: tệp _headers phải cho ra đúng những gì máy chủ xem thử gửi, và nằm trong giới hạn của Cloudflare. */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Course } from 'contracts';
import { withStage } from './helpers.ts';

const { stage } = withStage(), dist = join(import.meta.dirname, '../dist-duyet');
/** Áp các luật theo thứ tự như Cloudflare: luật trùng thì ghép bằng dấu phẩy, dấu ! thì gỡ những gì đã có. */
function headersOf(path: string): Record<string, string> {
  const found: Record<string, string> = {};
  let applies = false;
  for (const line of readFileSync(join(dist, '_headers'), 'utf8').split('\n').filter(Boolean)) {
    if (!line.startsWith(' ')) { applies = path.startsWith(line.replace('*', '')); continue; }
    if (!applies) continue;
    const text = line.trim();
    if (text.startsWith('! ')) { delete found[text.slice(2).toLowerCase()]; continue; }
    const at = text.indexOf(': '), name = text.slice(0, at).toLowerCase(), value = text.slice(at + 2);
    found[name] = found[name] ? `${found[name]}, ${value}` : value;
  }
  return found;
}

test('CSP trên Cloudflare Pages trùng từng chữ với máy chủ xem thử, ở trang chính và hai thư mục Worker', async () => {
  for (const path of ['/', '/lo-trinh', ...['student', 'simulation', 'assets'].map((folder) => `/${folder}/${readdirSync(join(dist, folder)).find((file) => file.endsWith('.js'))}`)]) {
    assert.equal(headersOf(path)['content-security-policy'], (await fetch(stage().origin + path)).headers.get('content-security-policy'), path);
  }
  assert.equal(headersOf('/')['x-robots-tag'], 'noindex', 'máy tìm kiếm không lưu bản demo');
  assert.equal(headersOf('/')['cache-control'], undefined, 'trang chính phải luôn hỏi lại bản mới');
});
test('nằm trong giới hạn của gói miễn phí, và bản nối máy chủ có đúng các tiêu đề bảo mật đó', () => {
  const files = readdirSync(dist, { recursive: true, encoding: 'utf8' }).map((path) => statSync(join(dist, path))).filter((one) => one.isFile());
  assert.ok(files.length <= 1000, `kéo thả trên trang quản trị được tối đa 1.000 tệp, đang có ${files.length}`);
  assert.ok(files.every(({ size }) => size <= 25 * 1024 * 1024), 'mỗi tệp tối đa 25 MB');
  assert.equal(existsSync(join(dist, '404.html')), false, 'có tệp này thì Cloudflare thôi trả index.html cho các địa chỉ bên trong web');
  for (const other of ['dist', 'dist-may-chu']) assert.equal(readFileSync(join(dist, '..', other, '_headers'), 'utf8'), readFileSync(join(dist, '_headers'), 'utf8'), other);
  assert.match(headersOf('/')['strict-transport-security'] ?? '', /max-age=31536000/);
});
test('địa chỉ nào cũng có sẵn trang của mình, nên đăng kiểu kéo thả rồi tải lại không bị hỏi tải tệp về', () => {
  const index = readFileSync(join(dist, 'index.html'), 'utf8'), ids = ['lop5', 'thcs', 'thpt'].flatMap((level) => (JSON.parse(readFileSync(join(import.meta.dirname, `../../../content/course.${level}.json`), 'utf8')) as Course).chapters.flatMap(({ lessons }) => lessons.map(({ id }) => id)));
  // Đọc thẳng từ các bảng đường dẫn, để thêm màn mới mà quên chỗ này thì biết ngay.
  const routes = ['apps/web/src/app/App.tsx', 'game/play/src/Playground.tsx'].flatMap((file) => [...readFileSync(join(import.meta.dirname, '../../..', file), 'utf8').matchAll(/<Route path="(\/[^"]*)"/g)].map((found) => found[1]!));
  assert.ok(routes.length > 15);
  for (const route of routes) {
    const games = ['race', 'hop', 'gap', 'skate', 'ball', 'slope', 'terrain'], paths = route === '/' ? ['/index'] : route.endsWith('*?') ? [route.slice(0, -3)] : route.includes(':id') ? (route.startsWith('/hoc') ? ids : games).map((id) => route.replace(':id', id)) : [route];
    for (const path of paths) assert.equal(readFileSync(join(dist, `${path}.html`), 'utf8'), index, path);
  }
  for (const file of ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']) assert.ok(existsSync(join(dist, file)), file);
});
