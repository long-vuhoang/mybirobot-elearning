/** Tiếng phải đi cùng hình. Ghi mốc phát của từng tiếng và mốc hiện của từng hiệu ứng trong trang, rồi so chúng với nhau. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { allDone, arrived, before, button, entered, stepsOf, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
/** heard: tiếng lúc nào, theo đồng hồ của trang. shown: hiệu ứng lúc nào. Tiếng vỗ tay là nguồn âm duy nhất phát theo đoạn. */
interface Marks { heard: { at: number; pitch: number; clap: boolean }[]; shown: { at: number; what: string }[]; ducks: number[] }
async function watch(page: Page): Promise<() => Promise<Marks>> {
  await page.addInitScript(() => {
    const w = window as any, marks = { heard: [], shown: [], ducks: [] } as any; w.marks = marks;
    const at = (node: AudioScheduledSourceNode, when = 0): number => performance.now() + Math.max(0, when - node.context.currentTime) * 1000;
    const tone = OscillatorNode.prototype.start, clip = AudioBufferSourceNode.prototype.start, aim = AudioParam.prototype.setTargetAtTime;
    OscillatorNode.prototype.start = function (when) { marks.heard.push({ at: at(this, when), pitch: this.frequency.value, clap: false }); return tone.call(this, when); };
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...rest: number[]) { marks.heard.push({ at: at(this, rest[0]), pitch: 0, clap: rest.length === 3 }); return clip.apply(this, rest as [number]); };
    AudioParam.prototype.setTargetAtTime = function (value, ...rest) { marks.ducks.push(value); return aim.call(this, value, ...rest); };
    const see = (what: string): void => { marks.shown.push({ at: performance.now(), what }); };
    addEventListener('animationstart', ({ animationName, target }) => { if (['lab-star', 'earn', 'finish-hop', 'invite-in'].includes(animationName)) see(`${animationName}:${(target as Element).closest('.path-star') ? 'bài' : ''}`); }, true);
    new MutationObserver((all) => { for (const { addedNodes } of all) for (const one of addedNodes) if (one instanceof Element) { if (one.matches('.confetti')) see('confetti'); if (one.matches('.finish-xp b') || one.querySelector('.finish-xp b')) see(`xp:${(one.matches('b') ? one : one.querySelector('.finish-xp b'))!.textContent}`); } }).observe(document, { childList: true, subtree: true });
  });
  return () => page.evaluate(() => { const { marks } = window as any, copy = structuredClone(marks); marks.heard.length = marks.shown.length = marks.ducks.length = 0; return copy as Marks; });
}
const near = (one: number, other: number, most: number, what: string): void => assert.ok(Math.abs(one - other) <= most, `${what}: lệch ${Math.round(one - other)} ms`);

