/** Chạy trọn bộ như trên Cloudflare, ngay trên máy này: Worker phát web, container API, máy chấm, hộp chạy code, và PostgreSQL. Rồi chạy kiểm thử web với máy chủ thật qua đúng địa chỉ đó, và tắt ngang từng phần giữa lúc một em đang học.
 *    npm run build && npm run build:server && npm run test:cloud        cần Docker và mạng (lần đầu tải wrangler), chừng năm phút
 *  Không đăng gì lên mạng và không cần tài khoản Cloudflare. */
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SOLUTIONS } from 'lessons/solutions';
import type { Page } from 'playwright-core';
import { arrived, button } from '../helpers.ts';
import { lessonOf, openLesson, openServerStage, signIn } from './stage.ts';

/** Khóa bản, vì cách chạy container trên máy còn đổi theo từng bản. */
const WRANGLER = 'wrangler@4.177.0', PORT = 8790, SITE = `http://localhost:${PORT}`, LESSON = 'thcs.c2.b2', MY = 'hamy.8a';
const CLOUD = join(import.meta.dirname, '../../../cloud'), folder = mkdtempSync(join(tmpdir(), 'mybirobot-cloud-')), LOG = join(folder, 'wrangler.log');
const docker = (...args: string[]): string => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const say = (text: string): void => { process.stdout.write(`${text}\n`); };
const until = async (what: string, right: () => Promise<boolean> | boolean, within = 30_000): Promise<number> => { const began = Date.now(); while (!(await Promise.resolve().then(right).catch(() => false))) { if (Date.now() - began > within) throw new Error(`Chờ quá lâu: ${what}`); await sleep(100); } return Date.now() - began; };
const healthy = async (): Promise<boolean> => (await fetch(`${SITE}/api/v1/health`)).status === 200;

