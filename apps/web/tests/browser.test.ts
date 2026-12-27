/** Chạy trên bản duyệt trong Chrome thật, có CSP. Cần `npm run build` và `npm run build:review` trước. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before as beforeAll, describe, test } from 'node:test';
import type { Step, TheoryLesson } from 'contracts';
import type { Page } from 'playwright-core';
import { before, openStage, pageOf, type Stage, type Student } from './helpers.ts';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const THEORY: [string, Student][] = [['lop5.c2.b2', 'minhan.5a'], ['thcs.c2.b2', 'hamy.8a'], ['thpt.c1.b1', 'quanghuy.11b']];
const stepsOf = (id: string): Step[] => (JSON.parse(readFileSync(join(import.meta.dirname, `../../../content/lessons/${id}.json`), 'utf8')) as TheoryLesson).steps;
let stage: Stage;
const errors: string[] = [], outside: string[] = [];

beforeAll(async () => { stage = await openStage('dist-duyet'); });
after(() => stage?.close());

async function open(path: string, ...args: Parameters<typeof pageOf> extends [Stage, ...infer Rest] ? Rest : never): Promise<Page> {
  const page = await pageOf(stage, ...args);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', (request) => { if (new URL(request.url()).origin !== stage.origin) outside.push(request.url()); });
  await page.goto(stage.origin + path);
  await page.locator('h1').first().waitFor();
  return page;
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Học trọn một bài. act là cách bấm: chuột, chạm hoặc phím. */
async function learn(page: Page, steps: Step[], act: { press(name: string): Promise<void>; drag(value: number, step: Step): Promise<void> }): Promise<void> {
  for (const [i, step] of steps.entries()) {
    await page.getByRole('heading', { level: 1, name: step.title }).waitFor();
    assert.equal(await button(page, 'Kiểm tra').isDisabled(), true, `${step.id}: Kiểm tra phải khóa khi chưa trả lời`);
    if ('min' in step.answer) await act.drag(step.answer.min, step); else await act.press(step.options![step.answer.choice]!);
    await act.press('Kiểm tra');
    await page.getByText('Đúng rồi').waitFor();
    await act.press(i === steps.length - 1 ? 'Hoàn thành bài' : 'Tiếp tục');
  }
  await page.waitForURL('**/lo-trinh');
}

describe('học trọn ba bài mẫu', { concurrency: true }, () => {
  for (const [id, student] of THEORY) {
    const steps = stepsOf(id);
    test(`${id} bằng chuột`, async () => {
      const page = await open(`/hoc/${id}`, student, 'dark', {}, before(id, 0));
      await learn(page, steps, {
        press: (name) => button(page, name).click(),
        async drag(value) {
          const slider = page.getByRole('slider'), box = (await slider.boundingBox())!;
          const [min, max, now] = await slider.evaluate((el: HTMLInputElement) => [+el.min, +el.max, +el.value]) as [number, number, number];
          const x = (v: number): number => box.x + 16 + ((v - min) / (max - min)) * (box.width - 32), y = box.y + box.height / 2;
          await page.mouse.move(x(now), y);
          await page.mouse.down();
          await page.mouse.move(x(value), y, { steps: 8 });
          await page.mouse.up();
        },
      });
      const lesson = await page.locator('[data-just-done]').textContent();
      assert.match(lesson!, /đã xong/);
      await page.context().close();
    });

    test(`${id} bằng bàn phím`, async () => {
      const page = await open(`/hoc/${id}`, student, 'dark', {}, before(id, 0));
      const tabTo = async (matches: () => Promise<boolean>): Promise<void> => { for (let i = 0; i < 25; i++) { if (await matches()) return; await page.keyboard.press('Tab'); } assert.fail('Tab 25 lần vẫn chưa tới'); };
      await learn(page, steps, {
        async press(name) { await tabTo(() => button(page, name).evaluate((el) => el === document.activeElement)); await page.keyboard.press('Enter'); },
        async drag(value) {
          const slider = page.getByRole('slider');
          await tabTo(() => slider.evaluate((el) => el === document.activeElement));
          for (let i = 0; i < 60 && Number(await slider.inputValue()) !== value; i++) await page.keyboard.press(Number(await slider.inputValue()) < value ? 'ArrowRight' : 'ArrowLeft');
        },
      });
      await page.context().close();
    });

    test(`${id} bằng cảm ứng trên máy tính bảng`, async () => {
      const page = await open(`/hoc/${id}`, student, 'light', { hasTouch: true, viewport: { width: 820, height: 1180 } }, before(id, 0));
      const touch = await page.context().newCDPSession(page);
      await learn(page, steps, {
        press: (name) => button(page, name).tap(),
        async drag(value) {
          const slider = page.getByRole('slider'), box = (await slider.boundingBox())!;
          const [min, max, now] = await slider.evaluate((el: HTMLInputElement) => [+el.min, +el.max, +el.value]) as [number, number, number];
          const at = (v: number) => [{ x: box.x + 16 + ((v - min) / (max - min)) * (box.width - 32), y: box.y + box.height / 2 }];
          await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(now) });
          for (let i = 1; i <= 8; i++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(now + ((value - now) * i) / 8) });
          await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        },
      });
      await page.context().close();
    });
  }
});