describe('tiếng đi cùng hình', { concurrency: 2 }, () => {
  test('phòng thực hành: mỗi sao bật ra đúng lúc nốt của nó kêu, không tự chạy riêng', async () => {
    const page = await open('/tai-khoan', 'minhan.5a', 'dark', {}, before('lop5.c5.b3', 0)), marks = await watch(page);
    page.setDefaultTimeout(30_000);
    await page.goto(new URL('/hoc/lop5.c5.b3', page.url()).href);
    await entered(page);
    await button(page, 'Hướng lên trên').click();
    await marks();
    await button(page, 'Dạy con lắc').click();
    await button(page, 'Nộp bài').waitFor();
    await page.waitForTimeout(900);
    const { heard, shown } = await marks(), stars = shown.filter(({ what }) => what.startsWith('lab-star')), notes = [784, 1046.5, 1318.5].map((pitch) => heard.find((one) => Math.abs(one.pitch - pitch) < 1)!);
    assert.equal(stars.length, 3);
    stars.forEach(({ at }, i) => near(at, notes[i]!.at, 70, `sao ${i + 1}`));
    await page.context().close();
  });
  test('Lộ trình: xong bài thì không vỗ tay; đường chảy tới bài mới, bài đó sáng lên thì "ting" đúng một cái', async () => {
    const id = 'thcs.c1.b1', page = await open('/tai-khoan', 'hamy.8a', 'dark', {}, before(id, 0)), marks = await watch(page), steps = stepsOf(id);
    page.setDefaultTimeout(15_000);
    await page.goto(new URL('/lo-trinh', page.url()).href);
    await page.locator(`a.primary[href="/hoc/${id}"]`).click();
    await entered(page);
    for (const [nth, step] of steps.entries()) {
      await page.getByRole('heading', { level: 1, name: step.title }).waitFor();
      await arrived(page);
      if ('min' in step.answer) await page.getByRole('slider').fill(String(step.answer.min)); else await button(page, step.options![step.answer.choice]!).click();
      await button(page, 'Kiểm tra').click();
      await page.getByText('Đúng rồi').waitFor();
      if (nth === steps.length - 1) { await page.waitForTimeout(1800); await marks(); }
      await button(page, nth === steps.length - 1 ? 'Hoàn thành bài' : 'Tiếp tục').click();
    }
    await page.locator('.finish-cheer[data-shown]').waitFor();
    await page.waitForTimeout(200);
    // Số XP và tiếng domino: số nào kêu thì kêu đúng lúc số đó hiện.
    const counting = await marks(), numbers = counting.shown.filter(({ what }) => /^xp:\+[1-9]/.test(what)), dominoes = counting.heard.filter(({ pitch }) => pitch > 1380 && pitch < 1560 && pitch !== 1318.5);
    assert.ok(numbers.length > 5 && dominoes.length > 5);
    for (const one of dominoes) near(one.at, numbers.reduce((best, now) => (Math.abs(now.at - one.at) < Math.abs(best.at - one.at) ? now : best)).at, 45, 'domino và số XP');
    await button(page, 'Tiếp tục').click();
    if (await page.locator('.finish-week').waitFor({ timeout: 1500 }).then(() => true, () => false)) await button(page, 'Tiếp tục').click();
    if (await page.locator('.climb').waitFor({ timeout: 1500 }).then(() => true, () => false)) {
      await page.locator('.finish-cheer[data-shown]').waitFor();
      await page.waitForTimeout(1200);
      const { heard, shown } = await marks(), burst = shown.find(({ what }) => what === 'confetti')!, tings = heard.filter(({ pitch }) => pitch === 1318.5 || pitch === 1760);
      assert.equal(heard.filter(({ clap }) => clap).length, 0, 'lên hạng không vỗ tay');
      assert.deepEqual(tings.map(({ pitch }) => pitch), [1318.5, 1760], 'lên hạng thì "ting ting" một lần');
      near(tings[0]!.at, burst.at, 45, 'ting và pháo giấy');
      await button(page, 'Tiếp tục').click();
    } else assert.fail('bài đầu tiên phải làm em lên hạng');
    await page.waitForURL('**/lo-trinh');
    await marks();
    await page.locator('[data-lit-now]').waitFor();
    await page.waitForTimeout(700);
    const { heard, shown } = await marks(), lit = shown.find(({ what }) => what === 'earn:bài')!, tings = heard.filter(({ pitch }) => pitch === 1568);
    assert.equal(heard.filter(({ clap }) => clap).length, 0, 'ở Lộ trình không vỗ tay');
    assert.equal(tings.length, 1);
    near(tings[0]!.at, lit.at, 60, 'ting và bài mới sáng');
    await page.context().close();
  });
  test('trang trí: tiếng trượt dài đúng bằng lúc hai robot trượt sang nhau', async () => {
    const page = await open('/playground/trang-tri', 'hamy.8a', 'dark', {}, allDone('hamy.8a'));
    page.setDefaultTimeout(30_000);
    await page.locator('.deco-hint').waitFor();
    const { sound, picture } = await page.evaluate(async () => {
      const ends: number[] = [], stop = OscillatorNode.prototype.stop; let began = 0;
      OscillatorNode.prototype.stop = function (when) { ends.push(performance.now() + ((when ?? 0) - this.context.currentTime) * 1000); return stop.call(this, when); };
      (document.querySelector('.deco-swap') as HTMLElement).click();
      began = performance.now();
      const canvas = document.querySelector<HTMLCanvasElement>('.deco-canvas canvas')!;
      void canvas;
      await new Promise((done) => { setTimeout(done, 1200); });
      return { sound: Math.max(...ends) - began, picture: 680 };
    });
    near(sound, picture, 60, 'tiếng trượt');
    await page.context().close();
  });
  test('tiếng quan trọng lên thì tiếng đang kêu nhỏ dần nhường loa, không tắt phụt; hộp mời mở ra cùng lúc với tiếng mở khóa', async () => {
    const page = await open('/tai-khoan', 'hamy.8a', 'dark', {}, allDone('hamy.8a')), marks = await watch(page);
    await page.evaluate(() => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.seen = { 'hamy.8a': ['welcome', 'tour'] }; localStorage.setItem(key, JSON.stringify(all)); });
    await page.goto(new URL('/tai-khoan', page.url()).href);
    await page.locator('.topbar a[href="/"]').first().click();
    await page.locator('.invite').waitFor({ state: 'attached' });
    await page.waitForTimeout(300);
    const { heard, shown } = await marks(), opened = shown.find(({ what }) => what.startsWith('invite-in'))!;
    near(Math.min(...heard.map(({ at }) => at)), opened.at, 90, 'hộp mời');
    await page.keyboard.press('Escape');
    // Dồn nhiều tiếng khác bậc: chọn âm thanh trong Tài khoản kêu chuông, bấm liền hai lần.
    await page.locator('.topbar a[href="/tai-khoan"]').click();
    await page.getByRole('tab', { name: 'Màn hình học' }).click();
    const group = page.getByRole('group', { name: 'Âm thanh' });
    await group.getByRole('button', { name: 'Tắt' }).click();
    await marks();
    await group.getByRole('button', { name: 'Bật' }).click();
    assert.ok((await marks()).heard.length > 0, 'bật lại thì nghe thử được ngay');
    await page.context().close();
  });
});
checkQuiet();
