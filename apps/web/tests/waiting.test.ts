/** Dấu chờ mạng ở thanh trên, với máy chủ giả bằng route. Cần `npm run build:server` trước. Gửi thật thì xem tests/server. */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { openStage, pageOf, seriousIssues, type Stage } from './helpers.ts';

let stage: Stage;
before(async () => { stage = await openStage('dist-may-chu'); });
after(() => stage?.close());

/** Trang chủ của học sinh có một việc đang kẹt trong máy. */
async function openWaiting(theme: 'dark' | 'light', width: number, textSize: 'normal' | 'large', kid: boolean) {
  const page = await pageOf(stage, null, theme, { viewport: { width, height: 700 } }), level = kid ? 'lop5' : 'thpt', lessonId = `${level}.c1.b1`;
  const me = { id: '1', displayName: 'Nguyễn Hà My', username: 'x', role: 'student', school: { code: 'THU', name: 'Trường' }, class: { id: '1', name: kid ? '5A' : '11B', grade: kid ? 5 : 11, level }, settings: { theme, textSize, motion: 'reduced', sound: 'on' }, mustChangePassword: false, seen: ['welcome', 'tour'] };
  const progress = { level, contentVersion: '1', next: { lessonId, stepIndex: 1, steps: 5, skipped: [] }, lessons: { [lessonId]: { status: 'current', stars: null } }, streak: { days: 128, today: true, week: Array(7).fill(true) }, xp: 40, chapters: {} };
  await page.addInitScript((lesson) => {
    const opening = indexedDB.open('mybirobot', 1);
    opening.onupgradeneeded = () => { opening.result.createObjectStore('cho-gui', { keyPath: 'id' }).createIndex('user', 'user'); };
    opening.onsuccess = () => { opening.result.transaction('cho-gui', 'readwrite').objectStore('cho-gui').put({ id: 'a', user: '1', order: 1, job: { kind: 'step', lessonId: lesson, stepIndex: 1 } }); };
  }, lessonId);
  await page.route('**/api/v1/**', (route) => { const path = new URL(route.request().url()).pathname; return path.endsWith('/me') ? route.fulfill({ json: me }) : path.endsWith('/progress') ? route.fulfill({ json: progress }) : route.abort(); });
  await page.goto(stage.origin);
  await page.locator('.waiting-chip').waitFor();
  return page;
}
describe('dấu chờ mạng', { concurrency: 4 }, () => {
  for (const [theme, kid] of [['dark', true], ['light', false]] as const) for (const textSize of ['normal', 'large'] as const) test(`nền ${theme}, cỡ chữ ${textSize}: không tràn ngang, axe không báo lỗi, xưng hô đúng cấp`, async () => {
    const page = await openWaiting(theme, 390, textSize, kid);
    assert.match(await page.locator('.waiting').innerText(), kid ? /của em/ : /của bạn/);
    assert.deepEqual(await seriousIssues(page), []);
    for (let width = 360; width <= 1300; width += 9) { await page.setViewportSize({ width, height: 700 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `tràn ngang ở ${width} px`); }
    await page.context().close();
  });
});
