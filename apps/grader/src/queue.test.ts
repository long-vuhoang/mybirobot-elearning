/** Hàng đợi trên PostgreSQL thật, với lược đồ thật của API. Việc chấm được thay bằng hàm, vì chấm thật đã thử ở grade.test.ts. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { promisify } from 'node:util';
import postgres from 'postgres';
import { adopt, giveBack, hasWork, type Job, type LogLine, MAX_TRIES, settle, takeJob, work } from './queue.ts';
import type { Verdict } from './verdict.ts';

const docker = async (...args: string[]): Promise<string> => (await promisify(execFile)('docker', args)).stdout.trim();
const LAB = 'thcs.c1.b3', NEXT = 'thcs.c1.b4';
let sql: postgres.Sql, close: () => Promise<void>, student: string;
before(async () => {
  const id = await docker('run', '--detach', '--rm', '--pull', 'never', '--publish', '127.0.0.1::5432', '--tmpfs', '/var/lib/postgresql', '--env', 'POSTGRES_HOST_AUTH_METHOD=trust', 'postgres:18-alpine', '-c', 'fsync=off');
  close = async () => { await docker('stop', '--time', '1', id); };
  const url = `postgres://postgres@${(await docker('port', id, '5432/tcp')).split('\n')[0]}/postgres`;
  for (const began = Date.now(); ;) { sql = postgres(url, { onnotice: () => undefined }); try { await sql`select 1`; break; } catch (error) { await sql.end({ timeout: 0 }); if (Date.now() - began > 30_000) throw error; await new Promise((resolve) => setTimeout(resolve, 100)); } }
  await sql.begin((tx) => tx.unsafe(readFileSync(new URL('../../api/db/schema.sql', import.meta.url), 'utf8')));
});
after(async () => { await sql?.end({ timeout: 1 }); await close?.(); });
beforeEach(async () => {
  await sql`truncate schools cascade`;
  const [row] = await sql<{ id: string }[]>`with s as (insert into schools (code, name) values ('THU', 'Thử') returning id), c as (insert into classes (school_id, name, grade, school_year) select id, '8A', 8, '2026-2027' from s returning id, school_id)
    insert into users (school_id, class_id, role, username, display_name, password_hash) select school_id, id, 'student', 'hamy.8a', 'Hà My', 'x' from c returning id`;
  student = row!.id;
});

let minute = 0;
/** Học sinh nộp bài trên web: có dòng tiến độ với sao tạm, bài sau đã mở. */
async function hand(clientStars: number, at = new Date(Date.now() - 3_600_000 + ++minute * 1000)): Promise<string> {
  const [row] = await sql<{ id: string }[]>`insert into submissions (user_id, lesson_id, content_version, sdk_version, payload, client_stars, created_at) values (${student}, ${LAB}, 'v', '1', '{"kind":"lab3d","mode":"code","code":"x"}', ${clientStars}, ${at}) returning id`;
  await sql`insert into lesson_progress (user_id, lesson_id, best_stars, completed_at) values (${student}, ${LAB}, ${clientStars}, ${clientStars ? new Date() : null}) on conflict (user_id, lesson_id) do update set best_stars = greatest(lesson_progress.best_stars, excluded.best_stars), completed_at = coalesce(lesson_progress.completed_at, excluded.completed_at)`;
  if (clientStars) await sql`insert into lesson_progress (user_id, lesson_id) values (${student}, ${NEXT}) on conflict do nothing`;
  return row!.id;
}
const verdict = (stars: number): Verdict => ({ stars, message: `câu của ${stars} sao` });
const lab = async () => (await sql<{ stars: number; done: boolean }[]>`select best_stars as stars, completed_at is not null as done from lesson_progress where user_id = ${student} and lesson_id = ${LAB}`)[0]!;
const xp = async (): Promise<number[]> => (await sql<{ gained: number }[]>`select gained from xp_awards where user_id = ${student} order by best`).map(({ gained }) => gained);
const status = async (id: string) => (await sql<{ status: string; stars: number | null; tries: number }[]>`select status, stars, tries from submissions where id = ${id}`)[0]!;
const take = async (): Promise<Job> => { const job = await takeJob(sql); assert.ok(job, 'phải có việc'); return job; };

test('chấm xong: ghi sao và câu nói, cộng XP theo lúc nộp', async () => {
  const at = new Date('2026-12-20T10:00:00Z'), id = await hand(2, at), job = await take();
  assert.deepEqual([job.id, job.clientStars, job.tries, job.payload], [id, 2, 1, { kind: 'lab3d', mode: 'code', code: 'x' }]);
  assert.equal(await settle(sql, job, verdict(2)), true);
  assert.deepEqual([await status(id), await lab(), await xp()], [{ status: 'verified', stars: 2, tries: 1 }, { stars: 2, done: true }, [40]]);
  assert.equal((await sql<{ at: Date }[]>`select earned_at as at from xp_awards`)[0]!.at.getTime(), at.getTime());
  assert.equal(await takeJob(sql), null);
});
test('trình duyệt gửi ba sao giả: sửa lại đúng, không XP, bài thành chưa xong, bài sau vẫn mở', async () => {
  await hand(3);
  await settle(sql, await take(), verdict(0));
  assert.deepEqual([await lab(), await xp()], [{ stars: 0, done: false }, []]);
  assert.equal((await sql`select 1 from lesson_progress where lesson_id = ${NEXT}`).length, 1);
});
test('nộp nhiều lần: giữ sao cao nhất, XP chỉ cộng phần hơn, thứ tự chấm không quan trọng', async () => {
  for (const stars of [1, 3, 2]) await hand(stars);
  const jobs = [await take(), await take(), await take()];
  for (const [i, stars] of [[2, 2], [0, 1], [1, 3]] as const) await settle(sql, jobs[i]!, verdict(stars));
  assert.deepEqual([await lab(), await xp()], [{ stars: 3, done: true }, [40, 20]]);
  await hand(3);
  await settle(sql, await take(), verdict(3));
  assert.deepEqual(await xp(), [40, 20]);
});
test('một bài chấm ra 0 sao không xóa sao thật của lần trước; còn bài chưa chấm thì vẫn hiện sao tạm', async () => {
  await hand(1); await settle(sql, await take(), verdict(1));
  await hand(3); await hand(2);
  await settle(sql, await take(), verdict(0));
  assert.deepEqual(await lab(), { stars: 2, done: true });
  await settle(sql, await take(), verdict(0));
  assert.deepEqual([await lab(), await xp()], [{ stars: 1, done: true }, [20]]);
});
test('máy chủ chấm được sao mà trình duyệt báo 0: bài thành xong', async () => {
  await hand(0); await settle(sql, await take(), verdict(2));
  assert.deepEqual([await lab(), await xp()], [{ stars: 2, done: true }, [40]]);
});

