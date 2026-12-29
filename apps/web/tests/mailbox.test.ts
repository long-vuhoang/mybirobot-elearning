/** Hòm thư góp ý: có ở mọi màn, ghi đúng đang ở đâu, gửi hỏng thì không mất chữ, gõ chữ không lái trò chơi phía sau. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Feedback } from 'contracts';
import type { Page } from 'playwright-core';
import { allDone, before, button, entered, seriousIssues, type Student, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage(), CALM = { reducedMotion: 'reduce' } as const;
/** Đóng vai mã nhận góp ý trên Cloudflare. */
async function postbox(page: Page, status = 204): Promise<{ letters: Feedback[]; answer(code: number): void }> {
  const letters: Feedback[] = []; let now = status;
  await page.route('**/api/v1/feedback', async (route) => { letters.push(route.request().postDataJSON() as Feedback); await route.fulfill({ status: now }); });
  return { letters, answer: (code) => { now = code; } };
}
const mail = (page: Page) => page.getByRole('button', { name: 'Góp ý cho màn này' }), dialog = (page: Page) => page.getByRole('dialog', { name: 'Góp ý' });
async function visit(path: string, student: Student | null, options: object, learned?: object, draws = false): Promise<Page> {
  const page = await open('/dang-nhap', student, 'dark', { ...CALM, ...options }, learned);
  page.setDefaultTimeout(30_000);
  if (!draws) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.evaluate((who) => { if (!who) return; const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.robots = { [who]: { biped: { colors: { base: '#2F5BD0' }, wear: {}, stickers: [], strokes: [] }, arms: null } }; localStorage.setItem(key, JSON.stringify(all)); }, student);
  await page.goto(new URL(path, page.url()).href);
  if (/^\/hoc\/[^/]+$/.test(path)) await entered(page);
  await page.waitForFunction(() => !document.querySelector('.walk'), undefined, { timeout: 30_000 });
  await mail(page).waitFor();
  return page;
}
const SCREENS: [string, string, Student | null, object | undefined, boolean?][] = [
  ['/dang-nhap', 'Đăng nhập', null, undefined], ['/', 'Trang chủ', 'hamy.8a', undefined], ['/lo-trinh', 'Lộ trình', 'hamy.8a', undefined], ['/xep-hang', 'Xếp hạng', 'hamy.8a', undefined], ['/tai-khoan', 'Tài khoản', 'hamy.8a', undefined], ['/chao', 'Lời chào', 'hamy.8a', undefined],
  ['/hoc/thcs.c2.b2', 'Bài học', 'hamy.8a', before('thcs.c2.b2', 0)], ['/hoc/thcs.c5.b2', 'Bài học', 'hamy.8a', before('thcs.c5.b2', 0)], ['/hoc/thcs.c3.b4', 'Bài học', 'hamy.8a', before('thcs.c3.b4', 0)], ['/hoc/thpt.c5.b2', 'Bài học', 'quanghuy.11b', before('thpt.c5.b2', 0)], ['/hoc/thcs.c1.b5', 'Bài học', 'hamy.8a', before('thcs.c1.b5', 0)],
  ['/playground', 'Sảnh Playground', 'hamy.8a', allDone('hamy.8a')], ['/playground/tro-choi', 'Chọn trò', 'hamy.8a', allDone('hamy.8a')], ['/playground/choi/race', 'Trò chơi', 'hamy.8a', allDone('hamy.8a')], ['/playground/xep-hang/race', 'Xếp hạng trò chơi', 'hamy.8a', allDone('hamy.8a')], ['/playground/trang-tri', 'Trang trí robot', 'hamy.8a', allDone('hamy.8a'), true], ['/playground/lap-robot', 'Lắp robot', 'hamy.8a', allDone('hamy.8a'), true],
];
describe('mọi màn đều có hòm thư', { concurrency: 3 }, () => {
  for (const [path, name, student, learned, draws] of SCREENS) test(`${name} (${path}): nút lọt trong màn ở điện thoại và máy tính, thư ghi đúng tên màn`, async () => {
    const page = await visit(path, student, { viewport: { width: 1280, height: 800 } }, learned, draws), { letters } = await postbox(page);
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(120);
      const spot = await mail(page).evaluate((one) => { const { left, right, top, bottom, width } = one.getBoundingClientRect(), hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2); return { inside: left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight, wide: width >= 44, free: one.contains(hit), spill: document.documentElement.scrollWidth - innerWidth }; });
      assert.deepEqual(spot, { inside: true, wide: true, free: true, spill: 0 }, `${width} px`);
    }
    await page.setViewportSize({ width: 390, height: 800 });
    await mail(page).click();
    await dialog(page).getByRole('textbox').fill('Chữ này nhỏ quá.');
    await button(page, 'Gửi').click();
    await page.getByRole('dialog', { name: 'Đã gửi' }).waitFor();
    assert.deepEqual([letters.length, letters[0]!.screen, letters[0]!.address], [1, name, path]);
    await page.context().close();
  });
});
test('gửi hỏng thì chữ còn nguyên và gửi lại được; thư có loại, người gửi, không có tên học sinh; đóng thì về lại nút', async () => {
  const page = await visit('/hoc/thcs.c2.b2', 'hamy.8a', {}, before('thcs.c2.b2', 0)), /* Nơi không có mã nhận thư thường trả về trang chính với mã 200: vẫn phải coi là chưa gửi. */ box = await postbox(page, 200);
  await mail(page).click();
  assert.equal(await button(page, 'Gửi').isDisabled(), true, 'chưa viết gì thì chưa gửi được');
  assert.deepEqual(await seriousIssues(page), []);
  await button(page, 'Nội dung').click(); await button(page, 'Giáo viên').click();
  await dialog(page).getByRole('textbox').fill('Câu 2 khó hiểu.');
  await button(page, 'Gửi').click();
  await page.getByRole('alert').getByText('Chưa gửi được.').waitFor();
  assert.equal(await dialog(page).getByRole('textbox').inputValue(), 'Câu 2 khó hiểu.');
  box.answer(204);
  await button(page, 'Gửi').click();
  await page.getByRole('dialog', { name: 'Đã gửi' }).waitFor();
  const letter = box.letters[1]!;
  assert.deepEqual([letter.kind, letter.role, letter.text], ['content', 'teacher', 'Câu 2 khó hiểu.']);
  assert.ok(letter.detail!.length > 5, 'ghi cả câu hỏi đang hiện');
  assert.ok(!/hamy|Hà My|8A/i.test(JSON.stringify(letter)), 'không kèm tên hay tài khoản');
  await button(page, 'Xong').click();
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Góp ý cho màn này');
  await page.context().close();
});
test('gõ góp ý giữa ván chơi thì phím không lái robot, và nhập được cả dấu cách', async () => {
  const page = await visit('/playground/choi/race', 'hamy.8a', {}, allDone('hamy.8a'), true);
  await postbox(page);
  await button(page, 'Bắt đầu').click();
  await page.locator('.pg-play[data-stage="play"]').waitFor();
  await mail(page).click();
  await dialog(page).getByRole('textbox').pressSequentially('wasd wasd');
  assert.equal(await dialog(page).getByRole('textbox').inputValue(), 'wasd wasd');
  assert.equal(await page.locator('.pg-key[data-down], .pg-play [data-down]').count(), 0, 'không phím nào trong trò bị nhấn theo');
  await page.context().close();
});
checkQuiet();
