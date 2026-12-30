/** Web với máy chủ thật. Cần Docker (hoặc TEST_DATABASE_URL) và `npm run build:server`.
 *  Đừng chạy cùng lúc với thứ khác có mở container, xem STATUS.md. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import type { ReviewLesson, VerifyLesson } from 'contracts';
import { SOLUTIONS } from 'lessons/solutions';
import type { Page } from 'playwright-core';
import { findLeaks } from '../../../../tools/find-leaks.ts';
import { arrived, button, leave, type Student } from '../helpers.ts';
import { xlsxOf } from '../xlsx.ts';
import { lessonOf, openLesson, openServerStage, type ServerStage, signIn } from './stage.ts';

const LESSON = 'thcs.c2.b2', { steps } = lessonOf(LESSON), LAST = steps.length - 1, MY = 'hamy.8a', AN = 'minhan.5a', HUY = 'quanghuy.11b';
let all: ServerStage, origin: string;
before(async () => { all = await openServerStage(); origin = all.stage.origin; await all.stand(MY, LESSON); });
after(() => all?.close());

async function answer(page: Page, index: number, onward?: 'Tiếp tục' | 'Hoàn thành bài', lesson = steps): Promise<void> {
  const step = lesson[index]!;
  await page.getByRole('heading', { level: 1, name: step.title }).waitFor();
  await arrived(page);
  if ('min' in step.answer) await page.getByRole('slider').fill(String(step.answer.min)); else await button(page, step.options![step.answer.choice]!).click();
  await button(page, 'Kiểm tra').click();
  if (onward) await button(page, onward).click();
}
const signedIn = async (student: Student, path = '/'): Promise<Page> => { const page = await (await all.computer()).newPage(); await signIn(page, origin, student); await page.getByRole('heading', { name: /^Chào / }).waitFor(); if (path !== '/') await page.goto(origin + path); return page; };
/** Chờ máy chủ có đúng số XP này. */
const xpBecomes = async (student: Student, xp: number): Promise<void> => { for (const began = Date.now(); (await all.progress(student)).xp !== xp;) { if (Date.now() - began > 8000) assert.fail(`chờ ${xp} XP, máy chủ có ${(await all.progress(student)).xp}`); await new Promise((resolve) => setTimeout(resolve, 100)); } };
const chip = (page: Page) => page.locator('.waiting-chip');

