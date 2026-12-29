/** Màn Robot của em trên bản duyệt, vẽ 3D thật. Máy kiểm thử vẽ bằng CPU nên chờ lâu hơn bình thường. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { RobotLooks } from 'contracts';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { allDone, button, seriousIssues, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
const tool = (page: Page, name: string): Promise<void> => page.getByRole('tab', { name }).click(), robot = (page: Page, name: string): Promise<void> => button(page, name).click();
const ready = (page: Page): Promise<void> => page.locator('.deco-hint').waitFor();
async function workshop({ theme = 'dark' as 'dark' | 'light', ...options }: { theme?: 'dark' | 'light' } & BrowserContextOptions = {}): Promise<Page> {
  const page = await open('/playground/trang-tri', 'hamy.8a', theme, options);
  page.setDefaultTimeout(20_000);
  await ready(page);
  return page;
}
const saved = (page: Page): Promise<RobotLooks | undefined> => page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).robots?.['hamy.8a'] as RobotLooks | undefined);
/** Ảnh khung 3D khi mọi thứ đã đứng yên: hai ảnh liền nhau giống hệt. Không lấy dòng gợi ý và các nút nằm đè lên. */
async function still(page: Page): Promise<string> {
  await page.mouse.move(2, 2);
  let last = '';
  for (let i = 0; i < 40; i++) { const now = (await page.locator('.deco-canvas canvas').screenshot({ style: '.deco-hint, .deco-undo, .deco-turn, .deco-swap, .guide { visibility: hidden !important; }' })).toString('base64'); if (now === last) return now; last = now; await page.waitForTimeout(150); }
  throw new Error('khung 3D không đứng yên');
}
/** Điểm trên khung 3D, theo phần của bề ngang và bề cao. */
const spot = async (page: Page, x: number, y: number): Promise<[number, number]> => { const box = (await page.locator('.deco-canvas canvas').boundingBox())!; return [box.x + box.width * x, box.y + box.height * y]; };
const scribble = async (page: Page, from: readonly [number, number], to: readonly [number, number]): Promise<void> => { const [x0, y0] = await spot(page, ...from), [x1, y1] = await spot(page, ...to); await page.mouse.move(x0, y0); await page.mouse.down(); for (let i = 1; i <= 16; i++) await page.mouse.move(x0 + ((x1 - x0) * i) / 16 + 6 * Math.sin(i * 1.4), y0 + ((y1 - y0) * i) / 16); await page.mouse.up(); };

