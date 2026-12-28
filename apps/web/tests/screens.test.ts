/** Trang chủ, Lộ trình, Tài khoản, Đăng nhập và những điều mọi màn phải giữ. Cần `npm run build` và `npm run build:review` trước. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { THEORY, before, button, openStage, pageOf, seriousIssues, stepsOf, withStage, type Student } from './helpers.ts';

const { stage, open, checkQuiet } = withStage();

test('Lộ trình: chọn sao khác thì khung nổi đổi theo, bài đã xong học lại được, bài khóa thì không', async () => {
  const page = await open('/lo-trinh', 'quanghuy.11b');
  await page.getByRole('button', { name: /^Moment lực và trọng lực/ }).click();
  await page.getByRole('link', { name: 'Học lại' }).click();
  await page.getByRole('heading', { name: stepsOf('thpt.c1.b1')[0]!.title }).waitFor();
  await page.goto(`${stage().origin}/lo-trinh`);
  await page.getByRole('button', { name: /^Con lắc trên xe/ }).click();
  await page.getByText('Làm xong các bài trước để mở').waitFor();
  await button(page, 'Về bài đang học').click();
  await page.getByRole('link', { name: 'Học tiếp' }).waitFor();
  await page.goto(`${stage().origin}/hoc/thpt.c5.b3`);
  await page.getByText('Làm xong các bài trước để mở').waitFor();
  await page.context().close();
});

/** Vào Lộ trình như vừa học xong bài id lần đầu. */
const arrive = async (id: string, next: string, options = {}): Promise<Page> => {
  const page = await open('/tai-khoan', 'hamy.8a', 'dark', options, before(next, 0));
  await page.evaluate((finished) => history.pushState({ finished, first: true }, '', '/lo-trinh'), id);
  await page.locator('.path-star').first().waitFor();
  return page;
};
const starOf = (page: Page, id: string) => page.locator(`[data-lesson="${id}"]`);

test('xong bài: sao rơi thẳng xuống, đường chảy tới bài sau, rồi bài đó mới sáng; tải lại không diễn lại', async () => {
  const page = await arrive('thcs.c2.b2', 'thcs.c2.b3'), done = starOf(page, 'thcs.c2.b2'), next = starOf(page, 'thcs.c2.b3');
  assert.equal(await next.getAttribute('data-status'), 'locked', 'bài sau còn xám');
  const track = await done.evaluate(async (button) => {
    const star = button.querySelector(':scope > .milestone')!, seen: [number, number][] = [];
    while (button.hasAttribute('data-falling')) { const box = star.getBoundingClientRect(); seen.push([box.x + box.width / 2, box.y + box.height / 2]); await new Promise(requestAnimationFrame); }
    const box = star.getBoundingClientRect();
    return { seen, end: [box.x + box.width / 2, box.y + box.height / 2] as const };
  });
  assert.ok(track.seen.every(([x]) => Math.abs(x - track.end[0]) < 1), 'rơi đúng trên một trục dọc');
  assert.ok(Math.min(...track.seen.map(([, y]) => y)) < track.end[1] - 80, 'bắt đầu từ phía trên');
  await page.locator('.confetti').waitFor({ state: 'attached' });
  await page.locator('.path-flow').waitFor({ state: 'attached' });
  assert.equal(await next.getAttribute('data-status'), 'locked', 'đường chưa tới thì chưa sáng');
  await page.locator('[data-lesson="thcs.c2.b3"][data-status="current"]').waitFor();
  assert.equal(await page.locator('.path-flow').count(), 0);
  await page.reload();
  await next.waitFor();
  assert.equal(await next.getAttribute('data-status'), 'current');
  assert.equal(await page.locator('[data-falling], .path-flow').count(), 0);
  await page.context().close();
});

test('xong bài cuối chương: sao rơi ở chương cũ rồi cuộn sang bài đầu chương sau', async () => {
  const page = await arrive('thcs.c2.b6', 'thcs.c3.b1'), next = page.locator('[data-lesson="thcs.c3.b1"][data-status="current"]');
  await page.locator('[data-lesson="thcs.c2.b6"][data-falling]').waitFor();
  await next.waitFor();
  await page.waitForFunction(() => { const { top, bottom } = document.querySelector('[data-lesson="thcs.c3.b1"]')!.getBoundingClientRect(), { top: head } = document.querySelector('.path-scroll')!.getBoundingClientRect(); return top > head && bottom < head + 320; });
  await page.context().close();
});

