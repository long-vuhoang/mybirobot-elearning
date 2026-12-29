/** Bóng đèn gợi ý trong phòng thực hành, và nút Qua bài chỉ có ở tài khoản demo. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { before, button, entered, seriousIssues, type Student, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage(), CALM = { reducedMotion: 'reduce' } as const;
const hintsOf = (id: string): [string, string] => (JSON.parse(readFileSync(new URL(`../../../content/labs/${id}.json`, import.meta.url), 'utf8')) as { hints: [string, string] }).hints;
/** Vào bài mà không vẽ 3D, vì ở đây chỉ thử chữ và nút. */
const visit = async (id: string, student: Student, options: object = {}, theme: 'dark' | 'light' = 'dark'): Promise<Page> => {
  const page = await open('/tai-khoan', student, theme, { ...CALM, ...options }, before(id, 0));
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto(new URL(`/hoc/${id}`, page.url()).href);
  await entered(page);
  await page.locator('.lab-tools').waitFor();
  return page;
};

describe('gợi ý trong phòng thực hành', { concurrency: 3 }, () => {
  for (const [id, student] of [['lop5.c5.b3', 'minhan.5a'], ['thcs.c3.b4', 'hamy.8a'], ['thpt.c5.b2', 'quanghuy.11b']] as const) test(`${id}: bấm bóng đèn ra câu đầu, bấm tiếp ra câu cụ thể hơn, đóng rồi mở lại vẫn ở nấc cũ; không có nút Qua bài`, async () => {
    const page = await visit(id, student), [first, second] = hintsOf(id), bulb = button(page, 'Xem gợi ý');
    assert.equal(await button(page, 'Qua bài').count(), 0, 'học sinh thường không được qua bài');
    assert.equal(await page.getByText(first).count(), 0, 'chưa bấm thì chưa thấy');
    await bulb.click();
    await page.getByText(first).waitFor();
    assert.equal(await page.getByText(second).count(), 0, 'câu sau phải bấm thêm mới thấy');
    await button(page, 'Gợi ý cụ thể hơn').click();
    await page.getByText(second).waitFor();
    // Hai lỗi của chính Blockly, đã biết và ghi ở lab3d-blocks.
    assert.deepEqual((await seriousIssues(page)).filter((issue) => !/blockly|listbox/.test(issue)), []);
    await page.keyboard.press('Escape');
    await page.getByText(second).waitFor({ state: 'detached' });
    assert.equal(await bulb.evaluate((one) => one === document.activeElement), true, 'đóng rồi thì về lại bóng đèn');
    await bulb.click();
    await page.getByText(second).waitFor();
    await button(page, 'Đóng gợi ý').click();
    assert.equal(await page.locator('.lab-hint').count(), 0);
    await page.context().close();
  });
  test('phòng 2D trên máy tính: bảng gợi ý không che bảng chỉnh, chỉnh được trong lúc đang đọc', async () => {
    for (const [id, student] of [['thcs.c5.b2', 'hamy.8a'], ['thpt.c4.b3', 'quanghuy.11b']] as const) {
      const page = await visit(id, student);
      await button(page, 'Xem gợi ý').click();
      const [hint, panel] = [(await page.locator('.lab-hint').boundingBox())!, (await page.locator('.lab-panel').boundingBox())!];
      assert.ok(hint.x + hint.width <= panel.x + 1, `${id}: gợi ý tới ${hint.x + hint.width}, bảng từ ${panel.x}`);
      await page.context().close();
    }
  });
  test('màn hẹp: bảng gợi ý nằm trọn trong màn, các nút không đè lên tên bài, trang không tràn ngang', async () => {
    for (const [width, id, student] of [[320, 'thpt.c2.b3', 'quanghuy.11b'], [390, 'lop5.c4.b4', 'minhan.5a'], [820, 'thcs.c5.b2', 'hamy.8a']] as const) {
      const page = await visit(id, student, { viewport: { width, height: 800 } }, 'light');
      const [title, tools] = await page.evaluate(() => { const range = document.createRange(); range.selectNodeContents(document.querySelector('h1')!); return [range.getBoundingClientRect().right, document.querySelector('.lab-tools')!.getBoundingClientRect().left]; });
      assert.ok(title! <= tools!, `${width} px: tên bài tới ${title}, nút từ ${tools}`);
      await button(page, 'Xem gợi ý').click();
      const box = (await page.locator('.lab-hint').boundingBox())!;
      assert.ok(box.x >= 0 && box.x + box.width <= width && box.y + box.height <= 800, `${width} px`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${width} px`);
      await page.context().close();
    }
  });
});

test('tài khoản demo: nút Qua bài ở bài khối và bài 2D, qua xong thì mở hết và mời vào chơi', async () => {
  const page = await open('/dang-nhap', null, 'dark', CALM);
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await button(page, 'THCS').click();
  await page.locator('.welcome').waitFor();
  await page.evaluate(() => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.seen['demo.8a'] = ['welcome', 'tour']; all.learned['demo.8a'] = { done: { 'thcs.c1.b1': null }, steps: {}, attempts: {}, days: [], xp: {} }; localStorage.setItem(key, JSON.stringify(all)); });
  for (const id of ['thcs.c1.b3', 'thcs.c5.b2']) {
    await page.goto(new URL('/', page.url()).href);
    await page.locator(`.current a[href="/hoc/${id}"]`).click();
    await entered(page);
    await button(page, 'Qua bài').click();
    await page.waitForURL('**/lo-trinh');
  }
  await button(page, 'Vào chơi luôn').waitFor();
  await page.context().close();
});
checkQuiet();
