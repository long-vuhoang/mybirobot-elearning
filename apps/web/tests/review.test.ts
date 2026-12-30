/** Ôn chương trên trình duyệt. Trải nghiệm thử trên bản duyệt, còn mất mạng và chấm lại thì thử với máy chủ giả bằng route. Cần `npm run build:review` và `npm run build:server` trước. */
import assert from 'node:assert/strict';
import { after, before as beforeAll, describe, test } from 'node:test';
import type { Progress, Review, ReviewAnswer, ReviewFinish } from 'contracts';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { arrived, before, button, entered, leave, openStage, pageOf, seriousIssues, type Stage, stepsOf, type Student, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
const REVIEW = 'thcs.c2.b6', NEXT = 'thcs.c3.b1', KID = 'lop5.c1.b5';
/** Bản duyệt mượn câu của bài lý thuyết trong chương, nên tra đáp án ở đó. */
const steps = (chapter: string) => [1, 2, 3, 4, 5].flatMap((no) => { try { return stepsOf(`${chapter}.b${no}`); } catch { return []; } });
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });
const lit = (page: Page) => page.locator('.step-dots [data-state="done"]').count();

/** Trả lời câu đang hiện rồi bấm Kiểm tra. */
async function reply(page: Page, chapter: string, right: boolean): Promise<void> {
  await arrived(page);
  const title = await page.locator('h1').innerText(), step = steps(chapter).find((one) => one.title.replace(/\s+/g, ' ') === title.replace(/\s+/g, ' '))!;
  assert.ok(step, title);
  if ('min' in step.answer) {
    // Đặt đúng chỗ thanh đang đứng thì không phải là kéo, nên tới một đầu trước rồi mới tới chỗ cần.
    const { min, max } = step.answer, slider = page.getByRole('slider'), [low, high] = await slider.evaluate((el: HTMLInputElement) => [el.min, el.max] as const), away = Number(low) < min ? low : high;
    assert.ok(Number(away) < min || Number(away) > max, title);
    for (const value of right ? [away, String(min)] : [low === away ? high : low, away]) await slider.fill(value);
  }
  else { const { choice } = step.answer; await page.locator('.choice').nth(right ? choice : (choice + 1) % step.options!.length).click(); }
  await button(page, 'Kiểm tra').click();
  await page.locator('.feedback').getByText(right ? 'Đúng rồi' : 'Chưa đúng', { exact: true }).waitFor();
}
async function take(page: Page, chapter: string, correct: number, from = 0): Promise<void> {
  for (let i = from; i < 8; i++) { await page.getByText(`câu ${i + 1} trên 8`).waitFor(); await reply(page, chapter, i < correct); if (i < 7) await button(page, 'Câu tiếp theo').click(); }
}

