/** Mở trọn bộ như khi triển khai: PostgreSQL, máy chủ API, web, và máy chấm khi cần, rồi nối chúng lại. */
import assert from 'node:assert/strict';
import { type ChildProcess, execFile, execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { Course, LessonRef, Progress, SubmissionPayload, TheoryLesson } from 'contracts';
import type { BrowserContext, Page } from 'playwright-core';
import { entered, openStage, type Stage, type Student } from '../helpers.ts';

const ROOT = join(import.meta.dirname, '../../../..'), PASSWORD = 'robot-thu-nghiem';
const docker = async (...args: string[]): Promise<string> => (await promisify(execFile)('docker', args)).stdout.trim();
const content = <T>(path: string): T => JSON.parse(readFileSync(join(ROOT, `content/${path}.json`), 'utf8')) as T;
export const lessonOf = (id: string): TheoryLesson => content<TheoryLesson>(`lessons/${id}`);

export interface ServerStage {
  stage: Stage;
  /** Máy mới của một học sinh: chưa đăng nhập, chưa lưu gì. */
  computer(): Promise<BrowserContext>;
  /** Đưa học sinh tới ngay trước bài id bằng chính API, rồi trả lời đúng tới câu step. */
  stand(username: Student, id: string, step?: number): Promise<void>;
  /** Học hết lộ trình của cấp này bằng chính API, để Playground mở. */
  finish(username: Student, level: string): Promise<void>;
  /** Tiến độ trên máy chủ, không qua web. */
  progress(username: Student): Promise<Progress>;
  /** Nộp bài bằng chính API, với số sao tùy ý như người gian lận. */
  hand(username: Student, id: string, payload: SubmissionPayload, stars: number): Promise<void>;
  /** Cho học sinh trở lại như chưa đăng nhập lần nào: phải đặt mật khẩu mới. */
  firstLogin(username: Student): void;
  /** Tạo quản trị cho trường mẫu bằng đúng lệnh trong README. Trả về mật khẩu lệnh in ra. */
  newAdmin(): string;
  /** Bật máy chấm. Trước đó bài nộp nằm chờ trong hàng. */
  startGrader(): void;
  close(): Promise<void>;
}

async function openDatabase(): Promise<{ url: string; close(): Promise<void> }> {
  const given = process.env.TEST_DATABASE_URL;
  if (given) return { url: given, close: async () => undefined };
  const id = await docker('run', '--detach', '--rm', '--publish', '127.0.0.1::5432', '--tmpfs', '/var/lib/postgresql', '--env', 'POSTGRES_HOST_AUTH_METHOD=trust', 'postgres:18-alpine', '-c', 'fsync=off');
  return { url: `postgres://postgres@${(await docker('port', id, '5432/tcp')).split('\n')[0]}/postgres`, close: async () => { await docker('stop', '--time', '1', id); } };
}

/** Phải mở cơ sở dữ liệu trước trình duyệt: Docker thêm card mạng thì Chrome ngắt các tải đang dở. */
export async function openServerStage(): Promise<ServerStage> {
  const database = await openDatabase(), env = { ...process.env, DATABASE_URL: database.url, SHOW_DRAFTS: '1', PORT: '0' };
  let api: ChildProcess | undefined, grader: ChildProcess | undefined, stage: Stage | undefined;
  const close = async (): Promise<void> => { await stage?.close(); api?.kill('SIGTERM'); if (grader) { const gone = new Promise((resolve) => grader!.once('exit', resolve)); grader.kill('SIGTERM'); await gone; } await database.close(); };
  try {
    for (const began = Date.now(); ;) {
      try { execFileSync(process.execPath, [join(ROOT, 'apps/api/src/setup.ts'), '--demo'], { env, stdio: 'pipe' }); break; } catch (error) {
        if (Date.now() - began > 30_000) throw error;
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    }
    // Có TEST_SITE_URL thì thử một bộ đang chạy sẵn, web và API cùng một địa chỉ như khi triển khai. Phải kèm TEST_DATABASE_URL của chính bộ đó.
    const site = process.env.TEST_SITE_URL;
    if (site) process.env.API_URL = site;
    else {
      const server = spawn(process.execPath, [join(ROOT, 'apps/api/src/server.ts')], { env, stdio: ['ignore', 'pipe', 'inherit'] });
      api = server;
      const { listening } = JSON.parse(String(await new Promise((resolve) => server.stdout.once('data', resolve)))) as { listening: string };
      server.stdout.resume();
      process.env.API_URL = `http://${listening}`;
    }
    stage = await openStage('dist-may-chu');
    if (site) stage = { ...stage, origin: site };
  } catch (error) { await close(); throw error; }

  const cookies = new Map<string, string>();
  const call = async (username: Student, method: string, path: string, body?: object): Promise<any> => {
    if (!cookies.has(username)) {
      const login = await fetch(`${process.env.API_URL}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ schoolCode: 'THU', username, password: PASSWORD }) });
      cookies.set(username, login.headers.getSetCookie()[0]!.split(';')[0]!);
    }
    const response = await fetch(`${process.env.API_URL}/api/v1${path}`, { method, headers: { cookie: cookies.get(username)!, 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
    assert.ok(response.ok, `${method} ${path}: ${response.status}`);
    return response.status === 204 ? undefined : response.json();
  };
  let tick = 0;
  const attemptsOf = (id: string, to?: number): object => ({ attempts: lessonOf(id).steps.slice(0, to).map(({ id: stepId, answer }) => ({ stepId, answer: 'min' in answer ? answer.min : answer.choice, correct: true, usedHint: false, at: new Date(Date.now() - 60_000 + ++tick).toISOString() })) });
  const learn = async (username: Student, lessons: readonly LessonRef[]): Promise<void> => {
    for (const { id, kind, status } of lessons) {
      if (kind === 'theory' && status === 'ready') await call(username, 'POST', `/me/lessons/${id}/attempts`, attemptsOf(id));
      await call(username, 'POST', `/me/lessons/${id}/complete`);
    }
  };
  return {
    stage, close,
    computer: async () => { const context = await stage!.browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' }); context.setDefaultTimeout(8000); return context; },
    async stand(username, id, step = 0) {
      const lessons = content<Course>(`course.${id.split('.')[0]}`).chapters.flatMap((chapter) => chapter.lessons);
      await learn(username, lessons.slice(0, lessons.findIndex((lesson) => lesson.id === id)));
      if (step) { await call(username, 'POST', `/me/lessons/${id}/attempts`, attemptsOf(id, step)); await call(username, 'PUT', `/me/lessons/${id}/step`, { stepIndex: step }); }
    },
    async finish(username, level) { const { lessons: now } = await call(username, 'GET', '/me/progress') as Progress; await learn(username, content<Course>(`course.${level}`).chapters.flatMap((chapter) => chapter.lessons).filter(({ id }) => now[id]?.status !== 'done')); },
    progress: (username) => call(username, 'GET', '/me/progress') as Promise<Progress>,
    hand: async (username, id, payload, stars) => { await call(username, 'POST', `/me/lessons/${id}/submissions`, { payload, stars }); },
    firstLogin(username) { execFileSync(process.execPath, [join(ROOT, 'apps/api/src/setup.ts'), '--first-login', username], { env, stdio: 'pipe' }); },
    newAdmin: () => / Mật khẩu: (\S+)/.exec(execFileSync(process.execPath, [join(ROOT, 'apps/api/src/setup.ts'), '--add-school', 'THU', 'Trường dùng thử'], { env, encoding: 'utf8' }))![1]!,
    // Bộ đang chạy sẵn trên Cloudflare thì máy chấm tự bật khi có bài nộp.
    startGrader() { if (process.env.TEST_SITE_URL) return; grader ??= spawn(process.execPath, [join(ROOT, 'apps/grader/src/main.ts')], { env: { ...env, GRADERS: '2' }, stdio: ['ignore', 'ignore', 'inherit'] }); },
  };
}

/** Đăng nhập bằng form như học sinh thật. */
export async function signIn(page: Page, origin: string, username: Student, password = PASSWORD): Promise<void> {
  await page.goto(`${origin}/dang-nhap`);
  await page.getByLabel('Mã trường').fill('THU');
  await page.getByLabel('Tên đăng nhập').fill(username);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
}
export async function openLesson(page: Page, origin: string, id: string): Promise<void> { await page.goto(`${origin}/hoc/${id}`); await entered(page); }
