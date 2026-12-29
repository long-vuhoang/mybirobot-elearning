/** Phần chào học sinh mới trên bản duyệt. Vào bằng mật khẩu "lan-dau" như học sinh thật ở lần đầu. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { button, seriousIssues, type Student, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
const greeting = (page: Page) => page.getByRole('heading', { level: 1 });
/** Học sinh mới tinh: đăng nhập lần đầu rồi đặt mật khẩu. */
async function newcomer(student: Student = 'hamy.8a', options: BrowserContextOptions = {}): Promise<Page> {
  const page = await open('/dang-nhap', null, 'dark', options);
  await page.getByLabel('Mã trường').fill('THU');
  await page.getByLabel('Tên đăng nhập').fill(student);
  await page.getByLabel('Mật khẩu').fill('lan-dau');
  await button(page, 'Đăng nhập').click();
  await page.getByLabel(/^Mật khẩu mới/).first().fill('robot-mot-mot');
  await page.getByLabel('Nhập lại mật khẩu mới').fill('robot-mot-mot');
  await button(page, 'Lưu và vào học').click();
  await page.locator('.welcome').waitFor();
  return page;
}
const plays = (page: Page): Promise<unknown> => page.waitForFunction(() => { const films = [...document.querySelectorAll<HTMLVideoElement>('.welcome-clips video')]; return films.length > 0 && films.every((film) => film.readyState >= 2 && film.currentTime > 0); });

