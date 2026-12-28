/** Mũi tên hướng dẫn học sinh mới trên bản duyệt. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { button, seriousIssues, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
/** Đang ở Trang chủ, đã xem phần chào mà chưa xem hướng dẫn. */
async function fresh(theme: 'dark' | 'light' = 'dark', options: BrowserContextOptions = {}, large = false): Promise<Page> {
  const page = await open('/tai-khoan', 'hamy.8a', theme, options);
  await page.evaluate((big) => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); saved.seen = { 'hamy.8a': ['welcome'] }; if (big) saved.settings['hamy.8a'].textSize = 'large'; localStorage.setItem(key, JSON.stringify(saved)); }, large);
  await page.goto(new URL(page.url()).origin);
  await page.locator('.tour-hole').waitFor();
  return page;
}
const TITLES = ['Bấm vào đây để học', 'Các chương ở dưới này', 'Lộ trình', 'Xếp hạng', 'Robot của em', 'Chuỗi ngày', 'Tài khoản'], TARGETS = ['continue', 'chapters', 'path', 'rank', 'robot', 'streak', 'account'];
const title = (page: Page): Promise<string> => page.locator('.tour-note strong').innerText();
const settled = (page: Page): Promise<unknown> => page.evaluate(() => Promise.all(document.getAnimations().filter((one) => one instanceof CSSTransition).map((one) => one.finished.catch(() => undefined))));

