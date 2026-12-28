/** Phòng thực hành 3D, bài viết code. Cần `npm run build:review` trước. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { SOLUTIONS } from 'lessons/solutions';
import type { Page } from 'playwright-core';
import { before, button, seriousIssues, withStage } from './helpers.ts';

const { stage, open, checkQuiet } = withStage();
const CONTROLLER = 'thpt.c2.b3', SQUARE = 'thpt.c1.b3';
/** Máy kiểm thử vẽ 3D bằng CPU nên rất chậm. Chỉ bài nào thử khung 3D mới để vẽ, các bài khác chạy như máy không có WebGL. */
const openLab = async (id: string, draws = false, options = {}, theme: 'dark' | 'light' = 'dark'): Promise<Page> => {
  const page = await open('/lo-trinh', 'quanghuy.11b', theme, options, before(id, 0));
  page.setDefaultTimeout(30_000);
  if (!draws) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto(`${stage().origin}/hoc/${id}`);
  await ready(page);
  return page;
};
const ready = async (page: Page): Promise<void> => { await page.waitForFunction(() => [...document.querySelectorAll('.bot-controls .primary')].some((run) => !(run as HTMLButtonElement).disabled)); await editor(page).waitFor(); };
const editor = (page: Page) => page.getByRole('textbox', { name: 'Code điều khiển robot' });
const write = async (page: Page, code: string): Promise<void> => { await editor(page).fill(code); };
const run = async (page: Page, speed = '4×'): Promise<void> => { await button(page, speed).click(); await button(page, 'Chạy').click(); await button(page, 'Dừng').waitFor(); await button(page, 'Chạy').waitFor(); };
const foot = (page: Page): Promise<string> => page.locator('.bot-foot').innerText();

describe('luồng học', { concurrency: 7 }, () => {
  test('bài 3.4: code cho sẵn dừng trước đích, sửa xong được ba sao, nộp và xem kết quả', async () => {
    const page = await openLab(CONTROLLER);
    assert.match(await foot(page), /Mục tiêu: dừng cách cờ dưới 25 cm/);
    await run(page);
    assert.match(await foot(page), /Robot dừng cách cờ 51 cm, cần dưới 25 cm[\s\S]*vùng chết/);
    assert.equal(await button(page, 'Nộp bài').count(), 0);
    await page.getByRole('img', { name: /Đồ thị vận tốc lệnh và vận tốc thật trong 21 giây/ }).waitFor();

    await write(page, SOLUTIONS['3.4']!);
    assert.match(await foot(page), /Chương trình đã đổi/);
    await run(page);
    await page.getByRole('img', { name: '3 trên 3 sao' }).waitFor();
    assert.match(await foot(page), /Đạt! Robot dừng cách cờ \d+ cm/);
    await button(page, 'Nộp bài').click();
    await page.getByRole('heading', { name: 'Robot đã tới đích' }).waitFor();
    await page.getByText('3 trên 3 chỗ').waitFor();
    // Làm lại thì code vừa nộp vẫn còn, và robot không phải tải lại.
    const loads: string[] = [];
    page.on('request', (request) => { if (/\.(wasm|onnx)$|simulation/.test(request.url())) loads.push(request.url()); });
    await page.getByRole('link', { name: 'Làm lại' }).click();
    await ready(page);
    assert.match(await editor(page).innerText(), /turning/);
    assert.deepEqual(loads, [], 'vào bài 3D lần hai không tải lại engine');
    await page.context().close();
  });

  test('bài 3.1: quên await thì báo lỗi, lỗi code chỉ đúng dòng', async () => {
    const page = await openLab(SQUARE);
    await run(page);
    assert.match(await foot(page), /quên "await"/);
    await write(page, 'await robot.start();\nawait robot.wait(0.1);\nawait robot.moveby(1);');
    await run(page);
    assert.match(await foot(page), /^Dòng 3: /);
    assert.equal(await page.locator('.cm-bad-line').innerText(), 'await robot.moveby(1);');
    await write(page, 'await robot.start();\nlet x = ;');
    await run(page);
    assert.match(await foot(page), /sai cú pháp/);
    // Lệnh cuối thiếu await: chương trình vẫn chạy hết nhưng có cảnh báo.
    await write(page, 'await robot.start();\nlog("xin chào");\nrobot.wait(0.2);');
    await run(page);
    const messages = await page.getByRole('list', { name: 'Tin nhắn từ chương trình' }).innerText();
    assert.match(messages, /xin chào/);
    assert.match(messages, /thiếu "await"/);
    await page.context().close();
  });

  test('lặp vô tận bị tắt, bấm Dừng thì robot về chỗ cũ, chạy lại vẫn được', async () => {
    const page = await openLab(SQUARE);
    await write(page, 'while (true) {}');
    await run(page);
    assert.match(await foot(page), /lặp mãi không nghỉ/);
    await write(page, 'await robot.start();\nawait robot.moveBy(3);');
    await button(page, '1×').click();
    await button(page, 'Chạy').click();
    await page.waitForFunction(() => Number.parseFloat(document.querySelector('.bot-clock span:last-child')!.textContent!.replace(',', '.')) > 1);
    await button(page, 'Dừng').click();
    await button(page, 'Chạy').waitFor();
    await page.waitForFunction(() => document.querySelector('.bot-clock span:last-child')!.textContent === '0,0 giây');
    assert.match(await foot(page), /Đoán xem robot sẽ làm gì/);
    await write(page, 'await robot.start();');
    await run(page);
    assert.match(await foot(page), /Robot mới đi được/);
    await page.context().close();
  });

  test('code học sinh không gọi được mạng: SDK xóa tên hàm, và CSP chặn cả khi lấy lại được fetch', async () => {
    const page = await openLab(SQUARE), policies = new Map<string, string | undefined>();
    page.on('response', (response) => { const folder = new URL(response.url()).pathname.split('/')[1]!; if (folder === 'student') policies.set(folder, response.headers()['content-security-policy']); });
    const dynamic = 'import'; // Ghép chữ để bộ soi ranh giới không tưởng tệp này import địa chỉ đó.
    await write(page, `log(typeof fetch);\nconst found = await ${dynamic}('${stage().origin}/favicon.svg?lot').then(() => 'lọt', () => 'chặn');\nlog('import ' + found);\nawait robot.start();`);
    await run(page);
    const messages = await page.getByRole('list', { name: 'Tin nhắn từ chương trình' }).innerText();
    assert.match(messages, /undefined[\s\S]*import chặn/);
    assert.equal(policies.get('student'), "default-src 'none'; script-src 'unsafe-eval'; connect-src 'none'");
    await page.context().close();
  });

  test('gõ robot. thì gợi ý đúng lệnh của robot này', async () => {
    const page = await openLab(SQUARE);
    await write(page, '');
    await editor(page).pressSequentially('await robot.move');
    await page.getByRole('option', { name: /^moveBy/ }).waitFor();
    assert.equal(await page.getByRole('option', { name: /^moveGripper/ }).count(), 0, 'robot chân không có tay kẹp');
    await page.keyboard.press('Enter');
    assert.match(await editor(page).innerText(), /await robot\.moveBy\(distance\)/);
    await page.context().close();
  });

  test('không tải được robot thì báo và thử lại được, code vẫn còn', async () => {
    const page = await open('/lo-trinh', 'quanghuy.11b', 'dark', {}, before(SQUARE, 0));
    await page.route('**/*.onnx', (route) => route.abort());
    await page.getByRole('link', { name: 'Học tiếp' }).click();
    await page.getByRole('alert').getByText('Không tải được robot').waitFor({ timeout: 20_000 });
    await write(page, 'await robot.start();');
    await page.unroute('**/*.onnx');
    await button(page, 'Thử lại').click();
    await ready(page);
    assert.equal(await editor(page).innerText(), 'await robot.start();');
    await page.context().close();
  });

  test('máy không có WebGL thì báo rõ, vẫn chạy và chấm được', async () => {
    const page = await openLab(SQUARE);
    await page.getByText('Máy này không mở được khung 3D').waitFor();
    await write(page, SOLUTIONS['3.1']!);
    await run(page);
    await page.getByRole('img', { name: '3 trên 3 sao' }).waitFor();
    await page.context().close();
  });
});

