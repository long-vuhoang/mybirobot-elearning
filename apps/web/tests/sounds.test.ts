/** Âm thanh ở phần lắp robot, trang trí và Playground: có tiếng đúng lúc, và tắt trong Tài khoản thì im hẳn. Âm thanh trong bài học thử ở lesson.test. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { allDone, arrived, before, button, onward, stepsOf, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
/** Đếm mọi nguồn âm được bật từ đây trở đi. */
async function listen(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => { const w = window as any; w.heard = 0; for (const Kind of [OscillatorNode, AudioBufferSourceNode]) { const start = Kind.prototype.start; (Kind.prototype as any).start = function (...rest: []) { w.heard++; return start.apply(this, rest); }; } });
  return () => page.evaluate(() => { const w = window as any, count = w.heard as number; w.heard = 0; return count; });
}
async function visit(path: string, sound: 'on' | 'off', seen: string[] = ['welcome', 'tour', 'playground', 'build']): Promise<{ page: Page; heard: () => Promise<number> }> {
  const page = await open('/tai-khoan', 'hamy.8a', 'dark', {}, allDone('hamy.8a')), heard = await listen(page);
  page.setDefaultTimeout(40_000);
  await page.evaluate(([on, list]) => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.settings['hamy.8a'].sound = on; all.seen = { 'hamy.8a': list }; localStorage.setItem(key, JSON.stringify(all)); }, [sound, seen] as const);
  await page.goto(new URL(path, page.url()).href);
  await page.locator('.walk').waitFor({ state: 'detached' });
  return { page, heard };
}

describe('có tiếng khi bật, im khi tắt', { concurrency: 2 }, () => {
  for (const sound of ['on', 'off'] as const) {
    const check = (count: number, what: string): void => { if (sound === 'on') assert.ok(count > 0, `${what}: phải có tiếng`); else assert.equal(count, 0, `${what}: đã tắt mà vẫn kêu`); };
    test(`trang trí, âm thanh ${sound}: chọn màu, bàn xoay, lưu xong`, async () => {
      const { page, heard } = await visit('/playground/trang-tri', sound);
      await page.locator('.deco-hint').waitFor();
      await heard();
      await button(page, 'Vàng').click();
      check(await heard(), 'chọn màu');
      await button(page, 'Sang robot tay').click();
      check(await heard(), 'bàn xoay');
      await button(page, 'Lửa').click();
      await heard();
      await button(page, 'Lưu và cho robot vẫy').click();
      await button(page, 'Đã lưu!').waitFor();
      check(await heard(), 'lưu xong');
      await page.context().close();
    });
    test(`lắp robot, âm thanh ${sound}: động cơ và khối vỏ vào khớp, hai tiếng khác nhau`, async () => {
      const { page, heard } = await visit('/playground', sound, ['welcome', 'tour', 'playground']);
      const put = async (item: string): Promise<number> => { await page.locator(item).focus(); await heard(); await page.keyboard.press('Enter'); await page.waitForTimeout(120); return heard(); };
      const motor = await put('.lap-motors [data-kind="rs02"]'), shell = await put('[data-link="hip_pitch"]');
      check(motor, 'động cơ'); check(shell, 'khối vỏ');
      if (sound === 'on') assert.notEqual(motor, shell);
      await page.context().close();
    });
    test(`Playground, âm thanh ${sound}: đếm ngược rồi xuất phát`, async () => {
      const { page, heard } = await visit('/playground/choi/race', sound);
      await button(page, 'Bắt đầu').waitFor();
      await heard();
      await button(page, 'Bắt đầu').click();
      await page.locator('.pg-play[data-stage="play"]').waitFor();
      const count = await heard();
      check(count, 'đếm ngược');
      if (sound === 'on') assert.equal(count, 5, 'ba tiếng đếm, rồi tiếng xuất phát có hai nốt');
      await page.context().close();
    });
  }
  test('học trọn một bài: đúng liền thì chuông đổi dần, xong bài có nhạc, về Lộ trình không vỗ tay; tải lại không kêu nữa', async () => {
    const id = 'thcs.c1.b1', page = await open('/tai-khoan', 'hamy.8a', 'dark', { reducedMotion: 'reduce' }, before(id, 0)), heard = await listen(page), chimes: number[] = [];
    await page.addInitScript(() => { const w = window as any, start = AudioBufferSourceNode.prototype.start; w.claps = []; AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...rest: number[]) { if (rest.length === 3) w.claps.push(rest[2]); return start.apply(this, rest as [number]); }; });
    await page.goto(new URL('/lo-trinh', page.url()).href);
    await page.locator(`a.primary[href="/hoc/${id}"]`).click();
    const steps = stepsOf(id);
    for (const [nth, step] of steps.entries()) {
      await page.getByRole('heading', { level: 1, name: step.title }).waitFor();
      await arrived(page);
      if ('min' in step.answer) await page.getByRole('slider').fill(String(step.answer.min)); else await button(page, step.options![step.answer.choice]!).click();
      await heard();
      // Đếm ngay trong cú bấm, trước khi tiếng domino của XP bắt đầu.
      chimes.push(await button(page, 'Kiểm tra').evaluate((one: HTMLElement) => { const w = window as any; w.heard = 0; one.click(); return w.heard as number; }));
      await button(page, nth === steps.length - 1 ? 'Hoàn thành bài' : 'Tiếp tục').click();
    }
    // Mỗi nốt chuông gồm ba nguồn âm: hai nốt, hai nốt, ba nốt, rồi bốn nốt.
    assert.deepEqual(chimes, [6, 6, 9, 12, 12]);
    await page.waitForURL('**/xong');
    await page.locator('.finish-cheer[data-shown]').waitFor();
    assert.ok(await heard() > 0, 'xong bài phải có nhạc');
    await onward(page);
    const claps = await page.evaluate(() => (window as any).claps as number[]);
    assert.ok(claps.length <= 1 && claps.every((seconds) => seconds === 1), 'nhiều nhất một lần vỗ tay, lúc lên hạng');
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => (window as any).claps.length), claps.length, 'ở Lộ trình không vỗ tay thêm');
    await page.reload();
    await page.locator('.path-star').first().waitFor();
    await page.waitForTimeout(500);
    assert.equal(await heard(), 0);
    await page.context().close();
  });
  test('tắt tiếng ở Playground rồi bật lại trong Tài khoản thì tiếng trở lại ngay, không phải tải lại trang', async () => {
    const { page, heard } = await visit('/playground/trang-tri', 'off');
    await button(page, 'Thoát').click();
    await page.locator('.topbar a[href="/tai-khoan"]').click();
    await page.getByRole('tab', { name: 'Màn hình học' }).click();
    await page.getByRole('group', { name: 'Âm thanh' }).getByRole('button', { name: 'Bật' }).click();
    await page.locator('.topbar a[href="/playground"]').click();
    await page.locator('.walk').waitFor({ state: 'detached' });
    await page.getByRole('link', { name: 'Trang trí' }).click();
    await page.locator('.deco-hint').waitFor();
    await heard();
    await button(page, 'Vàng').click();
    assert.ok(await heard() > 0);
    await page.context().close();
  });
});
checkQuiet();
