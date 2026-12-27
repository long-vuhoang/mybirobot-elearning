import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { extname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, type Browser, type Page } from 'playwright-core';

const DIST = join(import.meta.dirname, '../examples/minimal-web/dist');
const CHROME = [process.env['CHROME_PATH'], '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((path) => path && existsSync(path));
const skip = !CHROME ? 'không tìm thấy Chrome (đặt CHROME_PATH để chỉ đường dẫn)' : !existsSync(DIST) ? 'chưa build web mẫu (npm run build)' : false;
const MIME: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.xml': 'text/xml' };

let server: Server;
let browser: Browser;
let page: Page;
const pageErrors: string[] = [];

before(async () => {
  if (skip) return;
  server = createServer(async (request, response) => {
    const path = new URL(request.url!, 'http://localhost').pathname;
    const body = await readFile(join(DIST, path === '/' ? 'index.html' : path)).catch(() => null);
    response.writeHead(body ? 200 : 404, { 'content-type': MIME[extname(path) || '.html'] ?? 'application/octet-stream' }).end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  browser = await chromium.launch({ executablePath: CHROME!, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') pageErrors.push(message.text()); });
  await page.goto(`http://localhost:${(server.address() as { port: number }).port}/`);
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60_000 });
  await page.selectOption('#speed', '4');
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function openLesson(id: string): Promise<void> {
  await page.selectOption('#lesson', id);
  await page.locator('#run:not([disabled])').waitFor();
}
const messages = (): Promise<string> => page.locator('#messages').innerText();
async function runToEnd(): Promise<string> {
  await page.click('#run');
  await page.locator('#stop:not([disabled])').waitFor();
  await page.locator('#run:not([disabled])').waitFor({ timeout: 60_000 });
  return messages();
}
/** Xếp các khối thành một chồng, giống khi học sinh ghép xong. */
const stackBlocks = (blocks: { type: string; fields?: Record<string, string>; numbers?: Record<string, number> }[]): Promise<void> => page.evaluate((list) => {
  const chain = list.reduceRight<object | undefined>((next, { type, fields, numbers }) => ({
    type, fields,
    inputs: Object.fromEntries(Object.entries(numbers ?? {}).map(([name, value]) => [name, { shadow: { type: 'math_number', fields: { NUM: value } } }])),
    ...(next ? { next: { block: next } } : {}),
  }), undefined);
  const { Blockly, workspace } = (globalThis as any).lab;
  Blockly.serialization.workspaces.load({ blocks: { blocks: [chain] } }, workspace);
}, blocks);

test('ghép khối nhặt cube rồi chạy: đạt', { skip }, async () => {
  await openLesson('T3');
  await stackBlocks([
    { type: 'robot_start' },
    { type: 'arm_move_to_object', fields: { ARM: 'left', OBJECT: 'cube' } },
    { type: 'arm_close', fields: { ARM: 'left' } },
    { type: 'arm_move_by', fields: { ARM: 'left', DIRECTION: 'up' }, numbers: { DISTANCE: 12 } },
  ]);
  await page.waitForFunction(() => document.querySelector('#generated pre')!.textContent!.includes('moveGripperTo("left", "cube")'));
  assert.match(await runToEnd(), /Đạt!/);
});

test('kéo hai khối bằng chuột thì chúng tự nối vào nhau', { skip }, async () => {
  await openLesson('T4');
  const drag = async (type: string, x: number, y: number): Promise<void> => {
    const block = (await page.locator(`.blocklyFlyout .blocklyDraggable.${type}`).boundingBox())!;
    const grip = { x: 10, y: 20 };
    await page.mouse.move(block.x + grip.x, block.y + grip.y);
    await page.mouse.down();
    await page.mouse.move(block.x + 40, block.y + 30, { steps: 4 });
    await page.mouse.move(x + grip.x, y + grip.y, { steps: 12 });
    await page.mouse.up();
  };
  const area = (await page.locator('#blocks').boundingBox())!;
  await drag('robot_start', area.x + 360, area.y + 40);
  const first = await page.evaluate(() => (globalThis as any).lab.workspace.getTopBlocks()[0].getSvgRoot().getBoundingClientRect().toJSON() as { x: number; y: number; height: number });
  await drag('arm_move_to_object', first.x + 4, first.y + first.height);
  await page.waitForFunction(() => document.querySelector('#generated pre')!.textContent!.includes('moveGripperTo'));
  assert.equal(await page.evaluate(() => (globalThis as any).lab.workspace.getTopBlocks().length), 1);
});

test('code tay đi hình vuông: đạt', { skip }, async () => {
  await openLesson('3.1');
  await page.fill('#code', 'await robot.start();\nfor (let i = 0; i < 4; i++) {\n  await robot.moveBy(cm(50));\n  await robot.turnBy(deg(90));\n}');
  assert.match(await runToEnd(), /Đạt!/);
});

test('vòng lặp vô tận bị tắt, trang vẫn dùng được', { skip }, async () => {
  await openLesson('3.1');
  await page.fill('#code', 'while (true) {}');
  assert.match(await runToEnd(), /lặp mãi không nghỉ/);
  await page.fill('#code', 'log("xin chào")');
  assert.match(await runToEnd(), /xin chào/);
});

test('lỗi code chỉ đúng dòng; NaN bị chặn; mạng bị khóa', { skip }, async () => {
  await openLesson('3.1');
  await page.fill('#code', 'await robot.start();\n\nawait robot.moveBy(khoangCach);');
  assert.match(await runToEnd(), /Dòng 3: Không có gì tên là "khoangCach"/);
  await page.fill('#code', 'await robot.start();\nawait robot.moveBy(0 / 0);');
  assert.match(await runToEnd(), /Dòng 2: moveBy: distance không phải số hợp lệ/);
  await page.fill('#code', 'log(typeof fetch, typeof WebSocket, typeof document)');
  assert.match(await runToEnd(), /undefined undefined undefined/);
});

test('Tạm dừng làm đồng hồ đứng yên, Dừng và Làm lại đưa về 0', { skip }, async () => {
  await openLesson('3.1');
  await page.fill('#code', 'await robot.start();\nawait robot.wait(50);');
  await page.click('#run');
  await page.waitForFunction(() => parseFloat(document.getElementById('time')!.textContent!.replace(',', '.')) > 2);
  await page.click('#pause');
  await page.waitForTimeout(200);
  const frozen = await page.locator('#time').textContent();
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#time').textContent(), frozen);
  await page.click('#stop');
  await page.locator('#reset:not([disabled])').click();
  await page.waitForFunction(() => document.getElementById('time')!.textContent === '0,0 giây');
});

test('hai phiên song song trên cùng trang không ảnh hưởng nhau', { skip }, async () => {
  const other = await browser.newPage();
  await other.goto(page.url());
  await other.locator('#loading').waitFor({ state: 'hidden', timeout: 60_000 });
  const run = (target: Page, distance: number): Promise<number> => target.evaluate(async (d) => {
    const { programs, openLesson: open } = (globalThis as any).lab;
    await open('3.1');
    return (await programs.run(`await robot.start(); await robot.moveBy(${d});`)).state.position.x;
  }, distance);
  const [first, second] = await Promise.all([run(page, 0.3), run(other, 1)]);
  assert.ok(Math.abs(first - 0.3) < 0.15 && Math.abs(second - 1) < 0.15, `${first} ${second}`);
  await other.close();
});

test('đáp án không lọt xuống trình duyệt', { skip }, async () => {
  const files = await readdir(join(DIST, 'assets'));
  for (const file of files.filter((name) => name.endsWith('.js'))) {
    const code = await readFile(join(DIST, 'assets', file), 'utf8');
    assert.ok(!code.includes('let turning = true'), file);
  }
});

test('không có lỗi nào trong console', { skip }, () => assert.deepEqual(pageErrors, []));
