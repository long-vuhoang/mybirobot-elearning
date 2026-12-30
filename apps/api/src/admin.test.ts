/** Ai vào được phần quản trị, và quản trị trường này có với tay sang trường khác được không. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { apiErrorSchema } from 'contracts';
import { createApp } from './app.ts';
import { openContent } from './content.ts';
import { addDemo, DEMO_PASSWORD, DEMO_SCHOOL } from './demo.ts';
import { Failure } from './failure.ts';
import { classIn, studentIn } from './reach.ts';
import { ADMIN_USERNAME, addSchool } from './schools.ts';
import { findUser, type User } from './sessions.ts';
import { openTestDb, type TestDb } from './testDb.ts';

let db: TestDb, app: ReturnType<typeof createApp>, first: string;
before(async () => { db = await openTestDb(); app = createApp(db.sql, openContent({ drafts: true }), () => undefined); });
after(() => db?.close());
beforeEach(async () => { await db.sql`truncate schools, login_tries, audit_log cascade`; await addDemo(db.sql); first = (await addSchool(db.sql, DEMO_SCHOOL, 'x')).password!; });

const call = async (method: string, path: string, body?: object, cookie = ''): Promise<Response> => app.request(`/api/v1${path}`, { method, headers: { cookie, 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
const signIn = async (username: string, password: string): Promise<string> => { const response = await call('POST', '/auth/login', { schoolCode: DEMO_SCHOOL, username, password }); assert.equal(response.status, 200); return response.headers.getSetCookie()[0]!.split(';')[0]!; };
const answer = async (cookie: string, method = 'GET', path = '/school/khong-co'): Promise<[number, string]> => { const response = await call(method, path, undefined, cookie); return [response.status, apiErrorSchema.parse(await response.json()).error.code]; };
const readyAdmin = async (): Promise<string> => { const cookie = await signIn(ADMIN_USERNAME, first); assert.equal((await call('POST', '/me/password', { current: first, next: 'mat-khau-rieng' }, cookie)).status, 204); return cookie; };

test('đường dẫn chưa có lệnh nào cũng đã bị chặn: chưa đăng nhập, học sinh, giáo viên', async () => {
  await db.sql`insert into users (school_id, role, username, display_name, password_hash, must_change_password) select school_id, 'teacher', 'cogiao', 'Cô giáo', password_hash, false from users where username = 'hamy.8a'`;
  const student = await signIn('hamy.8a', DEMO_PASSWORD), teacher = await signIn('cogiao', DEMO_PASSWORD);
  for (const method of ['GET', 'POST', 'PATCH', 'DELETE']) for (const path of ['/school', '/school/x', '/school/students/1/password']) {
    assert.deepEqual(await answer('', method, path), [401, 'UNAUTHENTICATED'], `${method} ${path}`);
    for (const cookie of [student, teacher]) assert.deepEqual(await answer(cookie, method, path), [403, 'FORBIDDEN'], `${method} ${path}`);
  }
});
test('quản trị phải đổi mật khẩu ban đầu rồi mới vào được', async () => {
  assert.deepEqual(await answer(await signIn(ADMIN_USERNAME, first)), [403, 'FORBIDDEN']);
  assert.deepEqual(await answer(await readyAdmin()), [404, 'NOT_FOUND'], 'qua được chốt chặn, chỉ là chưa có lệnh này');
});
test('khóa tài khoản quản trị thì mất quyền ngay, dù còn phiên', async () => {
  const cookie = await readyAdmin();
  await db.sql`update users set disabled_at = now() where username = ${ADMIN_USERNAME}`;
  assert.deepEqual(await answer(cookie), [401, 'UNAUTHENTICATED']);
});
test('các đường dẫn khác không bị chốt chặn này đụng tới', async () => {
  const student = await signIn('hamy.8a', DEMO_PASSWORD);
  assert.deepEqual([(await call('GET', '/me/progress', undefined, student)).status, (await call('GET', '/me', undefined, await readyAdmin())).status], [200, 200]);
});
test('lớp và học sinh: trường mình thì thấy, trường khác thì như không tồn tại', async () => {
  await addSchool(db.sql, 'XYZ', 'Trường X');
  const mine = (await findUser(db.sql, DEMO_SCHOOL, ADMIN_USERNAME))!, other = (await findUser(db.sql, 'XYZ', ADMIN_USERNAME))!, { id, classId } = (await findUser(db.sql, DEMO_SCHOOL, 'hamy.8a'))!;
  assert.deepEqual([(await classIn(db.sql, mine, classId!)).name, (await studentIn(db.sql, mine, id)).username], ['8A', 'hamy.8a']);
  const why = async (work: Promise<unknown>): Promise<string> => { try { await work; } catch (error) { assert.ok(error instanceof Failure); return `${error.status} ${error.message}`; } return 'lọt'; };
  const look = async (who: User, find: typeof classIn | typeof studentIn, one: string): Promise<string> => why(find(db.sql, who, one));
  for (const [find, real] of [[classIn, classId!], [studentIn, id]] as const) {
    const missing = await look(mine, find, crypto.randomUUID());
    assert.match(missing, /^404 /);
    for (const [who, one] of [[other, real], [mine, 'abc'], [mine, `${real}' or 1=1`], [mine, '']] as const) assert.equal(await look(who, find, one), missing);
  }
  assert.match(await look(mine, studentIn, mine.id), /^404 /, 'quản trị không phải học sinh nên không sửa được qua đường này');
});