describe('trên bản duyệt', { concurrency: 4 }, () => {
  test('làm trọn 8 câu: không gợi ý, không bỏ qua, không sửa được; nộp xong thấy điểm, bài nên xem lại, rồi mở chương sau', async () => {
    const page = await open(`/hoc/${REVIEW}`, 'hamy.8a', 'dark', { reducedMotion: 'reduce' }, before(REVIEW, 0));
    await page.getByText('Ôn chương 2, câu 1 trên 8. Mỗi câu chỉ trả lời một lần.').waitFor();
    assert.deepEqual([await button(page, 'Xem gợi ý').count(), await button(page, 'Em chưa biết').count(), await button(page, 'Kiểm tra').isDisabled()], [0, 0, true]);
    await reply(page, 'thcs.c2', false);
    assert.equal(await button(page, 'Thử lại').count(), 0);
    const picked = page.locator('.choice[aria-pressed="true"]');
    if (await picked.count()) { const chosen = await picked.innerText(); await page.locator('.choice[aria-pressed="false"]').first().click(); assert.equal(await picked.innerText(), chosen); }
    assert.equal(await lit(page), 1);
    await button(page, 'Câu tiếp theo').click();
    for (let i = 1; i < 8; i++) { await page.getByText(`câu ${i + 1} trên 8`).waitFor(); await reply(page, 'thcs.c2', i > 1); await button(page, i < 7 ? 'Câu tiếp theo' : 'Xem điểm').click(); }
    await page.waitForURL('**/ket-qua');
    await page.getByRole('heading', { name: 'Điểm chương 2: Mô-men và động cơ' }).waitFor();
    // Bài thực hành phía trước chưa có sao nào, nên chỉ có điểm của phần ôn.
    assert.deepEqual(await page.locator('.result-body li').allInnerTexts().then((all) => all.map((one) => one.replace(/\s+/g, ' '))), ['Câu ôn: đúng 6 trên 8 câu 3,0 trên 4', 'Thực hành: đạt 0 trên 3 sao 0,0 trên 6']);
    assert.equal(await page.locator('.score-number strong').innerText(), '3,0');
    assert.ok(await page.locator('.score-revisit a').count() >= 1);
    await page.reload();
    await page.getByText('Câu ôn: đúng 6 trên 8 câu').waitFor();
    await link(page, 'Tiếp tục').click();
    await page.waitForURL('**/lo-trinh');
    await page.locator(`[data-lesson="${NEXT}"][data-status="current"]`).waitFor();
    await page.context().close();
  });
  test('ôn lần nữa kém hơn: điểm giữ lần tốt nhất, và nói rõ lần này đúng mấy câu', async () => {
    const page = await open(`/hoc/${REVIEW}`, 'hamy.8a', 'light', { reducedMotion: 'reduce' }, before(REVIEW, 0));
    await take(page, 'thcs.c2', 8);
    await button(page, 'Xem điểm').click();
    await page.getByText('Câu ôn: đúng 8 trên 8 câu').waitFor();
    assert.equal(await page.locator('.score-revisit').count(), 0, 'đúng hết thì không có gì để xem lại');
    // Phần ôn đã trọn điểm, nên không hứa nâng điểm nữa.
    await link(page, 'Ôn chương lần nữa').click();
    await entered(page);
    await take(page, 'thcs.c2', 3);
    await button(page, 'Xem điểm').click();
    await page.getByText('Câu ôn: lần này đúng 3, lần tốt nhất 8 trên 8 câu').waitFor();
    assert.equal(await page.locator('.score-number strong').innerText(), '4,0');
    await page.context().close();
  });
  test('thoát giữa chừng: hỏi lại, Lộ trình ghi đúng câu đang dở, vào lại là câu đó', async () => {
    const page = await open(`/hoc/${REVIEW}`, 'hamy.8a', 'dark', { reducedMotion: 'reduce' }, before(REVIEW, 0));
    for (let i = 0; i < 2; i++) { await page.getByText(`câu ${i + 1} trên 8`).waitFor(); await reply(page, 'thcs.c2', true); await button(page, 'Câu tiếp theo').click(); }
    await page.getByText('câu 3 trên 8').waitFor();
    const title = await page.locator('h1').innerText();
    await leave(page);
    await page.waitForURL('**/lo-trinh');
    await page.getByText('đang ở bước 3 trên 8').waitFor();
    await page.goto(`${new URL(page.url()).origin}/hoc/${REVIEW}`);
    await entered(page);
    await page.getByText('câu 3 trên 8').waitFor();
    assert.deepEqual([await page.locator('h1').innerText(), await lit(page)], [title, 2]);
    await page.context().close();
  });
  test('trả lời đủ 8 câu rồi đóng trang trước khi nộp: vào lại thì chỉ còn việc xem điểm', async () => {
    const page = await open(`/hoc/${REVIEW}`, 'hamy.8a', 'dark', { reducedMotion: 'reduce' }, before(REVIEW, 0));
    await take(page, 'thcs.c2', 5);
    page.on('dialog', (dialog) => void dialog.accept());
    await page.reload();
    await entered(page);
    await button(page, 'Xem điểm').click();
    await page.getByText('Câu ôn: đúng 5 trên 8 câu').waitFor();
    await page.context().close();
  });
  test('lớp 5: chỉ có lời nhận xét, không có chữ điểm hay con số nào', async () => {
    const page = await open(`/hoc/${KID}`, 'minhan.5a', 'light', { reducedMotion: 'reduce' }, before(KID, 0));
    // Chương 1 của lớp 5 có 6 câu, hai câu còn lại mượn của chương sau.
    for (let i = 0; i < 8; i++) { await page.getByText(`câu ${i + 1} trên 8`).waitFor(); await arrived(page); const slider = page.getByRole('slider'); if (await page.locator('.choice').count()) await page.locator('.choice').first().click(); else await slider.evaluate((el: HTMLInputElement) => { el.focus(); }).then(() => page.keyboard.press('ArrowRight')); await button(page, 'Kiểm tra').click(); await button(page, i < 7 ? 'Câu tiếp theo' : 'Xem kết quả').click(); }
    await page.waitForURL('**/ket-qua');
    await page.getByText('Em đã ôn xong chương Làm quen robot.').waitFor();
    const text = await page.locator('.result').innerText();
    assert.match(text, /^(Hoàn thành tốt|Hoàn thành|Chưa hoàn thành)\n/);
    assert.doesNotMatch(text, /điểm|sao|\d/i);
    assert.deepEqual(await seriousIssues(page), []);
    await page.context().close();
  });
  test('chỉ dùng bàn phím: có kết quả thì con trỏ tới nút kế tiếp, sang câu mới thì về đầu câu', async () => {
    const page = await open(`/hoc/${REVIEW}`, 'hamy.8a', 'dark', { reducedMotion: 'reduce' }, before(REVIEW, 0));
    await arrived(page);
    await page.locator('.choice').first().focus();
    await page.keyboard.press('Enter');
    await button(page, 'Kiểm tra').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.textContent === 'Câu tiếp theo');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.tagName === 'H1' && document.body.textContent?.includes('câu 2 trên 8'));
    await page.context().close();
  });
  for (const [name, viewport] of [['điện thoại', { width: 390, height: 844 }], ['máy tính bảng', { width: 820, height: 1000 }], ['laptop thấp', { width: 1366, height: 650 }]] as const) for (const theme of ['dark', 'light'] as const) test(`hai màn không tràn ngang, nút luôn thấy, không lỗi tiếp cận: ${name}, ${theme}`, async () => {
    const page = await open(`/hoc/${REVIEW}`, 'hamy.8a', theme, { viewport, reducedMotion: 'reduce' }, before(REVIEW, 0));
    const fits = async (): Promise<void> => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      assert.deepEqual(await seriousIssues(page), []);
    };
    await reply(page, 'thcs.c2', false);
    await fits();
    assert.ok((await button(page, 'Câu tiếp theo').boundingBox())!.y < viewport.height - 40);
    await button(page, 'Câu tiếp theo').click();
    await take(page, 'thcs.c2', 6, 1);
    await button(page, 'Xem điểm').click();
    await page.locator('.score-revisit').waitFor();
    await fits();
    if (viewport.width > 720) { const box = (await link(page, 'Tiếp tục').boundingBox())!; assert.ok(box.y + box.height <= viewport.height, 'nút Tiếp tục nằm trong màn'); }
    await page.context().close();
  });
});

