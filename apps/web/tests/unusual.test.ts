/** Những chuyện không ai làm theo bài: dữ liệu hỏng, địa chỉ lạ, mất mạng, bấm dồn, hai tab, code phá. Cần `npm run build:review` trước. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { arrived, before, button, entered, pageOf, seriousIssues, stepsOf, withStage, type Student } from './helpers.ts';
import { robotLab } from './robot-lab.ts';

const { stage, open, checkQuiet } = withStage();
const KEY = 'mybirobot.ban-duyet', LESSON = 'thcs.c2.b2', FIRST = 'thcs.c1.b1', steps = stepsOf(LESSON), LAST = steps.length - 1;

/** Trang không bị soi console, cho những lúc trình duyệt tự ghi lỗi mạng hoặc trang đang hỏng thật. */
async function openLoose(path: string, ...options: [Student | null, ...unknown[]]): Promise<Page> {
  const page = await pageOf(stage(), ...(options as [Student | null]));
  await page.goto(stage().origin + path);
  return page;
}
/** Thay cả phần dữ liệu đã lưu rồi mở lại trang. */
async function openWith(saved: string, path: string): Promise<Page> {
  const page = await open('/', 'hamy.8a');
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [KEY, saved]);
  await page.goto(stage().origin + path);
  return page;
}
const learnedBy = (page: Page, student: Student): Promise<any> => page.evaluate(([key, name]) => JSON.parse(localStorage.getItem(key!)!).learned[name!], [KEY, student]);
const totalXp = async (page: Page): Promise<number> => (Object.values((await learnedBy(page, 'hamy.8a')).xp) as number[]).reduce((sum, xp) => sum + xp, 0);

/** Trả lời đúng câu đang mở rồi bấm nút đi tiếp. */
async function answer(page: Page, index: number, onward: 'Tiếp tục' | 'Hoàn thành bài'): Promise<void> {
  const step = steps[index]!;
  await page.getByRole('heading', { level: 1, name: step.title }).waitFor();
  await arrived(page);
  if ('min' in step.answer) await page.getByRole('slider').fill(String(step.answer.min)); else await button(page, step.options![step.answer.choice]!).click();
  await button(page, 'Kiểm tra').click();
  await button(page, onward).click();
}

describe('dữ liệu đã lưu bị hỏng', { concurrency: 4 }, () => {
  for (const [name, saved] of [['cắt giữa chừng', '{"user":"hamy.8a","lear'], ['chỉ có dấu cách', ' '], ['là một chữ', '"x"'], ['của tài khoản không còn', '{"user":"ma.9z","settings":{},"learned":{}}']] as const) test(`${name}: về màn Đăng nhập, không trắng màn`, async () => {
    const page = await openWith(saved, '/lo-trinh');
    await page.getByRole('heading', { name: 'Vào học' }).waitFor();
    await page.context().close();
  });
  for (const [step, shown] of [[999, stepsOf(FIRST).at(-1)!], [-5, stepsOf(FIRST)[0]!]] as const) test(`câu đang dở là ${step}: mở câu gần nhất có thật`, async () => {
    const page = await openWith(JSON.stringify({ user: 'hamy.8a', settings: {}, learned: { 'hamy.8a': { done: {}, steps: { [FIRST]: step } } } }), `/hoc/${FIRST}`);
    await entered(page);
    await page.getByRole('heading', { level: 1, name: shown.title }).waitFor();
    await page.context().close();
  });
});

describe('gõ thẳng địa chỉ lạ', { concurrency: 4 }, () => {
  // Hai tên giữa có sẵn trong mọi object của JavaScript, tra bảng cẩu thả là thấy "có".
  for (const path of ['/khong-co', '/hoc/', '/hoc/khong-co', '/hoc/constructor', '/hoc/__proto__', '/hoc/THCS.C2.B2', '/hoc/lop5.c1.b1', '/hoc/khong-co/ket-qua']) test(`${path}: báo không tìm thấy và có đường về`, async () => {
    const page = await open(path, 'hamy.8a');
    await page.getByRole('heading', { name: 'Không tìm thấy trang này' }).waitFor();
    assert.equal(await page.getByRole('link', { name: /^Về (Lộ trình|Trang chủ)$/ }).count(), 1);
    await page.context().close();
  });
  test('bài còn khóa: không mở được câu hỏi, cũng không ghi gì vào tiến độ', async () => {
    const page = await open('/hoc/thcs.c2.b4', 'hamy.8a', 'dark', {}, before(LESSON, 0));
    await page.getByRole('link', { name: 'Về Lộ trình' }).waitFor();
    assert.equal(await page.locator('.player, .lab, [role=slider]').count(), 0);
    const { done, steps: at } = await learnedBy(page, 'hamy.8a');
    assert.deepEqual(['thcs.c2.b4' in done, 'thcs.c2.b4' in at], [false, false]);
    await page.context().close();
  });
});