// Các kiểm thử nối tiếp nhau trên cùng một học sinh, như một buổi học.
test('đăng nhập sai thì báo đúng câu của máy chủ; đúng thì vào, sang máy khác vẫn thấy tiến độ đó', async () => {
  const page = await (await all.computer()).newPage();
  await signIn(page, origin, MY, 'sai');
  await page.getByRole('alert').getByText('Mã trường, tên đăng nhập hoặc mật khẩu chưa đúng.').waitFor();
  await signIn(page, origin, MY);
  await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
  await openLesson(page, origin, LESSON);
  await answer(page, 0, 'Tiếp tục');
  await answer(page, 1, 'Tiếp tục');
  await leave(page);
  await page.waitForURL('**/lo-trinh');
  const other = await signedIn(MY, '/lo-trinh');
  await other.getByText(`đang ở bước 3 trên ${steps.length}`).waitFor();
  await page.context().close(); await other.context().close();
});
test('mất mạng giữa bài: học tiếp được, thoát ra thì thấy dấu chờ mạng, có mạng thì tự gửi và dấu biến mất', async () => {
  const page = await signedIn(MY), { xp } = await all.progress(MY), context = page.context();
  await openLesson(page, origin, LESSON);
  await context.setOffline(true);
  await answer(page, 2, 'Tiếp tục');
  await answer(page, 3, 'Tiếp tục');
  await page.getByRole('heading', { level: 1, name: steps[4]!.title }).waitFor();
  // Câu kéo 15 và câu chọn 10: số XP trên màn vẫn nhảy dù máy chủ chưa biết gì.
  await page.locator('.xp-count').getByText('25').first().waitFor();
  await leave(page);
  await chip(page).waitFor();
  assert.match(await page.getByRole('status').first().innerText(), /Câu trả lời của em đang được giữ trong máy này/);
  assert.equal((await all.progress(MY)).xp, xp, 'chưa có mạng thì máy chủ chưa biết gì');
  await context.setOffline(false);
  await chip(page).waitFor({ state: 'detached' });
  await xpBecomes(MY, xp + 25);
  assert.equal((await all.progress(MY)).next?.stepIndex, 4);
  await context.close();
});
test('mất mạng rồi đóng tab: lần sau mở web là câu trả lời tự gửi', async () => {
  const page = await signedIn(MY), { xp } = await all.progress(MY), context = page.context();
  await openLesson(page, origin, LESSON);
  await context.setOffline(true);
  await answer(page, LAST);
  await page.getByText('Đúng rồi').waitFor();
  await page.waitForFunction(() => new Promise((resolve) => { const open = indexedDB.open('mybirobot'); open.onsuccess = () => { const all = open.result.transaction('cho-gui').objectStore('cho-gui').count(); all.onsuccess = () => { open.result.close(); resolve(all.result > 0); }; }; }));
  await page.close();
  await context.setOffline(false);
  const again = await context.newPage();
  await again.goto(origin);
  await xpBecomes(MY, xp + 10);
  await context.close();
});
test('mất mạng đúng lúc hoàn thành: báo rõ, có mạng bấm Thử lại là xong bài', async () => {
  const page = await signedIn(MY), context = page.context();
  await openLesson(page, origin, LESSON);
  await answer(page, LAST);
  await button(page, 'Hoàn thành bài').waitFor();
  await context.setOffline(true);
  await button(page, 'Hoàn thành bài').click();
  await page.getByRole('heading', { name: 'Chưa lưu được bài' }).waitFor();
  await context.setOffline(false);
  await button(page, 'Thử lại').click();
  await page.waitForURL('**/xong');
  assert.equal((await all.progress(MY)).lessons[LESSON]?.status, 'done');
  await context.close();
});
test('máy chủ nhận rồi mà câu trả lời bị mất giữa đường: gửi lại không cộng hai lần, màn kết thúc báo đúng XP', async () => {
  const id = 'thcs.c2.b3', lesson = lessonOf(id).steps, { xp } = await all.progress(MY), page = await signedIn(MY);
  let lost = 0;
  await page.route('**/attempts', async (route) => { if (lost++ % 2) { await route.continue(); return; } await route.fetch(); await route.abort(); });
  await openLesson(page, origin, id);
  for (const i of lesson.keys()) await answer(page, i, i === lesson.length - 1 ? 'Hoàn thành bài' : 'Tiếp tục', lesson);
  await page.waitForURL('**/xong');
  const full = lesson.reduce((sum, step) => sum + (step.guess ? 5 : 'min' in step.answer ? 15 : 10), 0);
  await page.getByRole('status').getByText(`Được cộng ${full} XP.`).waitFor({ state: 'attached' });
  assert.equal((await all.progress(MY)).xp, xp + full);
  await page.context().close();
});
test('mạng trường chen trang đăng nhập wifi: bài học vẫn chạy, đổi nền không làm mất bài', async () => {
  const id = 'thcs.c2.b4', lesson = lessonOf(id).steps, page = await signedIn(MY), broken: string[] = [];
  page.on('pageerror', ({ message }) => broken.push(message));
  await openLesson(page, origin, id);
  await page.route('**/api/v1/**', (route) => route.fulfill({ contentType: 'text/html', body: '<html>Đăng nhập wifi</html>' }));
  await answer(page, 0, 'Tiếp tục', lesson);
  await button(page, 'Đổi sang nền sáng').click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  await answer(page, 1, undefined, lesson);
  await page.getByText('Đúng rồi').waitFor();
  assert.deepEqual(broken, []);
  await page.unroute('**/api/v1/**');
  await page.context().close();
});