const database = docker('run', '--detach', '--rm', '--publish', '127.0.0.1::5432', '--tmpfs', '/var/lib/postgresql', '--env', 'POSTGRES_HOST_AUTH_METHOD=trust', 'postgres:18-alpine', '-c', 'fsync=off');
const running = (kind: 'ApiServer' | 'Grader' | 'Sandbox'): string[] => docker('ps', '--format', '{{.ID}} {{.Names}}', '--filter', `name=mybirobot-thu-${kind}`).split('\n').filter((line) => line && !line.endsWith('-proxy')).map((line) => line.split(' ')[0]!);
const apis = (): string[] => running('ApiServer'), kill = (id: string): void => { docker('kill', '--signal', 'KILL', id); }, crash = (): void => kill(apis()[0]!);
const empty = async (): Promise<void> => { docker('exec', database, 'psql', '-U', 'postgres', '-qc', 'drop schema public cascade; create schema public;'); if (apis().length) crash(); await until('API lên lại', healthy); };
let wrangler: ReturnType<typeof spawn> | undefined;
try {
  // Container gọi nhau bằng địa chỉ trong mạng Docker, còn kiểm thử thì gọi qua cổng của máy.
  const inside = docker('inspect', '--format', '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}', database), outside = docker('port', database, '5432/tcp').split('\n')[0]!, vars = join(folder, 'vars');
  writeFileSync(vars, `DATABASE_URL=postgres://postgres@${inside}:5432/postgres\n`);
  await until('PostgreSQL', () => { docker('exec', database, 'pg_isready', '-h', '127.0.0.1', '-U', 'postgres'); return true; });
  const log = openSync(LOG, 'w');
  wrangler = spawn('npx', ['--yes', WRANGLER, 'dev', '--config', 'wrangler.jsonc', '--port', String(PORT), '--env-file', vars], { cwd: CLOUD, detached: true, stdio: ['ignore', log, log], env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
  say(`Worker và container sẵn sàng sau ${Math.round(await until('Worker và container', healthy, 180_000) / 1000)} giây.`);

  // Tệp thiếu phải là 404, mã thật thì giữ được lâu, trang chính thì luôn hỏi lại.
  const missing = await fetch(`${SITE}/assets/khong-co.js`), home = await fetch(`${SITE}/hoc/${LESSON}`, { headers: { accept: 'text/html' } });
  assert.deepEqual([missing.status, missing.headers.get('cache-control'), home.status], [404, 'no-store', 200]);
  // Soi đúng tệp Worker chạy code học sinh và tệp mô phỏng, vì CSP đi theo tệp đó.
  const script = (name: string): string => `/${name}/${readdirSync(join(CLOUD, '../web/dist-may-chu', name)).find((file) => file.endsWith('.js'))}`;
  for (const [path, policy] of [['/', /connect-src 'self'/], [script('student'), /^default-src 'none'; script-src 'unsafe-eval'; connect-src 'none'$/], [script('simulation'), /^default-src 'none'/]] as const) assert.match((await fetch(SITE + path, { headers: { accept: 'text/html' } })).headers.get('content-security-policy') ?? '', policy, path);

  const env = { ...process.env, TEST_SITE_URL: SITE, TEST_DATABASE_URL: `postgres://postgres@${outside}/postgres` };
  const run = spawnSync(process.execPath, ['--test', join(import.meta.dirname, 'online.test.ts')], { env, stdio: 'inherit' });
  assert.equal(run.status, 0, 'kiểm thử web với máy chủ thật');

  await empty();
  Object.assign(process.env, env);
  const all = await openServerStage(), { steps } = lessonOf(LESSON);
  try {
    await all.stand(MY, LESSON);
    const page: Page = await (await all.computer()).newPage(), broken: string[] = [];
    page.on('response', (response) => { if (response.status() >= 500) broken.push(`${response.status()} ${new URL(response.url()).pathname}`); });
    await signIn(page, SITE, MY);
    await page.getByRole('heading', { name: /^Chào / }).waitFor();
    await openLesson(page, SITE, LESSON);
    const act = async (index: number, onward = true): Promise<void> => {
      const { title, answer, options } = steps[index]!;
      await page.getByRole('heading', { level: 1, name: title }).waitFor();
      await arrived(page);
      if ('min' in answer) await page.getByRole('slider').fill(String(answer.min)); else await button(page, options![answer.choice]!).click();
      await button(page, 'Kiểm tra').click();
      if (onward) await button(page, 'Tiếp tục').click();
    };
    const stored = (count: number): Promise<number> => until(`máy chủ có ${count} câu`, async () => (await all.progress(MY)).next?.stepIndex === count);
    await act(0);
    crash();
    await act(1);
    say(`Tắt ngang API giữa bài: em học tiếp, máy chủ đủ bài sau ${await stored(2)} ms.`);
    docker('pause', database);
    await act(2);
    await sleep(3000);
    docker('unpause', database);
    say(`Cơ sở dữ liệu treo 3 giây: em học tiếp, máy chủ đủ bài sau ${await stored(3)} ms.`);
    for (let index = 3; index < steps.length - 1; index++) await act(index);
    await act(steps.length - 1, false);
    crash();
    const began = Date.now();
    await button(page, 'Hoàn thành bài').click();
    await page.waitForURL('**/xong', { timeout: 20_000 });
    assert.equal((await all.progress(MY)).lessons[LESSON]?.status, 'done');
    say(`Tắt ngang API đúng lúc hoàn thành bài: vẫn xong bài sau ${Date.now() - began} ms.`);
    assert.deepEqual(broken, [], 'trình duyệt của em không thấy lỗi máy chủ nào');
    crash();
    const answers = await Promise.all(Array.from({ length: 200 }, async () => (await fetch(`${SITE}/api/v1/me`)).status));
    assert.deepEqual([[...new Set(answers)], apis().length], [[401], 1], '200 yêu cầu tới lúc API vừa chết: đều có trả lời, và chỉ một container được bật');
    say('200 yêu cầu tới lúc API vừa chết: đều được trả lời, chỉ một container.');

    // Nộp chín bài của ba em, rồi giết máy chấm và vài hộp giữa lúc đang chấm. Bài nào cũng phải có sao thật, không bài nào bị đổ oan.
    const id = 'thpt.c1.b3', good = SOLUTIONS['3.1']!, HUY = 'quanghuy.11b';
    await all.stand(HUY, id);
    for (let i = 0; i < 9; i++) await all.hand(HUY, id, { kind: 'lab3d', mode: 'code', code: `${good}\n// ${i}` }, 3);
    await until('máy chấm bắt đầu mở hộp', () => running('Sandbox').length > 0, 60_000);
    for (const room of running('Sandbox').slice(0, 2)) try { kill(room); } catch { /* vừa xong việc */ }
    await sleep(1500);
    kill(running('Grader')[0]!);
    const rows = (): string => docker('exec', database, 'psql', '-U', 'postgres', '-Atc', `select status || ' ' || coalesce(stars::text, '-') || ' ' || count(*) from submissions where lesson_id = '${id}' group by status, stars`);
    say(`Giết hai hộp và máy chấm giữa lúc chấm: chín bài đều có ba sao thật sau ${Math.round(await until('chín bài được chấm', () => rows() === 'verified 3 9', 120_000).catch((error: Error) => { throw new Error(`${error.message}, đang có: ${rows().replaceAll('\n', ', ')}`); }) / 1000)} giây.`);
    say(`Hết việc: máy chấm và mọi hộp tự tắt sau ${Math.round(await until('máy chấm tự tắt', () => !running('Grader').length && !running('Sandbox').length, 120_000) / 1000)} giây.`);
  } finally { await all.close(); }
  assert.doesNotMatch(readFileSync(LOG, 'utf8'), /không tới được container/, 'đường tới container bị đứt, xem workerd#7597 trong apps/api/src/server.ts');
  say('Đạt hết.');
} catch (error) {
  try { say(readFileSync(LOG, 'utf8').split('\n').slice(-30).join('\n')); } catch { /* wrangler chưa kịp chạy */ }
  throw error;
} finally {
  if (wrangler?.pid && wrangler.exitCode === null) { const gone = new Promise((resolve) => { wrangler!.once('exit', resolve); }); process.kill(-wrangler.pid, 'SIGINT'); await Promise.race([gone, sleep(15_000)]); }
  // wrangler bị tắt vội thì để sót container của nó.
  for (const id of docker('ps', '--all', '--quiet', '--filter', 'name=mybirobot-thu-').split('\n').filter(Boolean)) try { docker('rm', '--force', id); } catch { /* đang tự xóa */ }
  docker('rm', '--force', database);
  rmSync(folder, { recursive: true, force: true });
}
process.exit();
