/** Lệnh tạo trường và quản trị, trên PostgreSQL thật, đăng nhập qua API thật. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { meSchema } from 'contracts';
import { createApp } from './app.ts';
import { openContent } from './content.ts';
import { addDemo, DEMO_SCHOOL } from './demo.ts';
import { ADMIN_USERNAME, addSchool, resetAdmin } from './schools.ts';
import { openTestDb, type TestDb } from './testDb.ts';

let db: TestDb, app: ReturnType<typeof createApp>;
before(async () => { db = await openTestDb(); app = createApp(db.sql, openContent({ drafts: true }), () => undefined); });
after(() => db?.close());
beforeEach(async () => { await db.sql`truncate schools, login_tries, audit_log cascade`; });

const call = (method: string, path: string, body?: object, cookie = ''): Promise<Response> => Promise.resolve(app.request(`/api/v1${path}`, { method, headers: { cookie, 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }));
const login = (schoolCode: string, password: string): Promise<Response> => call('POST', '/auth/login', { schoolCode, username: ADMIN_USERNAME, password });
const cookieOf = (response: Response): string => response.headers.getSetCookie()[0]!.split(';')[0]!;
const admins = async (): Promise<number> => (await db.sql<{ n: number }[]>`select count(*)::int as n from users where role = 'school_admin'`)[0]!.n;

test('tạo trường: quản trị đăng nhập được, phải đổi mật khẩu, đổi xong thì hết phải đổi', async () => {
  const { code, name, password } = await addSchool(db.sql, ' nguyendu ', '  THCS   Nguyễn Du ');
  assert.deepEqual([code, name], ['NGUYENDU', 'THCS Nguyễn Du']);
  const response = await login(code, password!), cookie = cookieOf(response), me = meSchema.parse(await response.json());
  assert.deepEqual([response.status, me.role, me.class, me.mustChangePassword, me.school], [200, 'school_admin', null, true, { code, name }]);
  assert.equal((await call('POST', '/me/password', { current: password, next: 'mat-khau-rieng' }, cookie)).status, 204);
  assert.equal(meSchema.parse(await (await call('GET', '/me', undefined, cookie)).json()).mustChangePassword, false);
  assert.equal((await call('GET', '/me/progress', undefined, cookie)).status, 403, 'quản trị không phải học sinh');
});
test('chạy lại, hoặc chạy hai lần cùng lúc: không tạo trùng, không đổi mật khẩu cũ', async () => {
  const both = await Promise.all([addSchool(db.sql, 'ABC', 'Trường A'), addSchool(db.sql, 'ABC', 'Trường A')]), password = both.map((one) => one.password).filter(Boolean);
  assert.equal(password.length, 1);
  const again = await addSchool(db.sql, 'abc', 'Tên khác');
  assert.deepEqual([again.password, again.name, await admins()], [null, 'Trường A', 1]);
  assert.equal((await login('ABC', password[0]!)).status, 200);
});
test('trường có sẵn mà chưa có quản trị thì được thêm, học sinh giữ nguyên', async () => {
  await addDemo(db.sql);
  assert.equal((await login(DEMO_SCHOOL, (await addSchool(db.sql, DEMO_SCHOOL, 'x')).password!)).status, 200);
  assert.equal((await db.sql`select 1 from users where role = 'student'`).length, 3);
});
test('mã hay tên trường sai thì báo, không ghi gì', async () => {
  for (const code of ['AB', 'TRƯỜNG', 'A B C', 'A'.repeat(13), '']) await assert.rejects(addSchool(db.sql, code, 'Tên'), /Mã trường/, code);
  await assert.rejects(addSchool(db.sql, 'ABC', '  '), /tên trường/);
  assert.equal((await db.sql`select 1 from schools`).length, 0);
});
test('quản trị quên mật khẩu: mật khẩu mới dùng được ngay dù đang bị chặn, mật khẩu và phiên cũ thì không; trường khác không ảnh hưởng', async () => {
  const first = await addSchool(db.sql, 'ABC', 'Trường A'), other = await addSchool(db.sql, 'XYZ', 'Trường X'), cookie = cookieOf(await login('ABC', first.password!));
  for (let i = 0; i < 10; i++) await login('ABC', 'sai-mat-khau');
  assert.equal((await login('ABC', first.password!)).status, 429);
  const { password } = await resetAdmin(db.sql, 'abc');
  assert.equal((await call('GET', '/me', undefined, cookie)).status, 401);
  assert.equal((await login('ABC', first.password!)).status, 400);
  const response = await login('ABC', password!);
  assert.deepEqual([response.status, meSchema.parse(await response.json()).mustChangePassword], [200, true]);
  assert.equal((await login('XYZ', other.password!)).status, 200);
  const log = await db.sql<{ action: string; target: string }[]>`select action, target from audit_log`;
  assert.deepEqual([log.length, log[0]!.action, JSON.stringify(log).includes(password!)], [1, 'reset_password', false]);
});
test('đặt lại cho trường không có, hoặc trường chưa có quản trị: nói rõ', async () => {
  await assert.rejects(resetAdmin(db.sql, 'ABC'), /Không có trường ABC/);
  await addDemo(db.sql);
  await assert.rejects(resetAdmin(db.sql, DEMO_SCHOOL), /chưa có quản trị/);
});
test('cơ sở dữ liệu không giữ mật khẩu chưa băm', async () => {
  const { password } = await addSchool(db.sql, 'ABC', 'Trường A'), [row] = await db.sql<{ all: string }[]>`select u::text as all from users u`;
  assert.ok(!row!.all.includes(password!) && row!.all.includes('$argon2id$'));
});
