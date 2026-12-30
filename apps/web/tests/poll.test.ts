/** Phiếu khảo sát do trường tự soạn, trên bản duyệt: soạn, xem thử, mở cho lớp, học sinh trả lời. Luật ở docs/16. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { button, seriousIssues, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
const CALM = { reducedMotion: 'reduce' } as const, GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
const box = (page: Page) => page.getByRole('dialog'), nav = (page: Page, name: string): Promise<void> => page.getByRole('navigation').getByRole('link', { name }).click(), type = (page: Page, label: string, text: string): Promise<void> => page.getByLabel(label, { exact: true }).fill(text);
const toPolls = async (page: Page): Promise<void> => { await nav(page, 'Hiệu quả'); await page.getByRole('link', { name: 'Phiếu của trường' }).click(); await page.getByRole('heading', { name: 'Phiếu khảo sát' }).waitFor(); };
const saved = (page: Page): Promise<any> => page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!));
const QUESTIONS = [{ id: 'c1', ask: 'Em có tham gia không?', kind: 'yes_no', options: [], other: false }, { id: 'c2', ask: 'Họp lúc nào?', kind: 'one', options: ['Sáng', 'Chiều'], other: true }, { id: 'c3', ask: 'Thích làm gì?', kind: 'many', options: ['Lắp robot', 'Viết chương trình', 'Vẽ'], other: true }];
const POLL = { id: 'p1', title: 'Câu lạc bộ robot', picture: 'kitten', questions: QUESTIONS, classes: [{ id: '2026-2027-8A', open: true, answered: 0 }], done: [], votes: {}, others: [] };
const put = (page: Page, change: object): Promise<void> => page.evaluate((more) => { localStorage.setItem('mybirobot.ban-duyet', JSON.stringify({ ...JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!), ...more })); }, change);

async function staff(options: BrowserContextOptions = CALM, theme: 'dark' | 'light' = 'light'): Promise<Page> {
  const page = await open('/dang-nhap', null, theme, options);
  await button(page, 'Quản trị trường').click();
  await page.getByRole('heading', { name: 'Tổng quan' }).waitFor();
  return page;
}
/** Em lớp 8A đang có phiếu chờ. */
async function pupil(change: object = {}, options: BrowserContextOptions = CALM): Promise<Page> {
  const page = await open('/tai-khoan', 'hamy.8a', 'dark', options);
  await put(page, { polls: [{ ...POLL, ...change }] });
  await page.goto(new URL('/', page.url()).href);
  await box(page).waitFor();
  return page;
}

