/** Sao lưu rồi khôi phục sang cơ sở dữ liệu khác, bằng đúng pg_dump và pg_restore sẽ dùng khi vận hành. Cần Docker. */
import assert from 'node:assert/strict';
import { promises as files } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from './app.ts';
import { accessOf, backUp, restore } from './backup.ts';
import { openContent } from './content.ts';
import { connect, type Sql } from './db.ts';
import { addDemo, DEMO_PASSWORD, DEMO_SCHOOL } from './demo.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const { mkdtemp, readdir, readFile, rm, stat, writeFile } = files;
let db: TestDb, folder: string;
before(async () => { db = await openTestDb(); folder = await mkdtemp(join(tmpdir(), 'mybirobot-')); await addDemo(db.sql); });
after(async () => { await rm(folder, { recursive: true, force: true }); await db?.close(); });

/** Cơ sở dữ liệu trống nằm cạnh cơ sở dữ liệu thử. */
async function emptyDb(name: string): Promise<{ url: string; sql: Sql; drop(): Promise<void> }> {
  await db.sql.unsafe(`create database ${name}`);
  const url = Object.assign(new URL(db.url), { pathname: `/${name}` }).href, sql = connect(url);
  return { url, sql, drop: async () => { await sql.end({ timeout: 1 }); await db.sql.unsafe(`drop database ${name} with (force)`); } };
}
/** Nội dung mọi bảng, để so từng dòng. */
async function everything(sql: Sql): Promise<Record<string, string[]>> {
  const tables = await sql<{ name: string }[]>`select table_name as name from information_schema.tables where table_schema = 'public' order by 1`;
  return Object.fromEntries(await Promise.all(tables.map(async ({ name }) => [name, (await sql<{ row: string }[]>`select t::text as row from ${sql(name)} t order by 1`).map(({ row }) => row)] as const)));
}

test('khôi phục ra đúng từng dòng của mọi bảng, học sinh đăng nhập lại được và còn đủ bài', async () => {
  const [my] = await db.sql<{ id: string }[]>`select id from users where username = 'hamy.8a'`;
  await db.sql`insert into step_attempts (user_id, lesson_id, step_id, content_version, answer, correct, client_at, answered_at) values (${my!.id}, 'thcs.c1.b1', 'x', 'x', 0.1, true, now(), now())`;
  await db.sql`insert into submissions (user_id, lesson_id, content_version, sdk_version, payload, client_stars) values (${my!.id}, 'x', 'x', 'x', ${db.sql.json({ code: "'\"\\ dấu tiếng Việt 😀\n" })}, 1)`;
  const path = await backUp(db.url, folder), copy = await emptyDb('khoi_phuc');
  try {
    assert.equal((await stat(path)).mode & 0o777, 0o600, 'chỉ người vận hành đọc được');
    await restore(copy.url, path);
    const before = await everything(db.sql), now = await everything(copy.sql);
    assert.ok(Object.keys(before).length >= 14);
    assert.deepEqual(now, before);
    const app = createApp(copy.sql, openContent({ drafts: true }), () => undefined), login = await app.request('/api/v1/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ schoolCode: DEMO_SCHOOL, username: 'hamy.8a', password: DEMO_PASSWORD }) });
    assert.equal(login.status, 200);
    // Số thứ tự tự tăng phải chạy tiếp, nếu không ghi thêm là đụng mã cũ.
    await copy.sql`insert into step_attempts (user_id, lesson_id, step_id, content_version, correct, client_at, answered_at) values (${my!.id}, 'y', 'y', 'y', false, now(), now())`;
    await assert.rejects(restore(copy.url, path), /đã có bảng/, 'không bao giờ ghi đè');
  } finally { await copy.drop(); }
});
test('tệp hỏng hay cụt: báo lỗi, không để lại bảng nào', async () => {
  const bytes = await readFile(await backUp(db.url, folder)), copy = await emptyDb('tep_hong');
  try {
    for (const [name, content] of [['cut.dump', bytes.subarray(0, bytes.length / 2)], ['rac.dump', Buffer.from('không phải tệp sao lưu')]] as const) {
      await writeFile(join(folder, name), content);
      await assert.rejects(restore(copy.url, join(folder, name)), /pg_restore/);
      assert.deepEqual(Object.keys(await everything(copy.sql)), [], name);
    }
    await assert.rejects(restore(copy.url, join(folder, 'khong-co.dump')), /ENOENT/);
  } finally { await copy.drop(); }
});
test('không nối được cơ sở dữ liệu: báo lỗi, không để lại tệp trông như dùng được', async () => {
  const empty = await mkdtemp(join(folder, 'hong-'));
  await assert.rejects(backUp('postgres://postgres@127.0.0.1:1/khong_co', empty), /pg_dump/);
  assert.deepEqual(await readdir(empty), []);
});
test('thuê cơ sở dữ liệu ngoài: giữ đúng mức mã hóa trong địa chỉ, và mật khẩu có ký tự lạ vẫn đúng', () => {
  assert.deepEqual(accessOf('postgres://chu:p%40ss%2F1@db.vi-du:6543/hoc?sslmode=verify-full'), { PGSSLMODE: 'verify-full', PGSSLROOTCERT: 'system', PGHOST: 'db.vi-du', PGPORT: '6543', PGUSER: 'chu', PGPASSWORD: 'p@ss/1', PGDATABASE: 'hoc' });
  assert.deepEqual(Object.keys(accessOf('postgres://chu@127.0.0.1/hoc')).filter((name) => name.startsWith('PGSSL')), []);
});
test('chỉ giữ 14 tệp gần nhất, và không đụng tới tệp khác trong thư mục', async () => {
  const many = await mkdtemp(join(folder, 'nhieu-'));
  for (let day = 1; day <= 20; day++) await writeFile(join(many, `mybirobot-2026-01-${String(day).padStart(2, '0')}T00-00-00Z.dump`), '');
  for (const name of ['ghi-chu.txt', 'mybirobot-cu.dump', 'a.dump']) await writeFile(join(many, name), '');
  await backUp(db.url, many, new Date('2026-01-21T00:00:00Z'));
  const left = (await readdir(many)).sort();
  assert.deepEqual([left.length, left[0], left.filter((name) => name.startsWith('mybirobot-2026'))[0], left.includes('mybirobot-2026-01-21T00-00-00Z.dump')], [17, 'a.dump', 'mybirobot-2026-01-08T00-00-00Z.dump', true]);
});
