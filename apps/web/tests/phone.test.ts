/** Điện thoại, chạm bằng ngón tay thật của trình duyệt: không gì che lựa chọn, vuốt đâu cũng cuộn được trang, tràn màn hình rồi ra được. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { allDone, before, button, entered, withStage } from './helpers.ts';
import { robotLab } from './robot-lab.ts';

const { stage, open, checkQuiet } = withStage(), { openLab, ready } = robotLab(stage, open);
/** iPhone 15 dựng đứng, đã trừ các thanh của Safari. */
const PHONE = { viewport: { width: 393, height: 660 }, hasTouch: true, isMobile: true } satisfies BrowserContextOptions, SIDEWAYS = { ...PHONE, viewport: { width: 780, height: 340 } };
const WHO = { lop5: 'minhan.5a', thcs: 'hamy.8a', thpt: 'quanghuy.11b' } as const;
const lesson = async (id: string, step: number, options: BrowserContextOptions): Promise<Page> => { const page = await open('/tai-khoan', WHO[id.split('.')[0] as 'lop5'], 'dark', { ...options, reducedMotion: 'reduce' }, before(id, step)); page.setDefaultTimeout(30_000); await page.goto(`${stage().origin}/hoc/${id}`); return page; };
/** Chạm từng điểm như ngón tay. Lệnh cuộn có sẵn của Chrome không đi qua luật touch-action. */
const swipe = async (page: Page, x: number, y: number, dx: number, dy: number): Promise<void> => {
  const cdp = await page.context().newCDPSession(page), touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: { x: number; y: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [{ x, y }]);
  for (let i = 1; i <= 20; i++) { await touch('touchMove', [{ x: x + (dx * i) / 20, y: y + (dy * i) / 20 }]); await page.waitForTimeout(16); }
  await touch('touchEnd', []);
  await page.waitForTimeout(150);
  await cdp.detach();
};
const middle = async (page: Page, selector: string): Promise<[number, number]> => { const one = page.locator(selector).first(); await one.scrollIntoViewIfNeeded(); const { x, y, width, height } = (await one.boundingBox())!; return [x + width / 2, y + height / 2]; };

/** Robot đã trang trí, để rời màn chơi là về chọn trò, nơi không có nút tràn màn hình. */
const dressed = (page: Page): Promise<unknown> => page.addInitScript(() => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.robots = { 'hamy.8a': { biped: { colors: { base: '#2F5BD0' }, wear: {}, stickers: [], strokes: [] }, arms: null } }; localStorage.setItem(key, JSON.stringify(all)); });

