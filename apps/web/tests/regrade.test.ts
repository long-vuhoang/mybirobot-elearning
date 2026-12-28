/** Màn Kết quả và màn kết thúc trong lúc máy chủ chấm lại, với máy chủ giả bằng route. Cần `npm run build:server` trước. Chấm thật thì xem tests/server. */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { button, openStage, pageOf, seriousIssues, type Stage } from './helpers.ts';

let stage: Stage;
before(async () => { stage = await openStage('dist-may-chu'); });
after(() => stage?.close());

const LAB = 'lop5.c5.b3', NEXT = 'lop5.c5.b4';
interface Server { /** Câu trả lời khi hỏi bài nộp. */ graded: { status: string; stars: number; gained: number; message?: string } | 'mất mạng' | 'đã đăng xuất'; /** Bài đã xong chưa, theo máy chủ. */ done: boolean; xp: number; asked: number }
/** Vừa nộp bài được ba sao tạm, đang ở màn Kết quả. */
async function handIn(server: Partial<Server> = {}, theme: 'dark' | 'light' = 'dark', options: BrowserContextOptions = {}): Promise<{ page: Page; server: Server }> {
  const now: Server = { graded: { status: 'provisional', stars: 3, gained: 60 }, done: true, xp: 0, asked: 0, ...server };
  const page = await pageOf(stage, null, theme, { reducedMotion: 'reduce', ...options });
  const me = { id: '1', displayName: 'Trần Minh An', username: 'x', role: 'student', school: { code: 'THU', name: 'Trường' }, class: { id: '1', name: '5A', grade: 5, level: 'lop5' }, settings: { theme, textSize: 'normal', motion: 'reduced', sound: 'off' }, mustChangePassword: false, seen: ['welcome', 'tour'] };
  const submission = { id: '6f9619ff-8b86-4d01-b42d-00cf4fc964ff', lessonId: LAB, createdAt: '2026-12-29T00:00:00.000Z', message: '' };
  let handed = false;
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/me')) return route.fulfill({ json: me });
    if (path.endsWith('/rank')) return route.fulfill({ json: { week: '2026-12-28', rows: [{ rank: 1, name: 'Bảo Ngọc', xp: 50, me: false }, { rank: now.xp ? 2 : null, name: 'Minh An', xp: now.xp, me: true }] } });
    if (path.endsWith('/progress')) return route.fulfill({ json: { level: 'lop5', contentVersion: '1', next: { lessonId: handed && now.done ? NEXT : LAB, stepIndex: 0, steps: 1, skipped: [] }, lessons: { [LAB]: { status: handed && now.done ? 'done' : 'current', stars: null }, [NEXT]: { status: handed ? 'current' : 'locked', stars: null } }, streak: { days: 0, today: false, week: Array(7).fill(false) }, xp: now.xp, chapters: {} } });
    if (path.endsWith('/submissions')) { handed = true; return route.fulfill({ status: 202, json: { ...submission, status: 'provisional', stars: 3, gained: 60 } }); }
    now.asked++;
    if (now.graded === 'mất mạng') return route.abort();
    if (now.graded === 'đã đăng xuất') return route.fulfill({ status: 401, json: { error: { code: 'UNAUTHENTICATED', message: '' } } });
    return route.fulfill({ json: { ...submission, ...now.graded } });
  });
  await page.goto(`${stage.origin}/hoc/${LAB}`);
  await button(page, 'Hướng lên trên').click();
  await button(page, 'Dạy con lắc').click();
  await button(page, 'Nộp bài').click({ timeout: 30_000 });
  await page.waitForURL('**/ket-qua');
  return { page, server: now };
}
const stars = (page: Page, n: number) => page.getByRole('img', { name: `${n} trên 3 sao`, exact: true });
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

