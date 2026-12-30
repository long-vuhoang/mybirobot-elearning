/** Trang chủ, Lộ trình, Tài khoản, Đăng nhập và những điều mọi màn phải giữ. Cần `npm run build` và `npm run build:review` trước. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import type { Course } from 'contracts';
import type { Page } from 'playwright-core';
import { THEORY, before, button, openStage, pageOf, seriousIssues, stepsOf, withStage, type Student } from './helpers.ts';

const { stage, open, checkQuiet } = withStage();

test('Lộ trình: chọn sao khác thì khung nổi đổi theo, bài đã xong ôn lại được, bài khóa thì không', async () => {
  const page = await open('/lo-trinh', 'quanghuy.11b');
  await page.getByRole('button', { name: /^Moment lực và trọng lực/ }).click();
  await page.getByRole('link', { name: 'Ôn lại' }).click();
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

test('Trang chủ: lướt qua từng chương bằng mũi tên, phím, chấm và vuốt, rồi mở chương đó ở danh sách bên dưới', async () => {
  const page = await open('/', 'hamy.8a', 'light', {}, before('thcs.c2.b2', 0)), card = page.locator('.deck-slot:not([inert])'), next = button(page, 'Chương sau'), title = (name: string) => card.getByRole('heading', { name }).waitFor();
  await card.getByRole('link', { name: 'Học tiếp' }).waitFor();
  const high = (await page.locator('.deck').boundingBox())!.height;
  await next.click();
  await card.getByText('5 bài, xong chương 2 thì mở').waitFor();
  assert.equal((await page.locator('.deck').boundingBox())!.height, high, 'lướt thì phần bên dưới không nhảy');
  // Thẻ còn đang hiện dần thì chữ nhạt, đo tương phản lúc đó là sai.
  await page.waitForFunction(() => !document.getAnimations().length);
  assert.deepEqual(await seriousIssues(page), []);
  for (const _ of [4, 5]) await next.click();
  assert.equal(await next.getAttribute('aria-disabled'), 'true');
  await title('Phần thưởng');
  for (const _ of [4, 3, 2, 1]) await page.keyboard.press('ArrowLeft');
  await title('Khớp và góc');
  assert.equal(await button(page, 'Chương trước').getAttribute('aria-disabled'), 'true');
  // Đang lọc mà mở một chương thì bỏ lọc, nếu không chương đó có thể không nằm trong danh sách.
  await page.locator('.filters [data-kind="lab3d"]').click();
  await card.getByRole('button', { name: /^Xem các bài/ }).click();
  await page.locator('.chapter').first().locator('.lesson-row').first().waitFor();
  assert.equal(await page.locator('.chapter').first().evaluate((one) => one.contains(document.activeElement)), true);
  await button(page, 'Chương 2: Mô-men và động cơ').click();
  await card.getByRole('link', { name: 'Học tiếp' }).waitFor();
  // Vuốt sang trái là sang chương sau, vuốt xuống là cuộn trang.
  const swipe = (dx: number, dy: number) => page.locator('.deck-cards').evaluate((one, [x, y]) => { const at = (type: string, clientX: number, clientY: number) => one.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', bubbles: true, clientX, clientY })); at('pointerdown', 300, 300); at('pointerup', 300 + x!, 300 + y!); }, [dx, dy]);
  await swipe(-60, 90);
  await card.getByRole('link', { name: 'Học tiếp' }).waitFor();
  await swipe(-90, 10);
  await title('Giữ khớp và phản hồi');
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

for (const theme of ['dark', 'light'] as const) test(`Lộ trình, rê chuột vào ngôi sao: chữ vàng, sao tỏa hào quang, chữ vẫn đọc được, nền ${theme}`, async () => {
  const page = await open('/lo-trinh', 'hamy.8a', theme, { reducedMotion: 'reduce' }, before('thcs.c2.b3', 0));
  const look = (id: string): Promise<{ colors: number[][]; glow: string }> => starOf(page, id).evaluate((star) => { const pen = document.createElement('canvas').getContext('2d')!; return { colors: [...star.querySelectorAll(':scope > span:last-child, small')].map((text) => { pen.fillStyle = getComputedStyle(text).color; pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)]; }), glow: getComputedStyle(star.querySelector('.milestone')!).filter }; });
  for (const id of ['thcs.c2.b2', 'thcs.c2.b3', 'thcs.c2.b4']) {
    assert.equal((await look(id)).glow, 'none');
    await starOf(page, id).hover();
    await page.waitForTimeout(350);
    const { colors, glow } = await look(id);
    assert.match(glow, /drop-shadow/);
    for (const [red, green, blue] of colors) assert.ok(red! > green! && green! > blue! * 1.8, `${id}: màu chữ ${[red, green, blue]} phải là vàng`);
    assert.deepEqual(await seriousIssues(page), [], id);
    await page.mouse.move(3, 300);
    await page.waitForTimeout(300);
  }
  await page.context().close();
});

test('Bớt chuyển động: vào Lộ trình là thấy ngay kết quả', async () => {
  const page = await arrive('thcs.c2.b2', 'thcs.c2.b3', { reducedMotion: 'reduce' });
  assert.equal(await starOf(page, 'thcs.c2.b3').getAttribute('data-status'), 'current');
  assert.equal(await page.locator('[data-falling], .path-flow, .confetti').count(), 0);
  await page.context().close();
});

describe('Trang chủ: học ngay từ ngăn xếp chương', { concurrency: 3 }, () => {
  const about = (page: Page, title: string) => page.locator('.lesson-about', { hasText: title }), brief = (page: Page) => page.locator('.brief');
  test('bài đã xong có nút Ôn lại, bài đang học có Học tiếp, bài khóa thì nói phải xong bài nào', async () => {
    const page = await open('/', 'hamy.8a', 'dark', {}, before('thcs.c2.b4', 0));
    assert.equal(await page.getByRole('link', { name: 'Ôn lại: Nâng khay bằng hai tay' }).count(), 0);
    await about(page, 'Nâng khay bằng hai tay').hover();
    await brief(page).getByText('Xong bài "Tỉ số truyền" thì mở bài này.').waitFor();
    await page.getByRole('link', { name: 'Học tiếp: Tỉ số truyền' }).waitFor();
    await page.getByRole('link', { name: 'Ôn lại: Lực làm quay' }).click();
    await page.waitForURL('**/hoc/thcs.c2.b1');
    await page.getByRole('heading', { name: stepsOf('thcs.c2.b1')[0]!.title }).waitFor();
    await page.context().close();
  });
  test('rê chuột: khung có hình động, bài để làm gì, học xong làm được gì; rời ra hoặc bấm Esc thì đóng', async () => {
    const page = await open('/', 'hamy.8a', 'dark', { viewport: { width: 1366, height: 860 } }, before('thcs.c2.b4', 0)), files: string[] = [];
    page.on('response', (response) => { if (response.url().includes('/demos/')) files.push(`${response.status()} ${response.headers()['content-type']}`); });
    assert.deepEqual(files, [], 'chưa mở khung thì chưa tải hình động');
    await about(page, 'Cánh tay đòn của robot').hover();
    await brief(page).getByText('Bài này để làm gì').waitFor();
    await brief(page).getByText('Học xong em sẽ').waitFor();
    await page.waitForFunction(() => { const demo = document.querySelector<HTMLImageElement>('.brief-media img')!; return demo.src.endsWith('/demos/thcs.c2.b2.gif') && demo.naturalWidth > 0; });
    assert.deepEqual(files, ['200 image/gif']);
    await page.keyboard.press('Escape');
    assert.equal(await brief(page).count(), 0);
    await about(page, 'Tỉ số truyền').hover();
    await brief(page).waitFor();
    assert.equal(await page.locator('.brief-media[data-still]').count(), 1, 'bài chưa có demo thì dùng hình của bài');
    await page.mouse.move(5, 400);
    await brief(page).waitFor({ state: 'detached' });
    await page.context().close();
  });
  test('chạm trên máy tính bảng, và bàn phím; phim MP4 chạy được, Bớt chuyển động thì hình đứng yên', async () => {
    const page = await open('/', 'minhan.5a', 'light', { viewport: { width: 820, height: 1100 }, hasTouch: true }, before('lop5.c4.b4', 0));
    await about(page, 'Đi tới lá cờ').tap();
    await page.waitForFunction(() => { const film = document.querySelector<HTMLVideoElement>('.brief-media video'); return film && film.currentTime > 0.1; });
    await about(page, 'Đi tới lá cờ').tap();
    assert.equal(await brief(page).count(), 0, 'chạm lần nữa thì đóng');
    await about(page, 'Đi hình vuông').focus();
    await page.keyboard.press('Enter');
    await brief(page).waitFor();
    for (const width of [390, 820, 1280]) { await page.setViewportSize({ width, height: 900 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `tràn ngang ở ${width} px`); }
    await page.context().close();
    const calm = await open('/', 'minhan.5a', 'light', { reducedMotion: 'reduce' }, before('lop5.c4.b4', 0));
    await about(calm, 'Đi tới lá cờ').hover();
    await calm.locator('.brief-media[data-still]').waitFor();
    await calm.context().close();
  });
  for (const theme of ['dark', 'light'] as const) test(`rê chuột vào bài: chữ vàng, viền có hào quang, chữ vẫn đọc được, nền ${theme}`, async () => {
    const page = await open('/', 'hamy.8a', theme, { reducedMotion: 'reduce', viewport: { width: 1366, height: 860 } }, before('thcs.c2.b4', 0));
    const look = (selector: string): Promise<{ color: number[]; glow: string }> => page.locator(selector).first().evaluate((el) => { const pen = document.createElement('canvas').getContext('2d')!; pen.fillStyle = getComputedStyle(el.querySelector('.lesson-about > span, h2')!).color; pen.fillRect(0, 0, 1, 1); return { color: [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)], glow: getComputedStyle(el).boxShadow }; });
    for (const [selector, target] of [['.current', '.current h2'], ['[data-status="done"]', '[data-status="done"] .lesson-about'], ['.lesson-row[data-status="locked"]', '.lesson-row[data-status="locked"] .lesson-about']] as const) {
      await page.mouse.move(3, 300);
      await page.waitForTimeout(260);
      const plain = await look(selector);
      assert.equal(plain.glow, 'none');
      await page.locator(target).first().hover();
      await page.waitForTimeout(500);
      const { color: [red, green, blue], glow } = await look(selector);
      assert.notEqual(glow, 'none', selector);
      assert.ok(red! > green! && green! > blue! * 1.8, `${selector}: màu chữ ${[red, green, blue]} phải là vàng`);
      assert.deepEqual(await seriousIssues(page), [], selector);
    }
    await page.context().close();
  });
  for (const theme of ['dark', 'light'] as const) test(`khung mô tả đọc được ở cả năm màu chương, nền ${theme}`, async () => {
    const page = await open('/', 'hamy.8a', theme, { reducedMotion: 'reduce', viewport: { width: 1366, height: 860 } }, before('thcs.c5.b5', 0));
    for (const title of ['Đếm bậc tự do', 'Lực làm quay', 'Lò xo và giảm chấn', 'Con lắc ngược', 'Chấm điểm cho robot']) {
      if (!await about(page, title).count()) for (const head of await page.locator('.chapter-head').all()) { await head.click(); if (await about(page, title).count()) break; }
      // Vừa bấm mở chương thì chuột có thể nằm trên một dòng bài, dòng đó cũng mở khung mô tả của nó.
      await page.mouse.move(2, 2);
      await page.waitForTimeout(250);
      await about(page, title).focus();
      await page.keyboard.press('Enter');
      // Khung hiện dần trong 0,16 giây. Đo lúc đang mờ thì chữ nào cũng nhạt.
      await brief(page).evaluate((box) => Promise.all(box.getAnimations().map((moving) => moving.finished)));
      assert.deepEqual(await seriousIssues(page), [], title);
      await page.keyboard.press('Escape');
    }
    await page.context().close();
  });
});