describe('tải bài học bị trục trặc thì báo, có mạng lại thì thử lại được', { concurrency: 4 }, () => {
  for (const [name, how] of [
    ['mất mạng', (route) => route.abort()],
    ['máy chủ báo lỗi 500', (route) => route.fulfill({ status: 500, body: 'hỏng' })],
    ['mạng trường trả về trang đăng nhập wifi', (route) => route.fulfill({ contentType: 'text/html', body: '<html>Đăng nhập wifi</html>' })],
    ['tệp bị cắt giữa chừng', (route) => route.fulfill({ contentType: 'application/json', body: '{"id":"thcs' })],
  ] as [string, Parameters<Page['route']>[1]][]) test(name, async () => {
    const page = await pageOf(stage(), 'hamy.8a'), broken: string[] = [];
    page.on('pageerror', ({ message }) => broken.push(message));
    await page.route('**/lessons/*.json', how);
    await page.goto(`${stage().origin}/hoc/${LESSON}`);
    await page.getByText('Chưa tải được trang này').waitFor();
    await page.unroute('**/lessons/*.json');
    await button(page, 'Thử lại').click();
    await page.getByRole('heading', { level: 1, name: steps[2]!.title }).waitFor();
    assert.deepEqual(broken, []);
    await page.context().close();
  });
});

/** Làm xong bài con lắc của lớp 5 rồi nhấp đúp Nộp bài. held: giữ mỗi cú bấm bao lâu, ms. */
async function submitTwice(held: number): Promise<void> {
  const page = await open('/hoc/lop5.c5.b3', 'minhan.5a', 'dark', { reducedMotion: 'reduce' }, before('lop5.c5.b3', 0));
  try {
    await button(page, 'Hướng lên trên').click();
    await button(page, 'Dạy con lắc').click();
    await button(page, 'Nộp bài').waitFor({ timeout: 30_000 });
    await button(page, 'Nộp bài').dblclick({ delay: held });
    await page.waitForURL('**/ket-qua');
    // Lần nộp thứ hai, nếu có, về sau lần đầu và ghi đè kết quả.
    await page.waitForTimeout(600);
    await page.getByRole('link', { name: 'Tiếp tục' }).click();
    await page.locator('.finish-xp, .finish-had').waitFor();
    assert.equal(await page.getByRole('status').getByText('Được cộng 60 XP.').count(), 1, 'màn kết thúc phải báo 60 XP vừa được cộng');
  } finally { await page.context().close(); }
}