describe('đang chấm lại', { concurrency: 4 }, () => {
  test('hiện sao tạm và dòng Đang chấm lại; chấm xong đúng như vậy thì báo Đã chấm xong, các phần không nhảy chỗ', async () => {
    const { page, server } = await handIn(), title = page.getByRole('heading', { name: 'Con lắc đã đứng vững' });
    await page.getByRole('status').getByText('Đang chấm lại').waitFor();
    await stars(page, 3).waitFor();
    const y = (await title.boundingBox())!.y;
    server.graded = { status: 'verified', stars: 3, gained: 60 };
    await page.getByRole('status').getByText('Đã chấm xong').waitFor();
    assert.equal((await title.boundingBox())!.y, y);
    await link(page, 'Tiếp tục').click();
    await page.getByRole('status').getByText('Được cộng 60 XP.').waitFor({ state: 'attached' });
    await page.context().close();
  });
  test('máy chủ chấm ít sao hơn: nói vì sao, bỏ các số đo không còn đúng, màn kết thúc báo XP thật', async () => {
    const { page } = await handIn({ graded: { status: 'verified', stars: 1, gained: 20 } });
    await page.getByRole('heading', { name: 'Máy chủ chấm được 1 sao' }).waitFor();
    await stars(page, 1).waitFor();
    await page.getByText('Máy chủ làm lại đúng bài em đã nộp').waitFor();
    assert.equal(await page.locator('.result-body li').count(), 0);
    await link(page, 'Tiếp tục').click();
    await page.getByRole('status').getByText('Được cộng 20 XP.').waitFor({ state: 'attached' });
    await page.context().close();
  });
  test('máy chủ chấm 0 sao: hiện câu của máy chấm, nút chính là Làm lại, không có Tiếp tục', async () => {
    const { page } = await handIn({ done: false, graded: { status: 'verified', stars: 0, gained: 0, message: 'Robot dừng cách cờ 51 cm, cần dưới 30 cm.' } });
    await page.getByRole('heading', { name: 'Máy chủ chấm chưa đạt' }).waitFor();
    await page.getByText('Robot dừng cách cờ 51 cm').waitFor();
    assert.equal(await page.getByText('Robot hai chân cũng học như vậy').count(), 0);
    assert.equal(await link(page, 'Tiếp tục').count(), 0);
    await link(page, 'Về Lộ trình').waitFor();
    await link(page, 'Làm lại').click();
    await page.waitForURL(`**/hoc/${LAB}`);
    await page.context().close();
  });
  test('lần này 0 sao nhưng bài đã xong từ trước: vẫn đi tiếp được', async () => {
    const { page } = await handIn({ done: true, graded: { status: 'verified', stars: 0, gained: 0 } });
    await page.getByRole('heading', { name: 'Máy chủ chấm chưa đạt' }).waitFor();
    await link(page, 'Tiếp tục').waitFor();
    await page.context().close();
  });
  test('bấm Tiếp tục khi chưa chấm xong: không báo lên hạng giả; chấm ra 0 sao thì quay về Kết quả để thấy vì sao', async () => {
    const { page, server } = await handIn({ xp: 100 });
    await link(page, 'Tiếp tục').click();
    await page.locator('.finish-xp').waitFor();
    await button(page, 'Tiếp tục').click();
    await page.waitForURL('**/lo-trinh');
    assert.equal(await page.locator('.climb').count(), 0);
    await page.context().close();

    const again = await handIn({ done: false });
    await link(again.page, 'Tiếp tục').click();
    await again.page.locator('.finish-xp').waitFor();
    again.server.graded = { status: 'verified', stars: 0, gained: 0 };
    await again.page.getByRole('heading', { name: 'Máy chủ chấm chưa đạt' }).waitFor();
    void server;
    await again.page.context().close();
  });
  test('rời màn rồi vẫn hỏi tiếp: Lộ trình tự có XP mới', async () => {
    const { page, server } = await handIn();
    await link(page, 'Tiếp tục').click();
    await button(page, 'Tiếp tục').click();
    await page.waitForURL('**/lo-trinh');
    const fresh = page.waitForResponse((response) => response.url().endsWith('/me/progress'));
    server.graded = { status: 'verified', stars: 3, gained: 60 }; server.xp = 60;
    assert.equal(((await (await fresh).json()) as { xp: number }).xp, 60);
    await page.context().close();
  });
  test('tải lại trang lúc đang chấm thì vẫn hỏi tiếp; mất mạng thì chờ; máy chấm chịu thua thì giữ sao tạm', async () => {
    const { page, server } = await handIn({ graded: 'mất mạng' });
    await page.waitForTimeout(2300);
    await page.getByRole('status').getByText('Đang chấm lại').waitFor();
    await page.reload();
    await page.getByRole('status').getByText('Đang chấm lại').waitFor();
    server.graded = { status: 'failed', stars: 3, gained: 60 };
    await page.getByRole('status').getByText('Đang chấm lại').waitFor({ state: 'detached' });
    await stars(page, 3).waitFor();
    assert.equal(await page.getByRole('status').innerText(), '');
    await page.context().close();
  });
  test('hết phiên lúc đang chấm: thôi hỏi, không kẹt chữ Đang chấm lại', async () => {
    const { page, server } = await handIn({ graded: 'đã đăng xuất' });
    await page.getByRole('status').getByText('Đang chấm lại').waitFor({ state: 'detached' });
    const { asked } = server;
    await page.waitForTimeout(3500);
    assert.equal(server.asked, asked);
    await page.context().close();
  });
});

describe('bố cục', { concurrency: 2 }, () => {
  for (const theme of ['dark', 'light'] as const) test(`nền ${theme}: mọi trạng thái không tràn ngang, nút nằm trong màn laptop thấp, axe không báo lỗi`, async () => {
    for (const graded of [{ status: 'provisional', stars: 3, gained: 60 }, { status: 'verified', stars: 3, gained: 60 }, { status: 'verified', stars: 1, gained: 20 }, { status: 'verified', stars: 0, gained: 0, message: 'Robot dừng cách cờ 51 cm, cần dưới 30 cm.' }]) {
      const { page } = await handIn({ done: graded.stars > 0, graded }, theme, { viewport: { width: 1366, height: 650 } });
      await page.locator('.result-grading').getByText(graded.status === 'provisional' ? 'Đang chấm lại' : /Đã chấm xong|Máy chủ chấm/).waitFor({ state: 'attached' });
      assert.deepEqual(await seriousIssues(page), []);
      const box = (await page.locator('.result-actions .primary').boundingBox())!;
      assert.ok(box.y + box.height <= 650, `nút chính ở ${box.y}`);
      for (const width of [360, 390, 820, 1280]) { await page.setViewportSize({ width, height: 760 }); assert.ok(await page.evaluate(() => [document.documentElement, document.querySelector('.result-frame')!].every((el) => el.scrollWidth <= el.clientWidth)), `tràn ngang ở ${width} px`); }
      await page.context().close();
    }
  });
});
