/** Phiếu ý kiến cuối chương trên bản duyệt, luật ở docs/16. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { arrived, before, button, seriousIssues, stepsOf, type Student, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true }), INVITED = 'Thầy cô mời em góp ý', CALM = { reducedMotion: 'reduce' } as const;
const ROOMS: Record<Student, string> = { 'minhan.5a': '2026-2027-5A', 'hamy.8a': '2026-2027-8A', 'quanghuy.11b': '2026-2027-11B' };
const saved = (page: Page): Promise<any> => page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!));
/** Một em đang đứng ở bài lesson, lớp em đã được mở phiếu. */
async function invited(student: Student, lesson: string, { path = '/', theme = 'dark', options = CALM }: { path?: string; theme?: 'dark' | 'light'; options?: BrowserContextOptions } = {}): Promise<Page> {
  const page = await open('/tai-khoan', student, theme, options, before(lesson, 0));
  await page.evaluate((room) => { const all = JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!); localStorage.setItem('mybirobot.ban-duyet', JSON.stringify({ ...all, surveys: [room] })); }, ROOMS[student]);
  await page.goto(new URL(path, page.url()).href);
  return page;
}
const start = async (page: Page): Promise<void> => { await link(page, 'Góp ý').click(); await button(page, 'Trả lời').click(); };
async function pick(page: Page, question: string, option: string): Promise<void> { await page.getByRole('heading', { level: 1, name: question }).waitFor(); await button(page, option).click(); }