test('sai thì được thử lại, thoát ra vào lại đúng bước đang dở', async () => {
  const page = await open('/', 'hamy.8a');
  await page.getByRole('link', { name: 'Học tiếp' }).first().click();
  await page.getByRole('slider').fill('35');
  await button(page, 'Kiểm tra').click();
  await page.getByText('Gần đúng rồi, thử lại nhé').waitFor();
  await button(page, 'Thử lại').click();
  assert.equal(await page.getByRole('slider').inputValue(), '35');
  await page.getByRole('slider').fill('25');
  await button(page, 'Kiểm tra').click();
  await button(page, 'Tiếp tục').click();
  await page.getByRole('link', { name: 'Thoát, tiến độ đã được lưu' }).click();
  await page.getByText('đang ở bước 4 trên 5').waitFor();
  await page.reload();
  await page.getByText('đang ở bước 4 trên 5').waitFor();
  await page.context().close();
});

test('Lộ trình: chọn sao khác thì khung nổi đổi theo, bài đã xong học lại được, bài khóa thì không', async () => {
  const page = await open('/lo-trinh', 'quanghuy.11b');
  await page.getByRole('button', { name: /^Moment lực và trọng lực/ }).click();
  await page.getByRole('link', { name: 'Học lại' }).click();
  await page.getByRole('heading', { name: stepsOf('thpt.c1.b1')[0]!.title }).waitFor();
  await page.goto(`${stage.origin}/lo-trinh`);
  await page.getByRole('button', { name: /^Con lắc trên xe/ }).click();
  await page.getByText('Làm xong các bài trước để mở').waitFor();
  await button(page, 'Về bài đang học').click();
  await page.getByRole('link', { name: 'Học tiếp' }).waitFor();
  await page.goto(`${stage.origin}/hoc/thpt.c5.b3`);
  await page.getByText('Làm xong các bài trước để mở').waitFor();
  await page.context().close();
});

test('mục Tài khoản nằm ngay cạnh nút sáng/tối, đổi nền thì tải lại vẫn giữ', async () => {
  const page = await open('/', 'hamy.8a');
  const [account, toggle] = [(await page.getByRole('link', { name: 'Tài khoản' }).boundingBox())!, (await button(page, 'Đổi sang nền sáng').boundingBox())!];
  assert.ok(toggle.x - (account.x + account.width) >= 0 && toggle.x - (account.x + account.width) < 24);
  await button(page, 'Đổi sang nền sáng').click();
  await page.waitForTimeout(200);
  await page.reload();
  await button(page, 'Đổi sang nền tối').waitFor();
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(245, 247, 251)');
  await page.context().close();
});

test('đăng nhập sai có báo lỗi, đúng thì vào, đăng xuất thì ra', async () => {
  const page = await open('/', null);
  await page.getByLabel('Mã trường').fill('THU');
  await page.getByLabel('Tên đăng nhập').fill('khongco');
  await page.getByLabel('Mật khẩu').fill('x');
  await button(page, 'Đăng nhập').click();
  await page.getByRole('alert').waitFor();
  await page.getByLabel('Tên đăng nhập').fill('minhan.5a');
  await button(page, 'Đăng nhập').click();
  await page.getByRole('heading', { name: 'Chào Minh An' }).waitFor();
  await page.getByRole('link', { name: 'Tài khoản' }).click();
  await button(page, 'Đăng xuất').click();
  await page.getByRole('heading', { name: 'Vào học' }).waitFor();
  await page.context().close();
});

