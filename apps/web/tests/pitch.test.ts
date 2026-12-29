/** Tài khoản demo đi giới thiệu, khóa Playground tới khi học hết, và lời mời vào chơi. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { allDone, arrived, button, entered, onward, seriousIssues, stepsOf, withStage } from './helpers.ts';
import { robotLab } from './robot-lab.ts';

const { stage, open, checkQuiet } = withStage(), { ready, write, run, foot } = robotLab(stage, open), CALM = { reducedMotion: 'reduce' } as const;
const saved = (page: Page): Promise<any> => page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!));
/** Đánh dấu học sinh demo đã xong các bài này. */
const pass = (page: Page, user: string, lessons: string[]): Promise<void> => page.evaluate(([who, ids]) => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.learned[who] = { done: Object.fromEntries(ids.map((id) => [id, id.endsWith('b1') ? null : 2])), steps: {}, attempts: {}, days: [], xp: {} }; localStorage.setItem(key, JSON.stringify(all)); }, [user, lessons] as const);

describe('đi giới thiệu', { concurrency: 3 }, () => {
  for (const [level, user, title, lessons, you] of [
    ['Tiểu học', 'demo.5a', 'Gia Bảo', ['lop5.c1.b1', 'lop5.c4.b2', 'lop5.c5.b3'], 'Em'],
    ['THCS', 'demo.8a', 'Khánh Linh', ['thcs.c1.b1', 'thcs.c1.b3', 'thcs.c5.b2'], 'Em'],
    ['THPT', 'demo.11b', 'Minh Khôi', ['thpt.c1.b1', 'thpt.c1.b3', 'thpt.c3.b3'], 'Bạn'],
  ] as const) test(`demo ${level}: chào, hướng dẫn, ba bài ngắn, mời vào chơi, tới xưởng lắp robot; bấm lại thì từ đầu`, async () => {
    const page = await open('/dang-nhap', null, 'light', CALM);
    await button(page, level).click();
    await page.getByRole('heading', { name: `Chào ${title}!` }).waitFor();
    await button(page, 'Bỏ qua').click();
    await page.locator('.tour').waitFor();
    await button(page, 'Bỏ qua').click();
    for (const [nth, id] of lessons.entries()) {
      await page.locator(`.current a[href="/hoc/${id}"]`).waitFor();
      assert.equal(await page.locator('.invite').count(), 0, 'chưa xong thì chưa mời');
      if (!nth) { await page.goto(new URL('/playground', page.url()).href); await page.getByRole('heading', { name: 'Playground còn khóa' }).waitFor(); }
      await pass(page, user, lessons.slice(0, nth + 1));
      await page.goto(new URL('/', page.url()).href);
    }
    const invite = page.getByRole('dialog', { name: `${you} học xong hết rồi!` });
    await invite.getByText(`${you} có muốn vào chơi với robot không?`).waitFor();
    assert.deepEqual(await seriousIssues(page), []);
    await button(page, 'Vào chơi luôn').click();
    await page.getByRole('heading', { name: 'Tự tay lắp robot' }).waitFor();
    await page.goto(new URL('/lo-trinh', page.url()).href);
    await page.locator('.path-star[data-status="done"]').first().waitFor();
    assert.equal(await page.locator('.path-star:not([data-status="done"])').count(), 0, 'xong ba bài thì bài nào cũng mở');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.invite').count(), 0, 'chỉ mời một lần');
    // Buổi giới thiệu sau: đăng xuất rồi bấm lại, mọi thứ về như chưa từng dùng.
    await page.evaluate((who) => { localStorage.setItem(`mybirobot.lap-robot.${who}`, '{}'); sessionStorage.setItem(`mybirobot.nhap.${who}.x`, '1'); localStorage.setItem('mybirobot.playground.hamy.8a', '{"best":{}}'); }, user);
    await page.goto(new URL('/tai-khoan', page.url()).href);
    await button(page, 'Đăng xuất').click();
    await button(page, level).click();
    await page.getByRole('heading', { name: `Chào ${title}!` }).waitFor();
    const now = await saved(page), left = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]);
    assert.deepEqual([now.learned[user], now.seen[user], left.filter((key) => key.includes(user)), left.includes('mybirobot.playground.hamy.8a')], [undefined, [], [], true]);
    await page.context().close();
  });
  test('học sinh đang học dở: Playground khóa ở mọi địa chỉ, nói còn bao nhiêu bài, thanh trên có ổ khóa; học hết thì ổ khóa mất', async () => {
    const page = await open('/', 'hamy.8a', 'dark', CALM);
    await page.locator('.nav-lock').waitFor();
    for (const path of ['/playground', '/playground/choi/race', '/playground/trang-tri', '/playground/lap-robot']) { await page.goto(new URL(path, page.url()).href); await page.getByRole('heading', { name: 'Playground còn khóa' }).waitFor(); }
    const { done } = (await saved(page)).learned['hamy.8a'] ?? { done: {} }, bar = page.getByRole('progressbar', { name: 'Số bài đã xong' });
    const [now, all] = [Number(await bar.getAttribute('aria-valuenow')), Number(await bar.getAttribute('aria-valuemax'))];
    assert.ok(now > 0 && now < all && now >= Object.keys(done).length);
    await page.getByText(`Còn ${all - now} bài nữa`).waitFor();
    assert.deepEqual(await seriousIssues(page), []);
    await page.getByRole('link', { name: 'Về học tiếp' }).click();
    await page.locator('.deck').waitFor();
    await page.context().close();
    const other = await open('/', 'hamy.8a', 'dark', CALM, allDone('hamy.8a'));
    await other.locator('.deck').waitFor();
    assert.equal(await other.locator('.nav-lock').count(), 0);
    await other.context().close();
  });
  test('thanh trên ở màn hẹp: chữ thu lại nhưng đủ bốn biểu tượng và ổ khóa, không tràn ngang', async () => {
    for (const width of [320, 390, 768, 1280]) {
      const page = await open('/', 'hamy.8a', 'light', { ...CALM, viewport: { width, height: 700 } });
      await page.locator('.nav-lock').waitFor();
      const icons = await page.locator('.topbar nav .nav-icon > svg:first-child').evaluateAll((all) => all.map((one) => one.getBoundingClientRect().width));
      assert.deepEqual([icons.length, icons.every((size) => size >= 17), (await page.locator('.nav-lock').boundingBox())?.width], [4, true, 13], `${width} px`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${width} px`);
      await page.context().close();
    }
  });
  test('vào Playground: hình robot bước đi hiện ngay khi bấm, không có lúc nào trống, xong thì mở ra màn đã sẵn sàng', async () => {
    const page = await open('/lo-trinh', 'hamy.8a', 'dark', {}, allDone('hamy.8a'));
    const { late, blank, ready } = await page.evaluate(async () => {
      const frame = (): Promise<number> => new Promise(requestAnimationFrame), has = (what: string): boolean => !!document.querySelector(what);
      document.querySelector<HTMLElement>('a[href="/playground"]')!.click();
      let late = 0, blank = 0;
      while (!has('.walk')) { await frame(); late++; }
      while (has('.walk')) { if (!has('.walk[role="status"] .walk-robot')) blank++; await frame(); }
      return { late, blank, ready: has('.gate-room main') && !has('.gate-room[inert]') && !has('.gate-room [data-loading]') };
    });
    assert.ok(late <= 3, `hiện sau ${late} khung hình`);
    assert.deepEqual([blank, ready], [0, true]);
    await page.context().close();
  });
  test('chọn bài cuối ở màn hẹp: nút Hoặc học nằm gọn trong thẻ', async () => {
    for (const width of [320, 390]) {
      const page = await open('/dang-nhap', null, 'light', { ...CALM, viewport: { width, height: 844 } });
      await button(page, 'Tiểu học').click();
      await page.locator('.welcome').waitFor();
      await pass(page, 'demo.5a', ['lop5.c1.b1', 'lop5.c4.b2']);
      await page.evaluate(() => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.seen['demo.5a'] = ['welcome', 'tour']; localStorage.setItem(key, JSON.stringify(all)); });
      await page.goto(new URL('/', page.url()).href);
      const right = (what: string): Promise<number> => page.locator(what).evaluate((one) => one.getBoundingClientRect().right);
      await page.getByRole('link', { name: 'Hoặc học: Điều gì làm robot ngã?' }).waitFor();
      assert.ok(await right('.current-other') <= await right('.current .current-text') + 0.5, `${width} px`);
      await page.context().close();
    }
  });
  test('để sau thì đóng lại và không mời nữa, kể cả sau khi tải lại trang; phím Esc cũng vậy', async () => {
    for (const leave of [(page: Page) => button(page, 'Để sau').click(), (page: Page) => page.keyboard.press('Escape')]) {
      const page = await open('/tai-khoan', 'quanghuy.11b', 'light', CALM, allDone('quanghuy.11b'));
      await page.evaluate(() => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.seen = { 'quanghuy.11b': ['welcome', 'tour'] }; localStorage.setItem(key, JSON.stringify(all)); });
      await page.goto(new URL('/lo-trinh', page.url()).href);
      await page.getByRole('dialog').waitFor();
      await leave(page);
      await page.getByRole('dialog').waitFor({ state: 'detached' });
      await page.reload();
      await page.locator('.path-star').first().waitFor();
      await page.waitForTimeout(300);
      assert.equal(await page.locator('.invite').count(), 0);
      await page.context().close();
    }
  });
});
test('Trang chủ: lọc theo chủ đề, ghép với loại bài; bấm lần nữa thì bỏ lọc; không có bài nào hợp thì nói rõ', async () => {
  const page = await open('/', 'quanghuy.11b', 'light', CALM), chip = (name: string) => page.locator('.topics').getByRole('button', { name, exact: true }), rows = page.locator('.lesson-row');
  await chip('Học tăng cường').click();
  assert.equal(await rows.count(), 13);
  assert.equal(await page.getByText('Bộ điều khiển PD', { exact: true }).count(), 0);
  await page.locator('.filters [data-kind="lab2d"]').click();
  assert.equal(await rows.count(), 3);
  await chip('Khớp và cơ thể').waitFor({ state: 'detached' });
  await chip('Lực và động cơ').click();
  await page.getByText('Chưa có bài nào hợp cả hai thẻ đang chọn.').waitFor();
  assert.deepEqual(await seriousIssues(page), []);
  await chip('Lực và động cơ').click();
  assert.ok(await rows.count() >= 4);
  await page.context().close();
});

const num = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } });
type Block = { type: string; inputs?: object; fields?: object };
/** Chương trình khối đã ghép xong, để dở trong máy như khi học sinh tải lại trang. Kéo thả khối có kiểm thử riêng ở lab3d-blocks. */
const blocks = async (page: Page, user: string, id: string, ...list: Block[]): Promise<void> => {
  // Phòng mở xong mới đặt, nếu không thì lúc mở nó ghi đè bản trống.
  await ready(page);
  const chain = [{ type: 'robot_start' }, ...list].reduceRight<object | null>((next, block) => ({ ...block, ...(next && { next: { block: next } }) }), null);
  await page.evaluate(([key, draft]) => sessionStorage.setItem(key!, draft!), [`mybirobot.nhap.${user}.${id}`, JSON.stringify({ kind: 'lab3d', mode: 'blocks', workspace: { blocks: { languageVersion: 0, blocks: [{ x: 20, y: 20, ...chain }] } } })]);
  page.once('dialog', (box) => void box.accept());
  await page.reload();
  await ready(page);
};
const theory = async (page: Page, id: string): Promise<void> => {
  const steps = stepsOf(id);
  for (const [nth, step] of steps.entries()) {
    await page.getByRole('heading', { level: 1, name: step.title }).waitFor();
    await arrived(page);
    if ('min' in step.answer) await page.getByRole('slider').fill(String(step.answer.min)); else await button(page, step.options![step.answer.choice]!).click();
    await button(page, 'Kiểm tra').click();
    await page.getByText('Đúng rồi').waitFor();
    await button(page, nth === steps.length - 1 ? 'Hoàn thành bài' : 'Tiếp tục').click();
  }
};
const submit = async (page: Page): Promise<void> => { await button(page, 'Nộp bài').click().catch(async () => assert.fail(await page.locator('main').innerText())); await page.waitForURL('**/ket-qua'); await page.getByRole('link', { name: 'Tiếp tục' }).click(); };
const robot = async (page: Page): Promise<void> => { await run(page); await page.getByRole('button', { name: 'Nộp bài' }).waitFor().catch(async () => assert.fail(await foot(page))); await submit(page); };
const teach = async (page: Page): Promise<void> => { await page.getByRole('button', { name: /^(Huấn luyện|Dạy con lắc)$/ }).click(); await submit(page); };
const go = (DISTANCE: number): Block => ({ type: 'robot_move', inputs: { DISTANCE: num(DISTANCE) } }), turn = (ANGLE: number): Block => ({ type: 'robot_turn', inputs: { ANGLE: num(ANGLE) } });
const ROUTES: [string, string, [string, (page: Page) => Promise<void>][]][] = [
  ['Tiểu học', 'demo.5a', [
    ['lop5.c1.b1', (page) => theory(page, 'lop5.c1.b1')],
    ['lop5.c4.b2', async (page) => { await blocks(page, 'demo.5a', 'lop5.c4.b2', go(100), turn(90), go(100)); await robot(page); }],
    ['lop5.c5.b3', async (page) => { await button(page, 'Hướng lên trên').click(); await teach(page); }],
    ['lop5.c5.b4', async (page) => { await blocks(page, 'demo.5a', 'lop5.c5.b4', go(150)); await robot(page); }],
  ]],
  ['THCS', 'demo.8a', [
    ['thcs.c1.b1', (page) => theory(page, 'thcs.c1.b1')],
    ['thcs.c1.b3', async (page) => { const joint = (JOINT: string, ANGLE: number): Block => ({ type: 'leg_joint', fields: { JOINT }, inputs: { ANGLE: num(ANGLE) } }); await blocks(page, 'demo.8a', 'thcs.c1.b3', joint('left_hip_pitch', -45), joint('left_knee', -80)); await robot(page); }],
    ['thcs.c5.b2', async (page) => { for (const [name, value] of [['Hướng lên trên', '1'], ['Quay nhanh', '0.2'], ['Dùng nhiều lực', '0.1']] as const) await page.getByRole('slider', { name }).fill(value); await teach(page); }],
    ['thcs.c5.b3', async (page) => { await blocks(page, 'demo.8a', 'thcs.c5.b3', { type: 'robot_velocity', inputs: { FORWARD: num(50), TURN: num(0) } }, { type: 'robot_wait', inputs: { SECONDS: num(8) } }, { type: 'robot_stop' }); await robot(page); }],
  ]],
  ['THPT', 'demo.11b', [
    ['thpt.c1.b1', (page) => theory(page, 'thpt.c1.b1')],
    ['thpt.c1.b3', async (page) => { await ready(page); await write(page, 'await robot.start();\nfor (let i = 0; i < 4; i++) {\n  await robot.moveBy(0.5);\n  await robot.turnBy(Math.PI / 2);\n}'); await robot(page); }],
    ['thpt.c3.b3', teach],
    ['thpt.c5.b2', async (page) => {
      await page.getByRole('group', { name: 'Policy này yếu nhất ở điểm nào?' }).getByRole('button', { name: 'Tín hiệu chậm' }).click();
      await button(page, 'Câu tiếp theo').click();
      for (const [row, level] of [['Độ bám của sàn', '0,1'], ['Tín hiệu chậm', '30 ms'], ['Độ cứng khớp', '60%'], ['Đeo thêm', '8 kg']] as const) await page.getByLabel(`${row}: ngã từ mức`).selectOption({ label: level });
      await button(page, 'Câu tiếp theo').click();
      await page.getByRole('textbox', { name: 'Bạn kết luận gì về policy này?' }).fill('Chậm 30 ms là ngã.');
      await submit(page);
    }],
  ]],
];
/** Học thật ba bài, mỗi bài đều bấm vào từ Trang chủ như người đi giới thiệu. Bài cuối chọn 2D hoặc 3D. */
describe('đi giới thiệu, học thật', { concurrency: 3 }, () => {
  for (const [level, user, all] of ROUTES) for (const pick of [2, 3]) test(`demo ${level}: học xong ba bài, bài cuối ${pick === 2 ? '2D' : '3D'}, thì được mời, vào tới xưởng lắp robot`, async () => {
    const route = [all[0]!, all[1]!, all[pick]!];
    const page = await open('/dang-nhap', null, 'dark', CALM);
    page.setDefaultTimeout(30_000);
    await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await button(page, level).click();
    for (const screen of ['.welcome', '.tour']) { await page.locator(screen).waitFor(); await button(page, 'Bỏ qua').click(); }
    for (const [nth, [id, learn]] of route.entries()) {
      if (nth) await page.goto(new URL('/', page.url()).href);
      await page.locator('.current a.button').first().waitFor();
      assert.equal(await page.locator('.current a.button').count(), nth === 2 ? 2 : 1, 'chỉ bài cuối có hai lựa chọn');
      await page.locator(`.current a[href="/hoc/${id}"]`).click();
      await entered(page);
      await learn(page);
      await onward(page);
      assert.ok(id in (await saved(page)).learned[user].done, id);
    }
    await button(page, 'Vào chơi luôn').click();
    await page.waitForURL('**/playground');
    await page.context().close();
  });
});
checkQuiet();