describe('hướng dẫn học sinh mới', { concurrency: 4 }, () => {
  test('mũi tên đi qua đủ bảy chỗ, bấm Đã hiểu tới hết rồi Để sau thì vào học; lần sau không hiện nữa', async () => {
    const page = await fresh();
    for (const [i, name] of TITLES.entries()) { assert.equal(await title(page), name); await page.locator('.tour-row').getByText(`${i + 1}/7`).waitFor(); await button(page, 'Đã hiểu').click(); }
    await page.getByText('Em rành đường rồi!').waitFor();
    await button(page, 'Để sau').click();
    await page.locator('.tour').waitFor({ state: 'detached' });
    await page.getByRole('link', { name: 'Học tiếp' }).first().click();
    await page.waitForURL('**/hoc/**');
    await page.goto(new URL(page.url()).origin);
    await page.getByRole('link', { name: 'Học tiếp' }).first().waitFor();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.tour').count(), 0);
    await page.context().close();
  });
  test('xem hết rồi bấm Trang trí robot: vào thẳng màn robot, lần sau không hiện hướng dẫn nữa', async () => {
    const page = await fresh();
    for (let i = 0; i < 7; i++) await button(page, 'Đã hiểu').click();
    await button(page, 'Trang trí robot').click();
    await page.waitForURL('**/robot');
    await page.getByRole('heading', { name: 'Robot của em' }).waitFor({ state: 'attached' });
    await page.goto(new URL(page.url()).origin);
    await page.getByRole('link', { name: 'Học tiếp' }).first().waitFor();
    await page.waitForTimeout(500);
    assert.equal(await page.locator('.tour').count(), 0);
    await page.context().close();
  });
  for (const [name, leave] of [['nút Bỏ qua', (page: Page) => button(page, 'Bỏ qua').click()], ['phím Esc', (page: Page) => page.keyboard.press('Escape')]] as const) test(`thoát bằng ${name}: web dùng được ngay, tải lại không hiện nữa`, async () => {
    const page = await fresh();
    await button(page, 'Đã hiểu').click();
    await leave(page);
    await page.locator('.tour').waitFor({ state: 'detached' });
    await page.getByRole('link', { name: 'Lộ trình' }).click();
    await page.waitForURL('**/lo-trinh');
    await page.goto(new URL(page.url()).origin);
    await page.getByRole('link', { name: 'Học tiếp' }).first().waitFor();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.tour').count(), 0);
    await page.context().close();
  });
  test('đang hướng dẫn thì phím Tab chỉ đi trong ô chữ, Enter là Đã hiểu, không bấm lọt xuống web', async () => {
    const page = await fresh();
    for (let i = 0; i < 5; i++) { await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest('.tour')), true); }
    await page.reload();
    await page.locator('.tour-hole').waitFor();
    await page.keyboard.press('Enter');
    await page.locator('.tour-row').getByText('2/7').waitFor();
    await page.mouse.click(10, 400);
    assert.equal(await page.locator('.tour').count(), 1);
    await page.context().close();
  });
  test('điện thoại: ô chữ đầu tiên hiện đúng chỗ ngay, không trượt từ ngoài màn vào', async () => {
    const page = await open('/tai-khoan', 'hamy.8a', 'dark', { viewport: { width: 390, height: 844 } });
    // Ghi mọi chỗ ô chữ từng đứng, ngay từ khung hình đầu tiên nó hiện.
    await page.context().addInitScript(() => { const seen: number[] = []; (window as unknown as { seen: number[] }).seen = seen; const look = (): void => { const note = document.querySelector<HTMLElement>('.tour-note'); if (note && note.style.visibility !== 'hidden') seen.push(Math.round(note.getBoundingClientRect().right)); requestAnimationFrame(look); }; look(); });
    await page.evaluate(() => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); saved.seen = { 'hamy.8a': ['welcome'] }; localStorage.setItem(key, JSON.stringify(saved)); });
    await page.goto(new URL(page.url()).origin);
    await page.locator('.tour-hole').waitFor();
    await page.waitForTimeout(700);
    const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
    assert.deepEqual([...new Set(seen)], [344]);
    await page.context().close();
  });
  test('đổi cỡ cửa sổ giữa chừng thì khung sáng vẫn nằm đúng chỗ', async () => {
    const page = await fresh();
    await page.setViewportSize({ width: 700, height: 700 });
    await page.waitForTimeout(150);
    await settled(page);
    const off = await page.evaluate(() => { const target = document.querySelector('[data-tour="continue"]')!.getBoundingClientRect(), hole = document.querySelector('.tour-hole')!.getBoundingClientRect(); return Math.abs(target.left + target.width / 2 - hole.left - hole.width / 2) + Math.abs(target.top + target.height / 2 - hole.top - hole.height / 2); });
    assert.ok(off < 3, `lệch ${off} px`);
    await page.context().close();
  });
  for (const [name, viewport, large] of [['máy tính', { width: 1280, height: 800 }, false], ['laptop thấp', { width: 1366, height: 650 }, false], ['cỡ chữ lớn', { width: 1280, height: 800 }, true], ['điện thoại', { width: 390, height: 844 }, false], ['điện thoại nhỏ, cỡ chữ lớn', { width: 360, height: 640 }, true]] as const) test(`khung sáng trùm đúng chỗ, ô chữ nằm trong màn và không che, không lỗi tiếp cận: ${name}`, async () => {
    for (const theme of ['dark', 'light'] as const) {
      const page = await fresh(theme, { viewport }, large);
      for (let i = 0; i < 7; i++) {
        assert.equal(await title(page), TITLES[i]);
        await settled(page);
        const at = await page.evaluate((key) => {
          const target = [...document.querySelectorAll(`[data-tour="${key}"]`)].find((one) => one.getClientRects().length)!.getBoundingClientRect(), hole = document.querySelector('.tour-hole')!.getBoundingClientRect(), note = document.querySelector('.tour-note')!.getBoundingClientRect(), arrow = document.querySelector('.tour-arrow')!.getBoundingClientRect();
          return { covers: hole.left <= target.left && hole.right >= target.right && hole.top <= target.top && hole.bottom >= target.bottom, inside: note.left >= 0 && note.right <= innerWidth && note.top >= 0 && note.bottom <= innerHeight, hides: !(note.right <= target.left || note.left >= target.right || note.bottom <= target.top || note.top >= target.bottom), near: Math.round(Math.abs(arrow.top - target.bottom)), across: document.documentElement.scrollWidth - innerWidth };
        }, TARGETS[i]!);
        assert.deepEqual({ ...at, near: at.near <= 6 }, { covers: true, inside: true, hides: false, near: true, across: 0 }, `${TITLES[i]}, ${theme}: ${JSON.stringify(at)}`);
        if (i === 0) assert.deepEqual(await seriousIssues(page), []);
        await button(page, 'Đã hiểu').click();
      }
      await page.getByText('Em rành đường rồi!').waitFor();
      assert.deepEqual(await seriousIssues(page), []);
      await page.context().close();
    }
  });
  test('Trang chủ không tải được thì không hiện hướng dẫn đè lên màn báo lỗi', async () => {
    const page = await fresh();
    await page.context().route('**/content/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '' }));
    await page.reload();
    await page.waitForTimeout(2500);
    assert.equal(await page.locator('.tour').count(), 0);
    await page.context().close();
  });
});
checkQuiet();
