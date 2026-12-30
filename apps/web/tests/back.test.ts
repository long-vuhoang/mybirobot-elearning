/** Nút Quay lại và Tiến của trình duyệt ở mọi màn: về đúng nơi, không mở lại màn vừa đóng, không thêm trang thừa, bấm dồn dập cũng không tải đi tải lại.
 *  Luật ở docs/05, mục "Lùi và tiến". Mã ở web/shell/travel.tsx. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { allDone, arrived, before, button, entered, onward, stepsOf, type Student, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage(), CALM = { reducedMotion: 'reduce' } as const;
/** Mọi trang của web này từ đầu tới chỗ đang đứng. Trang đầu là nơi kiểm thử mở web. */
const trail = (page: Page): Promise<string[]> => page.evaluate(() => { const { currentEntry, entries } = (window as any).navigation, all = entries.call((window as any).navigation) as { url: string }[]; return all.slice(0, currentEntry.index + 1).map(({ url }) => new URL(url).pathname); });
const path = (page: Page): string => new URL(page.url()).pathname;
/** Màn chờ của Playground và của bài học đã đi hẳn. */
const calm = async (page: Page): Promise<void> => { await page.locator('main').first().waitFor({ timeout: 30_000 }); await page.waitForFunction(() => !document.querySelector('.walk, .entry'), undefined, { timeout: 30_000 }); };
// Bấm sau khi lệnh đã trả lời xong. Lùi sang trang tải riêng thì trang cũ mất ngay, và Playwright báo lỗi oan.
const back = async (page: Page, to: string): Promise<void> => { await page.evaluate(() => { setTimeout(() => { history.back(); }); }); await page.waitForURL(`**${to}`); await calm(page); }, forward = async (page: Page, to: string): Promise<void> => { await page.evaluate(() => { setTimeout(() => { history.forward(); }); }); await page.waitForURL(`**${to}`); await calm(page); };
const top = (page: Page, href: string) => page.locator(`.topbar a[href="${href}"]`).first();
/** Học sinh đã trang trí robot, để vào thẳng sảnh Playground. */
const player = async (from = '/', draws = true): Promise<Page> => {
  const page = await open('/tai-khoan', 'hamy.8a', 'dark', CALM, allDone('hamy.8a'));
  // Máy kiểm thử vẽ 3D bằng CPU. Bài nào không cần nhìn robot thì đừng vẽ, để khỏi giành máy của các tệp khác.
  if (!draws) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  page.setDefaultTimeout(30_000);
  await page.evaluate(() => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.robots = { 'hamy.8a': { biped: { colors: { base: '#2F5BD0' }, wear: {}, stickers: [], strokes: [] }, arms: null } }; localStorage.setItem(key, JSON.stringify(all)); });
  await page.goto(new URL(from, page.url()).href);
  await calm(page);
  return page;
};
const learner = (id: string, student: Student, from = '/', step = 0): Promise<Page> => open(from, student, 'dark', CALM, before(id, step));
const enter = async (page: Page, id: string): Promise<void> => { await page.locator(`a.primary[href="/hoc/${id}"]`).first().click(); await entered(page); };
const theory = async (page: Page, id: string): Promise<void> => {
  const steps = stepsOf(id);
  for (const [nth, step] of steps.entries()) {
    await page.getByRole('heading', { level: 1, name: step.title }).waitFor();
    await arrived(page);
    if ('min' in step.answer) await page.getByRole('slider').fill(String(step.answer.min)); else await button(page, step.options![step.answer.choice]!).click();
    await button(page, 'Kiểm tra').click();
    await button(page, nth === steps.length - 1 ? 'Hoàn thành bài' : 'Tiếp tục').click();
  }
};
const asking = (page: Page) => page.getByRole('dialog', { name: 'Thoát khỏi bài học?' });
const xp = (page: Page, who: string): Promise<number> => page.evaluate((user) => Object.values((JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).learned[user]?.xp ?? {}) as Record<string, number>).reduce((sum, one) => sum + one, 0), who);