test('hết phiên lúc đang ở Trang chủ thì về màn Đăng nhập, không báo nhầm là mất mạng', async () => {
  const page = await signedIn(MY);
  await page.context().clearCookies();
  await page.reload();
  await page.getByRole('heading', { name: 'Vào học' }).waitFor();
  await page.context().close();
});
test('hết phiên giữa bài: học nốt rồi mới báo, đăng nhập lại ở tab mới, Thử lại là đủ XP', async () => {
  const id = 'thcs.c2.b4', lesson = lessonOf(id).steps, page = await signedIn(MY);
  await openLesson(page, origin, id);
  await page.context().clearCookies();
  const from = (await all.progress(MY)).next!.stepIndex;
  for (let i = from; i < lesson.length; i++) await answer(page, i, i === lesson.length - 1 ? 'Hoàn thành bài' : 'Tiếp tục', lesson);
  await page.getByRole('heading', { name: 'Em đã đăng xuất' }).waitFor();
  const [login] = await Promise.all([page.waitForEvent('popup'), page.getByRole('link', { name: 'Đăng nhập lại' }).click()]);
  await signIn(login, origin, MY);
  await login.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
  await page.bringToFront();
  await button(page, 'Thử lại').click();
  await page.waitForURL('**/xong');
  assert.equal((await all.progress(MY)).lessons[id]?.status, 'done');
  await page.context().close();
});
test('máy dùng chung: Hà My đăng xuất lúc mất mạng, Minh An vào sau; bài của Hà My chờ đúng Hà My', async () => {
  // Bài kế tiếp của Hà My là bài 3D, nên ôn lại một bài đã xong: lượt trả lời vẫn phải tới máy chủ, thể hiện qua chuỗi ngày.
  const page = await signedIn(MY), context = page.context(), sent: string[] = [];
  context.on('request', (request) => { if (request.url().endsWith('/attempts')) sent.push(request.headers()['x-user-id'] ?? ''); });
  await openLesson(page, origin, LESSON);
  await context.setOffline(true);
  await answer(page, 0);
  await page.getByText('Đúng rồi').waitFor();
  await leave(page);
  await page.getByRole('link', { name: 'Tài khoản' }).click();
  await button(page, 'Đăng xuất').click();
  await page.getByRole('heading', { name: 'Vào học' }).waitFor();
  await context.setOffline(false);
  await page.reload();
  await page.getByRole('heading', { name: 'Vào học' }).waitFor();
  sent.length = 0;
  await signIn(page, origin, AN);
  await page.getByRole('heading', { name: 'Chào Minh An' }).waitFor();
  await page.waitForTimeout(800);
  assert.deepEqual(sent, [], 'không gửi gì của Hà My khi Minh An đang đăng nhập');
  assert.equal((await all.progress(AN)).xp, 0);
  await page.getByRole('link', { name: 'Tài khoản' }).click();
  await button(page, 'Đăng xuất').click();
  const delivered = page.waitForResponse((response) => response.url().endsWith('/attempts') && response.ok());
  await signIn(page, origin, MY);
  await delivered;
  await context.close();
});
test('nộp bài thực hành mà mất câu trả lời: bấm nộp lần nữa vẫn là một bài nộp', async () => {
  const id = 'lop5.c5.b3', ids: string[] = [];
  await all.stand(AN, id);
  const page = await signedIn(AN);
  await openLesson(page, origin, id);
  await page.route('**/submissions', async (route) => { const response = await route.fetch(); ids.push(((await response.json()) as { id: string }).id); if (ids.length === 1) await route.abort(); else await route.fulfill({ response }); });
  await button(page, 'Hướng lên trên').click();
  await button(page, 'Dạy con lắc').click();
  await button(page, 'Nộp bài').click({ timeout: 30_000 });
  await page.getByText('Chưa nộp được.').waitFor();
  await button(page, 'Nộp bài').click();
  await page.waitForURL('**/ket-qua');
  assert.equal(ids.length, 2);
  assert.equal(ids[0], ids[1]);
  assert.equal((await all.progress(AN)).lessons[id]?.stars, 3);
  await page.context().close();
});
test('bấm nút lớp mẫu là vào; mọi màn mở được với máy chủ thật, không lỗi trong console', async () => {
  const page = await (await all.computer()).newPage(), errors: string[] = [];
  await page.goto(`${origin}/dang-nhap`);
  await button(page, 'Lớp 11B').click();
  await page.getByRole('heading', { name: 'Chào Quang Huy' }).waitFor();
  page.on('pageerror', ({ message }) => errors.push(message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  for (const [path, title] of [['/', /^Chào Quang Huy/], ['/xep-hang', /Xếp hạng|hạng/], ['/tai-khoan', /./], ['/lo-trinh', /./]] as const) { await page.goto(origin + path); await page.getByRole('heading', { name: title }).first().waitFor(); }
  assert.deepEqual(errors, []);
  await page.context().close();
});

/** Làm bài con lắc của lớp 5 rồi nộp. */
async function handPendulum(): Promise<Page> {
  const page = await signedIn(AN);
  await openLesson(page, origin, PENDULUM);
  await button(page, 'Hướng lên trên').click();
  await button(page, 'Dạy con lắc').click();
  return page;
}
const PENDULUM = 'lop5.c5.b3';
// Trên Cloudflare máy chấm tự bật từ bài nộp trước, nên không có lúc nào nó tắt để thử. Phần đó cloud.ts thử.
test('máy chấm đang tắt: vẫn nộp và học tiếp được; bật lên thì sao chính thức và XP tự tới trang đang mở', { skip: !!process.env.TEST_SITE_URL && 'máy chấm tự bật' }, async () => {
  const page = await handPendulum(), { xp } = await all.progress(AN);
  await button(page, 'Nộp bài').click({ timeout: 30_000 });
  await page.getByRole('status').getByText('Đang chấm lại').waitFor();
  assert.equal((await all.progress(AN)).xp, xp, 'XP của sao chờ máy chấm');
  all.startGrader();
  await page.getByRole('status').getByText('Đã chấm xong').waitFor({ timeout: 30_000 });
  await xpBecomes(AN, xp + 60);
  assert.deepEqual((await all.progress(AN)).lessons[PENDULUM], { status: 'done', stars: 3 });
  await page.context().close();
});
test('gian lận: sửa gói tin thành bài kém mà vẫn khai ba sao; máy chủ sửa lại, học sinh thấy vì sao, không có XP', async () => {
  // Bài khác với bài trên, để chưa có sao thật nào từ trước.
  const id = 'thcs.c5.b2';
  await all.stand(MY, id);
  const page = await signedIn(MY), { xp } = await all.progress(MY);
  await openLesson(page, origin, id);
  await page.route('**/submissions', (route) => route.continue({ postData: JSON.stringify({ payload: { kind: 'lab2d', mode: 'sliders', weights: { up: 0, spin: 1, force: 0 } }, stars: 3 }) }));
  for (const [name, value] of [['Hướng lên trên', '1'], ['Quay nhanh', '0.2'], ['Dùng nhiều lực', '0.1']] as const) await page.getByRole('slider', { name }).fill(value);
  await button(page, 'Huấn luyện').click();
  await button(page, 'Nộp bài').click({ timeout: 30_000 });
  await page.getByRole('heading', { name: 'Máy chủ chấm chưa đạt' }).waitFor({ timeout: 30_000 });
  await page.getByRole('link', { name: 'Làm lại', exact: true }).waitFor();
  const now = await all.progress(MY);
  assert.deepEqual([now.xp, now.lessons[id]?.status, now.next?.lessonId], [xp, 'current', id]);
  await page.context().close();
});
test('bài viết code robot đi qua container thật: lời giải được ba sao, khai gian thì về 0', async () => {
  const id = 'thpt.c1.b3';
  await all.stand(HUY, id);
  const { xp } = await all.progress(HUY);
  await all.hand(HUY, id, { kind: 'lab3d', mode: 'code', code: 'while (true) {}' }, 3);
  await all.hand(HUY, id, { kind: 'lab3d', mode: 'code', code: SOLUTIONS['3.1']! }, 1);
  for (const began = Date.now(); (await all.progress(HUY)).xp !== xp + 60;) { assert.ok(Date.now() - began < 40_000, 'chờ chấm quá lâu'); await new Promise((resolve) => setTimeout(resolve, 300)); }
  assert.deepEqual((await all.progress(HUY)).lessons[id], { status: 'done', stars: 3 });
});

test('ôn chương với ngân hàng câu thật: không gói tin nào lộ đáp án trước khi trả lời, thoát ra vào lại đúng câu, nộp xong ra điểm của máy chủ', async () => {
  const REVIEW = 'thcs.c2.b6', { bank } = JSON.parse(readFileSync(join(import.meta.dirname, `../../../../content/banks/${REVIEW}.json`), 'utf8')) as ReviewLesson;
  await all.stand(MY, REVIEW);
  const page = await signedIn(MY), replies: string[] = [], known = new Set<string>();
  page.on('response', async (response) => { if (response.url().includes('/api/v1/')) replies.push(await response.text().catch(() => '')); });
  /** Lời giải thích của những câu chưa trả lời mà lại có trong gói tin. */
  const leaked = (): string[] => bank.filter(({ id, title, options, feedback }) => !known.has(id) && Object.values(feedback).some((text) => text.length > 12 && !title.includes(text) && !options!.includes(text) && replies.some((body) => body.includes(JSON.stringify(text).slice(1, -1))))).map(({ id }) => id);
  const answerOne = async (no: number, right: boolean): Promise<void> => {
    await page.getByText(`câu ${no} trên 8`).waitFor();
    await arrived(page);
    const title = await page.locator('h1').innerText(), question = bank.find((one) => one.title === title)!, good = question.options![(question.answer as { choice: number }).choice]!;
    assert.deepEqual(leaked(), []);
    await page.locator('.choice').getByText(right ? good : question.options!.find((option) => option !== good)!, { exact: true }).click();
    known.add(question.id);
    await button(page, 'Kiểm tra').click();
    await page.locator('.feedback').getByText(right ? 'Đúng rồi' : 'Chưa đúng', { exact: true }).waitFor();
  };
  await openLesson(page, origin, REVIEW);
  for (const no of [1, 2, 3]) { await answerOne(no, no > 1); await button(page, 'Câu tiếp theo').click(); }
  await page.getByText('câu 4 trên 8').waitFor();
  await leave(page);
  await page.waitForURL('**/lo-trinh');
  await openLesson(page, origin, REVIEW);
  for (const no of [4, 5, 6, 7, 8]) { await answerOne(no, no < 8); await button(page, no < 8 ? 'Câu tiếp theo' : 'Xem điểm').click(); }
  await page.waitForURL('**/ket-qua');
  await page.getByText('Câu ôn: đúng 6 trên 8 câu').waitFor();
  const { chapters, lessons } = await all.progress(MY);
  assert.equal(await page.locator('.score-number strong').innerText(), chapters['thcs.c2']!.label);
  // Hà My có thể đã học tới chương sau ở các kiểm thử trước. Việc mở chương sau được thử riêng ở apps/api/src/reviewing.test.ts.
  assert.deepEqual([chapters['thcs.c2']!.correct, lessons[REVIEW]!.status], [6, 'done']);
  assert.notEqual(lessons['thcs.c3.b1']!.status, 'locked');
  assert.deepEqual(leaked(), []);
  await page.context().close();
});

test('kiểm định policy: máy chủ chấm bằng đáp án thật, đáp án chỉ tới trình duyệt sau khi đã nộp đúng', async () => {
  const VERIFY = 'thpt.c5.b2', { weakest } = (JSON.parse(readFileSync(join(import.meta.dirname, `../../../../content/labs/${VERIFY}.json`), 'utf8')) as VerifyLesson), wrong = weakest.options.find((_, i) => i !== weakest.choice)!;
  await all.stand(HUY, VERIFY);
  const page = await signedIn(HUY), replies: string[] = [];
  page.on('response', async (response) => { if (/json/.test(response.headers()['content-type'] ?? '')) replies.push(await response.text().catch(() => '')); });
  const options = page.getByRole('group', { name: weakest.question }), next = button(page, 'Câu tiếp theo');
  await openLesson(page, origin, VERIFY);
  await options.getByRole('button', { name: wrong }).click();
  await next.click(); await next.click();
  await button(page, 'Nộp bài').click();
  await page.getByRole('heading', { name: 'Chưa phải điểm yếu nhất' }).waitFor();
  await page.getByText(weakest.wrong).waitFor();
  assert.equal(replies.some((body) => body.includes(weakest.correct)), false);
  await page.getByRole('link', { name: 'Làm lại', exact: true }).click();
  await page.waitForURL(`**/hoc/${VERIFY}`);
  await button(page, 'Quay lại').click(); await button(page, 'Quay lại').click();
  await options.getByRole('button', { name: weakest.options[weakest.choice]! }).click();
  await next.click();
  for (const [row, level] of [['Độ bám của sàn', '0,1'], ['Tín hiệu chậm', '30 ms'], ['Độ cứng khớp', '60%'], ['Đeo thêm', '8 kg']] as const) await page.getByLabel(`${row}: ngã từ mức`).selectOption({ label: level });
  await next.click();
  await page.getByRole('textbox').fill('Chậm 30 ms là ngã cả 10 lần.');
  await button(page, 'Nộp bài').click();
  await page.getByText(weakest.correct).waitFor();
  await page.getByText('Chờ thầy cô chấm').waitFor();
  const { lessons } = await all.progress(HUY);
  assert.deepEqual([lessons[VERIFY], lessons['thpt.c5.b3']!.status], [{ status: 'done', stars: 2 }, 'current']);
  await page.context().close();
});

/** Lắp xong robot bằng bàn phím, từ khối đầu tiên tới lúc robot đứng vững. */
async function build(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${origin}/playground`);
  // Màn chờ còn phủ thì khay khóa bàn phím, bấm Enter không ăn.
  await page.locator('.lap-motors').waitFor({ timeout: 20_000 });
  await page.locator('.walk').waitFor({ state: 'detached', timeout: 20_000 });
  // Mỗi lần bấm Enter là khối sang chỗ gắn còn trống kế tiếp, nên lần lượt từ trên xuống thì khối nào cũng vào đúng chỗ.
  for (const kind of ['rs02', 'rs02', 'rs05', 'rs00', 'rs00']) { const motor = page.locator(`.lap-motors [data-kind="${kind}"]`); await motor.waitFor({ timeout: 20_000 }); const left = await motor.locator('small').innerText(); await motor.focus(); await page.keyboard.press('Enter'); await page.waitForFunction(([one, before]) => document.querySelector(`.lap-motors [data-kind="${one}"] small`)!.textContent !== before, [kind, left] as const); }
  for (let i = 0; i < 5; i++) { const item = page.locator('.lap-tray ul:not(.lap-motors) .lap-item').nth(i); await item.waitFor({ timeout: 20_000 }); await item.focus(); await page.keyboard.press('Enter'); await item.and(page.locator('[data-out]')).waitFor(); }
  await button(page, 'Kiểm tra').click();
  await button(page, 'Sang lắp mạch').click();
  for (const [name, id] of [['Công tắc', 'switch'], ['Mạch hạ áp', 'buck'], ['Radxa 5B+', 'brain'], ['IMU', 'imu'], ['USB2CAN', 'can'], ['USB tay cầm', 'radio']] as const) { await page.locator('.lap-boards').getByRole('button', { name, exact: true }).focus(); await page.keyboard.press('Enter'); await page.locator(`[data-place="${id}"]`).focus(); await page.keyboard.press('Enter'); await page.locator(`[data-place="${id}"][data-here]`).waitFor(); }
  await button(page, 'Bỏ mạch vào robot').click();
  await button(page, 'Pin 36 V').click();
  await page.locator('.lap-switch:enabled').click({ timeout: 20_000 });
  await button(page, 'Sang trang trí robot').click();
  await page.locator('.deco-hint').waitFor({ timeout: 20_000 });
}

test('robot của em: lắp xong trên máy này thì sang máy khác không phải lắp lại; lưu trên máy này, sang máy khác vẫn còn; mất mạng lúc lưu thì báo và bấm lại là được; bạn khác vào sau không thấy', async () => {
  const wear = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), shop = async (page: Page): Promise<void> => { await page.goto(`${origin}/playground/trang-tri`); await page.locator('.deco-hint').waitFor({ timeout: 20_000 }); await page.getByRole('tab', { name: 'Phụ kiện' }).click(); };
  await all.finish(MY, 'thcs');
  await all.finish(AN, 'lop5');
  const page = await signedIn(MY);
  await build(page);
  await shop(page);
  await wear(page, 'Mũ Noel').click();
  await page.context().setOffline(true);
  await button(page, 'Lưu và cho robot đi').click();
  await page.getByRole('alert').getByText('Chưa lưu được. Kiểm tra mạng rồi bấm Lưu lần nữa.').waitFor();
  await page.context().setOffline(false);
  await button(page, 'Lưu và cho robot đi').click();
  await button(page, 'Đã lưu!').waitFor();
  const other = await signedIn(MY);
  await shop(other);
  assert.equal(await wear(other, 'Mũ Noel').getAttribute('aria-pressed'), 'true');
  const friend = await signedIn(AN);
  await build(friend);
  await shop(friend);
  assert.equal(await wear(friend, 'Mũ Noel').getAttribute('aria-pressed'), 'false');
  for (const one of [page, other, friend]) await one.context().close();
});

test('lần đăng nhập đầu: đặt mật khẩu mới rồi vào học, mật khẩu được phát hết dùng được', async () => {
  all.firstLogin(HUY);
  const page = await (await all.computer()).newPage();
  await signIn(page, origin, HUY);
  await page.getByRole('heading', { name: 'Đặt mật khẩu của riêng bạn' }).waitFor();
  for (const label of [/^Mật khẩu mới/, 'Nhập lại mật khẩu mới']) await page.getByLabel(label).fill('robot-cua-huy');
  await button(page, 'Lưu và vào học').click();
  await page.getByRole('heading', { name: 'Chào Quang Huy!' }).waitFor();
  await button(page, 'Bỏ qua').click();
  await page.locator('.tour').waitFor();
  await button(page, 'Bỏ qua').click();
  await page.getByRole('heading', { name: 'Chào Quang Huy' }).waitFor();
  await page.goto(`${origin}/lo-trinh`);
  await page.locator('.path-star[data-status="current"]').first().waitFor();
  const other = await (await all.computer()).newPage();
  await signIn(other, origin, HUY);
  await other.getByRole('alert').getByText('chưa đúng').waitFor();
  await signIn(other, origin, HUY, 'robot-cua-huy');
  await other.getByRole('heading', { name: 'Chào Quang Huy' }).waitFor();
  // Đổi tiếp trong mục Tài khoản: sai mật khẩu cũ thì báo, đúng thì đổi, và máy kia bị đăng xuất.
  await page.goto(`${origin}/tai-khoan`);
  const change = async (current: string): Promise<void> => { await page.getByLabel('Mật khẩu hiện tại').fill(current); await page.getByLabel(/^Mật khẩu mới/).fill('robot-hai-hai'); await button(page, 'Đổi mật khẩu').click(); };
  await change('go-sai-roi');
  await page.getByRole('alert').getByText('Mật khẩu hiện tại chưa đúng.').waitFor();
  await change('robot-cua-huy');
  await button(page, 'Đã đổi mật khẩu').waitFor();
  await other.reload();
  await other.getByRole('heading', { name: 'Vào học' }).waitFor();
  await signIn(other, origin, HUY, 'robot-cua-huy');
  await other.getByRole('alert').getByText('chưa đúng').waitFor();
  await signIn(other, origin, HUY, 'robot-hai-hai');
  await other.getByRole('heading', { name: 'Chào Quang Huy' }).waitFor();
  await page.context().close(); await other.context().close();
});
test('vào bằng nút lớp mẫu lúc phải đổi mật khẩu: vẫn đặt được mật khẩu mới', async () => {
  all.firstLogin(HUY);
  const page = await (await all.computer()).newPage();
  await page.goto(`${origin}/dang-nhap`);
  await button(page, 'Lớp 11B').click();
  for (const label of [/^Mật khẩu mới/, 'Nhập lại mật khẩu mới']) await page.getByLabel(label).fill('robot-ba-ba-ba');
  await button(page, 'Lưu và vào học').click();
  await page.getByRole('heading', { name: 'Chào Quang Huy!' }).waitFor();
  await button(page, 'Bỏ qua').click();
  await page.locator('.tour').waitFor();
  await button(page, 'Bỏ qua').click();
  await page.getByRole('heading', { name: 'Chào Quang Huy' }).waitFor();
  await page.context().close();
});

test('quản trị trường: tạo bằng lệnh, nhập Excel, mất mạng đúng lúc tạo xong thì kiểm tra lại được; học sinh vào bằng phiếu', async () => {
  const password = all.newAdmin(), page = await (await all.computer()).newPage(), form = async (one: Page, username: string, secret: string): Promise<void> => { await one.goto(`${origin}/dang-nhap`); await one.getByLabel('Mã trường').fill('THU'); await one.getByLabel('Tên đăng nhập').fill(username); await one.getByLabel('Mật khẩu').fill(secret); await button(one, 'Đăng nhập').click(); };
  const newPassword = async (one: Page, save: string): Promise<void> => { for (const label of [/^Mật khẩu mới/, 'Nhập lại mật khẩu mới']) await one.getByLabel(label).fill('robot-bon-bon'); await button(one, save).click(); };
  const upload = (...names: string[]): Promise<void> => page.locator('input[type=file]').setInputFiles({ name: 'lop.xlsx', mimeType: 'application/octet-stream', buffer: xlsxOf({ a: [['Họ tên', 'Khối', 'Lớp'], ...names.map((name) => [name, 9, '9A'])] }) });
  await page.goto(`${origin}/dang-nhap`);
  assert.equal(await button(page, 'Quản trị trường').count(), 0, 'máy chủ thật không có lối vào thẳng');
  await form(page, 'quantri', password);
  await newPassword(page, 'Lưu và tiếp tục');
  await page.getByRole('navigation').getByRole('link', { name: 'Nhập danh sách' }).click();
  await page.getByText('Kéo tệp Excel vào đây').waitFor();
  await upload('Vũ Hoàng Long', 'Lê Na');
  await button(page, 'Tạo 2 tài khoản').click();
  await page.getByText('Đã tạo 2 tài khoản').waitFor();
  const [username, secret] = (await page.locator('.ad-slip dd').allInnerTexts()).slice(1, 3) as [string, string];
  await button(page, 'Đã in xong, nhập tệp khác').click();
  // Máy chủ làm xong rồi, nhưng câu trả lời không về tới trang.
  await page.route('**/school/roster', async (route) => { if (!(route.request().postDataJSON() as { save: boolean }).save) return route.continue(); await route.fetch(); await route.abort(); });
  await upload('Trần An');
  await button(page, 'Tạo 1 tài khoản').click();
  await page.getByText('không biết đã tạo xong chưa').waitFor();
  await button(page, 'Kiểm tra lại').click();
  await page.getByText('Cả danh sách đã có tài khoản').waitFor();
  const other = await (await all.computer()).newPage();
  await form(other, username, secret);
  await newPassword(other, 'Lưu và vào học');
  await other.getByRole('heading', { name: 'Chào Hoàng Long!' }).waitFor();
  // Quản trị khóa em này từ máy mình: máy của em phải ra ngay, mở khóa thì vào lại được.
  await page.unroute('**/school/roster');
  await page.getByRole('link', { name: 'Lớp và học sinh' }).click();
  await page.getByPlaceholder('Tìm theo họ tên').fill('hoang long');
  await page.getByRole('link', { name: /Vũ Hoàng Long/ }).click();
  await button(page, 'Khóa tài khoản').click();
  await page.getByText('Đã khóa').waitFor();
  await other.reload();
  await other.getByRole('heading', { name: 'Vào học' }).waitFor();
  await button(page, 'Mở khóa tài khoản').click();
  await page.getByText('Đang dùng').waitFor();
  await button(page, 'Đặt lại mật khẩu').click();
  const fresh = await page.locator('.ad-secret .ad-code').innerText();
  await form(other, username, fresh);
  await other.getByRole('heading', { name: 'Đặt mật khẩu của riêng em' }).waitFor();
  await page.context().close(); await other.context().close();
});

test('phiếu ý kiến với máy chủ thật: quản trị mở phiếu, em đang mở sẵn web về Trang chủ là thấy; mất mạng vẫn trả lời được, có mạng thì tự gửi, không mời lại', async () => {
  const staff = await (await all.computer()).newPage(), page = await signedIn(AN);
  assert.equal(await page.getByRole('heading', { name: /dành 1 phút góp ý nhé/ }).count(), 0);
  // Em này đã học hết lộ trình ở bài thử trước, nên được mời vào Playground. Đóng hộp đó đã.
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  // Mật khẩu quản trị vừa đặt ở bài thử ngay trên.
  await signIn(staff, origin, 'quantri', 'robot-bon-bon');
  await staff.getByRole('navigation').getByRole('link', { name: 'Lớp và học sinh' }).click();
  await staff.getByRole('link', { name: /Lớp 5A/ }).click();
  await button(staff, 'Mở phiếu cho lớp').click();
  for (const box of await staff.getByRole('checkbox').all()) await box.check();
  await button(staff, 'Mở phiếu').click();
  await staff.getByText('Phiếu ý kiến: đang mở').waitFor();
  await page.getByRole('link', { name: 'Lộ trình' }).first().click();
  await page.getByRole('link', { name: 'Trang chủ' }).first().click();
  await button(page, 'Trả lời').click();
  await page.context().setOffline(true);
  for (const option of ['Vừa sức', 'Rất thích', 'Có', 'Giúp nhiều']) await button(page, option).click();
  await page.getByRole('heading', { name: /^Chào / }).waitFor();
  assert.notEqual((await all.progress(AN)).survey, null, 'chưa có mạng thì máy chủ chưa biết');
  await page.context().setOffline(false);
  for (const began = Date.now(); (await all.progress(AN)).survey !== null;) { assert.ok(Date.now() - began < 15_000, 'phiếu chưa tự gửi'); await new Promise((resolve) => setTimeout(resolve, 200)); }
  await page.reload();
  await page.getByRole('heading', { name: /^Chào / }).waitFor();
  await page.waitForTimeout(500);
  assert.equal(await page.getByRole('heading', { name: /dành 1 phút góp ý nhé/ }).count(), 0);
  await page.context().close(); await staff.context().close();
});
test('phiếu của trường với máy chủ thật: soạn, tải GIF, mở cho lớp; em thấy đúng hình trên popup, trả lời lúc mất mạng, có mạng thì tự gửi một lần', async () => {
  const staff = await (await all.computer()).newPage(), gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'), errors: string[] = [];
  await signIn(staff, origin, 'quantri', 'robot-bon-bon');
  await staff.getByRole('navigation').getByRole('link', { name: 'Hiệu quả' }).click();
  await staff.getByRole('link', { name: 'Phiếu của trường' }).click();
  await staff.getByRole('link', { name: 'Tạo phiếu' }).click();
  await staff.getByLabel('Tên phiếu').fill('Phòng máy');
  await staff.getByLabel('Nội dung câu 1').fill('Máy ở trường chạy có nhanh không?');
  await staff.locator('input[type=file]').setInputFiles({ name: 'a.gif', mimeType: 'image/gif', buffer: gif });
  await staff.getByRole('button', { name: 'Đổi hình khác', pressed: true }).waitFor();
  await button(staff, 'Lưu').click();
  await button(staff, 'Mở phiếu, Lớp 5A').click();
  for (const check of await staff.getByRole('checkbox').all()) await check.check();
  await button(staff, 'Mở phiếu').click();
  await button(staff, 'Tắt phiếu, Lớp 5A').waitFor();
  const page = await signedIn(AN), box = page.getByRole('dialog');
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  // Em này học hết lộ trình rồi, nên được mời vào Playground trước nếu chưa từng đóng hộp đó.
  await box.waitFor();
  if (await box.getByText('Playground vừa mở').count()) await page.keyboard.press('Escape');
  await box.getByText('Phiếu Phòng máy, 1 câu hỏi').waitFor();
  assert.equal(await box.locator('img').evaluate(async (img: HTMLImageElement) => { await img.decode(); return img.naturalWidth; }), 1);
  assert.deepEqual(errors, []);
  await page.context().setOffline(true);
  await button(page, 'Trả lời').click();
  await button(page, 'Không').click();
  await box.waitFor({ state: 'detached' });
  await page.context().setOffline(false);
  await staff.getByRole('link', { name: 'Phiếu khảo sát' }).click();
  for (const began = Date.now(); !(await staff.getByRole('link', { name: /^Phòng máy 5A 1 1$/ }).count());) { assert.ok(Date.now() - began < 20_000, 'phiếu chưa tới máy chủ'); await staff.waitForTimeout(700); await staff.reload(); await staff.getByRole('link', { name: /^Phòng máy/ }).waitFor(); }
  await page.reload();
  await page.getByRole('heading', { name: /^Chào / }).waitFor();
  await page.waitForTimeout(500);
  assert.equal(await box.count(), 0);
  await page.context().close(); await staff.context().close();
});
test('các màn kết quả với máy chủ thật: từ khối tới lớp, tới từng em; mới có 1 phiếu thì không ra số nào; tải được Excel', async () => {
  const staff = await (await all.computer()).newPage(), errors: string[] = [];
  await signIn(staff, origin, 'quantri', 'robot-bon-bon');
  await staff.getByRole('navigation').getByRole('link', { name: 'Hiệu quả' }).click();
  // Nghe từ sau khi đăng nhập: trước đó trang hỏi ai đang đăng nhập và nhận 401 là đúng.
  staff.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await staff.getByLabel('Xem').selectOption({ label: 'Lớp 5A' });
  await staff.getByText(/^Lớp 5A, \d+ học sinh$/).waitFor();
  assert.equal(await staff.getByText('số liệu của các lớp mẫu là bịa').count(), 0, 'bản thật không có số bịa');
  const [file] = await Promise.all([staff.waitForEvent('download'), button(staff, 'Tải báo cáo Excel').click()]);
  assert.match(file.suggestedFilename(), /5A.*\.xlsx$/);
  await staff.getByRole('link', { name: 'Ý kiến', exact: true }).click();
  await staff.getByText('Chưa đủ phiếu để xem').waitFor();
  assert.equal(await staff.locator('.ad-ask').count(), 0);
  await staff.getByRole('link', { name: 'Phiếu của trường' }).click();
  await staff.getByRole('link', { name: /^Phòng máy/ }).click();
  await staff.getByText('Chưa đủ phiếu để xem').waitFor();
  await staff.getByRole('navigation').getByRole('link', { name: 'Lớp và học sinh' }).click();
  await staff.getByRole('link', { name: /Lớp 5A/ }).click();
  await staff.getByRole('link', { name: 'Học tập' }).click();
  await staff.locator('a.ad-line').filter({ hasText: 'Trần Minh An' }).click();
  await staff.getByRole('heading', { name: 'Từng chương' }).waitFor();
  await staff.getByText('Hôm nay', { exact: false }).or(staff.getByText('hôm nay', { exact: false })).first().waitFor();
  assert.deepEqual(errors, []);
  await staff.context().close();
});
test('bản phát hành không mang theo dữ liệu giả hay mật khẩu mẫu; bản nào cũng không lộ đáp án', () => {
  const web = join(import.meta.dirname, '../..'), code = readdirSync(join(web, 'dist/assets')).filter((name) => name.endsWith('.js')).map((name) => readFileSync(join(web, 'dist/assets', name), 'utf8')).join('\n');
  for (const secret of ['mybirobot.ban-duyet', 'robot-thu-nghiem', 'lan-dau', 'nút lớp mẫu', 'phieu-mau', 'mau~']) assert.equal(code.includes(secret), false, secret);
  assert.ok(code.includes('/api/v1'));
  assert.deepEqual(findLeaks(join(web, 'dist-may-chu'), join(web, '../../content')), []);
});