describe('chào học sinh mới', { concurrency: 4 }, () => {
  test('lần đầu vào thấy phần chào có tên mình, phim nào cũng chạy, xem hết thì tới phần hướng dẫn; tải lại không hiện nữa', async () => {
    const page = await newcomer();
    assert.equal(await greeting(page).innerText(), 'Chào Hà My!');
    const titles: string[] = [];
    for (let i = 1; i <= 13; i++) {
      await plays(page);
      titles.push(await greeting(page).innerText());
      await button(page, i === 6 ? 'Thích! Bắt đầu thôi' : i === 13 ? 'Vào học thôi' : 'Tiếp tục').click();
    }
    assert.deepEqual([new Set(titles).size, titles[5], titles[7], titles[11], titles[12]], [13, 'Em có thích không?', 'Mô-men và động cơ', 'Tự tay lắp robot', 'MyBiRobot Playground']);
    await page.locator('.tour').waitFor();
    await page.reload();
    await page.locator('.tour').waitFor();
    assert.equal(await page.locator('.welcome').count(), 0);
    await page.context().close();
  });
  test('Bỏ qua là đi tiếp ngay và không hiện lại; xem lại được từ Tài khoản, rồi tới phần hướng dẫn', async () => {
    const page = await newcomer('quanghuy.11b');
    await button(page, 'Bỏ qua').click();
    await page.locator('.tour').waitFor();
    await button(page, 'Bỏ qua').click();
    await page.getByRole('link', { name: 'Tài khoản' }).click();
    await page.getByRole('link', { name: 'Xem lại lời chào' }).click();
    assert.equal(await greeting(page).innerText(), 'Chào Quang Huy!');
    await page.getByText('Bạn sẵn sàng gặp robot chưa?').waitFor();
    await button(page, 'Bỏ qua').click();
    await page.waitForURL('**/huong-dan');
    await page.locator('.tour').waitFor();
    await button(page, 'Bỏ qua').click();
    await page.waitForFunction(() => location.pathname === '/');
    await page.reload();
    await page.getByRole('link', { name: 'Học tiếp' }).first().waitFor();
    assert.equal(await page.locator('.welcome, .tour').count(), 0);
    await page.context().close();
  });
  test('học sinh mẫu vào bằng nút lớp thì không gặp phần chào', async () => {
    const page = await open('/dang-nhap', null);
    await button(page, 'Lớp 5A').click();
    await page.getByRole('link', { name: 'Học tiếp' }).first().waitFor();
    assert.equal(await page.locator('.welcome').count(), 0);
    await page.context().close();
  });
  test('bàn phím: Enter đi tiếp, mũi tên lùi và tới, không vượt quá hai đầu', async () => {
    const page = await open('/chao', 'hamy.8a');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await greeting(page).innerText(), 'Chào Hà My!');
    await page.keyboard.press('Enter');
    await page.getByText('Robot biết nhảy múa, đá bóng').waitFor();
    await page.keyboard.press('ArrowRight');
    await page.getByText('Chạy 100 m chỉ 8,64 giây').waitFor();
    await page.keyboard.press('ArrowLeft');
    await page.getByText('Robot biết nhảy múa, đá bóng').waitFor();
    for (let i = 0; i < 15; i++) await page.keyboard.press('ArrowRight');
    assert.equal(await greeting(page).innerText(), 'MyBiRobot Playground');
    await page.context().close();
  });
  test('bớt chuyển động: phim đứng yên, có nút để tự bấm chạy', async () => {
    const page = await open('/chao', 'hamy.8a', 'dark', { reducedMotion: 'reduce' });
    await page.waitForFunction(() => document.querySelector<HTMLVideoElement>('.welcome-clips video')!.readyState >= 2);
    assert.deepEqual(await page.locator('.welcome-clips video').first().evaluate((film: HTMLVideoElement) => [film.paused, film.controls]), [true, true]);
    await page.context().close();
  });
  test('không tải được phần chào thì vào thẳng web, không đứng trước màn trống', async () => {
    const page = await open('/tai-khoan', 'hamy.8a');
    const dir = join(import.meta.dirname, '../dist-duyet/assets'), chunk = readdirSync(dir).find((name) => name.endsWith('.js') && readFileSync(join(dir, name), 'utf8').includes('welcome-clips'))!;
    await page.context().route(`**/${chunk}`, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: 'throw new Error();' }));
    await page.evaluate(() => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); saved.seen = { 'hamy.8a': ['tour'] }; localStorage.setItem(key, JSON.stringify(saved)); });
    await page.reload();
    await page.locator('.account').waitFor();
    assert.equal(await page.locator('.welcome').count(), 0);
    await page.context().close();
  });
  for (const [name, viewport] of [['máy tính', { width: 1280, height: 800 }], ['laptop thấp', { width: 1366, height: 650 }], ['máy tính bảng', { width: 820, height: 1100 }], ['điện thoại', { width: 390, height: 844 }], ['điện thoại nhỏ', { width: 360, height: 640 }]] as const) test(`mọi slide nằm gọn trong màn, không đè nhau, không lỗi tiếp cận: ${name}`, async () => {
    for (const theme of ['dark', 'light'] as const) {
      const page = await open('/chao', 'minhan.5a', theme, { viewport });
      for (let i = 1; i <= 13; i++) {
        await page.waitForTimeout(650);
        const at = await page.evaluate(() => { const box = (name: string) => document.querySelector(name)!.getBoundingClientRect(); const clips = box('.welcome-clips'), text = box('.welcome-text'), foot = box('.welcome-foot'), top = box('.welcome-top'), skip = box('.welcome-skip'), last = (document.querySelector('.welcome-source') ?? document.querySelector('.welcome-text'))!.getBoundingClientRect(); return { across: document.documentElement.scrollWidth - innerWidth, over: Math.round(top.bottom - clips.top), clipsOnText: Math.round(clips.bottom - text.top), textOnFoot: Math.round(last.bottom - foot.top), below: Math.round(foot.bottom - innerHeight), skipOut: Math.round(skip.right - innerWidth), clip: Math.round(document.querySelector('.welcome-clips figure')!.getBoundingClientRect().height) }; });
        assert.ok(at.across <= 0 && at.over <= 0 && at.clipsOnText <= 0 && at.textOnFoot <= 0 && at.below <= 0 && at.skipOut <= 0 && at.clip >= 60, `slide ${i}, ${theme}: ${JSON.stringify(at)}`);
        if (i === 1 || i === 2 || i === 8 || i >= 12) assert.deepEqual(await seriousIssues(page), [], `slide ${i}, ${theme}`);
        if (i < 13) await page.keyboard.press('ArrowRight');
      }
      await page.context().close();
    }
  });
});
checkQuiet();
