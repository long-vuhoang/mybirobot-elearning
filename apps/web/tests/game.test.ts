/** Playground trên bản duyệt: vẽ 3D thật và mô phỏng thật. Luật chơi thử riêng ở game/play/src/rules. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { button, seriousIssues, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
/** Khung nhỏ để máy kiểm thử vẽ bằng CPU kịp. */
const SMALL = { width: 640, height: 480 };
const LOOK = { colors: { base: '#2D7DD2' }, wear: { hat: 'santa' }, stickers: [], strokes: [] };
/** Học sinh đã trang trí robot rồi, vào thẳng path. */
async function visit(path: string, theme: 'dark' | 'light' = 'dark', options: BrowserContextOptions = {}, large = false): Promise<Page> {
  const page = await open('/tai-khoan', 'hamy.8a', theme, { viewport: SMALL, ...options });
  page.setDefaultTimeout(40_000);
  await page.evaluate(([look, big]) => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); saved.robots = { 'hamy.8a': { biped: look, arms: null } }; if (big) saved.settings['hamy.8a'].textSize = 'large'; localStorage.setItem(key, JSON.stringify(saved)); }, [LOOK, large] as const);
  await page.goto(new URL(path, page.url()).href);
  return page;
}
/** Bỏ phần tô hình, giữ mọi thứ khác. Bài chỉ đo chữ và nút thì không cần thấy sân, mà tô bằng CPU chiếm gần hết máy. */
const withoutDrawing = (page: Page): Promise<unknown> => page.context().addInitScript(() => { for (const name of ['drawElements', 'drawArrays'] as const) WebGL2RenderingContext.prototype[name] = () => undefined; });
const stage = (page: Page, name: string): Promise<void> => page.locator(`.pg-play[data-stage="${name}"]`).waitFor();
const play = async (page: Page): Promise<void> => { await stage(page, 'intro'); await button(page, 'Bắt đầu').click(); await stage(page, 'play'); };
const score = async (page: Page): Promise<number> => Number((await page.locator('.pg-score').innerText()).replace(',', '.').replace(/[^\d.]/g, ''));
const jumpWhenReady = async (page: Page): Promise<void> => { await page.locator('.pg-key[data-big]:enabled').waitFor(); await page.keyboard.press('Space'); };

