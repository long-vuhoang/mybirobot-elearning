/** Tự tay lắp robot trên bản duyệt: vẽ 3D thật, mô phỏng thật. Luật lắp thử riêng ở game/build/src. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Locator, Page } from 'playwright-core';
import { button, seriousIssues, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
const SMALL = { width: 1000, height: 640 }, SHELL = { step: 'shell', placed: 0, have: [] as string[] }, ALL = ['switch', 'buck', 'brain', 'imu', 'can', 'radio'];
/** Học sinh chưa lắp xong, đang lắp dở tới saved. */
async function visit(saved: object = SHELL, theme: 'dark' | 'light' = 'dark', options: BrowserContextOptions = {}, path = '/playground', student: 'hamy.8a' | 'minhan.5a' = 'hamy.8a', large = false): Promise<Page> {
  const page = await open('/tai-khoan', student, theme, { viewport: SMALL, reducedMotion: 'reduce', ...options });
  page.setDefaultTimeout(40_000);
  await page.evaluate(([who, half, big]) => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.seen = { [who]: ['welcome', 'tour'] }; if (big) all.settings[who].textSize = 'large'; localStorage.setItem(key, JSON.stringify(all)); localStorage.setItem(`mybirobot.lap-robot.${who}`, JSON.stringify(half)); }, [student, saved, large] as const);
  await page.goto(new URL(path, page.url()).href);
  return page;
}
const item = (page: Page, nth: number): Locator => page.locator('.lap-tray li .lap-item').nth(nth);
const say = (page: Page, text: string): Promise<void> => page.locator('.lap-say').getByText(text).waitFor();
const tray = (page: Page, name: string): Locator => page.locator('.lap-boards').getByRole('button', { name, exact: true });
const middle = async (one: Locator): Promise<[number, number]> => { const { x, y, width, height } = (await one.boundingBox())!; return [x + width / 2, y + height / 2]; };
async function carry(page: Page, from: Locator, to: Locator): Promise<void> { const [x0, y0] = await middle(from), [x1, y1] = await middle(to); await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, { steps: 4 }); await page.mouse.move(x1, y1, { steps: 4 }); await page.mouse.up(); }
const place = (page: Page, id: string): Locator => page.locator(`[data-place="${id}"]`);
const powerOn = async (page: Page, volts: number, ending: string): Promise<void> => { await button(page, `Pin ${volts} V`).click(); await page.locator('.lap-switch:enabled').click(); await page.locator(`.lap-verdict[data-ending="${ending}"]`).waitFor(); };