const SCREENS: [string, Student | null][] = [['/dang-nhap', null], ['/', 'hamy.8a'], ['/lo-trinh', 'hamy.8a'], ['/tai-khoan', 'hamy.8a'], ...THEORY.map(([id, student]): [string, Student] => [`/hoc/${id}`, student])];
describe('mọi màn', { concurrency: 4 }, () => {
  for (const [path, student] of SCREENS) {
    test(`${path} không tràn ngang ở 390, 820, 1280 px, kể cả cỡ chữ Lớn`, async () => {
      const id = path.split('/')[2], steps = id ? stepsOf(id).length : 1;
      for (let step = 0; step < steps; step++) {
        const page = await open(path, student, 'dark', {}, id ? before(id, step) : undefined);
        for (const size of ['normal', 'large']) for (const width of [390, 820, 1280]) {
          await page.evaluate((value) => { document.documentElement.dataset['text'] = value; }, size);
          await page.setViewportSize({ width, height: 800 });
          const wide = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('.player-scroll, .path-scroll')].some((el) => el.scrollWidth > el.clientWidth));
          assert.equal(wide, false, `bước ${step + 1}, ${width} px, cỡ ${size}`);
        }
        await page.context().close();
      }
    });
    for (const theme of ['dark', 'light'] as const) test(`${path} nền ${theme}: axe không báo lỗi nghiêm trọng`, async () => {
      const id = path.split('/')[2], steps = id ? stepsOf(id).length : 1;
      for (let step = 0; step < steps; step++) {
        const page = await open(path, student, theme, { reducedMotion: 'reduce' }, id ? before(id, step) : undefined);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Runtime.evaluate', { expression: AXE });
        const found = await page.evaluate(async () => {
          const { violations } = await (globalThis as any).axe.run();
          return violations.filter((v: any) => ['serious', 'critical'].includes(v.impact)).map((v: any) => `${v.id}: ${v.nodes.map((n: any) => n.target.join(' ')).slice(0, 4).join(' | ')}`) as string[];
        });
        assert.deepEqual(found, [], `bước ${step + 1}`);
        await page.context().close();
      }
    });
  }
});

test('laptop màn thấp 1366 × 650: mỗi bước nằm gọn trong một màn, không phải cuộn', async () => {
  for (const [id, student] of THEORY) for (const [step] of stepsOf(id).entries()) {
    const page = await open(`/hoc/${id}`, student, 'dark', { viewport: { width: 1366, height: 650 } }, before(id, step));
    const hidden = await page.locator('.player-scroll').evaluate((el) => el.scrollHeight - el.clientHeight);
    assert.equal(hidden, 0, `${id} bước ${step + 1} khuất ${hidden} px`);
    await page.context().close();
  }
});

test('Lộ trình mở ra là thấy bài đang học, kể cả cỡ chữ Lớn và điện thoại', async () => {
  for (const [width, height] of [[1280, 860], [1366, 650], [390, 800]] as const) for (const text of ['normal', 'large']) {
    const page = await pageOf(stage, 'hamy.8a', 'dark', { viewport: { width, height } });
    await page.addInitScript((size) => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); saved.settings['hamy.8a'].textSize = size; localStorage.setItem(key, JSON.stringify(saved)); }, text);
    await page.goto(`${stage.origin}/lo-trinh`);
    const star = (await page.locator('.path-star[data-status="current"]').boundingBox())!, dock = (await page.locator('.dock').boundingBox())!, head = (await page.locator('.path-head').nth(1).boundingBox())!;
    assert.ok(star.y >= head.y + head.height - 1 && star.y + star.height <= dock.y + 1, `${width}×${height}, cỡ ${text}: sao ${star.y.toFixed(0)}–${(star.y + star.height).toFixed(0)}, khung nổi ${dock.y.toFixed(0)}`);
    await page.context().close();
  }
});

test('bản phát hành ẩn chương chưa đủ nội dung và phần dành cho người duyệt', async () => {
  const release = await openStage('dist'), page = await pageOf(release, null);
  await page.goto(release.origin);
  await page.getByRole('heading', { name: 'Vào học' }).waitFor();
  assert.equal(await page.getByText('Bản duyệt').count(), 0);
  await page.getByLabel('Mã trường').fill('THU');
  await page.getByLabel('Tên đăng nhập').fill('hamy.8a');
  await page.getByLabel('Mật khẩu').fill('x');
  await button(page, 'Đăng nhập').click();
  await page.getByRole('heading', { name: 'Bài học đang được soạn' }).waitFor();
  await release.close();
});

test('không có lỗi trong console và không gọi ra ngoài', () => { assert.deepEqual(errors, []); assert.deepEqual(outside, []); });