describe('bấm dồn và nhiều tab', { concurrency: 5 }, () => {
  for (const right of [true, false]) test(`nhấp đúp Kiểm tra khi ${right ? 'đúng' : 'sai'}: ghi một lượt, không nhảy qua dải phản hồi`, async () => {
    const page = await open(`/hoc/${LESSON}`, 'hamy.8a', 'dark', {}, before(LESSON, LAST - 1)), step = steps[LAST - 1]!, { choice } = step.answer as { choice: number };
    await arrived(page);
    await button(page, step.options![right ? choice : (choice + 1) % step.options!.length]!).click();
    await button(page, 'Kiểm tra').dblclick({ delay: 60 });
    await button(page, right ? 'Tiếp tục' : 'Thử lại').waitFor();
    await page.waitForTimeout(500);
    assert.equal(await button(page, right ? 'Tiếp tục' : 'Thử lại').count(), 1);
    assert.equal((await learnedBy(page, 'hamy.8a')).attempts[LESSON].length, LAST);
    await page.context().close();
  });
  test('bấm dồn Hoàn thành bài: chỉ xong một lần, XP đúng', async () => {
    const page = await open(`/hoc/${LESSON}`, 'hamy.8a', 'dark', {}, before(LESSON, LAST)), { options, answer: last } = steps[LAST]!;
    await arrived(page);
    await button(page, options![(last as { choice: number }).choice]!).click();
    await button(page, 'Kiểm tra').click();
    const pages = await page.evaluate(() => history.length);
    await button(page, 'Hoàn thành bài').evaluate((el: HTMLButtonElement) => { el.click(); el.click(); el.click(); });
    await page.waitForURL('**/xong');
    await page.getByRole('status').getByText('Được cộng 10 XP.').waitFor({ state: 'attached' });
    assert.equal(await totalXp(page), 10);
    // Xong hai lần thì lịch sử có hai màn kết thúc, bấm Quay lại sẽ gặp lại nó.
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => history.length) - pages, 0, 'màn kết thúc thay chỗ bài, không thêm trang');
    assert.equal(await page.evaluate(() => ((window as any).navigation.entries() as { url: string }[]).filter(({ url }) => url.endsWith('/xong')).length), 1);
    await page.context().close();
  });
  for (const held of [0, 60]) test(`nhấp đúp Nộp bài, mỗi cú giữ ${held} ms: màn kết thúc báo đủ XP`, () => submitTwice(held));
  test('học cùng một bài ở hai tab: XP không cộng hai lần, tiến độ của tab kia không mất', async () => {
    const one = await open(`/hoc/${LESSON}`, 'hamy.8a', 'dark', {}, before(LESSON, LAST - 1)), two = await one.context().newPage();
    await two.goto(`${stage().origin}/hoc/${LESSON}`);
    await entered(two);
    // Tab nằm dưới thì trình duyệt ngừng chạy chuyển động, nên đưa lên trước như người dùng.
    for (const page of [one, two]) { await page.bringToFront(); await answer(page, LAST - 1, 'Tiếp tục'); }
    for (const page of [one, two]) { await page.bringToFront(); await answer(page, LAST, 'Hoàn thành bài'); await page.waitForURL('**/xong'); }
    assert.equal(await totalXp(one), 20);
    assert.ok(LESSON in (await learnedBy(one, 'hamy.8a')).done);
    await one.context().close();
  });
});

const REWARD = 'Hàm phần thưởng', openReward = (): Promise<Page> => open('/hoc/thpt.c4.b3', 'quanghuy.11b', 'dark', { reducedMotion: 'reduce' }, before('thpt.c4.b3', 0));
test('phòng 2D: hàm phần thưởng viết lạ thì nói đúng lý do, không cho nộp', async () => {
  const page = await openReward();
  for (const [code, says] of [
    ['', /Không có gì tên là "reward"/],
    ['async function reward() { return 1; }', /phải trả về một con số/],
    ['function* reward() { yield 1; }', /phải trả về một con số/],
    ['function reward() { return 1n; }', /phải trả về một con số/],
    ['function reward() { return true; }', /phải trả về một con số/],
    ['let calls = 0;\nfunction reward() { return ++calls > 9999 ? 1 / 0 : 1; }', /phải trả về một con số/],
    ['function reward() { return reward(); }', /Maximum call stack/],
    ['function reward() { throw null; }', /Lỗi trong code: null/],
  ] as const) {
    await page.getByRole('textbox', { name: REWARD }).fill(code);
    await button(page, 'Huấn luyện').click();
    await page.locator('.lab-foot').getByText(says).waitFor();
    assert.equal(await button(page, 'Nộp bài').count(), 0, code);
    // Đổi code thì câu báo lỗi cũ phải mất, để vòng sau không khớp nhầm câu của vòng này.
    await page.getByRole('textbox', { name: REWARD }).fill('// đang sửa');
    await page.locator('.lab-foot').getByText(says).waitFor({ state: 'detached' });
  }
  await page.context().close();
});

