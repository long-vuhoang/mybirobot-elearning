import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Course } from 'contracts';
import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright-core';
import { preview, type PreviewServer } from 'vite';

const CHROME = [process.env['CHROME_PATH'], '/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((path) => path && existsSync(path));

export interface Stage { origin: string; browser: Browser; close(): Promise<void> }
/** Mở bản dựng sẵn bằng Chrome thật, có CSP như máy chủ thật. */
export async function openStage(outDir: 'dist' | 'dist-duyet'): Promise<Stage> {
  if (!CHROME) throw new Error('Không tìm thấy Chrome. Chạy: npx playwright-core install chromium');
  const server: PreviewServer = await preview({ root: join(import.meta.dirname, '..'), build: { outDir }, preview: { port: 0 }, logLevel: 'silent' });
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  return { origin: new URL(server.resolvedUrls!.local[0]!).origin, browser, close: async () => { await browser.close(); await server.close(); } };
}

export type Student = 'minhan.5a' | 'hamy.8a' | 'quanghuy.11b';
/** Trang của một học sinh mẫu đã đăng nhập, dữ liệu mới tinh. */
export async function pageOf(stage: Stage, student: Student | null, theme: 'dark' | 'light' = 'dark', options: BrowserContextOptions = {}, learned?: object): Promise<Page> {
  const context = await stage.browser.newContext({ viewport: { width: 1280, height: 860 }, ...options });
  const settings = student ? { [student]: { theme, textSize: 'normal', motion: 'full' } } : {};
  const saved = JSON.stringify({ user: student, settings, learned: learned && student ? { [student]: learned } : {} });
  // Chỉ đặt lần đầu, để thử được việc tải lại trang vẫn còn tiến độ.
  await context.addInitScript(([value, last]) => { if (!localStorage.getItem('mybirobot.ban-duyet')) { localStorage.setItem('mybirobot.ban-duyet', value!); localStorage.setItem('mybirobot.nen', last!); } }, [saved, theme]);
  // Hỏng thì báo sớm, không chờ đủ 30 giây mặc định.
  context.setDefaultTimeout(8000);
  return context.newPage();
}

/** Tiến độ của học sinh đang đứng ở bài id, bước step: mọi bài phía trước đã xong. */
export function before(id: string, step: number): object {
  const course = JSON.parse(readFileSync(join(import.meta.dirname, `../../../content/course.${id.split('.')[0]}.json`), 'utf8')) as Course;
  const ids = course.chapters.flatMap((chapter) => chapter.lessons.map((lesson) => lesson.id));
  return { done: Object.fromEntries(ids.slice(0, ids.indexOf(id)).map((done) => [done, null])), steps: { [id]: step } };
}
