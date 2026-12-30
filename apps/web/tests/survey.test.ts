/** Phiếu ý kiến cuối chương trên bản duyệt, luật ở docs/16. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { allDone, arrived, before, button, seriousIssues, stepsOf, type Student, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true }), CALM = { reducedMotion: 'reduce' } as const;
const TITLE = 'Em có thích thú với bài học vừa rồi không, dành 1 phút góp ý nhé!', box = (page: Page) => page.getByRole('dialog');
const ROOMS: Record<Student, string> = { 'minhan.5a': '2026-2027-5A', 'hamy.8a': '2026-2027-8A', 'quanghuy.11b': '2026-2027-11B' };
const saved = (page: Page): Promise<any> => page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!));
/** Một em đang đứng ở bài lesson, lớp em đã được mở phiếu. */
async function invited(student: Student, lesson: string, { path = '/', theme = 'dark', options = CALM }: { path?: string; theme?: 'dark' | 'light'; options?: BrowserContextOptions } = {}): Promise<Page> {
  const page = await open('/tai-khoan', student, theme, options, before(lesson, 0));
  await page.evaluate((room) => { const all = JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!); localStorage.setItem('mybirobot.ban-duyet', JSON.stringify({ ...all, surveys: [room] })); }, ROOMS[student]);
  await page.goto(new URL(path, page.url()).href);
  return page;
}
const pick = async (page: Page, question: string, option: string): Promise<void> => { await box(page).getByRole('heading', { name: question }).waitFor(); await button(page, option).click(); };
/** Chờ đủ lâu để nếu popup có định hiện thì đã hiện. */
const notAsked = async (page: Page): Promise<void> => { await page.waitForTimeout(700); assert.equal(await box(page).count(), 0); };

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

  test('popup ở Trang chủ: mèo, lời mở đầu, bốn câu ngay trong hộp, đổi ý được; xong thì không hỏi nữa', async () => {
    const page = await invited('hamy.8a', 'thcs.c2.b2');
    await box(page).getByRole('heading', { name: TITLE }).waitFor();
    assert.deepEqual(await box(page).locator('li').allInnerTexts(), ['Câu trả lời của em sẽ giúp cải thiện bài học tốt và hiệu quả hơn nữa.', 'Tất cả đều ẩn danh, thầy cô không biết ai trả lời, chúng mình cứ mạnh dạn nhé.', '3 Không: Không chấm điểm, Không đánh giá và Không có đúng sai.']);
    const kitten = box(page).locator('img');
    assert.deepEqual(await kitten.evaluate(async (img: HTMLImageElement) => { await img.decode(); return [img.naturalWidth > 0, img.src.endsWith('#still')]; }), [true, true], 'máy đặt giảm chuyển động thì mèo đứng yên');
    assert.deepEqual(await seriousIssues(page), []);
    await button(page, 'Trả lời').click();
    await box(page).getByRole('heading', { name: 'Chương này với em thế nào?' }).waitFor();
    assert.equal(await box(page).locator('img').count(), 0, 'cạnh câu hỏi không có mèo');
    assert.deepEqual([await page.locator('.choice[aria-pressed="true"]').count(), await page.locator('.choice').allTextContents()], [0, ['Quá dễ', 'Vừa sức', 'Hơi khó', 'Quá khó']], 'không chọn sẵn câu nào');
    await button(page, 'Quá khó').click();
    await box(page).getByRole('heading', { name: 'Em có thích chương này không?' }).waitFor();
    await button(page, 'Câu trước').click();
    assert.equal(await page.locator('.choice[aria-pressed="true"]').textContent(), 'Quá khó');
    await button(page, 'Vừa sức').click();
    await pick(page, 'Em có thích chương này không?', 'Thích');
    await pick(page, 'Em có muốn học tiếp về robot không?', 'Có');
    await box(page).getByRole('heading', { name: 'Chương này có giúp em hiểu hơn bài ở lớp không?' }).waitFor();
    assert.deepEqual(await seriousIssues(page), []);
    await button(page, 'Em chưa học phần này ở lớp').click();
    await box(page).waitFor({ state: 'detached' });
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).asked);
    const { opinions, asked } = await saved(page);
    assert.deepEqual([opinions, asked], [{ '2026-2027-8A|thcs.c1|right|like|yes|not_taught': 1 }, { 'hamy.8a': ['thcs.c1'] }], 'phiếu không kèm tên em');
    await page.reload();
    await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
    await notAsked(page);
    await page.context().close();
  });

  test('Để sau, hoặc bấm Esc: cả buổi không hỏi lại, đăng nhập lại thì hỏi', async () => {
    for (const later of [(page: Page) => button(page, 'Để sau').click(), (page: Page) => page.keyboard.press('Escape')]) {
      const page = await invited('hamy.8a', 'thcs.c2.b2');
      await box(page).waitFor();
      await later(page);
      await box(page).waitFor({ state: 'detached' });
      await page.reload();
      await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
      await notAsked(page);
      assert.equal((await saved(page)).asked, undefined, 'Để sau thì chưa tính là đã hỏi');
      await link(page, 'Tài khoản').click();
      await button(page, 'Đăng xuất').click();
      await page.getByRole('heading', { name: 'Vào học' }).waitFor();
      await page.getByRole('button', { name: /THCS|Lớp 8/ }).last().click();
      await box(page).getByRole('heading', { name: TITLE }).waitFor();
      await page.context().close();
    }
  });

  test('từ chối ngay, hay bỏ qua giữa chừng: không lưu câu trả lời nào và không hỏi lại', async () => {
    for (const midway of [false, true]) {
      const page = await invited('hamy.8a', 'thcs.c2.b2');
      await box(page).waitFor();
      if (midway) { await button(page, 'Trả lời').click(); await pick(page, 'Chương này với em thế nào?', 'Quá dễ'); await box(page).getByRole('heading', { name: 'Em có thích chương này không?' }).waitFor(); await button(page, 'Bỏ qua').click(); } else await button(page, 'Không trả lời phiếu này').click();
      await box(page).waitFor({ state: 'detached' });
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).asked);
      const { opinions, asked } = await saved(page);
      assert.deepEqual([opinions, asked], [undefined, { 'hamy.8a': ['thcs.c1'] }]);
      await page.context().close();
    }
  });

  test('ôn xong chương: về Lộ trình thì popup hỏi về đúng chương vừa xong; trong bài học thì không bao giờ hỏi', async () => {
    const page = await invited('hamy.8a', 'thcs.c2.b6', { path: '/hoc/thcs.c2.b6' }), steps = [1, 2, 3, 4, 5].flatMap((no) => { try { return stepsOf(`thcs.c2.b${no}`); } catch { return []; } });
    for (let i = 0; i < 8; i++) {
      await page.getByText(`câu ${i + 1} trên 8`).waitFor();
      await arrived(page);
      assert.equal(await box(page).count(), 0);
      const title = (await page.locator('h1').innerText()).replace(/\s+/g, ' '), step = steps.find((one) => one.title.replace(/\s+/g, ' ') === title)!;
      if ('min' in step.answer) { const slider = page.getByRole('slider'); for (const end of ['min', 'max'] as const) await slider.fill((await slider.getAttribute(end))!); } else await page.locator('.choice').first().click();
      await button(page, 'Kiểm tra').click();
      await button(page, i < 7 ? 'Câu tiếp theo' : 'Xem điểm').click();
    }
    await page.waitForURL('**/ket-qua');
    await notAsked(page);
    await link(page, 'Tiếp tục').click();
    await page.waitForURL('**/lo-trinh');
    await box(page).waitFor();
    await button(page, 'Trả lời').click();
    for (const option of ['Hơi khó', 'Rất thích', 'Để xem đã', 'Giúp nhiều']) await button(page, option).click();
    await box(page).waitFor({ state: 'detached' });
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).opinions);
    assert.deepEqual((await saved(page)).opinions, { '2026-2027-8A|thcs.c2|hard|love|maybe|a_lot': 1 });
    await page.context().close();
  });

  test('lớp không mở phiếu, hoặc đang được mời vào Playground: không có popup này', async () => {
    const page = await open('/', 'hamy.8a', 'dark', CALM, before('thcs.c2.b2', 0));
    await notAsked(page);
    await page.context().close();
    const done = await open('/tai-khoan', 'hamy.8a', 'dark', CALM, allDone('hamy.8a'));
    await done.evaluate(() => { const all = JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!); localStorage.setItem('mybirobot.ban-duyet', JSON.stringify({ ...all, surveys: ['2026-2027-8A'], seen: { 'hamy.8a': ['welcome', 'tour', 'build'] } })); });
    await done.goto(new URL('/', done.url()).href);
    await box(done).getByRole('heading', { name: 'Em học xong hết rồi!' }).waitFor();
    await done.waitForTimeout(500);
    assert.equal(await box(done).count(), 1, 'mỗi lúc chỉ một hộp');
    await button(done, 'Để sau').click();
    await box(done).getByRole('heading', { name: TITLE }).waitFor();
    await done.context().close();
  });

  test('THPT xưng bạn và mình; bàn phím làm được hết', async () => {
    const page = await invited('quanghuy.11b', 'thpt.c2.b1', { theme: 'light' });
    await box(page).getByRole('heading', { name: 'Bạn có thích thú với bài học vừa rồi không, dành 1 phút góp ý nhé!' }).waitFor();
    // Nút Trả lời được chọn sẵn.
    await page.keyboard.press('Enter');
    for (const question of ['Chương này với bạn thế nào?', 'Bạn có thích chương này không?', 'Bạn có muốn học tiếp về robot không?']) {
      await box(page).getByRole('heading', { name: question }).waitFor();
      await page.waitForFunction((text) => document.activeElement?.textContent === text, question);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
    }
    await pick(page, 'Chương này có giúp bạn hiểu hơn bài ở lớp không?', 'Mình chưa học phần này ở lớp');
    await box(page).waitFor({ state: 'detached' });
    await page.context().close();
  });

  test('mọi cỡ màn: hộp nằm trọn trong màn, không tràn ngang, nút đủ to; điện thoại phổ biến thì không phải cuộn mới thấy nút', async () => {
    for (const [width, height, roomy] of [[320, 568, false], [390, 664, true], [430, 932, true], [844, 390, true], [667, 375, false], [768, 1024, true], [1280, 620, true]] as const) {
      const page = await invited('hamy.8a', 'thcs.c2.b2', { options: { ...CALM, viewport: { width, height }, hasTouch: width < 1000 } }), where = `${width}x${height}`;
      await box(page).waitFor();
      const fits = async (what: string): Promise<void> => {
        const state = await page.evaluate(() => { const dialog = document.querySelector('dialog')!, at = dialog.getBoundingClientRect(); return { inside: at.left >= 0 && at.top >= 0 && at.right <= innerWidth && at.bottom <= innerHeight, across: dialog.scrollWidth - dialog.clientWidth, down: dialog.scrollHeight - dialog.clientHeight, small: [...dialog.querySelectorAll('button')].filter((one) => one.getBoundingClientRect().height < 44).map((one) => one.textContent) }; });
        assert.deepEqual([state.inside, state.across, state.small], [true, 0, []], `${where} ${what}`);
        if (roomy) assert.ok(state.down <= 1, `${where} ${what}: phải cuộn ${state.down} px`);
      };
      await fits('lời mời');
      await button(page, 'Trả lời').click();
      for (let i = 0; i < 4; i++) { await page.locator('.choice').first().waitFor(); await fits(`câu ${i + 1}`); if (i < 3) { const title = await page.locator('dialog h2').textContent(); await page.locator('.choice').first().click(); await page.waitForFunction((old) => document.querySelector('dialog h2')?.textContent !== old, title); } }
      await page.context().close();
    }
  });
});
checkQuiet();