test('phòng 2D: code học sinh gửi tin hỏng bằng postMessage thì báo lý do, màn học vẫn còn và học lại được', async () => {
  const page = await openReward(), code = page.getByRole('textbox', { name: REWARD }), sample = await code.inputValue();
  for (const message of ['null', '{ kind: "done", result: null }', '{ kind: "round", round: null }', '{ kind: "round", round: {} }', '{ kind: "failed" }']) {
    await code.fill(`postMessage(${message});\nfunction reward() { return 1; }`);
    await button(page, 'Huấn luyện').click();
    await page.locator('.lab-foot').getByText('Code gửi ra dữ liệu lạ').waitFor();
    assert.equal(await button(page, 'Nộp bài').count(), 0, message);
    await code.fill('// đang sửa');
    await page.locator('.lab-foot').getByText('Code gửi ra dữ liệu lạ').waitFor({ state: 'detached' });
  }
  await code.fill(sample);
  await button(page, 'Huấn luyện').click();
  await button(page, 'Nộp bài').waitFor({ timeout: 30_000 });
  await page.context().close();
});

describe('phòng 3D', { concurrency: 2 }, () => {
  const { openLab, write, run, foot } = robotLab(stage, open);
  test('chương trình chờ mãi: bấm Dừng thì thoát ra được, chạy lại bình thường', async () => {
    const page = await openLab('thpt.c1.b3');
    await write(page, 'await robot.start();\nlog("đã chờ");\nawait new Promise(() => undefined);');
    await button(page, 'Chạy').click();
    await page.getByText('đã chờ').last().waitFor();
    await button(page, 'Dừng').click();
    await button(page, 'Chạy').waitFor();
    await write(page, 'await robot.start();');
    await run(page);
    assert.match(await foot(page), /Robot mới đi được/);
    await page.context().close();
  });
  test('đưa hàm vào lệnh robot, in một object tự chứa chính nó: báo lỗi đúng dòng', async () => {
    const page = await openLab('thpt.c1.b3');
    await write(page, 'await robot.start();\nawait robot.wait(() => 1);');
    await run(page);
    assert.match(await foot(page), /^Dòng 2: Lệnh wait nhận giá trị không gửi được/);
    await write(page, 'const a = {};\na.a = a;\nlog(a);');
    await run(page);
    assert.match(await foot(page), /^Dòng 3: /);
    await page.context().close();
  });
});

/** Học tới câu cuối, làm hỏng một thứ, rồi hoàn thành bài. */
async function finishAfter(harm: (page: Page) => Promise<void>): Promise<Page> {
  const page = await openLoose(`/hoc/${LESSON}`, 'hamy.8a', 'dark', {}, before(LESSON, LAST));
  await entered(page);
  await harm(page);
  await answer(page, LAST, 'Hoàn thành bài');
  return page;
}
const switchTo = (user: Student | null) => (page: Page): Promise<void> => page.evaluate(([key, name]) => { const saved = JSON.parse(localStorage.getItem(key!)!); saved.user = name; localStorage.setItem(key!, JSON.stringify(saved)); }, [KEY, user]);
const fillStorage = (page: Page): Promise<void> => page.evaluate(() => { const real = Storage.prototype.setItem; (globalThis as any).freeStorage = () => { Storage.prototype.setItem = real; }; Storage.prototype.setItem = () => { throw new DOMException('Hết chỗ', 'QuotaExceededError'); }; });

