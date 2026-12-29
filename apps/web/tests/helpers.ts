import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before as beforeAll, test } from 'node:test';
import type { Course, Step, TheoryLesson } from 'contracts';
import { chromium, type Locator, type Browser, type BrowserContextOptions, type BrowserType, type Page } from 'playwright-core';
import { preview, type PreviewServer } from 'vite';

export const CHROME = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((path) => path && existsSync(path));

export interface Stage { origin: string; browser: Browser; close(): Promise<void> }
/** Mở bản dựng sẵn bằng Chrome thật, có CSP như máy chủ thật. */
export async function openStage(outDir: 'dist' | 'dist-duyet' | 'dist-may-chu', type: BrowserType = chromium): Promise<Stage> {
  if (type === chromium && !CHROME) throw new Error('Không tìm thấy Chrome. Chạy: npx playwright-core install chromium');
  const server: PreviewServer = await preview({ root: join(import.meta.dirname, '..'), build: { outDir }, preview: { port: 0 }, logLevel: 'silent' });
  const browser = await (type === chromium ? chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-audio-output'] }) : type.launch());
  return { origin: new URL(server.resolvedUrls!.local[0]!).origin, browser, close: async () => { await browser.close(); await server.close(); } };
}

export type Student = 'minhan.5a' | 'hamy.8a' | 'quanghuy.11b';
/** Trang của một học sinh mẫu đã đăng nhập, dữ liệu mới tinh. */
export async function pageOf(stage: Stage, student: Student | null, theme: 'dark' | 'light' = 'dark', options: BrowserContextOptions = {}, learned?: object): Promise<Page> {
  const context = await stage.browser.newContext({ viewport: { width: 1280, height: 860 }, ...options });
  const settings = student ? { [student]: { theme, textSize: 'normal', motion: 'full' } } : {};
  // Coi như đã lắp xong robot, để vào thẳng được Playground.
  const saved = JSON.stringify({ user: student, settings, seen: student ? { [student]: ['welcome', 'tour', 'build', 'playground'] } : {}, learned: learned && student ? { [student]: learned } : {} });
  // Chỉ đặt lần đầu, để thử được việc tải lại trang vẫn còn tiến độ.
  await context.addInitScript(([value, last]) => { if (!localStorage.getItem('mybirobot.ban-duyet')) { localStorage.setItem('mybirobot.ban-duyet', value!); localStorage.setItem('mybirobot.nen', last!); } }, [saved, theme]);
  // Hỏng thì báo sớm, không chờ đủ 30 giây mặc định.
  context.setDefaultTimeout(8000);
  return context.newPage();
}

/** Tiến độ của học sinh đang đứng ở bài id, bước step: mọi bài và mọi câu phía trước đã xong. */
export function before(id: string, step: number): object {
  const course = JSON.parse(readFileSync(join(import.meta.dirname, `../../../content/course.${id.split('.')[0]}.json`), 'utf8')) as Course;
  const ids = course.chapters.flatMap((chapter) => chapter.lessons.map((lesson) => lesson.id));
  return { done: Object.fromEntries(ids.slice(0, ids.indexOf(id)).map((done) => [done, null])), steps: { [id]: step }, attempts: step ? { [id]: stepsOf(id).slice(0, step).map((done) => ({ stepId: done.id, answer: 0, correct: true, usedHint: false })) } : {} };
}

/** Tiến độ của học sinh đã học hết lộ trình, để Playground mở. */
export function allDone(student: Student): object {
  const level = { 'minhan.5a': 'lop5', 'hamy.8a': 'thcs', 'quanghuy.11b': 'thpt' }[student], course = JSON.parse(readFileSync(join(import.meta.dirname, `../../../content/course.${level}.json`), 'utf8')) as Course;
  return { done: Object.fromEntries(course.chapters.flatMap((chapter) => chapter.lessons.map(({ id }) => [id, null]))), steps: {}, attempts: {} };
}

export const THEORY: [string, Student][] = [['lop5.c2.b2', 'minhan.5a'], ['thcs.c2.b2', 'hamy.8a'], ['thpt.c1.b1', 'quanghuy.11b']];
/** Vào bài thì có màn tải chạy hơn một giây. Chờ nó mở ra, hoặc chờ màn báo tin nếu bài không vào được. */
export const entered = (page: Page): Promise<void> => page.locator('.entry-room:not([inert]), .notice, .result').first().waitFor({ state: 'attached' });
/** Bấm X rồi xác nhận thoát. */
export const leave = async (page: Page): Promise<void> => { await page.getByRole('button', { name: 'Thoát khỏi bài' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Thoát', exact: true }).click(); };
/** Bấm Tiếp tục từ màn kết thúc tới Lộ trình. Có thể đi qua thêm màn chuỗi ngày và màn lên hạng. */
export async function onward(page: Page, press: (name: string) => Promise<void> = (name) => button(page, name).click()): Promise<void> {
  await page.waitForURL('**/xong');
  for (const [here, after] of [['.finish-xp, .finish-had', '.finish-week, .climb, .path'], ['.finish-week', '.climb, .path'], ['.climb', '.path']] as const) {
    if (!(await page.locator(here).count())) continue;
    await press('Tiếp tục');
    await page.locator(after).first().waitFor();
  }
  await page.waitForURL('**/lo-trinh');
}
export const LESSONS_DIR = join(import.meta.dirname, '../../../content/lessons');
export const stepsOf = (id: string): Step[] => (JSON.parse(readFileSync(join(LESSONS_DIR, `${id}.json`), 'utf8')) as TheoryLesson).steps;
/** Câu mới trượt vào xong. Trước đó mọi thứ trong câu còn đang di chuyển, đo vị trí là sai. */
export const arrived = (page: Page): Promise<unknown> => page.locator('.player-step:not([data-leaving])').evaluate((step) => Promise.all(step.getAnimations().map((moving) => moving.finished)));
export const button = (page: Page, name: string): Locator => page.getByRole('button', { name, exact: true });

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
/** Lỗi tiếp cận nghiêm trọng do axe tìm thấy. Nạp axe qua CDP vì CSP của trang chặn script lạ. */
export async function seriousIssues(page: Page): Promise<string[]> {
  if (!(await page.evaluate(() => 'axe' in globalThis))) await (await page.context().newCDPSession(page)).send('Runtime.evaluate', { expression: AXE });
  return page.evaluate(async () => {
    const { violations } = await (globalThis as any).axe.run();
    return violations.filter((v: any) => ['serious', 'critical'].includes(v.impact)).map((v: any) => `${v.id}: ${v.nodes.map((n: any) => n.target.join(' ')).slice(0, 4).join(' | ')}`) as string[];
  });
}

type PageOptions = Parameters<typeof pageOf> extends [Stage, ...infer Rest] ? Rest : never;
/** Mở bản duyệt cho cả tệp kiểm thử. Cuối tệp tự kiểm tra không có lỗi trong console và không gọi ra ngoài. */
export function withStage(): { stage(): Stage; open(path: string, ...options: PageOptions): Promise<Page>; checkQuiet(): void } {
  let stage: Stage;
  const errors: string[] = [], outside: string[] = [];
  beforeAll(async () => { stage = await openStage('dist-duyet'); });
  after(() => stage?.close());
  return {
    stage: () => stage,
    async open(path, ...[student, theme, options, learned]) {
      // Địa chỉ trong Playground chỉ mở khi đã học hết.
      const page = await pageOf(stage, student, theme, options, learned ?? (student && path.startsWith('/playground') ? allDone(student) : undefined));
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      page.on('request', (request) => { if (new URL(request.url()).origin !== stage.origin) outside.push(request.url()); });
      await page.goto(stage.origin + path);
      if (/^\/hoc\/[^/]+$/.test(path)) await entered(page);
      // Màn có khung 3D thì trang chính bận dựng hình trước, máy kiểm thử vẽ bằng CPU nên lâu hơn hẳn.
      await page.locator('h1').first().waitFor({ timeout: path.startsWith('/playground') ? 30_000 : 8000 });
      // Màn chờ có robot bước đi còn phủ bên trên thì chưa bấm được gì.
      if (path.startsWith('/playground')) await page.locator('.walk').waitFor({ state: 'detached', timeout: 30_000 });
      return page;
    },
    checkQuiet: () => { test('không có lỗi trong console và không gọi ra ngoài', () => { assert.deepEqual(errors, []); assert.deepEqual(outside, []); }); },
  };
}