test('mục Tài khoản, hòm thư, nút sáng/tối nằm sát nhau theo thứ tự đó, đổi nền thì tải lại vẫn giữ', async () => {
  const page = await open('/', 'hamy.8a');
  const row = [(await page.getByRole('link', { name: 'Tài khoản' }).boundingBox())!, (await button(page, 'Góp ý cho màn này').boundingBox())!, (await button(page, 'Đổi sang nền sáng').boundingBox())!];
  for (const i of [1, 2]) { const gap = row[i]!.x - row[i - 1]!.x - row[i - 1]!.width; assert.ok(gap >= 0 && gap < 24, `cách ${gap} px`); }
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
  await button(page, 'Lớp 5A').click();
  await page.getByRole('heading', { name: 'Chào Minh An' }).waitFor();
  await page.getByRole('link', { name: 'Tài khoản' }).click();
  await button(page, 'Đăng xuất').click();
  await page.getByRole('heading', { name: 'Vào học' }).waitFor();
  await page.context().close();
});

test('Xếp hạng: chưa học thì chưa có hạng, có XP tuần này thì lên bảng; dòng của mình luôn thấy; đổi học sinh thì bảng cũng đổi', async () => {
  const page = await open('/', 'hamy.8a', 'dark', { viewport: { width: 1280, height: 620 } }, { ...before('thcs.c2.b2', 0), xp: { '2020-01-06': 5000 } }), mine = page.locator('.rank-list [data-me]');
  await page.getByRole('link', { name: 'Xếp hạng' }).click();
  await page.getByRole('heading', { name: 'Xếp hạng lớp 8A' }).waitFor();
  await page.getByText('Em chưa có XP tuần này.').waitFor();
  assert.match((await mine.textContent())!, /Chưa có hạng–Hà My \(em\)0/);
  assert.equal(await page.locator('.rank-list li').count(), 16);
  const inView = async (): Promise<boolean> => { const box = (await mine.boundingBox())!; return box.y >= 64 && box.y + box.height <= 620; };
  assert.ok(await inView(), 'mở trang là thấy dòng của mình');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  assert.ok(await inView(), 'cuộn hết trang vẫn thấy');
  // Kiếm XP hôm nay rồi mở lại. XP của nhiều tuần trước không được tính.
  await page.evaluate(() => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); saved.learned['hamy.8a'].xp[new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })] = 999; localStorage.setItem(key, JSON.stringify(saved)); });
  await page.getByRole('link', { name: 'Lộ trình', exact: true }).click();
  await page.getByRole('link', { name: 'Xếp hạng' }).click();
  await page.locator('.rank-list [data-me][data-rank="1"]').getByText('999').waitFor();
  assert.equal(await page.locator('.rank-hint').count(), 0);
  await page.getByRole('link', { name: 'Tài khoản' }).click();
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await button(page, 'Lớp 11B').click();
  await page.getByRole('heading', { name: 'Chào Quang Huy' }).waitFor();
  await page.getByRole('link', { name: 'Xếp hạng' }).click();
  await page.getByRole('heading', { name: 'Xếp hạng lớp 11B' }).waitFor();
  assert.match((await mine.textContent())!, /Quang Huy \(bạn\)/);
  await page.context().close();
});