test('20 máy chấm cùng lấy việc: mỗi bài đúng một máy cầm, bài cũ trước', async () => {
  const ids: string[] = [];
  for (let i = 0; i < 12; i++) ids.push(await hand(1));
  const jobs = (await Promise.all(Array.from({ length: 20 }, () => takeJob(sql)))).filter((job) => job !== null);
  assert.deepEqual(jobs.map(({ id }) => id).sort(), [...ids].sort());
});
test('máy chấm chết giữa chừng: hết hạn khóa thì bài về lại hàng; máy cũ sống lại không ghi đè', async () => {
  await hand(3);
  const old = await take();
  assert.equal(await takeJob(sql), null);
  await sql`update submissions set locked_until = now() - interval '1 second'`;
  const again = await take();
  assert.equal(again.tries, 2);
  assert.equal(await settle(sql, old, verdict(0)), false);
  assert.equal(await settle(sql, again, verdict(3)), true);
  assert.equal(await settle(sql, again, verdict(3)), false);
  assert.deepEqual([await lab(), await xp()], [{ stars: 3, done: true }, [60]]);
});
test('máy chấm hỏng: không tính là bài sai, thử lại sau; hỏng 5 lần thì thôi, giữ sao tạm', async () => {
  const id = await hand(2);
  for (let i = 1; i <= MAX_TRIES; i++) {
    const job = await take();
    assert.equal(await giveBack(sql, job), i === MAX_TRIES);
    assert.equal(await takeJob(sql), null, 'phải chờ một lúc mới thử lại');
    await sql`update submissions set locked_until = null`;
  }
  assert.equal(await takeJob(sql), null);
  assert.deepEqual([await status(id), await lab(), await xp()], [{ status: 'failed', stars: null, tries: 5 }, { stars: 2, done: true }, []]);
});
test('vòng lặp: chấm hết hàng, bài làm hỏng máy chấm không chặn bài sau, bảo dừng thì chấm nốt rồi dừng', async () => {
  const [a, b, c] = [await hand(1), await hand(2), await hand(3)], stop = new AbortController(), logs: LogLine[] = [];
  let count = 0;
  const held: (string | null)[] = [];
  await work(sql, { onHold: (job) => held.push(job?.id ?? null), idleMs: 20, signal: stop.signal, log: (line) => logs.push(line), grade: async () => { count++; if (count === 1) throw new Error('Docker đang tắt'); await new Promise((resolve) => setTimeout(resolve, 30)); if (count === 3) stop.abort(); return verdict(1); } });
  assert.deepEqual([(await status(a)).status, (await status(b)).status, (await status(c)).status], ['provisional', 'verified', 'verified']);
  assert.deepEqual(logs.map(({ stars, error }) => stars ?? error), ['Docker đang tắt', 1, 1]);
  assert.deepEqual(held, [a, null, b, null, c, null]);
  assert.doesNotMatch(JSON.stringify(logs), /hamy|Hà My/);
});
test('mất cơ sở dữ liệu thì máy chấm chờ, không chết', async () => {
  const gone = postgres('postgres://postgres@127.0.0.1:1/x', { connect_timeout: 1, max: 1 }), stop = new AbortController(), logs: LogLine[] = [];
  setTimeout(() => stop.abort(), 300);
  await work(gone, { idleMs: 20, signal: stop.signal, log: (line) => logs.push(line), grade: async () => verdict(1) });
  assert.ok(logs.length > 0 && logs.every(({ error }) => /không lấy được việc/.test(error ?? '')));
  await gone.end({ timeout: 0 });
});
test('máy chấm chết khi đang cầm bài: máy chấm mới nhận lại ngay, không chờ 5 phút; bài đã chấm thì không đụng tới', async () => {
  assert.equal(await hasWork(sql), false);
  const id = await hand(2), held = await take();
  assert.equal(await takeJob(sql), null, 'đang có người cầm');
  assert.equal(await hasWork(sql), true, 'bài đang có người cầm vẫn là còn việc, để máy chấm không bị tắt giữa chừng');
  assert.equal(await adopt(sql), 1);
  const again = await take();
  assert.deepEqual([again.id, again.tries], [id, 2]);
  assert.equal(await settle(sql, held, verdict(0)), false, 'kết quả tới muộn của máy chấm cũ thì bỏ');
  assert.equal(await settle(sql, again, verdict(2)), true);
  assert.deepEqual([await hasWork(sql), await adopt(sql), (await status(id)).status], [false, 0, 'verified']);
});