describe('các màn chính', { concurrency: 4 }, () => {
  test('đi hết thanh trên rồi lùi, tiến: đúng thứ tự, đúng màn, không tải lại tệp nào', async () => {
    const page = await player('/', false), screens: [string, string][] = [['/', '.deck'], ['/lo-trinh', '.path-star'], ['/xep-hang', '[aria-current="page"][href="/xep-hang"]'], ['/playground', '.pg-robots'], ['/tai-khoan', '[aria-current="page"][href="/tai-khoan"]']];
    for (const [href] of screens.slice(1)) { await top(page, href).click(); await page.waitForURL(`**${href}`); await calm(page); }
    // Tệp lấy từ bộ nhớ đệm vẫn được tính là một lần xin, nên đo số byte thật sự đi qua mạng.
    await page.evaluate(() => { performance.clearResourceTimings(); });
    for (const [href, what] of screens.slice(0, -1).reverse()) { await back(page, href); await page.locator(what).first().waitFor(); }
    for (const [href, what] of screens.slice(1)) { await forward(page, href); await page.locator(what).first().waitFor(); }
    const heavy = await page.evaluate(() => (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(({ transferSize }) => transferSize > 2000).map(({ name, transferSize }) => `${new URL(name).pathname}: ${transferSize}`));
    assert.deepEqual(heavy, [], 'màn đã mở rồi thì lùi, tiến không tải lại mã, nội dung hay mô hình');
    await page.context().close();
  });
  test('bấm lại đúng mục đang mở nhiều lần thì không thêm trang nào, một lần Quay lại là ra', async () => {
    const page = await learner('thcs.c2.b2', 'hamy.8a');
    for (const href of ['/', '/lo-trinh', '/xep-hang', '/tai-khoan']) { await top(page, href).click(); await page.waitForURL(`**${href}`); const length = (await trail(page)).length; for (let i = 0; i < 4; i++) await top(page, href).click(); assert.equal((await trail(page)).length, length, href); }
    await back(page, '/xep-hang');
    await page.context().close();
  });
  test('xem lại lời chào và hướng dẫn thì xong là hết, Quay lại về Tài khoản', async () => {
    const page = await learner('thcs.c2.b2', 'hamy.8a', '/tai-khoan');
    await page.locator('a[href="/chao"]').click();
    await button(page, 'Bỏ qua').click();
    await page.locator('.tour').waitFor();
    await button(page, 'Bỏ qua').click();
    await page.waitForURL((url) => url.pathname === '/');
    await back(page, '/tai-khoan');
    assert.equal(await page.locator('.welcome, .tour').count(), 0);
    await page.context().close();
  });
  test('đăng xuất rồi thì Quay lại hay Tiến bao nhiêu lần cũng không thấy gì của học sinh cũ', async () => {
    const page = await learner('thcs.c2.b2', 'hamy.8a');
    await top(page, '/lo-trinh').click(); await top(page, '/tai-khoan').click();
    await button(page, 'Đăng xuất').click();
    await page.waitForURL('**/dang-nhap');
    for (const step of [-1, -1, 1, 1]) { await page.evaluate((n) => { history.go(n); }, step); await page.waitForTimeout(250); assert.equal(path(page), '/dang-nhap'); assert.equal(await page.getByText('Hà My').count(), 0); }
    await page.context().close();
  });
  test('gõ thẳng địa chỉ không hợp lệ thì chuyển đúng một lần, không vòng đi vòng lại, và Quay lại vẫn ra được', async () => {
    const page = await learner('thcs.c2.b2', 'hamy.8a', '/tai-khoan'), moves: string[] = [];
    page.on('framenavigated', () => moves.push(path(page)));
    for (const [from, to] of [['/hoc/thcs.c2.b2/xong', '/lo-trinh'], ['/hoc/thcs.c2.b5/ket-qua', '/hoc/thcs.c2.b5'], ['/hoc/khong-co', '/hoc/khong-co'], ['/dang-nhap', '/'], ['/playground/choi/khong-co', '/playground/choi/khong-co']] as const) {
      moves.length = 0;
      await page.goto(new URL(from, page.url()).href);
      await page.waitForURL(`**${to}`);
      await calm(page);
      await page.waitForTimeout(300);
      assert.equal(path(page), to, from);
      assert.ok(moves.length <= 2, `${from}: ${moves.join(' → ')}`);
    }
    await back(page, '/');
    await page.context().close();
  });
});

describe('bài học', { concurrency: 4 }, () => {
  for (const [from, name] of [['/', 'Trang chủ'], ['/lo-trinh', 'Lộ trình']] as const) test(`vào từ ${name}: học xong về Lộ trình, Quay lại thì về ${name}, không rơi vào bài vừa xong`, async () => {
    const page = await learner('thcs.c1.b1', 'hamy.8a', from);
    await enter(page, 'thcs.c1.b1');
    await theory(page, 'thcs.c1.b1');
    await page.waitForURL('**/xong');
    assert.deepEqual(await trail(page), [from, '/hoc/thcs.c1.b1/xong'], 'bài không còn nằm dưới màn kết thúc');
    await onward(page);
    assert.deepEqual(await trail(page), from === '/' ? ['/', '/lo-trinh'] : ['/lo-trinh'], 'không có hai trang Lộ trình liền nhau');
    await page.locator('[data-just-done], .path-star[data-status="done"]').first().waitFor();
    if (from === '/') { await back(page, '/'); await page.locator('.deck').waitFor(); }
    assert.equal(await asking(page).count(), 0);
    await page.context().close();
  });
  test('về từ bài mở ở Lộ trình thì sao vừa xong vẫn rơi xuống', async () => {
    const page = await learner('thcs.c1.b1', 'hamy.8a', '/lo-trinh');
    await enter(page, 'thcs.c1.b1'); await theory(page, 'thcs.c1.b1'); await onward(page);
    assert.match((await page.locator('[data-just-done]').textContent())!, /đã xong/);
    await page.context().close();
  });
  test('bấm Tiến về màn kết thúc cũ thì không được cộng XP lần nữa', async () => {
    const page = await learner('thcs.c1.b1', 'hamy.8a', '/lo-trinh');
    await enter(page, 'thcs.c1.b1'); await theory(page, 'thcs.c1.b1'); await onward(page);
    const had = await xp(page, 'hamy.8a');
    assert.ok(had > 0);
    for (let i = 0; i < 3; i++) { await forward(page, '/xong'); await back(page, '/lo-trinh'); }
    assert.equal(await xp(page, 'hamy.8a'), had);
    await page.context().close();
  });
  test('thoát bằng X: Quay lại về nơi đã vào; Tiến thì vào lại bài, và Quay lại ở đó vẫn hỏi', async () => {
    for (const from of ['/', '/lo-trinh']) {
      const page = await learner('thcs.c2.b2', 'hamy.8a', from, 2);
      await enter(page, 'thcs.c2.b2');
      await button(page, 'Thoát khỏi bài').click();
      await asking(page).getByRole('button', { name: 'Thoát', exact: true }).click();
      await page.waitForURL('**/lo-trinh');
      assert.deepEqual(await trail(page), from === '/' ? ['/', '/lo-trinh'] : ['/lo-trinh']);
      await page.evaluate(() => { history.forward(); });
      await page.waitForURL('**/hoc/thcs.c2.b2');
      await entered(page);
      await page.getByRole('slider').fill('25');
      await page.evaluate(() => { history.back(); });
      await asking(page).getByRole('button', { name: 'Thoát', exact: true }).click();
      await page.waitForURL('**/lo-trinh');
      assert.equal((await trail(page)).filter((one) => one.startsWith('/hoc')).length, 0);
      await page.context().close();
    }
  });
  test('đang học mà bấm Quay lại tám lần liền: vẫn ở trong bài, một hộp hỏi, bài còn nguyên, không tải lại', async () => {
    const page = await learner('thcs.c2.b2', 'hamy.8a', '/', 2);
    await enter(page, 'thcs.c2.b2');
    await page.getByRole('slider').fill('25');
    await page.evaluate(() => { document.querySelector('.entry-room')!.setAttribute('data-same', ''); });
    for (let i = 0; i < 8; i++) { await page.evaluate(() => { history.back(); }); await page.waitForTimeout(60); }
    await asking(page).waitFor();
    assert.equal(await page.getByRole('dialog').count(), 1);
    await asking(page).getByRole('button', { name: 'Học tiếp' }).click();
    assert.deepEqual([path(page), await page.getByRole('slider').inputValue(), await page.locator('.entry-room[data-same]').count()], ['/hoc/thcs.c2.b2', '25', 1]);
    await page.context().close();
  });
  test('phòng 2D: nộp, làm lại nhiều lần rồi đi tiếp; lịch sử không phình ra; Quay lại từ Kết quả về nơi đã vào, Tiến thì Kết quả còn nguyên', async () => {
    const page = await learner('lop5.c5.b3', 'minhan.5a');
    page.setDefaultTimeout(30_000);
    await enter(page, 'lop5.c5.b3');
    await button(page, 'Hướng lên trên').click();
    for (let round = 0; round < 3; round++) {
      if (round) { await page.locator('.result-actions a.quiet').click(); await entered(page); }
      await page.getByRole('button', { name: /^(Dạy con lắc|Huấn luyện lại)$/ }).click();
      await button(page, 'Nộp bài').click();
      await page.waitForURL('**/ket-qua');
      assert.deepEqual(await trail(page), ['/', '/hoc/lop5.c5.b3/ket-qua'], `lượt ${round + 1}`);
    }
    await back(page, '/');
    await forward(page, '/ket-qua');
    await page.getByRole('img', { name: '3 trên 3 sao' }).waitFor();
    await page.getByRole('link', { name: 'Tiếp tục' }).click();
    await onward(page);
    await back(page, '/');
    await page.context().close();
  });
  for (const [kind, id, student] of [['2D', 'thcs.c5.b2', 'hamy.8a'], ['3D ghép khối', 'thcs.c1.b3', 'hamy.8a'], ['3D viết code', 'thpt.c1.b3', 'quanghuy.11b'], ['kiểm định', 'thpt.c5.b2', 'quanghuy.11b'], ['ôn chương', 'thcs.c1.b5', 'hamy.8a']] as const) test(`bài ${kind}: vào ra ba lần, lần nào Quay lại cũng về Trang chủ; robot chỉ nạp một lần, các Worker khác tắt hết`, async () => {
    const page = await learner(id, student);
    await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await page.reload();
    const opened: string[] = [];
    page.on('worker', (worker) => opened.push(worker.url()));
    for (let round = 0; round < 3; round++) {
      await enter(page, id);
      await button(page, 'Thoát khỏi bài').click();
      await asking(page).getByRole('button', { name: 'Thoát', exact: true }).click();
      await page.waitForURL('**/lo-trinh');
      assert.deepEqual(await trail(page), ['/', '/lo-trinh']);
      await back(page, '/');
    }
    // Robot mô phỏng nặng 7 MB nên được giữ lại năm phút sau khi rời phòng 3D, xem lab3d/robot.ts.
    const others = (): string[] => page.workers().map((worker) => worker.url()).filter((url) => !url.includes('/simulation/'));
    for (let i = 0; i < 40 && others().length; i++) await page.waitForTimeout(100);
    assert.deepEqual(others(), []);
    assert.ok(opened.filter((url) => url.includes('/simulation/')).length <= 1, 'robot không nạp lại mỗi lần vào');
    await page.context().close();
  });
  test('bài còn khóa: Về Lộ trình rồi Quay lại thì không rơi vào lời báo khóa nữa', async () => {
    const page = await learner('thcs.c2.b2', 'hamy.8a', '/tai-khoan');
    await page.goto(new URL('/hoc/thcs.c5.b2', page.url()).href);
    await page.getByRole('link', { name: 'Về Lộ trình' }).click();
    await page.waitForURL('**/lo-trinh');
    await back(page, '/tai-khoan');
    await page.context().close();
  });
  test('trình duyệt cũ không có danh sách trang: học xong rồi Quay lại vẫn không rơi vào bài', async () => {
    const page = await learner('thcs.c1.b1', 'hamy.8a', '/tai-khoan');
    await page.addInitScript(() => { Object.defineProperty(window, 'navigation', { value: undefined }); });
    await page.goto(new URL('/', page.url()).href);
    await enter(page, 'thcs.c1.b1'); await theory(page, 'thcs.c1.b1'); await onward(page);
    await back(page, '/');
    await page.locator('.deck').waitFor();
    assert.equal(await asking(page).count(), 0);
    await page.context().close();
  });
});

describe('Playground', { concurrency: 2 }, () => {
  test('đóng màn nào thì màn đó không nằm lại trong lịch sử: trang trí, chọn trò, một trò, xếp hạng', async () => {
    const page = await player(), lobby = ['/tai-khoan', '/', '/playground'], games = [...lobby, '/playground/tro-choi'], from = '/';
    await top(page, '/playground').click(); await calm(page);
    const closed = async (what: string, expected: string[]): Promise<void> => { await page.waitForURL(`**${expected.at(-1)}`); await calm(page); assert.deepEqual(await trail(page), expected, what); };
    await page.getByRole('link', { name: 'Trang trí' }).click();
    await page.locator('.deco-hint').waitFor();
    await button(page, 'Thoát').click();
    await closed('trang trí mở từ sảnh', lobby);
    await button(page, 'Chơi với robot này').click();
    await page.getByRole('link', { name: 'Trang trí' }).click();
    await page.locator('.deco-hint').waitFor();
    await button(page, 'Thoát').click();
    await closed('trang trí mở từ Chọn trò thì về Chọn trò', games);
    await page.locator('a[href="/playground/choi/race"]').click();
    await page.locator('.pg-play').waitFor();
    await page.getByRole('link', { name: 'Thoát' }).click();
    await closed('một trò', games);
    await page.locator('.pg-head a[href^="/playground/xep-hang"]').click();
    for (const i of [1, 2, 3, 4]) { await page.locator('.pg-tabs a').nth(i).click(); await page.locator(`.pg-tabs a:nth-child(${i + 1})[aria-current]`).waitFor(); }
    assert.equal((await trail(page)).length, games.length + 1, 'đổi thẻ không thêm trang');
    await page.locator('.pg-back').click();
    await closed('xếp hạng', games);
    await page.locator('.pg-back').click();
    await closed('Chọn trò', lobby);
    await back(page, from);
    await page.context().close();
  });
  test('lắp robot: lần đầu bấm X thì về nơi đã vào; tháo ra lắp lại rồi X thì về sảnh; Playground còn khóa thì về Trang chủ', async () => {
    const first = await open('/tai-khoan', 'hamy.8a', 'dark', CALM, allDone('hamy.8a')), ready = async (page: Page): Promise<void> => { await calm(page); await page.locator('.lap-tray').waitFor({ timeout: 30_000 }); };
    await first.evaluate(() => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.seen = { 'hamy.8a': ['welcome', 'tour', 'playground'] }; localStorage.setItem(key, JSON.stringify(all)); });
    await first.goto(new URL('/', first.url()).href);
    await top(first, '/playground').click(); await ready(first);
    await button(first, 'Thoát').click();
    await first.locator('.deck').waitFor();
    assert.deepEqual(await trail(first), ['/tai-khoan', '/']);
    await first.context().close();

    const again = await player('/playground');
    await again.getByRole('link', { name: 'Tháo ra lắp lại từ đầu' }).click(); await ready(again);
    await button(again, 'Thoát').click();
    await again.locator('.pg-robots').waitFor();
    assert.deepEqual(await trail(again), ['/tai-khoan', '/playground']);
    await again.context().close();

    const locked = await learner('thcs.c2.b2', 'hamy.8a');
    await top(locked, '/playground').click();
    await calm(locked);
    await locked.getByRole('link', { name: 'Về học tiếp' }).click();
    await locked.locator('.deck').waitFor();
    assert.deepEqual(await trail(locked), ['/']);
    await locked.context().close();
  });
  test('Quay lại từ màn trang trí khi chưa lưu thì vẫn tự lưu, như bấm X', async () => {
    const page = await player('/playground'), colorOf = (): Promise<string> => page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).robots['hamy.8a'].biped.colors.base as string);
    await page.getByRole('link', { name: 'Trang trí' }).click();
    await page.locator('.deco-hint').waitFor();
    await button(page, 'Lửa').click();
    await back(page, '/playground');
    await page.waitForTimeout(300);
    assert.notEqual(await colorOf(), '#2F5BD0');
    const color = await colorOf();
    await page.getByRole('link', { name: 'Trang trí' }).click();
    await page.locator('.deco-hint').waitFor();
    await button(page, 'Hoàn tác').isDisabled();
    await back(page, '/playground');
    assert.equal(await colorOf(), color);
    await page.context().close();
  });
  test('lùi, tiến dồn dập mười lần giữa Trang chủ và Playground: mỗi lúc nhiều nhất một màn chờ, một khung 3D, không treo', async () => {
    const page = await player();
    await top(page, '/playground').click(); await calm(page);
    await page.evaluate(() => { const w = window as any; w.most = 0; w.canvases = 0; new MutationObserver(() => { w.most = Math.max(w.most, document.querySelectorAll('.walk').length); w.canvases = Math.max(w.canvases, document.querySelectorAll('canvas').length); }).observe(document.body, { childList: true, subtree: true }); });
    for (let i = 0; i < 10; i++) { await page.evaluate((n) => { history.go(n); }, i % 2 ? 1 : -1); await page.waitForTimeout(90); }
    await calm(page);
    await page.locator('.pg-robots').waitFor();
    assert.equal(path(page), '/playground');
    const { most, canvases } = await page.evaluate(() => ({ most: (window as any).most as number, canvases: (window as any).canvases as number }));
    assert.ok(most <= 1 && canvases <= 1, `màn chờ ${most}, khung 3D ${canvases}`);
    await button(page, 'Chơi với robot này').click();
    await page.getByRole('heading', { name: 'Chọn trò chơi' }).waitFor();
    await page.context().close();
  });
  test('vào ra một trò sáu lần thì không còn Worker nào chạy sót', async () => {
    const page = await player('/playground/tro-choi');
    for (let i = 0; i < 3; i++) { await page.locator('a[href="/playground/choi/race"]').click(); await page.locator('.pg-play').waitFor(); await back(page, '/playground/tro-choi'); await forward(page, '/playground/choi/race'); await page.getByRole('link', { name: 'Thoát' }).click(); await page.waitForURL('**/tro-choi'); }
    for (let i = 0; i < 30 && page.workers().length; i++) await page.waitForTimeout(100);
    assert.equal(page.workers().length, 0);
    await page.context().close();
  });
  test('bấm X hai lần liền không lùi quá một màn', async () => {
    const page = await player('/', false);
    await top(page, '/playground').click(); await calm(page);
    await button(page, 'Chơi với robot này').click();
    await page.locator('.pg-back').evaluate((one: HTMLElement) => { one.click(); one.click(); one.click(); });
    await page.waitForURL('**/playground');
    await page.waitForTimeout(400);
    assert.equal(path(page), '/playground');
    await page.context().close();
  });
});
checkQuiet();