describe('điện thoại', { concurrency: 4 }, () => {
  // Mỗi loại hình một câu, chọn câu chật nhất.
  const TIGHT: [id: string, step: number][] = [['lop5.c1.b1', 0], ['lop5.c4.b1', 2], ['lop5.c2.b3', 1], ['lop5.c3.b2', 1], ['thcs.c2.b3', 4], ['thcs.c2.b2', 3], ['thcs.c2.b2', 0], ['thpt.c1.b1', 1], ['thpt.c1.b2', 3], ['lop5.c5.b1', 1]];
  test('bài lý thuyết cầm dọc: câu hỏi, hình, mọi lựa chọn và hai nút cùng nằm trong một màn, không thứ nào đè lên thứ nào', async () => {
    await Promise.all(TIGHT.map(async ([id, step]) => {
      const page = await lesson(id, step, PHONE);
      await entered(page);
      await page.locator('.player-step').waitFor();
      await page.waitForTimeout(300);
      const found = await page.evaluate(() => {
        const box = (one: Element): { top: number; bottom: number } => one.getBoundingClientRect(), rows = [...document.querySelector('.player-step')!.children].map(box), foot = box(document.querySelector('.player-foot')!), choices = [...document.querySelectorAll('.choice')].map(box), scroller = document.querySelector('.player-scroll')!;
        return { over: scroller.scrollHeight - scroller.clientHeight, crossed: rows.some((one, i) => i > 0 && one.top < rows[i - 1]!.bottom - 1), under: choices.filter(({ bottom }) => bottom > foot.top).length, foot: foot.bottom <= innerHeight, wide: document.documentElement.scrollWidth <= innerWidth };
      });
      assert.deepEqual(found, { over: found.over, crossed: false, under: 0, foot: true, wide: true }, `${id} câu ${step}`);
      assert.ok(found.over <= 0, `${id} câu ${step}: dư ${found.over} px`);
      await page.context().close();
    }));
  });

  test('phòng ghép khối: vuốt dọc trên khung khối và khung 3D thì trang cuộn, khung robot dính trên cùng; kéo ngang khối từ cột ra thì được khối', async () => {
    const page = await lesson('lop5.c1.b3', 0, PHONE), at = (): Promise<number> => page.evaluate(() => scrollY);
    await page.locator('.blocklyFlyout .blocklyDraggable').first().waitFor();
    await page.waitForTimeout(500);
    const area = (await page.locator('.bot-blocks').boundingBox())!;
    for (const [name, x] of [['nền trống', area.x + area.width * 0.7], ['cột khối', area.x + 40]] as const) {
      await page.evaluate(() => scrollTo(0, 0));
      await swipe(page, x, area.y + area.height * 0.5, 0, -200);
      assert.ok(await at() > 120, `${name}: mới cuộn ${await at()} px`);
    }
    const view = (await page.locator('.bot-view').boundingBox())!;
    assert.ok(view.y >= 0 && view.y < 20, 'cuộn xuống thì khung robot vẫn dính trên cùng');
    const from = await at();
    await swipe(page, view.x + 60, view.y + 60, 0, 150);
    assert.ok(await at() < from - 80, 'vuốt trên khung 3D phải cuộn được trang');
    await page.evaluate(() => scrollTo(0, 0));
    const [bx, by] = await middle(page, '.blocklyFlyout .blocklyDraggable'), top = await at();
    await swipe(page, bx - 20, by, 200, 60);
    await page.locator('.blocklyBlockCanvas .blocklyDraggable').first().waitFor();
    assert.equal(await at(), top, 'đang kéo khối thì trang đứng yên');
    await page.context().close();
  });

  test('khối xoay góc nhìn: kéo khối thì camera xoay và trang đứng yên, kéo trên robot thì không xoay; cuốn khung robot lên rồi kéo xuống', async () => {
    const page = await lesson('lop5.c1.b3', 0, PHONE), cube = page.locator('.bot-cube'), view = page.locator('.bot-view');
    await cube.waitFor();
    // Khối vuông vẽ lại mỗi khi camera đổi hướng, nên hình của nó cho biết camera có xoay không.
    const drawn = (): Promise<string> => page.evaluate(() => document.querySelector<HTMLCanvasElement>('.bot-cube canvas')!.toDataURL()), settled = async (): Promise<string> => { let last = await drawn(); for (;;) { await page.waitForTimeout(300); const now = await drawn(); if (now === last) return now; last = now; } };
    const first = await settled(), box = (await view.boundingBox())!, [x, y] = await middle(page, '.bot-cube');
    await swipe(page, box.x + 50, box.y + 80, 90, 0);
    assert.equal(await settled(), first, 'chạm vào robot thì góc nhìn đứng yên');
    await swipe(page, x, y, -40, 24);
    const turned = await settled();
    assert.notEqual(turned, first);
    assert.equal(await page.evaluate(() => scrollY), 0, 'kéo khối thì trang không cuộn');
    await cube.focus();
    await page.keyboard.press('ArrowRight');
    assert.notEqual(await settled(), turned, 'bàn phím cũng xoay được');
    await cube.dispatchEvent('dblclick');
    assert.equal(await settled(), first, 'bấm đúp thì về góc đầu');
    const high = async (): Promise<number> => (await view.boundingBox())!.height, tall = await high();
    await button(page, 'Cuốn khung robot lên').tap();
    assert.ok(await high() < 110, 'cuốn lên thì chỉ còn hàng nút');
    assert.ok(await button(page, 'Làm lại').isVisible());
    // Vuốt xuống trên tay nắm cũng mở ra, như kéo rèm.
    const [hx, hy] = await middle(page, '.bot-fold');
    await swipe(page, hx, hy, 0, 60);
    assert.equal(await high(), tall);
    await page.context().close();
  });

  test('chương trình chạy đúng thì trang tự cuộn tới nút nộp bài', async () => {
    const id = 'lop5.c1.b3', number = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } }), workspace = { blocks: { languageVersion: 0, blocks: [{ type: 'robot_start', x: 20, y: 20, next: { block: { type: 'robot_move', inputs: { DISTANCE: number(30) } } } }] } };
    const page = await openLab(id, false, { ...PHONE, reducedMotion: 'reduce' });
    await page.evaluate(([key, draft]) => sessionStorage.setItem(key!, draft!), [`mybirobot.nhap.minhan.5a.${id}`, JSON.stringify({ kind: 'lab3d', mode: 'blocks', workspace })]);
    await page.reload();
    await ready(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 200), 'điện thoại thì phòng phải dài hơn một màn');
    await button(page, 'Chạy').tap();
    const submit = page.locator('.bot-foot .button');
    await submit.waitFor();
    await page.waitForFunction(() => { const one = document.querySelector('.bot-foot .button')!.getBoundingClientRect(); return one.top >= 0 && one.bottom <= innerHeight; });
    await page.context().close();
  });

  test('nằm ngang thì có nút tràn màn hình, bấm lần nữa thì ra; rời màn chơi cũng tự ra; cầm dọc thì không có nút', async () => {
    const page = await open('/tai-khoan', 'hamy.8a', 'dark', { ...SIDEWAYS, reducedMotion: 'reduce' }, allDone('hamy.8a')), full = (on: boolean): Promise<unknown> => page.waitForFunction((want) => !!document.fullscreenElement === want, on);
    page.setDefaultTimeout(30_000);
    await dressed(page);
    // Chỉ thử nút và khung, không cần tô hình.
    await page.addInitScript(() => { for (const name of ['drawElements', 'drawArrays'] as const) WebGL2RenderingContext.prototype[name] = () => undefined; });
    await page.goto(`${stage().origin}/playground/choi/race`);
    await button(page, 'Mở tràn màn hình').tap();
    await full(true);
    await button(page, 'Thoát tràn màn hình').tap();
    await full(false);
    await button(page, 'Mở tràn màn hình').tap();
    await full(true);
    await page.getByRole('link', { name: 'Thoát', exact: true }).tap();
    await page.getByRole('heading', { name: 'Chọn trò chơi' }).waitFor();
    await full(false);
    await page.goto(`${stage().origin}/playground/choi/race`);
    await button(page, 'Mở tràn màn hình').waitFor();
    await page.setViewportSize(PHONE.viewport);
    await button(page, 'Mở tràn màn hình').waitFor({ state: 'detached' });
    await page.context().close();
  });

  test('iPhone không có lệnh tràn màn: hiện lớp vuốt, vuốt lên là xong và màn chơi đứng yên; rời đi thì trang trở lại như cũ', async () => {
    const page = await open('/tai-khoan', 'hamy.8a', 'dark', { ...SIDEWAYS, reducedMotion: 'reduce' }, allDone('hamy.8a')), tall = (): Promise<boolean> => page.evaluate(() => document.documentElement.dataset.tall !== undefined);
    page.setDefaultTimeout(30_000);
    await dressed(page);
    // Chỉ thử nút và khung, không cần tô hình.
    await page.addInitScript(() => { for (const name of ['drawElements', 'drawArrays'] as const) WebGL2RenderingContext.prototype[name] = () => undefined; });
    await page.addInitScript(() => { for (const name of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen']) delete (Element.prototype as unknown as Record<string, unknown>)[name]; });
    await page.goto(`${stage().origin}/playground/choi/race`);
    await button(page, 'Mở tràn màn hình').tap();
    const layer = page.getByRole('dialog', { name: 'Mở tràn màn hình' });
    await layer.getByText('Vuốt lên').waitFor();
    await swipe(page, 390, 300, 0, -230);
    await layer.waitFor({ state: 'detached' });
    assert.deepEqual(await page.evaluate(() => { const { top, bottom } = document.querySelector('.pg-play')!.getBoundingClientRect(); return [top, bottom, innerHeight]; }), [0, 340, 340]);
    assert.equal(await tall(), true);
    await page.getByRole('link', { name: 'Thoát', exact: true }).tap();
    await page.getByRole('heading', { name: 'Chọn trò chơi' }).waitFor();
    assert.equal(await tall(), false);
    await page.context().close();
  });

  /** Xưởng lắp ráp trên điện thoại, đang lắp dở tới saved. */
  const workshop = async (saved: object, options: BrowserContextOptions): Promise<Page> => {
    const page = await open('/tai-khoan', 'hamy.8a', 'dark', { ...options, reducedMotion: 'reduce' }, allDone('hamy.8a'));
    page.setDefaultTimeout(40_000);
    await page.evaluate((half) => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.seen = { 'hamy.8a': ['welcome', 'tour', 'playground'] }; localStorage.setItem(key, JSON.stringify(all)); localStorage.setItem('mybirobot.lap-robot.hamy.8a', JSON.stringify(half)); }, saved);
    await page.goto(`${stage().origin}/playground`);
    return page;
  };
  const crossed = (page: Page, all: string[]): Promise<string[]> => page.evaluate((names) => { const boxes = names.flatMap((name) => [...document.querySelectorAll(name)].filter((one) => one.getClientRects().length).map((one) => ({ name, box: one.getBoundingClientRect() }))); return [...boxes.filter(({ box }) => box.left < -1 || box.right > innerWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1).map(({ name }) => `${name} ra ngoài màn`), ...boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a.box.left < b.box.right - 1 && b.box.left < a.box.right - 1 && a.box.top < b.box.bottom - 1 && b.box.top < a.box.bottom - 1).map((b) => `${a.name} và ${b.name}`))]; }, all);
  const at = (joint: string) => ({ slot: `left_${joint}`, at: [0, 0, 0] }), WHOLE = { rs02a: at('hip_pitch'), rs02b: at('hip_roll'), rs05a: at('hip_yaw'), rs00a: at('knee'), rs00b: at('ankle'), ...Object.fromEntries(['hip_pitch', 'hip_roll', 'hip_yaw', 'knee', 'ankle'].map((link) => [link, at(link)])) };

  for (const [name, options] of [['dựng đứng', PHONE], ['nằm ngang', SIDEWAYS], ['nhỏ nằm ngang', { ...PHONE, viewport: { width: 667, height: 320 } }], ['nhỏ dựng đứng', { ...PHONE, viewport: { width: 360, height: 600 } }]] as const) test(`xưởng lắp ráp, máy ${name}: một khung 3D ra hết màn, khay, bản vẽ, pin, tay cầm nổi lên trên mà không đè nhau`, async () => {
    const page = await workshop({ step: 'shell', spots: WHOLE, have: ['switch', 'buck', 'brain', 'imu', 'can', 'radio'] }, options), { width, height } = options.viewport;
    await button(page, 'Kiểm tra').waitFor();
    const canvas = (await page.locator('.lap-canvas canvas').boundingBox())!, head = (await page.locator('.lap > header').boundingBox())!;
    assert.deepEqual([canvas.x, canvas.width, Math.round(canvas.y + canvas.height)], [0, width, height]);
    assert.ok(canvas.y <= head.y + head.height + 1);
    assert.deepEqual(await crossed(page, ['.lap > header', '.lap-tray', 'button.lap-print', '.lap-about', '.lap-check']), []);
    // Xoay máy sang cỡ khác rồi xoay lại thì robot phải to đúng như lúc mới vào.
    if (name === 'nằm ngang') {
      const shot = async (): Promise<string> => { await page.waitForTimeout(500); return (await page.locator('.lap-canvas canvas').screenshot({ style: '.lap-tray, .lap-card, .lap-say, .lap-check, .guide { visibility: hidden !important; }' })).toString('base64'); }, fresh = await shot();
      await page.setViewportSize(PHONE.viewport);
      await page.waitForTimeout(400);
      await page.setViewportSize(options.viewport);
      assert.equal(await shot(), fresh);
    }
    await button(page, 'Cách lắp').tap();
    await page.getByRole('dialog').getByRole('button', { name: 'Đóng' }).tap();
    await button(page, 'Kiểm tra').tap();
    await button(page, 'Sang lắp mạch').tap();
    await button(page, 'Bỏ mạch vào robot').tap();
    await button(page, 'Pin 36 V').waitFor();
    const floating = ['.lap > header', '.lap-back', '.lap-lights', '.lap-packs', '.lap-switch', '[data-hand]', '.gp-buttons'];
    assert.deepEqual(await crossed(page, floating), []);
    await button(page, 'Pin 36 V').tap();
    await page.locator('.lap-switch:enabled').tap();
    await button(page, 'Lái thử').tap();
    assert.deepEqual(await crossed(page, [...floating, '.lap-verdict']), []);
    await button(page, 'Sang trang trí robot').waitFor();
    await page.context().close();
  });

  test('xưởng lắp ráp: hai ngón dời được góc nhìn; mảnh đang cầm nằm trên đầu ngón tay; đang cầm mảnh mà ngón kia vẫn xoay được; thả lại vào khay thì về khay', async () => {
    const page = await workshop({ step: 'shell', spots: {}, have: [] }, PHONE), cdp = await page.context().newCDPSession(page), touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: { x: number; y: number; id: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await page.locator('.lap-tray').waitFor();
    const shot = async (): Promise<string> => { await page.waitForTimeout(500); return (await page.locator('.lap-canvas canvas').screenshot({ style: '.lap-tray, .lap-card, .lap-say, .guide { visibility: hidden !important; }' })).toString('base64'); };
    const spots = (): Promise<Record<string, unknown>> => page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.lap-robot.hamy.8a')!).spots);
    await page.touchscreen.tap(200, 520);
    const still = await shot(), slide = async (dx: number, dy: number, from = 0): Promise<void> => { for (let i = from + 1; i <= from + 8; i++) await touch('touchMove', [{ x: 150 + (dx * i) / 8, y: 420 + (dy * i) / 8, id: 1 }, { x: 250 + (dx * i) / 8, y: 420 + (dy * i) / 8, id: 2 }]); };
    await touch('touchStart', [{ x: 150, y: 420, id: 1 }, { x: 250, y: 420, id: 2 }]);
    await slide(60, 40);
    await touch('touchEnd', []);
    const moved = await shot();
    assert.notEqual(moved, still, 'hai ngón cùng trượt thì góc nhìn phải dời');
    // Kéo cẳng chân ra giữa khung, giữ yên.
    const [x, y] = await middle(page, '.lap-tray [data-link="knee"]');
    await touch('touchStart', [{ x, y, id: 1 }]);
    for (let i = 1; i <= 10; i++) await touch('touchMove', [{ x: x + ((300 - x) * i) / 10, y: y + ((520 - y) * i) / 10, id: 1 }]);
    const held = await shot();
    assert.notEqual(held, moved);
    await touch('touchStart', [{ x: 300, y: 520, id: 1 }, { x: 80, y: 420, id: 2 }]);
    for (let i = 1; i <= 8; i++) await touch('touchMove', [{ x: 300, y: 520, id: 1 }, { x: 80 + i * 10, y: 420, id: 2 }]);
    assert.notEqual(await shot(), held, 'ngón thứ hai xoay được góc nhìn trong lúc ngón thứ nhất cầm mảnh');
    await touch('touchEnd', []);
    assert.deepEqual(Object.keys(await spots()), ['knee']);
    // Nhặt lại từ khay rồi thả ngay trong khay.
    await swipe(page, x, y, 0, 200);
    await swipe(page, x, y, -60, 0);
    assert.deepEqual(await spots(), {});
    await page.context().close();
  });
});
test('không có lỗi trong console và không gọi ra ngoài', checkQuiet);