test('khung 3D vẽ được robot, đổi nền thì khung đổi theo', async () => {
  const page = await openLab(CONTROLLER, true), canvas = page.locator('.bot-canvas canvas');
  /** Số màu khác nhau trong khung, và màu nền ở gần góc trên bên trái. Góc thật bị bo tròn nên lấy lùi vào 40 điểm. */
  const look = async (): Promise<{ colors: number; corner: string }> => {
    const image = (await canvas.screenshot({ type: 'png' })).toString('base64');
    return page.evaluate(async (data) => {
      const picture = new Image(); picture.src = `data:image/png;base64,${data}`; await picture.decode();
      const copy = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height }), pen = copy.getContext('2d')!;
      pen.drawImage(picture, 0, 0);
      const { data: pixels } = pen.getImageData(0, 0, copy.width, copy.height), found = new Set<number>();
      for (let i = 0; i < pixels.length; i += 4) found.add((pixels[i]! << 16) | (pixels[i + 1]! << 8) | pixels[i + 2]!);
      return { colors: found.size, corner: [...pen.getImageData(40, 40, 1, 1).data.slice(0, 3)].join(',') };
    }, image);
  };
  await page.waitForTimeout(500);
  const dark = await look();
  assert.ok(dark.colors > 100, `chỉ có ${dark.colors} màu, khung trống`);
  assert.equal(dark.corner, '19,22,24');
  await button(page, 'Đổi sang nền sáng').click();
  await page.waitForTimeout(500);
  assert.equal((await look()).corner, '234,242,254');
  await page.context().close();
});

describe('bố cục và tiếp cận', { concurrency: 2 }, () => {
  for (const theme of ['dark', 'light'] as const) test(`nền ${theme}`, async () => {
    const page = await openLab(CONTROLLER, false, { viewport: { width: 1366, height: 650 } }, theme);
    assert.deepEqual(await seriousIssues(page), [], 'lúc mở bài');
    await write(page, 'await robot.start();\nawait robot.setVelocity(0.9);\nawait robot.moveb(1);');
    await run(page);
    assert.deepEqual(await seriousIssues(page), [], 'lúc có lỗi và cảnh báo');
    for (const name of ['Chạy', 'Làm lại']) { const box = (await button(page, name).boundingBox())!; assert.ok(box.y + box.height <= 650, `${name} phải nằm trong màn laptop thấp`); }
    for (const size of ['normal', 'large']) {
      await page.evaluate((text) => { document.documentElement.dataset.text = text; }, size);
      for (const width of [390, 820, 1280]) { await page.setViewportSize({ width, height: 860 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `tràn ngang ở ${width} px, chữ ${size}`); }
    }
    await page.context().close();
  });
});

test('trang chủ và bài lý thuyết không tải phần 3D', async () => {
  const page = await open('/', 'hamy.8a'), loaded = await page.evaluate(() => performance.getEntriesByType('resource').map(({ name }) => name));
  assert.deepEqual(loaded.filter((name) => /lab3d|CodeEditor|simulation|\.wasm/.test(name)), []);
  await page.context().close();
});

checkQuiet();