describe('lắp robot', { concurrency: 4 }, () => {
  test('chưa lắp xong thì mọi địa chỉ trong Playground đều ra xưởng; Thoát thì về Trang chủ', async () => {
    const page = await visit();
    for (const path of ['/playground/choi/race', '/playground/trang-tri', '/playground/xep-hang/hop']) { await page.goto(new URL(path, page.url()).href); await page.getByRole('heading', { name: 'Tự tay lắp robot' }).waitFor(); assert.equal(await page.locator('.pg-play, .deco').count(), 0, path); }
    await button(page, 'Thoát').click();
    await page.locator('.deck').waitFor();
    await page.context().close();
  });
  test('lắp vỏ: kéo tới gần chỗ thì tự hút vào, sai thứ tự thì nói phải lắp khối nào trước, đủ chân trái thì chân phải tự lắp; tải lại vẫn còn', async () => {
    const page = await visit();
    await item(page, 0).and(page.locator(':enabled')).waitFor();
    await item(page, 2).click();
    await say(page, 'Lắp hông trước sau trước đã');
    // Rê quanh chỗ hông trái, như học sinh dò tìm. Bớt chuyển động nên khối vào chỗ ngay.
    const [x, y] = await middle(item(page, 0)), stage = (await page.locator('.lap-canvas').boundingBox())!, done = page.locator('.lap-item[data-done]');
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let row = 0.24; row < 0.6 && !await done.count(); row += 0.06) for (const column of [0.52, 0.58, 0.64, 0.7]) { await page.mouse.move(stage.x + stage.width * column, stage.y + stage.height * row); if (await done.count()) break; }
    await page.mouse.up();
    assert.equal(await done.count(), 1, 'kéo quanh hông mà không hút vào');
    await say(page, 'Vừa khít! Đã lắp hông trước sau');
    await page.reload();
    await item(page, 1).and(page.locator(':enabled')).waitFor();
    assert.equal(await done.count(), 1);
    // Bàn phím: chọn, rồi bấm lần nữa là lắp.
    for (const nth of [1, 2, 3, 4]) { await item(page, nth).focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.locator('.lap-item[data-done]').nth(nth).waitFor(); }
    await button(page, 'Sang lắp mạch').click();
    await place(page, 'imu').waitFor();
    await page.context().close();
  });
  test('lắp mạch: đặt sai chỗ thì từ chối, đủ hai đầu thì dây hiện ra, tháo ra được; bàn phím làm được hết', async () => {
    const page = await visit({ step: 'boards', placed: 5, have: [] }), wires = page.locator('.lap-wire');
    await tray(page, 'IMU').waitFor();
    assert.equal(await button(page, 'Bỏ mạch vào robot').isDisabled(), true);
    await carry(page, tray(page, 'IMU'), place(page, 'can'));
    await say(page, 'Chỗ này cần một khối khác: cầu nối tới động cơ');
    await carry(page, tray(page, 'IMU'), place(page, 'imu'));
    await say(page, 'Đúng chỗ rồi! Đã lắp IMU');
    assert.equal(await wires.count(), 0, 'mới có một đầu thì chưa có dây');
    await tray(page, 'Radxa 5B+').focus();
    await page.keyboard.press('Enter');
    await place(page, 'brain').focus();
    await page.keyboard.press('Enter');
    await place(page, 'brain').and(page.locator('[data-here]')).waitFor();
    assert.equal(await wires.count(), 1);
    await button(page, 'Tháo Radxa 5B+').click();
    assert.equal(await wires.count(), 0);
    await tray(page, 'Radxa 5B+').waitFor();
    await page.context().close();
  });
  test('bật thử thiếu khối thì ngã và kể đủ khối thiếu; lắp thêm rồi thử lại; đứng vững thì tay cầm lái được', async () => {
    const page = await visit({ step: 'boards', placed: 5, have: ['switch', 'buck', 'brain', 'can'] });
    await button(page, 'Bỏ mạch vào robot').click();
    assert.equal(await page.locator('.lap-switch').isDisabled(), true, 'chưa có pin thì không bật được');
    await powerOn(page, 36, 'fall');
    await page.getByText('Còn thiếu: IMU, USB tay cầm.').waitFor();
    await button(page, 'Quay lại lắp mạch').click();
    await carry(page, tray(page, 'IMU'), place(page, 'imu'));
    await button(page, 'Bỏ mạch vào robot').click();
    await powerOn(page, 36, 'deaf');
    await button(page, 'Quay lại lắp mạch').click();
    await carry(page, tray(page, 'USB tay cầm'), place(page, 'radio'));
    await button(page, 'Bỏ mạch vào robot').click();
    await page.evaluate(() => { const send = Worker.prototype.postMessage, asks: object[] = []; Object.assign(window, { asks }); Worker.prototype.postMessage = function (this: Worker, message: object, ...rest: unknown[]) { asks.push(message); return (send as (...all: unknown[]) => void).call(this, message, ...rest); }; });
    await powerOn(page, 36, 'good');
    const drove = (speed: number): Promise<unknown> => page.waitForFunction((wanted) => { const last = (window as unknown as { asks: { ask: string; speed?: number }[] }).asks.filter(({ ask }) => ask === 'drive').at(-1); return last?.speed !== undefined && Math.abs(last.speed - wanted) < 0.02; }, speed);
    await page.keyboard.down('ArrowUp');
    await drove(0.6);
    await page.keyboard.up('ArrowUp');
    await drove(0);
    await page.locator('.lap-pad').scrollIntoViewIfNeeded();
    const [x, y] = await middle(page.locator('.lap-knob'));
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 90, { steps: 3 });
    await drove(0.6);
    await page.mouse.up();
    await drove(0);
    await button(page, 'Sang trang trí robot').click();
    await page.locator('.deco-hint').waitFor();
    await button(page, 'Thoát').click();
    await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
    await page.getByRole('link', { name: 'Tháo ra lắp lại từ đầu' }).click();
    await item(page, 0).and(page.locator(':enabled')).waitFor();
    await button(page, 'Thoát').click();
    await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
    await page.context().close();
  });
  test('pin 72 V thì nổ, pin 12 V thì yếu, thiếu mạch hạ áp thì cháy máy tính; đổi pin rồi thử lại được', async () => {
    const page = await visit({ step: 'boards', placed: 5, have: ALL });
    await button(page, 'Bỏ mạch vào robot').click();
    await button(page, 'Pin 72 V').click();
    await page.locator('.lap-switch:enabled').click();
    await page.locator('.lap-boom').waitFor();
    await page.getByRole('heading', { name: 'Úi, điện áp cao quá!' }).waitFor();
    assert.equal(await page.locator('.lap-lights').getAttribute('data-light'), 'bad');
    await button(page, 'Chọn pin khác').click();
    await powerOn(page, 12, 'fall');
    await page.getByRole('heading', { name: 'Pin yếu quá' }).waitFor();
    await button(page, 'Chọn pin khác').click();
    await powerOn(page, 36, 'good');
    await page.context().close();
    const other = await visit({ step: 'boards', placed: 5, have: ALL.filter((id) => id !== 'buck') });
    await button(other, 'Bỏ mạch vào robot').click();
    await powerOn(other, 36, 'boom');
    await other.getByRole('heading', { name: 'Úi, cháy máy tính rồi!' }).waitFor();
    await other.context().close();
  });
  test('máy không có WebGL thì báo rõ và vẫn thoát ra được', async () => {
    const page = await visit();
    await page.context().addInitScript(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; });
    await page.reload();
    await page.getByRole('heading', { name: 'Máy này không mở được khung 3D' }).waitFor();
    await button(page, 'Thoát').click();
    await page.locator('.deck').waitFor();
    await page.context().close();
  });
  for (const theme of ['dark', 'light'] as const) test(`bố cục và tiếp cận, nền ${theme}: máy tính, máy tính bảng, điện thoại, cỡ chữ Lớn; lớp 5 không thấy số khó`, async () => {
    for (const [viewport, large] of [[{ width: 1280, height: 800 }, true], [{ width: 820, height: 1100 }, false], [{ width: 360, height: 640 }, false]] as const) {
      const page = await visit(SHELL, theme, { viewport }, '/playground', 'minhan.5a', large);
      await item(page, 0).and(page.locator(':enabled')).waitFor();
      const check = async (where: string): Promise<void> => { assert.deepEqual(await seriousIssues(page), [], `${where} ở ${viewport.width}`); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), `${where} tràn màn ở ${viewport.width}`); };
      await item(page, 0).click();
      await page.getByText('Động cơ nặng').waitFor();
      assert.equal(await page.getByText('Lực xoay lớn nhất').count(), 0);
      await check('lắp vỏ');
      await page.evaluate(() => localStorage.setItem('mybirobot.lap-robot.minhan.5a', JSON.stringify({ step: 'boards', placed: 5, have: ['brain', 'imu', 'switch'] })));
      await page.reload();
      await tray(page, 'USB2CAN').click();
      await check('lắp mạch');
      await button(page, 'Bỏ mạch vào robot').click();
      await button(page, 'Pin 36 V').click();
      await check('bật thử');
      await page.context().close();
    }
  });
});
checkQuiet();