describe('phiếu của trường', { concurrency: 4 }, () => {
  test('soạn đủ ba loại câu, xem thử, lưu, mở cho lớp, em trả lời, số đếm tăng; rồi khóa, nhân bản, xóa', async () => {
    const page = await staff();
    await toPolls(page);
    // Bản dùng thử có sẵn một phiếu mẫu để xem kết quả.
    await page.getByRole('link', { name: /^Phiếu mẫu/ }).waitFor();
    await page.getByRole('link', { name: 'Tạo phiếu' }).click();
    await button(page, 'Lưu').click();
    await page.getByRole('alert').getByText('Phiếu chưa có tên.').waitFor();
    await type(page, 'Tên phiếu', 'Câu lạc bộ robot');
    await type(page, 'Nội dung câu 1', 'Em có tham gia không?');
    await button(page, 'Thêm câu hỏi').click();
    await type(page, 'Nội dung câu 2', 'Thích làm gì?');
    await page.getByRole('group', { name: 'Loại câu 2' }).getByRole('button', { name: 'Chọn nhiều' }).click();
    await type(page, 'Câu 2, đáp án 1', 'Lắp robot');
    await button(page, 'Lưu').click();
    await page.getByRole('alert').getByText('Câu 2 cần ít nhất 2 đáp án.').waitFor();
    await type(page, 'Câu 2, đáp án 2', 'Vẽ');
    await button(page, 'Thêm câu hỏi').click();
    await type(page, 'Nội dung câu 3', 'Họp lúc nào?');
    await page.getByRole('group', { name: 'Loại câu 3' }).getByRole('button', { name: 'Chọn một' }).click();
    for (const [i, option] of ['Sáng', 'Chiều'].entries()) await type(page, `Câu 3, đáp án ${i + 1}`, option);
    await page.getByRole('region', { name: 'Câu 3' }).getByLabel('Có ô "Khác..." để em tự viết').check();
    await button(page, 'Đưa câu 3 lên trên').click();
    assert.deepEqual(await page.getByLabel(/^Nội dung câu/).evaluateAll((all) => all.map((one) => (one as HTMLInputElement).value)), ['Em có tham gia không?', 'Họp lúc nào?', 'Thích làm gì?']);
    assert.deepEqual(await seriousIssues(page), []);
    // Xem thử là đúng hộp của học sinh, và không ghi gì.
    await button(page, 'Xem thử').click();
    await box(page).getByRole('heading', { name: 'Giúp thầy cô 1 phút nha, năn nỉ đó!' }).waitFor();
    await button(page, 'Trả lời').click();
    await button(page, 'Có').click();
    await button(page, 'Sáng').click();
    await box(page).getByText('Chọn bao nhiêu cũng được.').waitFor();
    await button(page, 'Vẽ').click();
    await button(page, 'Gửi').click();
    await box(page).waitFor({ state: 'detached' });
    assert.equal((await saved(page)).polls, undefined);
    await button(page, 'Lưu').click();
    await page.getByText('3 câu, chưa có phiếu trả lời').waitFor();

    await button(page, 'Mở phiếu, Lớp 8A').click();
    await page.getByRole('heading', { name: 'Mở phiếu Câu lạc bộ robot cho lớp 8A?' }).waitFor();
    assert.equal(await button(page, 'Mở phiếu').isDisabled(), true);
    for (const check of await page.getByRole('checkbox').all()) await check.check();
    await button(page, 'Mở phiếu').click();
    await button(page, 'Tắt phiếu, Lớp 8A').waitFor();
    assert.deepEqual(await seriousIssues(page), []);

    await page.getByRole('link', { name: 'Tài khoản' }).first().click();
    await button(page, 'Đăng xuất').click();
    await page.getByRole('heading', { name: 'Vào học' }).waitFor();
    await page.getByRole('button', { name: /THCS|Lớp 8/ }).last().click();
    await box(page).getByText('Phiếu Câu lạc bộ robot, 3 câu hỏi. Ẩn danh, không chấm điểm.').waitFor();
    await button(page, 'Trả lời').click();
    await button(page, 'Không').click();
    await button(page, 'Chiều').click();
    await button(page, 'Lắp robot').click();
    await button(page, 'Vẽ').click();
    await button(page, 'Gửi').click();
    await box(page).waitFor({ state: 'detached' });
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).polls[0].done.length === 1);
    const [{ votes, others, classes }] = (await saved(page)).polls;
    assert.deepEqual([votes, others, classes[0].answered], [{ '2026-2027-8A|c1|1': 1, '2026-2027-8A|c2|1': 1, '2026-2027-8A|c3|0': 1, '2026-2027-8A|c3|1': 1 }, [], 1]);

    await page.getByRole('link', { name: 'Tài khoản' }).first().click();
    await button(page, 'Đăng xuất').click();
    await button(page, 'Quản trị trường').click();
    await toPolls(page);
    await page.getByRole('link', { name: /Câu lạc bộ robot 8A/ }).click();
    await page.getByText('3 câu, 1 phiếu đã trả lời').waitFor();
    assert.equal(await page.getByRole('link', { name: 'Sửa phiếu' }).count(), 0);
    await button(page, 'Nhân bản để sửa').click();
    await page.getByRole('heading', { name: 'Sửa phiếu' }).waitFor();
    assert.equal(await page.getByLabel('Tên phiếu').inputValue(), 'Câu lạc bộ robot (bản sao)');
    await type(page, 'Tên phiếu', 'Phiếu mới');
    await button(page, 'Lưu').click();
    await page.getByRole('heading', { name: 'Phiếu mới', exact: true }).waitFor();
    await button(page, 'Xóa phiếu').click();
    await button(page, 'Xóa phiếu này').click();
    await page.getByRole('link', { name: 'Tạo phiếu' }).waitFor();
    assert.equal(await page.getByRole('link', { name: /Phiếu mới/ }).count(), 0);
    await nav(page, 'Nhật ký');
    await page.getByText('Mở phiếu Câu lạc bộ robot cho lớp 8A').waitFor();
    await page.getByText('Xóa một phiếu khảo sát').waitFor();
    await page.context().close();
  });

  test('ô Khác...: có số điện thoại thì nhắc ngay và chưa cho đi tiếp; xóa đi thì gửi được; bỏ chọn thì chữ không gửi', async () => {
    const page = await pupil();
    await button(page, 'Trả lời').click();
    await button(page, 'Có').click();
    await button(page, 'Khác...').click();
    assert.equal(await button(page, 'Tiếp').isDisabled(), true, 'chưa viết gì thì chưa đi tiếp được');
    const other = box(page).getByRole('textbox');
    await box(page).getByText('Thầy cô đọc được chữ ở đây. Đừng ghi tên hay số điện thoại.').waitFor();
    await other.fill('gọi em 0912 345 678');
    await box(page).getByRole('alert').getByText('Đừng ghi số điện thoại').waitFor();
    assert.equal(await button(page, 'Tiếp').isDisabled(), true);
    assert.deepEqual(await seriousIssues(page), []);
    await other.fill('  Chiều   Chủ nhật ');
    await button(page, 'Tiếp').click();
    await button(page, 'Vẽ').click();
    await button(page, 'Khác...').click();
    await box(page).getByRole('textbox').fill('đổi ý');
    await button(page, 'Khác...').click();
    await button(page, 'Gửi').click();
    await box(page).waitFor({ state: 'detached' });
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).polls[0].done.length === 1);
    const [{ others, votes }] = (await saved(page)).polls;
    assert.deepEqual([others, votes['2026-2027-8A|c3|-1']], [[{ room: '2026-2027-8A', questionId: 'c2', text: 'Chiều Chủ nhật' }], undefined]);
    await page.context().close();
  });

  test('tải GIF: tệp lạ thì báo; hình đúng thì thấy ngay, xem thử có, và em thấy trên lời mời', async () => {
    const page = await staff();
    await toPolls(page);
    await page.getByRole('link', { name: 'Tạo phiếu' }).click();
    const input = page.locator('input[type=file]');
    await input.setInputFiles({ name: 'a.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
    await page.getByRole('alert').getByText('Chỉ nhận hình GIF').waitFor();
    await input.setInputFiles({ name: 'to.gif', mimeType: 'image/gif', buffer: Buffer.concat([GIF, Buffer.alloc(2 * 1024 * 1024)]) });
    await page.getByRole('alert').getByText('Chỉ nhận hình GIF').waitFor();
    await input.setInputFiles({ name: 'a.gif', mimeType: 'image/gif', buffer: GIF });
    await page.getByRole('button', { name: 'Đổi hình khác', pressed: true }).waitFor();
    await type(page, 'Tên phiếu', 'Có hình');
    await type(page, 'Nội dung câu 1', 'Vui không?');
    await button(page, 'Xem thử').click();
    await box(page).getByRole('heading', { name: 'Giúp thầy cô 1 phút nhé!' }).waitFor();
    assert.equal(await box(page).locator('img').evaluate(async (img: HTMLImageElement) => { await img.decode(); return img.naturalWidth; }), 1);
    await page.keyboard.press('Escape');
    await button(page, 'Lưu').click();
    await page.getByRole('heading', { name: 'Có hình', exact: true }).waitFor();
    const [{ picture, image }] = (await saved(page)).polls;
    assert.deepEqual([picture, image], ['own', `data:image/gif;base64,${GIF.toString('base64')}`]);
    await page.context().close();
    const child = await pupil({ picture, image });
    assert.equal(await box(child).locator('img').evaluate(async (img: HTMLImageElement) => { await img.decode(); return img.naturalWidth; }), 1);
    await child.context().close();
  });

  test('có cả hai loại phiếu: hỏi phiếu cuối chương trước, mỗi lần vào màn một phiếu', async () => {
    const page = await open('/tai-khoan', 'hamy.8a', 'dark', CALM);
    await put(page, { polls: [POLL], surveys: ['2026-2027-8A'] });
    await page.goto(new URL('/', page.url()).href);
    await box(page).getByRole('heading', { name: /thích thú với bài học vừa rồi/ }).waitFor();
    await button(page, 'Không trả lời phiếu này').click();
    await page.waitForTimeout(600);
    assert.equal(await box(page).count(), 0);
    await page.getByRole('link', { name: 'Xếp hạng' }).first().click();
    await page.getByRole('link', { name: 'Trang chủ' }).first().click();
    await box(page).getByText('Phiếu Câu lạc bộ robot').waitFor();
    await page.context().close();
  });

  test('mọi cỡ màn: khu quản trị không tràn ngang, thanh trên đủ mục; câu dài và nhiều đáp án vẫn nằm trong hộp', async () => {
    for (const width of [320, 350, 357, 390, 401, 768, 1101, 1280, 1421, 1920]) {
      const page = await staff({ ...CALM, viewport: { width, height: 780 } }), fits = async (what: string): Promise<void> => {
        const state = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, bar: [...document.querySelectorAll('.ad-bar a, .ad-bar button')].filter((one) => { const at = one.getBoundingClientRect(); return at.width > 0 && (at.right > innerWidth + 0.5 || at.width < 43.5); }).length }));
        assert.deepEqual(state, { over: 0, bar: 0 }, `${width}: ${what}`);
      };
      await put(page, { polls: [POLL] });
      await toPolls(page);
      await page.getByRole('link', { name: /Câu lạc bộ robot/ }).waitFor();
      await fits('danh sách');
      await page.getByRole('link', { name: /Câu lạc bộ robot/ }).click();
      await button(page, 'Tắt phiếu, Lớp 8A').waitFor();
      await fits('một phiếu');
      await page.getByText('Muốn sửa thì tắt phiếu ở mọi lớp trước.').waitFor();
      await button(page, 'Tắt phiếu, Lớp 8A').click();
      await page.getByRole('link', { name: 'Sửa phiếu' }).click();
      await page.getByLabel('Tên phiếu').waitFor();
      await fits('soạn');
      await page.context().close();
    }
    const long = { questions: [{ id: 'c1', ask: 'Trong những việc sau đây ở câu lạc bộ robot của trường, '.repeat(3).slice(0, 200), kind: 'many', options: Array.from({ length: 8 }, (_, i) => `Đáp án số ${i + 1} viết dài cho đủ tám mươi chữ để xem có vỡ hộp hay không vậy các em`), other: true }] };
    for (const [width, height] of [[320, 568], [390, 664], [844, 390]] as const) {
      const page = await pupil(long, { ...CALM, viewport: { width, height } });
      await button(page, 'Trả lời').click();
      await button(page, 'Khác...').click();
      const state = await box(page).evaluate((dialog) => { const at = dialog.getBoundingClientRect(); return { inside: at.left >= 0 && at.top >= 0 && at.right <= innerWidth && at.bottom <= innerHeight, across: dialog.scrollWidth - dialog.clientWidth }; });
      assert.deepEqual(state, { inside: true, across: 0 }, `${width}x${height}`);
      await box(page).getByRole('textbox').fill('Ý khác');
      await button(page, 'Gửi').click();
      await box(page).waitFor({ state: 'detached' });
      await page.context().close();
    }
  });
});
checkQuiet();
