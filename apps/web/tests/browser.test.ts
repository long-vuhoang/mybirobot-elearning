/** Mở bản build trong Chrome thật, có CSP. Chạy sau `npm run build`. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, type Browser, type Page } from 'playwright-core';
import { preview, type PreviewServer } from 'vite';

const CHROME = [process.env['CHROME_PATH'], '/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((path) => path && existsSync(path));
let server: PreviewServer, browser: Browser, page: Page, origin: string;
const errors: string[] = [], requests: string[] = [];

before(async () => {
  assert.ok(CHROME, 'Không tìm thấy Chrome. Chạy: npx playwright-core install chromium');
  server = await preview({ root: join(import.meta.dirname, '..'), preview: { port: 0 }, logLevel: 'silent' });
  origin = new URL(server.resolvedUrls!.local[0]!).origin;
  browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', (request) => requests.push(request.url()));
  await page.goto(origin);
});
after(async () => { await browser?.close(); await server?.close(); });

const background = (): Promise<string> => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test('mặc định nền tối, bấm nút thì đổi sang nền sáng rồi đổi lại', async () => {
  assert.equal(await background(), 'rgb(19, 22, 24)');
  await page.getByRole('button', { name: 'Đổi sang nền sáng' }).click();
  assert.equal(await background(), 'rgb(245, 247, 251)');
  await page.getByRole('button', { name: 'Đổi sang nền tối' }).click();
  assert.equal(await background(), 'rgb(19, 22, 24)');
});

test('hai phông nạp được và chỉ gọi máy chủ của mình', async () => {
  const loaded = await page.evaluate(async () => {
    const faces = await Promise.all(["400 16px 'Be Vietnam Pro'", "700 16px 'Be Vietnam Pro'", "400 14px 'JetBrains Mono'"].map((font) => document.fonts.load(font, 'Lộ trình của em')));
    return faces.map((list) => list.length > 0 && list.every((face) => face.status === 'loaded'));
  });
  assert.deepEqual(loaded, [true, true, true]);
  assert.ok(requests.some((url) => url.endsWith('.woff2')));
  assert.deepEqual(requests.filter((url) => new URL(url).origin !== origin), []);
});

test('không tràn ngang ở 390, 820 và 1280 px', async () => {
  for (const width of [390, 820, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} px`);
  }
});

test('không có lỗi nào trong console', () => assert.deepEqual(errors, []));