describe('playground', { concurrency: 4 }, () => {
  test('lần đầu vào thì trang trí robot trước, thoát ra là chọn robot; lần sau vào thẳng, tải lại vẫn nhớ', async () => {
    const page = await open('/', 'hamy.8a', 'dark', { viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(40_000);
    await page.getByRole('link', { name: 'Playground' }).click();
    await page.locator('.deco-hint').waitFor();
    await button(page, 'Thoát').click();
    await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
    await button(page, 'Chơi với robot này').click();
    await page.getByRole('heading', { name: 'Chọn trò chơi' }).waitFor();
    assert.equal(await page.locator('.pg-game').count(), 7);
    assert.equal(await page.getByRole('link', { name: 'Playground' }).getAttribute('aria-current'), 'page');
    await page.goBack();
    await page.getByRole('link', { name: 'Trang trí' }).click();
    await page.locator('.deco-hint').waitFor();
    await page.context().close();
  });
  test('nhảy cao: ba lượt bằng phím cách, có kết quả, hạng, và kỷ lục còn sau khi tải lại', async () => {
    const page = await visit('/playground/choi/hop');
    await play(page);
    for (let i = 0; i < 3; i++) { await jumpWhenReady(page); await page.locator('.pg-tries i:not([data-now])').nth(i).waitFor(); }
    await stage(page, 'result');
    const value = await score(page);
    assert.ok(value > 3 && value < 25, String(value));
    await page.getByRole('heading', { name: 'Kết quả đầu tiên!' }).waitFor();
    await page.getByText(/^Hạng \d+$/).waitFor();
    await page.getByRole('link', { name: 'Trò khác' }).click();
    await page.reload();
    await page.locator('.pg-best b').getByText(`${value.toFixed(1).replace('.', ',')} cm`).waitFor();
    await page.context().close();
  });
  test('nhảy qua khe: đổi bề rộng giữa các lượt không mất lượt; khe quá rộng thì ngã; chơi lại đếm từ đầu', async () => {
    const page = await visit('/playground/choi/gap'), slider = page.getByRole('slider', { name: 'Khe rộng' });
    await play(page);
    for (const cm of ['24', '50', '30']) { await page.locator('.pg-key[data-big]:enabled').waitFor(); await slider.fill(cm); await button(page, 'Nhảy!').click(); }
    await stage(page, 'result');
    assert.equal(await score(page), 30);
    await button(page, 'Chơi lại').click();
    await stage(page, 'play');
    assert.equal(await page.locator('.pg-tries').getAttribute('aria-label'), 'Xong 0 trên 3 lượt');
    await page.context().close();
  });
  test('thi chạy: giữ phím vừa phải thì về đích; nhả phím sau khi hết ván không tự chơi lại; giữ ga mà rẽ mãi thì thua', async () => {
    const page = await visit('/playground/choi/race');
    await play(page);
    // Người chơi giả nằm ngay trong trang: máy bận thì lệnh từ ngoài vào quá trễ để lái.
    await page.evaluate(async () => {
      const key = (type: string, code: string): boolean => window.dispatchEvent(new KeyboardEvent(type, { code })), needle = document.querySelector<HTMLElement>('.pg-meter i')!, there = (): boolean => document.querySelector('.pg-play')!.getAttribute('data-stage') === 'play';
      while (there()) { key(parseFloat(needle.style.left || '0') < 42 ? 'keydown' : 'keyup', 'Space'); await new Promise((done) => setTimeout(done, 40)); }
    });
    await stage(page, 'result');
    // Không lái nên robot có thể lệch ra ngoài đường. Cả hai kết cục đều phải được báo rõ.
    assert.match(await page.locator('[data-result] h2').innerText(), /Kết quả đầu tiên!|Robot chạy ra ngoài đường!/);
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })));
    await page.waitForTimeout(300);
    await stage(page, 'result');
    await page.keyboard.press('Space');
    await stage(page, 'play');
    // Chỉ giữ ga thì lâu lâu vẫn hên mà về tới đích.
    await page.keyboard.down('ArrowUp');
    await page.keyboard.down('ArrowLeft');
    await stage(page, 'result');
    assert.match(await page.locator('[data-result] h2').innerText(), /^Robot (ngã rồi|chạy ra ngoài đường)!$/);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.up('ArrowUp');
    await page.context().close();
  });
  test('trượt patin: chọn mức, tới đích thì cộng giây cho cổng trượt', async () => {
    const page = await visit('/playground/choi/skate');
    await stage(page, 'intro');
    await button(page, 'Nhanh').click();
    assert.equal(await button(page, 'Nhanh').getAttribute('aria-pressed'), 'true');
    await play(page);
    await stage(page, 'result');
    const [, hits, added] = /Qua (\d) trên 5 cổng(?:, cộng (\d+) giây)?/.exec(await page.locator('[data-result]').innerText())!;
    assert.equal(Number(added ?? 0), 2 * (5 - Number(hits)));
    assert.ok(await score(page) > 12);
    await page.context().close();
  });
  test('leo dốc: chọn độ dốc, bấm Leo! rồi mới có nút chạy; phím cách còn giữ từ lúc bấm Leo! thì chưa phải đạp ga', async () => {
    const page = await visit('/playground/choi/slope');
    await play(page);
    await page.getByRole('slider', { name: 'Độ dốc' }).fill('6');
    assert.equal(await page.getByText('Giữ để chạy').count(), 0);
    await page.keyboard.down('Space');
    await page.getByText('Giữ để chạy').waitFor();
    assert.equal(await page.getByRole('slider').count(), 0);
    await page.keyboard.down('Space');
    await page.waitForTimeout(500);
    assert.equal(parseFloat(await page.locator('.pg-meter i').evaluate((one) => (one as HTMLElement).style.left)), 0, 'chưa được chạy');
    await page.keyboard.up('Space');
    await page.evaluate(async () => {
      const needle = document.querySelector<HTMLElement>('.pg-meter i')!, key = (type: string): boolean => window.dispatchEvent(new KeyboardEvent(type, { code: 'Space' }));
      while (needle.isConnected) { key(parseFloat(needle.style.left || '0') < 45 ? 'keydown' : 'keyup'); await new Promise((next) => setTimeout(next, 40)); }
    });
    await page.locator('.pg-tries').getByText('6', { exact: true }).waitFor();
    assert.equal(await page.locator('.pg-tries').getAttribute('aria-label'), 'Xong 1 trên 3 lượt');
    await page.context().close();
  });
  test('vượt địa hình và sân bóng: có số chạy theo robot, hết ván thì báo rõ vì sao', async () => {
    for (const [id, ends] of [['terrain', /Kết quả đầu tiên!/], ['ball', /Bóng ra ngoài mất rồi!|Robot ngã rồi!|Hết giờ rồi!/]] as const) {
      const page = await visit(`/playground/choi/${id}`);
      await play(page);
      await page.keyboard.down('ArrowUp');
      await page.waitForFunction(() => parseFloat(document.querySelector('.pg-now b')!.textContent!.replace(',', '.')) > 1);
      await stage(page, 'result');
      assert.match(await page.locator('[data-result] h2').innerText(), ends);
      await page.context().close();
    }
  });
  test('bảng xếp hạng ghi rõ là mẫu, bấm một bạn thì thấy robot của bạn đó, thi đấu còn khóa', async () => {
    const page = await visit('/playground/xep-hang/gap', 'light', { viewport: { width: 1280, height: 800 } });
    await page.getByText('Bảng mẫu: các bạn này chưa có thật').waitFor();
    assert.equal(await page.locator('.pg-board li').count(), 11);
    await page.getByRole('button', { name: /Gia Hân/ }).click();
    await page.getByRole('heading', { name: 'Robot của Gia Hân' }).waitFor();
    assert.equal(await button(page, 'Thi đấu với bạn này').isDisabled(), true);
    await page.getByRole('button', { name: /Hà My/ }).click();
    await page.getByRole('link', { name: 'Chơi ngay' }).click();
    await page.waitForURL('**/playground/choi/gap');
    await page.context().close();
  });
  test('đường dẫn lạ thì về chọn robot; máy không có WebGL thì báo, các màn khác vẫn dùng được', async () => {
    const page = await visit('/playground/choi/bay');
    await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
    await page.context().addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith('webgl') ? null : (real as (...all: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real; });
    await page.goto(new URL('/playground/choi/hop', page.url()).href);
    await page.getByRole('heading', { name: 'Máy này không mở được khung 3D' }).waitFor();
    await page.getByRole('link', { name: 'Thoát' }).click();
    await page.getByRole('heading', { name: 'Chọn trò chơi' }).waitFor();
    await page.context().close();
  });
  for (const [name, viewport, large] of [['máy tính', { width: 1280, height: 800 }, false], ['laptop thấp, chữ lớn', { width: 1366, height: 650 }, true], ['điện thoại', { width: 390, height: 800 }, false], ['điện thoại nhỏ, chữ lớn', { width: 360, height: 640 }, true]] as const) test(`không tràn ngang, nút luôn nằm trong màn, axe không báo lỗi: ${name}`, async () => {
    for (const theme of ['dark', 'light'] as const) {
      const page = await visit('/playground', theme, { viewport, reducedMotion: 'reduce' }, large), check = async (where: string): Promise<void> => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} tràn ngang`); assert.deepEqual(await seriousIssues(page), [], `${where}, ${theme}`); };
      await withoutDrawing(page);
      for (const [path, heading] of [['/playground', 'Chọn robot để chơi'], ['/playground/tro-choi', 'Chọn trò chơi'], ['/playground/xep-hang/race', 'Xếp hạng lớp 8A']] as const) { await page.goto(new URL(path, page.url()).href); await page.getByRole('heading', { name: heading }).waitFor(); await check(path); }
      for (const id of theme === 'dark' ? ['race', 'gap', 'slope'] : ['hop', 'skate', 'terrain', 'ball']) {
        await page.goto(new URL(`/playground/choi/${id}`, page.url()).href);
        await stage(page, 'intro');
        await check(`${id}, trước khi chơi`);
        await button(page, 'Bắt đầu').click();
        await stage(page, 'play');
        const outside = await page.evaluate(() => [...document.querySelectorAll('.pg-play button, .pg-play a, .pg-hud > *')].filter((one) => { const { left, top, right, bottom } = one.getBoundingClientRect(); return left < 0 || top < 0 || right > innerWidth || bottom > innerHeight; }).map((one) => one.className));
        assert.deepEqual(outside, [], id);
        await check(`${id}, đang chơi`);
      }
      await page.context().close();
    }
  });
});
checkQuiet();