describe('với máy chủ', { concurrency: 4 }, () => {
  let stage: Stage;
  beforeAll(async () => { stage = await openStage('dist-may-chu'); });
  after(() => stage?.close());

  interface Server { down: 'answers' | 'finish' | 'signedOut' | 'gone' | null; /** Nhận câu trả lời rồi mà lời đáp bị mất. */ lost: boolean; id: string; answered: ReviewAnswer[]; provisional: boolean; score: number; calls: string[] }
  const CHAPTER = 'thcs.c2';
  async function begin(student: Student = 'hamy.8a', options: BrowserContextOptions = {}): Promise<{ page: Page; server: Server }> {
    const server: Server = { down: null, lost: false, id: 'on-1', answered: [], provisional: false, score: 7, calls: [] };
    const page = await pageOf(stage, null, 'dark', { reducedMotion: 'reduce', ...options });
    let finished = false;
    const me = { id: '1', displayName: 'Nguyễn Hà My', username: student, role: 'student', school: { code: 'THU', name: 'Trường' }, class: { id: '1', name: '8A', grade: 8, level: 'thcs' }, settings: { theme: 'dark', textSize: 'normal', motion: 'reduced', sound: 'off' }, mustChangePassword: false, seen: ['welcome', 'tour'] };
    const progress = (): Progress => ({ survey: null, level: 'thcs', contentVersion: '1', next: { lessonId: finished ? NEXT : REVIEW, stepIndex: 0, steps: 8, skipped: [] }, lessons: { [REVIEW]: { status: finished ? 'done' : 'current', stars: null }, [NEXT]: { status: finished ? 'current' : 'locked', stars: null } }, streak: { days: 0, today: false, week: Array(7).fill(false) as boolean[] }, xp: 0, chapters: { [CHAPTER]: finished ? { correct: 6, questions: 8, stars: 2, maxStars: 3, score: server.score, label: String(server.score.toFixed(1)).replace('.', ','), provisional: server.provisional } : { correct: null, questions: 8, stars: 2, maxStars: 3, score: null, label: 'Chưa có điểm' } } });
    const review = (): Review => ({ id: server.id, chapterId: CHAPTER, questions: Array.from({ length: 8 }, (_, i) => ({ id: `${server.id}-${i}`, title: `Câu số ${i + 1} của ${server.id}`, widget: { type: 'none' }, options: ['Một', 'Hai', 'Ba'] })), answered: server.answered });
    const no = (status: number, code: string) => ({ status, json: { error: { code, message: '' } } });
    await page.route('**/api/v1/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/me')) return route.fulfill({ json: me });
      if (path.endsWith('/progress')) { server.calls.push('progress'); return route.fulfill({ json: progress() }); }
      if (path.endsWith('/reviews')) { server.calls.push('start'); return route.fulfill({ json: review() }); }
      if (server.down === 'signedOut') return route.fulfill(no(401, 'UNAUTHENTICATED'));
      if (path.endsWith('/answers')) {
        server.calls.push('answer');
        if (server.down === 'answers') return route.abort();
        if (server.down === 'gone') { Object.assign(server, { down: null, id: 'on-2', answered: [] }); return route.fulfill(no(404, 'NOT_FOUND')); }
        const { questionId, answer } = route.request().postDataJSON() as { questionId: string; answer: number };
        let result = server.answered.find((one) => one.questionId === questionId);
        if (!result) { result = { questionId, answer, correct: answer === 0, explanation: answer === 0 ? 'Đúng vì vậy.' : 'Sai vì vậy.' }; server.answered.push(result); }
        if (server.lost) { server.lost = false; return route.abort(); }
        return route.fulfill({ json: result });
      }
      server.calls.push('finish');
      if (server.down === 'finish') return route.abort();
      finished = true;
      return route.fulfill({ json: { correct: 6, weakLessons: ['thcs.c2.b1'], progress: progress() } satisfies ReviewFinish });
    });
    await page.goto(`${stage.origin}/hoc/${REVIEW}`);
    await entered(page);
    return { page, server };
  }
  const say = async (page: Page, option: string): Promise<void> => { await button(page, option).click(); await button(page, 'Kiểm tra').click(); };
  const answerAll = async (page: Page): Promise<void> => { for (let i = 0; i < 8; i++) { await page.getByText(`câu ${i + 1} trên 8`).waitFor(); await arrived(page); await say(page, 'Một'); if (i < 7) await button(page, 'Câu tiếp theo').click(); } };

  test('mất mạng lúc trả lời: báo rõ, câu đã chọn còn nguyên, có mạng bấm Thử lại là được', async () => {
    const { page, server } = await begin();
    server.down = 'answers';
    await say(page, 'Hai');
    await page.getByText('Chưa gửi được câu trả lời').waitFor();
    assert.equal(await page.locator('.choice[aria-pressed="true"]').innerText(), 'Hai');
    assert.equal(await lit(page), 0);
    await button(page, 'Thử lại').click();
    await page.getByText('Chưa gửi được câu trả lời').waitFor();
    server.down = null;
    await button(page, 'Thử lại').click();
    await page.getByText('Sai vì vậy.').waitFor();
    await page.context().close();
  });
  test('máy chủ đã nhận mà lời đáp bị mất: đổi câu khác rồi gửi lại thì màn hiện đúng câu máy chủ giữ', async () => {
    const { page, server } = await begin();
    server.lost = true;
    await say(page, 'Hai');
    await page.getByText('Chưa gửi được câu trả lời').waitFor();
    await say(page, 'Một');
    await page.getByText('Sai vì vậy.').waitFor();
    assert.equal(await page.locator('.choice[aria-pressed="true"]').innerText(), 'Hai');
    await page.context().close();
  });
  test('đã đăng xuất ở tab khác: mời đăng nhập lại ở tab mới, quay về bấm Thử lại là tiếp tục', async () => {
    const { page, server } = await begin();
    server.down = 'signedOut';
    await say(page, 'Một');
    await page.getByText('Em đã đăng xuất').waitFor();
    assert.equal(await link(page, 'Đăng nhập lại').getAttribute('target'), '_blank');
    server.down = null;
    await button(page, 'Thử lại').click();
    await page.getByText('Đúng vì vậy.').waitFor();
    await page.context().close();
  });
  test('ngân hàng vừa đổi câu: tự mở lần ôn mới, học sinh không bị kẹt', async () => {
    const { page, server } = await begin();
    server.down = 'gone';
    await say(page, 'Một');
    await page.getByRole('heading', { name: 'Câu số 1 của on-2' }).waitFor();
    await say(page, 'Một');
    await page.getByText('Đúng vì vậy.').waitFor();
    await page.context().close();
  });
  test('bấm dồn: mỗi câu chỉ gửi một lần, không nhảy qua câu nào, chỉ nộp một lần', async () => {
    const { page, server } = await begin();
    const twice = (name: string): Promise<void> => page.evaluate((label) => { const found = [...document.querySelectorAll('button')].find((one) => one.textContent === label)!; found.click(); found.click(); }, name);
    for (let i = 0; i < 8; i++) { await page.getByText(`câu ${i + 1} trên 8`).waitFor(); await arrived(page); await button(page, 'Một').click(); await twice('Kiểm tra'); await page.getByText('Đúng vì vậy.').waitFor(); await twice(i < 7 ? 'Câu tiếp theo' : 'Xem điểm'); }
    await page.waitForURL('**/ket-qua');
    assert.deepEqual([server.calls.filter((call) => call === 'answer').length, server.calls.filter((call) => call === 'finish').length], [8, 1]);
    await page.context().close();
  });
  test('mất mạng lúc nộp: báo chưa nộp được, Thử lại thì ra điểm; Ôn lần nữa là một lần ôn mới', async () => {
    const { page, server } = await begin();
    await answerAll(page);
    server.down = 'finish';
    await button(page, 'Xem điểm').click();
    await page.getByText('Chưa nộp được bài ôn').waitFor();
    server.down = null;
    await button(page, 'Thử lại').click();
    await page.getByRole('heading', { name: 'Điểm chương 2: Mô-men và động cơ' }).waitFor();
    Object.assign(server, { id: 'on-3', answered: [] });
    await link(page, 'Ôn lần nữa để nâng điểm').click();
    await page.getByRole('heading', { name: 'Câu số 1 của on-3' }).waitFor();
    await page.context().close();
  });
  test('còn bài thực hành đang chấm lại: ghi Điểm tạm, chấm xong thì điểm tự đổi, và thôi hỏi máy chủ', async () => {
    const { page, server } = await begin();
    server.provisional = true;
    await answerAll(page);
    await button(page, 'Xem điểm').click();
    await page.getByRole('status').getByText('Điểm tạm.').waitFor();
    assert.equal(await page.locator('.score-number strong').innerText(), '7,0');
    assert.deepEqual(await seriousIssues(page), []);
    // Tải lại trang thì vẫn phải tự hỏi tiếp.
    await page.reload();
    await page.getByRole('status').getByText('Điểm tạm.').waitFor();
    Object.assign(server, { provisional: false, score: 5 });
    await page.locator('.score-number strong').getByText('5,0').waitFor();
    assert.equal(await page.getByText('Điểm tạm.').count(), 0);
    const asked = server.calls.length;
    await page.waitForTimeout(3500);
    assert.equal(server.calls.length, asked);
    await page.context().close();
  });
  test('mở thẳng màn điểm khi chưa nộp: về bài ôn', async () => {
    const { page } = await begin();
    await page.goto(`${stage.origin}/hoc/${REVIEW}/ket-qua`);
    await entered(page);
    await page.getByText('câu 1 trên 8').waitFor();
    await page.context().close();
  });
});

checkQuiet();