for (const [name, viewport] of [['máy tính', { width: 1280, height: 860 }], ['điện thoại', { width: 390, height: 800 }]] as const) test(`đang diễn thì không cuộn được, xong thì cuộn lại được, ${name}`, async () => {
  const page = await arrive('thcs.c2.b2', 'thcs.c2.b3', { viewport }), place = (): Promise<number> => page.evaluate(() => document.querySelector('.path-scroll')!.scrollTop + document.documentElement.scrollTop);
  const width = (): Promise<number> => page.evaluate(() => document.querySelector('.path-scroll')!.getBoundingClientRect().width), start = await place(), wide = await width();
  await page.mouse.move(viewport.width === 390 ? 195 : 900, 300);
  while (await page.locator('.path-scroll[data-locked]').count()) { await page.mouse.wheel(0, 200); await page.keyboard.press('PageDown'); if (await page.locator('.path-scroll[data-locked]').count()) assert.equal(await place(), start, 'trang bị trôi lúc đang diễn'); await page.waitForTimeout(60); }
  const before = await place();
  await page.mouse.wheel(0, 300);
  await page.waitForFunction((from) => document.querySelector('.path-scroll')!.scrollTop + document.documentElement.scrollTop > from, before);
  assert.equal(await width(), wide, 'mở khóa không làm hình xê ngang');
  await page.context().close();
});

test('Bớt chuyển động: vào Lộ trình là thấy ngay kết quả', async () => {
  const page = await arrive('thcs.c2.b2', 'thcs.c2.b3', { reducedMotion: 'reduce' });
  assert.equal(await starOf(page, 'thcs.c2.b3').getAttribute('data-status'), 'current');
  assert.equal(await page.locator('[data-falling], .path-flow, .confetti').count(), 0);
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
          await page.evaluate((value) => { document.documentElement.dataset.text = value; }, size);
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
        const found = await seriousIssues(page);
        assert.deepEqual(found, [], `bước ${step + 1}`);
        await page.context().close();
      }
    });
  }
});

test('Lộ trình mở ra là thấy bài đang học, kể cả cỡ chữ Lớn và điện thoại', async () => {
  for (const [width, height] of [[1280, 860], [1366, 650], [390, 800]] as const) for (const text of ['normal', 'large']) {
    const page = await pageOf(stage(), 'hamy.8a', 'dark', { viewport: { width, height } });
    await page.addInitScript((size) => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); saved.settings['hamy.8a'].textSize = size; localStorage.setItem(key, JSON.stringify(saved)); }, text);
    await page.goto(`${stage().origin}/lo-trinh`);
    const star = (await page.locator('.path-star[data-status="current"]').boundingBox())!, dock = (await page.locator('.dock').boundingBox())!, head = (await page.locator('.path-head').nth(1).boundingBox())!;
    assert.ok(star.y >= head.y + head.height - 1 && star.y + star.height <= dock.y + 1, `${width}×${height}, cỡ ${text}: sao ${star.y.toFixed(0)}–${(star.y + star.height).toFixed(0)}, khung nổi ${dock.y.toFixed(0)}`);
    await page.context().close();
  }
});

test('trình duyệt chặn bộ nhớ trang thì web vẫn mở, chỉ không nhớ nền', async () => {
  const context = await stage().browser.newContext();
  await context.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Bị chặn', 'SecurityError'); } }));
  const blocked = await context.newPage();
  await blocked.goto(stage().origin);
  await blocked.getByRole('heading', { name: 'Vào học' }).waitFor({ timeout: 4000 });
  await context.close();
});

test('bộ nhớ trang đọc được nhưng không ghi được thì vẫn vào Trang chủ', async () => {
  const page = await pageOf(stage(), 'hamy.8a');
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('Hết chỗ', 'QuotaExceededError'); }; });
  await page.goto(stage().origin);
  await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor({ timeout: 4000 });
  await page.waitForTimeout(200);
  assert.equal(await page.getByRole('heading', { name: 'Chào Hà My' }).count(), 1);
  await page.context().close();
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

checkQuiet();