describe('phiếu ý kiến', { concurrency: 4 }, () => {
  test('quản trị mở phiếu: phải đánh dấu đủ hai điều; mở, tắt đều vào nhật ký', async () => {
    const page = await open('/dang-nhap', null, 'light');
    await button(page, 'Quản trị trường').click();
    await page.getByRole('navigation').getByRole('link', { name: 'Lớp và học sinh' }).click();
    await page.getByRole('link', { name: /Lớp 8A/ }).click();
    await page.getByText('Phiếu ý kiến: đang tắt').waitFor();
    await button(page, 'Mở phiếu cho lớp').click();
    await page.getByRole('heading', { name: 'Mở phiếu ý kiến cho lớp 8A?' }).waitFor();
    assert.deepEqual(await seriousIssues(page), []);
    assert.equal(await button(page, 'Mở phiếu').isDisabled(), true);
    await page.getByLabel('Có thầy cô ở đó khi các em trả lời').check();
    assert.equal(await button(page, 'Mở phiếu').isDisabled(), true);
    await page.getByLabel('Nhà trường đã thông báo cho phụ huynh').check();
    await button(page, 'Mở phiếu').click();
    await page.getByText('Phiếu ý kiến: đang mở').waitFor();
    await button(page, 'Tắt phiếu').click();
    await page.getByText('Phiếu ý kiến: đang tắt').waitFor();
    // Mở lại từ đầu thì phải xác nhận lại.
    await button(page, 'Mở phiếu cho lớp').click();
    assert.equal(await page.getByRole('checkbox', { checked: true }).count(), 0);
    await page.getByRole('navigation').getByRole('link', { name: 'Nhật ký' }).click();
    await page.getByText('Tắt phiếu ý kiến của lớp 8A').waitFor();
    assert.deepEqual((await page.locator('tbody td:nth-child(2)').allTextContents()).slice(0, 2), ['Tắt phiếu ý kiến của lớp 8A', 'Mở phiếu ý kiến cho lớp 8A']);
    await page.context().close();
  });

  test('từ Trang chủ: đọc lời mở đầu, trả lời bốn câu, đổi ý được, xong về Trang chủ và không mời nữa', async () => {
    const page = await invited('hamy.8a', 'thcs.c2.b2');
    await page.getByRole('heading', { name: INVITED }).waitFor();
    await page.getByText('về chương Khớp và góc vừa xong').waitFor();
    assert.deepEqual(await seriousIssues(page), []);
    await link(page, 'Góp ý').click();
    await page.getByRole('heading', { name: 'Em có thích thú với bài học vừa rồi không, dành 1 phút góp ý nhé!' }).waitFor();
    assert.deepEqual(await page.locator('.survey-facts li').allInnerTexts(), ['Câu trả lời của em sẽ giúp cải thiện bài học tốt và hiệu quả hơn nữa.', 'Tất cả đều ẩn danh, thầy cô không biết ai trả lời, chúng mình cứ mạnh dạn nhé.', '3 Không: Không chấm điểm, Không đánh giá và Không có đúng sai.']);
    assert.deepEqual(await seriousIssues(page), []);
    await button(page, 'Trả lời').click();
    await page.getByRole('heading', { name: 'Chương này với em thế nào?' }).waitFor();
    assert.deepEqual([await page.locator('.choice[aria-pressed="true"]').count(), await page.locator('.choice').allTextContents()], [0, ['Quá dễ', 'Vừa sức', 'Hơi khó', 'Quá khó']], 'không chọn sẵn câu nào');
    await pick(page, 'Chương này với em thế nào?', 'Quá khó');
    await page.getByRole('heading', { name: 'Em có thích chương này không?' }).waitFor();
    await button(page, 'Câu trước').click();
    assert.equal(await page.locator('.choice[aria-pressed="true"]').textContent(), 'Quá khó');
    await pick(page, 'Chương này với em thế nào?', 'Vừa sức');
    await pick(page, 'Em có thích chương này không?', 'Thích');
    await pick(page, 'Em có muốn học tiếp về robot không?', 'Có');
    await page.getByRole('heading', { name: 'Chương này có giúp em hiểu hơn bài ở lớp không?' }).waitFor();
    assert.deepEqual(await seriousIssues(page), []);
    await button(page, 'Em chưa học phần này ở lớp').click();
    await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
    assert.equal(await page.getByRole('heading', { name: INVITED }).count(), 0);
    await page.reload();
    await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
    await page.waitForTimeout(400);
    assert.equal(await page.getByRole('heading', { name: INVITED }).count(), 0);
    const { opinions, asked } = await saved(page);
    assert.deepEqual([opinions, asked], [{ '2026-2027-8A|thcs.c1|right|like|yes|not_taught': 1 }, { 'hamy.8a': ['thcs.c1'] }], 'phiếu không kèm tên em');
    await page.context().close();
  });

  test('bỏ qua ngay, hay bỏ qua giữa chừng, đều không lưu gì và không hỏi lại', async () => {
    for (const midway of [false, true]) {
      const page = await invited('hamy.8a', 'thcs.c2.b2');
      await link(page, 'Góp ý').click();
      if (midway) { await button(page, 'Trả lời').click(); await pick(page, 'Chương này với em thế nào?', 'Quá dễ'); await page.getByRole('heading', { name: 'Em có thích chương này không?' }).waitFor(); }
      await button(page, 'Bỏ qua').click();
      await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).asked);
      const { opinions, asked } = await saved(page);
      assert.deepEqual([opinions, asked], [undefined, { 'hamy.8a': ['thcs.c1'] }]);
      await page.context().close();
    }
  });

  test('ôn xong chương: bấm Tiếp tục thì gặp phiếu, trả lời xong về Lộ trình như thường; Quay lại không rơi vào phiếu', async () => {
    const page = await invited('hamy.8a', 'thcs.c2.b6', { path: '/hoc/thcs.c2.b6' }), steps = [1, 2, 3, 4, 5].flatMap((no) => { try { return stepsOf(`thcs.c2.b${no}`); } catch { return []; } });
    for (let i = 0; i < 8; i++) {
      await page.getByText(`câu ${i + 1} trên 8`).waitFor();
      await arrived(page);
      const title = (await page.locator('h1').innerText()).replace(/\s+/g, ' '), step = steps.find((one) => one.title.replace(/\s+/g, ' ') === title)!;
      if ('min' in step.answer) { const slider = page.getByRole('slider'); for (const end of ['min', 'max'] as const) await slider.fill((await slider.getAttribute(end))!); } else await page.locator('.choice').first().click();
      await button(page, 'Kiểm tra').click();
      await button(page, i < 7 ? 'Câu tiếp theo' : 'Xem điểm').click();
    }
    await page.waitForURL('**/ket-qua');
    await link(page, 'Tiếp tục').click();
    await page.waitForURL('**/hoc/thcs.c2.b6/y-kien');
    await button(page, 'Trả lời').click();
    await pick(page, 'Chương này với em thế nào?', 'Hơi khó');
    await pick(page, 'Em có thích chương này không?', 'Rất thích');
    await pick(page, 'Em có muốn học tiếp về robot không?', 'Để xem đã');
    await pick(page, 'Chương này có giúp em hiểu hơn bài ở lớp không?', 'Giúp nhiều');
    await page.waitForURL('**/lo-trinh');
    await page.locator('[data-lesson="thcs.c3.b1"][data-status="current"]').waitFor();
    await page.evaluate(() => { setTimeout(() => { history.back(); }); });
    await page.waitForFunction(() => !location.pathname.endsWith('/lo-trinh'));
    assert.doesNotMatch(new URL(page.url()).pathname, /y-kien|ket-qua/);
    await page.context().close();
  });

  test('lớp không mở phiếu: Trang chủ không mời, mở thẳng địa chỉ thì về Lộ trình', async () => {
    const page = await open('/', 'hamy.8a', 'dark', CALM, before('thcs.c2.b2', 0));
    await page.waitForTimeout(400);
    assert.equal(await page.getByRole('heading', { name: INVITED }).count(), 0);
    await page.goto(new URL('/hoc/thcs.c1.b5/y-kien', page.url()).href);
    await page.waitForURL('**/lo-trinh');
    await page.context().close();
  });

  test('THPT xưng bạn và mình; lớp 5 xưng em; bàn phím làm được hết', async () => {
    const big = await invited('quanghuy.11b', 'thpt.c2.b1', { theme: 'light' });
    await big.getByRole('heading', { name: 'Thầy cô mời bạn góp ý' }).waitFor();
    await start(big);
    for (const question of ['Chương này với bạn thế nào?', 'Bạn có thích chương này không?', 'Bạn có muốn học tiếp về robot không?']) {
      await big.getByRole('heading', { name: question }).waitFor();
      // Tiêu đề được chọn sẵn, bấm Tab một lần là tới lựa chọn đầu tiên.
      await big.waitForFunction((text) => document.activeElement?.textContent === text, question);
      await big.keyboard.press('Tab');
      await big.keyboard.press('Enter');
    }
    await pick(big, 'Chương này có giúp bạn hiểu hơn bài ở lớp không?', 'Mình chưa học phần này ở lớp');
    await big.getByRole('heading', { name: 'Chào Quang Huy' }).waitFor();
    await big.context().close();
    const small = await invited('minhan.5a', 'lop5.c2.b2');
    await start(small);
    await small.getByRole('heading', { name: 'Chương này với em thế nào?' }).waitFor();
    assert.equal(await small.locator('.survey[data-kid]').count(), 1);
    await small.context().close();
  });

  test('mọi cỡ màn: không tràn ngang, nút và lựa chọn nằm trọn trong màn, đủ to để chạm', async () => {
    for (const [width, height] of [[320, 568], [390, 664], [844, 390], [667, 375], [768, 1024], [1280, 620]] as const) {
      const page = await invited('minhan.5a', 'lop5.c2.b2', { options: { ...CALM, viewport: { width, height }, hasTouch: width < 1000 } }), where = `${width}x${height}`;
      const fits = async (what: string): Promise<void> => {
        const { over, bad } = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, bad: [...document.querySelectorAll('.survey button')].filter((one) => { const box = one.getBoundingClientRect(); return box.height < 44 || box.left < 0 || box.right > innerWidth + 0.5; }).map((one) => one.textContent) }));
        assert.deepEqual([over, bad], [0, []], `${where} ${what}`);
        const foot = (await page.locator('.result-actions').boundingBox())!;
        assert.ok(foot.y + foot.height <= height + 1, `${where} ${what}: nút ở đáy phải nằm trong màn`);
      };
      await link(page, 'Góp ý').click();
      await button(page, 'Trả lời').waitFor();
      await fits('màn mở đầu');
      await button(page, 'Trả lời').click();
      for (let i = 0; i < 4; i++) { await page.locator('.choice').first().waitFor(); await fits(`câu ${i + 1}`); if (i < 3) { const title = await page.locator('h1').textContent(); await page.locator('.choice').first().click(); await page.waitForFunction((old) => document.querySelector('h1')?.textContent !== old, title); } }
      await page.context().close();
    }
  });
});
checkQuiet();