const SCREENS: [string, Student | null][] = [['/dang-nhap', null], ['/', 'hamy.8a'], ['/lo-trinh', 'hamy.8a'], ['/tai-khoan', 'hamy.8a'], ['/xep-hang', 'hamy.8a'], ...THEORY.map(([id, student]): [string, Student] => [`/hoc/${id}`, student])];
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
  const release = await openStage('dist');
  try {
    const page = await pageOf(release, null), { chapters } = JSON.parse(readFileSync(join(import.meta.dirname, '../../../content/course.thcs.json'), 'utf8')) as Course;
    const whole = chapters.filter(({ lessons }) => lessons.every(({ status }) => status === 'ready')), hidden = chapters.filter((chapter) => !whole.includes(chapter));
    assert.ok(whole.length && hidden.length, 'cần có cả chương hiện lẫn chương ẩn thì mới thử được');
    // Bản phát hành gọi máy chủ thật. Ở đây chỉ cần đủ để đăng nhập, còn máy chủ thật có kiểm thử riêng ở tests/server.
    const me = { id: '1', displayName: 'Nguyễn Hà My', username: 'hamy.8a', role: 'student', school: { code: 'THU', name: 'Trường' }, class: { id: '1', name: '8A', grade: 8, level: 'thcs' }, settings: { theme: 'dark', textSize: 'normal', motion: 'full', sound: 'on' }, mustChangePassword: false, seen: ['welcome', 'tour'] };
    const first = whole[0]!.lessons[0]!.id, progress = { level: 'thcs', contentVersion: '1', next: { lessonId: first, stepIndex: 0, steps: 5, skipped: [] }, lessons: { [first]: { status: 'current', stars: null } }, streak: { days: 0, today: false, week: Array(7).fill(false) }, xp: 0, chapters: {} };
    await page.route('**/api/v1/**', (route) => { const path = new URL(route.request().url()).pathname; return path.endsWith('/login') ? route.fulfill({ json: me }) : path.endsWith('/progress') ? route.fulfill({ json: progress }) : path.endsWith('/me/poll') ? route.fulfill({ json: { poll: null } }) : route.fulfill({ status: 401, json: { error: { code: 'UNAUTHENTICATED', message: '' } } }); });
    await page.goto(release.origin);
    await page.getByRole('heading', { name: 'Vào học' }).waitFor();
    assert.equal(await page.getByText('Bản duyệt').count(), 0);
    await page.getByLabel('Mã trường').fill('THU');
    await page.getByLabel('Tên đăng nhập').fill('hamy.8a');
    await page.getByLabel('Mật khẩu').fill('x');
    await button(page, 'Đăng nhập').click();
    for (const { title } of whole) await page.locator('.chapter-title strong').getByText(title, { exact: true }).waitFor();
    for (const { title } of hidden) assert.equal(await page.getByText(title, { exact: true }).count(), 0, title);
  } finally { await release.close(); }
});

checkQuiet();