describe('robot của em', { concurrency: 3 }, () => {
  test('nút Vào chơi: tắt khi chưa lưu, lưu xong thì sáng lên và dẫn tới chọn trò; sửa tiếp thì lại phải lưu', async () => {
    const page = await workshop(), play = button(page, 'Vào chơi');
    assert.equal(await play.isDisabled(), true);
    await button(page, 'Lửa').click();
    assert.equal(await play.isDisabled(), true, 'có đồ chưa lưu');
    await button(page, 'Lưu và cho robot đi').click();
    await button(page, 'Đã lưu!').waitFor();
    assert.equal(await play.isEnabled(), true);
    assert.equal(await play.evaluate((one) => getComputedStyle(one).animationName), 'deco-ready');
    await button(page, 'Biển').click();
    assert.equal(await play.isDisabled(), true);
    await button(page, 'Lưu và cho robot đi').click();
    await button(page, 'Đã lưu!').waitFor();
    assert.deepEqual((await saved(page))!.biped!.colors.base, '#2F5BD0', 'lần lưu thứ hai cũng phải ăn');
    await play.click();
    await page.getByRole('heading', { name: 'Chọn trò chơi' }).waitFor();
    await page.context().close();
  });
  test('bàn xoay: mũi tên phải ra robot tay, mũi tên trái về robot chân; bấm dồn cũng dừng đúng con đang chọn, tô vẫn trúng', async () => {
    const page = await workshop(), swap = page.locator('.deco-swap'), first = await still(page);
    assert.equal(await swap.getAttribute('data-side'), 'right');
    await button(page, 'Sang robot tay').click();
    await button(page, 'Ngón tay trái').waitFor();
    assert.equal(await swap.getAttribute('data-side'), 'left', 'mũi tên chuyển sang bên trái');
    assert.notEqual(await still(page), first);
    await button(page, 'Sang robot chân').click();
    await button(page, 'Bàn chân trái').waitFor();
    assert.equal(await still(page), first, 'quay về thì mọi thứ đúng chỗ cũ, từng điểm ảnh');
    // Bấm năm lần liền, lẻ lần thì dừng ở robot tay.
    for (let i = 0; i < 5; i++) await swap.click();
    await button(page, 'Ngón tay trái').waitFor();
    await still(page);
    await page.mouse.click(...await spot(page, 0.5, 0.42));
    await button(page, 'Lưu và cho robot vẫy').click();
    await button(page, 'Đã lưu!').waitFor();
    const looks = await saved(page);
    assert.deepEqual([Object.keys(looks!.arms!.colors), looks!.biped], [['base'], null], 'bấm giữa khung là trúng thân robot tay');
    await page.context().close();
  });
  test('đổi robot hay thoát ngay khi vừa mở, lúc robot kia còn đang dựng sẵn, thì không văng lỗi', async () => {
    for (const wait of [380, 480, 650, 900]) {
      const page = await workshop();
      await page.waitForTimeout(wait);
      if (wait % 100) { await button(page, 'Sang robot tay').click(); await page.waitForTimeout(60); }
      await button(page, 'Thoát').click();
      await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
      await page.waitForTimeout(700);
      await page.context().close();
    }
  });
  test('bàn tay làm mẫu tô màu: đi từ ô màu tới thân robot, lặp mãi, bấm vào màn mới dừng; đã có đồ hoặc sang mục khác thì không hiện', async () => {
    const page = await workshop({ reducedMotion: 'no-preference' }), hand = page.locator('.guide > svg');
    await hand.waitFor({ state: 'attached' });
    const path = await page.evaluate(() => { const guide = document.querySelector('.guide')!, walk = guide.getAnimations()[0]!, at = (ms: number): [number, number] => { walk.currentTime = ms; const { left, top } = guide.getBoundingClientRect(); return [left, top]; }, swatch = document.querySelector('.deco-colors button:nth-child(8)')!.getBoundingClientRect(), stage = document.querySelector('.deco-canvas')!.getBoundingClientRect(); walk.pause(); const start = at(0), end = at(2200); walk.play(); return { onSwatch: Math.hypot(start[0] - swatch.left - swatch.width / 2, start[1] - swatch.top - swatch.height / 2) < 2, onRobot: Math.abs(end[0] - stage.left - stage.width / 2) < 2 && end[1] > stage.top + stage.height * 0.25 && end[1] < stage.top + stage.height * 0.5, forever: walk.effect!.getTiming().iterations === Infinity }; });
    assert.deepEqual(path, { onSwatch: true, onRobot: true, forever: true });
    await page.getByRole('tab', { name: 'Sticker' }).focus();
    assert.equal(await hand.count(), 1, 'chưa bấm thì còn');
    await page.locator('.deco-top').click({ position: { x: 5, y: 5 } });
    await hand.waitFor({ state: 'detached' });
    await button(page, 'Lửa').click();
    await button(page, 'Lưu và cho robot đi').click();
    await button(page, 'Đã lưu!').waitFor();
    await page.reload();
    await ready(page);
    await page.waitForTimeout(400);
    assert.equal(await hand.count(), 0, 'robot đã có đồ thì không làm mẫu nữa');
    await page.context().close();
  });
  test('tô, đeo, dán, vẽ, rồi lưu: tải lại trang robot y như cũ; hoàn tác từng bước về đúng ban đầu', async () => {
    const page = await workshop({ reducedMotion: 'reduce' }), looks = [await still(page)];
    const step = async (act: () => Promise<unknown>): Promise<void> => { await act(); const now = await still(page); assert.ok(!looks.includes(now), `bước ${looks.length} phải thấy khác`); looks.push(now); };
    await step(() => button(page, 'Lửa').click());
    await step(async () => { await button(page, 'Vàng').click(); await page.mouse.click(...await spot(page, 0.53, 0.42)); });
    await tool(page, 'Phụ kiện');
    await step(() => button(page, 'Mũ Noel').click());
    await step(() => button(page, 'Kính tim').click());
    await tool(page, 'Sticker');
    await step(async () => { await button(page, 'Mặt cười').click(); await page.mouse.click(...await spot(page, 0.54, 0.48)); });
    await tool(page, 'Cọ vẽ');
    // Nét này đi qua nhiều khớp, vẫn chỉ là một bước hoàn tác.
    await step(async () => { await button(page, 'Xanh dương').click(); await scribble(page, [0.43, 0.56], [0.44, 0.76]); });
    await button(page, 'Lưu và cho robot đi').click();
    await button(page, 'Đã lưu!').waitFor();
    const look = (await saved(page))!.biped!;
    assert.deepEqual([look.colors.base, look.wear, look.stickers.length], ['#FFD93D', { hat: 'santa', glasses: 'hearts' }, 1]);
    assert.ok(look.strokes.length >= 2, 'nét vẽ đi qua ít nhất hai bộ phận');
    for (let i = looks.length - 2; i >= 0; i--) { await button(page, 'Hoàn tác').click(); assert.ok(await still(page) === looks[i], `hoàn tác về bước ${i}`); }
    assert.equal(await button(page, 'Hoàn tác').isDisabled(), true);
    page.on('dialog', (dialog) => void dialog.accept());
    await page.reload();
    await ready(page);
    assert.ok(await still(page) === looks.at(-1), 'tải lại phải y như cũ');
    await page.context().close();
  });
  test('chuyển qua lại hai robot: mỗi robot giữ đồ của mình, không tải lại tệp, lưu một lần cho cả hai', async () => {
    const page = await workshop({ reducedMotion: 'reduce' }), asked: string[] = [];
    page.on('request', (request) => { if (request.url().endsWith('.bin')) asked.push(request.url()); });
    await tool(page, 'Phụ kiện');
    await button(page, 'Tuần lộc').click();
    const legs = await still(page);
    await robot(page, 'Robot tay');
    await ready(page);
    await button(page, 'Mắt tròn').click();
    const arms = await still(page);
    assert.ok(asked.length <= 1, 'robot kia chỉ tải một lần');
    for (let i = 0; i < 7; i++) await robot(page, i % 2 ? 'Robot tay' : 'Robot chân');
    assert.ok(await still(page) === legs);
    await robot(page, 'Robot tay');
    assert.ok(await still(page) === arms);
    assert.ok(asked.length <= 1);
    await button(page, 'Lưu và cho robot vẫy').click();
    await button(page, 'Đã lưu!').waitFor();
    const { biped, arms: second } = (await saved(page))!;
    assert.deepEqual([biped!.wear, second!.wear], [{ horns: 'deer' }, { glasses: 'eyes' }]);
    await page.context().close();
  });
  test('lưu xong robot diễn: bấm, kéo và thay đồ giữa chừng thì vẫn diễn hết', async () => {
    const page = await workshop(), before = await still(page);
    // Đo ngay trong trang: máy bận thì lệnh từ ngoài vào chậm hơn cả động tác.
    await page.evaluate(() => { const w = window as unknown as { shows: number[] }; w.shows = []; new MutationObserver(() => { const on = document.querySelector('.deco-hint')?.textContent === 'Robot đang diễn, kéo để xoay'; if (on !== (w.shows.length % 2 === 1)) w.shows.push(performance.now()); }).observe(document.querySelector('.deco-stage')!, { subtree: true, childList: true, characterData: true }); });
    await button(page, 'Lưu và cho robot đi').click();
    await page.locator('.deco-hint').getByText('Robot đang diễn, kéo để xoay').waitFor();
    await page.mouse.click(...await spot(page, 0.53, 0.42));
    await scribble(page, [0.2, 0.5], [0.3, 0.5]);
    await tool(page, 'Phụ kiện');
    await button(page, 'Phù thủy').click();
    // Đổi thêm một món khi đã diễn quá nửa. Nếu động tác bị chạy lại từ đầu thì từ đây phải chờ thêm hơn 6,5 giây.
    const late = await page.evaluate(async () => { const { shows } = window as unknown as { shows: number[] }; await new Promise((done) => setTimeout(done, Math.max(0, shows[0]! + 4500 - performance.now()))); [...document.querySelectorAll<HTMLButtonElement>('.deco-items button')].find((one) => one.textContent === 'Mũ Noel')!.click(); return performance.now(); });
    await page.locator('.deco-hint').getByText('Chọn đồ cho robot của em nhé').waitFor();
    const shows = await page.evaluate(() => (window as unknown as { shows: number[] }).shows);
    assert.equal(shows.length, 2, 'diễn đúng một lần');
    // Động tác 160 khung hình ở 25 Hz, thêm nửa giây về tư thế đứng. Không đặt ngưỡng trên cho cả động tác: máy kiểm thử vẽ bằng CPU, khung cuối tới trễ được vài giây.
    assert.ok(shows[1]! - shows[0]! > 6500, `diễn ${shows[1]! - shows[0]!} ms`);
    assert.ok(shows[1]! - late < 6500, `còn diễn ${shows[1]! - late} ms sau lần đổi cuối`);
    assert.ok(await still(page) !== before);
    await page.context().close();
  });
  test('thoát khi chưa lưu thì tự lưu rồi về Playground; mở lại vẫn còn', async () => {
    const page = await workshop();
    await tool(page, 'Phụ kiện');
    await button(page, 'Tóc xoăn').click();
    await button(page, 'Thoát').click();
    await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
    await page.getByRole('link', { name: 'Trang trí' }).click();
    await ready(page);
    await tool(page, 'Phụ kiện');
    assert.equal(await button(page, 'Tóc xoăn').getAttribute('aria-pressed'), 'true');
    await page.context().close();
  });
  test('kéo ngoài robot lúc cầm cọ thì xoay chứ không vẽ; chạm robot lúc đang chọn phụ kiện thì không đổi gì', async () => {
    const page = await workshop({ reducedMotion: 'reduce' }), before = await still(page);
    await tool(page, 'Phụ kiện');
    await page.mouse.click(...await spot(page, 0.53, 0.42));
    assert.ok(await still(page) === before, 'không được đổi');
    await tool(page, 'Cọ vẽ');
    await scribble(page, [0.12, 0.5], [0.28, 0.5]);
    assert.ok(await still(page) !== before, 'đã xoay');
    assert.equal(await button(page, 'Hoàn tác').isDisabled(), true, 'chưa có nét nào');
    await page.context().close();
  });
  test('máy không có WebGL, và lúc tải robot bị hỏng: nói rõ, thử lại được', async () => {
    const page = await open('/tai-khoan', 'hamy.8a', 'dark', {}, allDone('hamy.8a'));
    await page.context().route('**/*.bin', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '' }));
    await page.getByRole('link', { name: 'Playground', exact: true }).click();
    await page.getByText('Chưa tải được robot. Kiểm tra mạng rồi thử lại.').waitFor();
    await page.context().unroute('**/*.bin');
    await button(page, 'Thử lại').click();
    await page.locator('.deco-hint').waitFor({ timeout: 20_000 });
    await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await page.reload();
    await page.getByText('Máy này không mở được khung 3D nên chưa trang trí được robot.').waitFor();
    await page.context().close();
  });
  for (const [name, viewport] of [['máy tính', { width: 1280, height: 800 }], ['laptop thấp', { width: 1366, height: 650 }], ['máy tính bảng', { width: 820, height: 1100 }], ['điện thoại', { width: 390, height: 844 }], ['điện thoại nhỏ', { width: 320, height: 640 }]] as const) test(`bốn mục đồ không tràn ngang, nút Lưu luôn thấy, không lỗi tiếp cận: ${name}`, async () => {
    for (const theme of ['dark', 'light'] as const) {
      const page = await workshop({ theme, viewport });
      const undo = (await page.locator('.deco-undo').boundingBox())!, turn = (await page.locator('.deco-turn').boundingBox())!;
      assert.ok(undo.x + undo.width <= turn.x, `nút xoay không đè lên Làm lại từ đầu: ${JSON.stringify({ undo, turn })}`);
      for (const item of ['Màu', 'Phụ kiện', 'Sticker', 'Cọ vẽ']) {
        await tool(page, item);
        assert.equal(await page.getByRole('tabpanel').evaluate((panel) => { const at = panel.scrollTop; panel.scrollTop = 200; return at; }), 0, `${item} phải mở ra ở đầu bảng`);
        const box = (await button(page, 'Lưu và cho robot đi').boundingBox())!, stage = (await page.locator('.deco-canvas canvas').boundingBox())!;
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, item);
        assert.ok(box.y + box.height <= viewport.height && stage.height > (viewport.height < 700 && viewport.width < 400 ? 180 : 220), `${item}: ${JSON.stringify({ box, stage })}`);
        assert.deepEqual(await seriousIssues(page), [], `${item}, ${theme}`);
      }
      await page.context().close();
    }
  });
});
checkQuiet();
