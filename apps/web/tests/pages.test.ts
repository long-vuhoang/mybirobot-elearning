/** Bản demo đặt trên Cloudflare Pages: tệp _headers phải cho ra đúng những gì máy chủ xem thử gửi, và nằm trong giới hạn của Cloudflare. */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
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
test('nằm trong giới hạn của gói miễn phí, và chỉ bản demo mới có tệp này', () => {
  const files = readdirSync(dist, { recursive: true, encoding: 'utf8' }).map((path) => statSync(join(dist, path))).filter((one) => one.isFile());
  assert.ok(files.length <= 1000, `kéo thả trên trang quản trị được tối đa 1.000 tệp, đang có ${files.length}`);
  assert.ok(files.every(({ size }) => size <= 25 * 1024 * 1024), 'mỗi tệp tối đa 25 MB');
  assert.equal(existsSync(join(dist, '404.html')), false, 'có tệp này thì Cloudflare thôi trả index.html cho các địa chỉ bên trong web');
  for (const other of ['dist', 'dist-may-chu']) assert.equal(existsSync(join(dist, '..', other, '_headers')), false, other);
});