describe('không hoàn thành được bài thì báo rõ, giữ câu trả lời, thử lại được', { concurrency: 3 }, () => {
  /** Hết trục trặc thì câu trả lời lúc nãy vẫn được tính trọn, đúng một lần. */
  const recovers = async (page: Page): Promise<void> => {
    await button(page, 'Thử lại').click();
    await page.waitForURL('**/xong');
    await page.getByRole('status').getByText('Được cộng 10 XP.').waitFor({ state: 'attached' });
    assert.equal(await totalXp(page), 10);
    assert.equal((await learnedBy(page, 'hamy.8a')).attempts[LESSON].length, LAST + 1);
    await page.context().close();
  };
  test('không lưu được tiến độ', async () => {
    const page = await finishAfter(fillStorage);
    await page.getByRole('heading', { name: 'Chưa lưu được bài' }).waitFor();
    await button(page, 'Thử lại').click();
    await page.getByRole('heading', { name: 'Chưa lưu được bài' }).waitFor();
    assert.deepEqual(await seriousIssues(page), []);
    await page.evaluate(() => (globalThis as any).freeStorage());
    await recovers(page);
  });
  test('đã đăng xuất ở tab khác: đăng nhập lại ở tab mới rồi về thử lại', async () => {
    const page = await finishAfter(switchTo(null));
    await page.getByRole('heading', { name: 'Em đã đăng xuất' }).waitFor();
    const [login] = await Promise.all([page.waitForEvent('popup'), page.getByRole('link', { name: 'Đăng nhập lại' }).click()]);
    await button(login, 'Lớp 8A').click();
    await login.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
    await page.bringToFront();
    await recovers(page);
  });
  test('trục trặc giữa bài rồi hết: học tiếp được, các lượt gửi bù đúng thứ tự nên câu từng sai chỉ được một nửa', async () => {
    const page = await openLoose(`/hoc/${LESSON}`, 'hamy.8a', 'dark', {}, before(LESSON, LAST - 1)), step = steps[LAST - 1]!, { choice } = step.answer as { choice: number };
    await entered(page);
    await arrived(page);
    await fillStorage(page);
    await button(page, step.options![(choice + 1) % step.options!.length]!).click();
    await button(page, 'Kiểm tra').click();
    await button(page, 'Thử lại').click();
    await page.evaluate(() => (globalThis as any).freeStorage());
    await answer(page, LAST - 1, 'Tiếp tục');
    await answer(page, LAST, 'Hoàn thành bài');
    await page.waitForURL('**/xong');
    await page.getByRole('status').getByText('Được cộng 15 XP.').waitFor({ state: 'attached' });
    assert.deepEqual((await learnedBy(page, 'hamy.8a')).attempts[LESSON].slice(LAST - 1).map(({ correct }: { correct: boolean }) => correct), [false, true, true]);
    await page.context().close();
  });
});

describe('bạn khác đăng nhập ở tab khác, vì các tab dùng chung một lần đăng nhập', { concurrency: 3 }, () => {
  test('học xong bài: không ghi gì cho bạn kia; đúng người quay lại thì bấm Thử lại là đủ XP', async () => {
    const page = await finishAfter(switchTo('minhan.5a'));
    await page.getByRole('heading', { name: 'Em đã đăng xuất' }).waitFor();
    assert.equal(await learnedBy(page, 'minhan.5a'), undefined, 'Minh An không được nhận gì của Hà My');
    await switchTo('hamy.8a')(page);
    await button(page, 'Thử lại').click();
    await page.getByRole('status').getByText('Được cộng 10 XP.').waitFor({ state: 'attached' });
    assert.equal(await totalXp(page), 10);
    await page.context().close();
  });
  test('nộp bài thực hành: không cộng sao và XP cho bạn kia, có báo chưa nộp được', async () => {
    const page = await openLoose('/hoc/lop5.c5.b3', 'minhan.5a', 'dark', { reducedMotion: 'reduce' }, before('lop5.c5.b3', 0));
    await entered(page);
    await button(page, 'Hướng lên trên').click();
    await button(page, 'Dạy con lắc').click();
    await button(page, 'Nộp bài').waitFor({ timeout: 30_000 });
    await switchTo('hamy.8a')(page);
    await button(page, 'Nộp bài').click();
    await page.getByText('Chưa nộp được.').waitFor();
    assert.equal(await learnedBy(page, 'hamy.8a'), undefined);
    await page.context().close();
  });
  test('đổi nền ở trang cũ: không sửa cài đặt của bạn kia, trang chuyển hẳn sang bạn kia với tiến độ của bạn ấy', async () => {
    const page = await openLoose('/', 'hamy.8a');
    await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
    await switchTo('minhan.5a')(page);
    await button(page, 'Đổi sang nền sáng').click();
    await page.getByRole('heading', { name: 'Chào Minh An' }).waitFor();
    assert.equal(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).settings['minhan.5a'], KEY), undefined);
    // Đi trong trang, không tải lại, vì tải lại thì bộ nhớ đệm mất sẵn rồi.
    await page.getByRole('link', { name: 'Lộ trình' }).first().click();
    await page.locator('.path-star[data-status="current"]').waitFor();
    assert.equal(await page.locator('.path-star[data-status="current"]').getAttribute('data-lesson'), 'lop5.c2.b2');
    await page.context().close();
  });
});

checkQuiet();
