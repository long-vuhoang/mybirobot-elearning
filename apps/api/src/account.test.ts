/** Đăng nhập, phiên, cài đặt và mật khẩu, chạy trên PostgreSQL thật. Cần Docker hoặc TEST_DATABASE_URL. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before, beforeEach, test } from 'node:test';
import { apiErrorSchema, type Me, meSchema, settingsSchema } from 'contracts';
import { createApp, type LogLine } from './app.ts';
import { openContent } from './content.ts';
import { connect, upgrade } from './db.ts';
import { addDemo, DEMO_PASSWORD, DEMO_STUDENTS } from './demo.ts';
import { openTestDb, type TestDb } from './testDb.ts';
import { MAX_TRIES } from './tries.ts';

let db: TestDb, app: ReturnType<typeof createApp>;
const logs: LogLine[] = [];
before(async () => { db = await openTestDb(); app = createApp(db.sql, openContent({ drafts: false }), (line) => logs.push(line)); });
after(() => db?.close());
beforeEach(async () => { await db.sql`truncate schools, login_tries cascade`; await addDemo(db.sql); logs.length = 0; });

type Extra = { cookie?: string; headers?: Record<string, string> };
const call = async (method: string, path: string, body?: unknown, { cookie, headers }: Extra = {}): Promise<Response> => app.request(`/api/v1${path}`, {
  method, headers: { ...(body !== undefined && { 'content-type': 'application/json' }), ...(cookie && { cookie }), ...headers }, ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
});
const signIn = (username = 'hamy.8a', password = DEMO_PASSWORD, extra: Extra = {}, schoolCode = 'THU'): Promise<Response> => call('POST', '/auth/login', { schoolCode, username, password }, extra);
const cookieOf = (response: Response): string => response.headers.getSetCookie()[0]!.split(';')[0]!;
const session = async (username?: string, password?: string): Promise<string> => { const response = await signIn(username, password); assert.equal(response.status, 200); return cookieOf(response); };
const failed = async (response: Response, status: number, code: string): Promise<string> => { const { error } = apiErrorSchema.parse(await response.json()); assert.deepEqual([response.status, error.code], [status, code]); return error.message; };
const signedIn = async (cookie: string): Promise<boolean> => (await call('GET', '/me', undefined, { cookie })).status === 200;

test('đăng nhập đúng: trả tài khoản, đặt cookie trang không đọc được và hết khi đóng trình duyệt', async () => {
  const response = await signIn(), me = meSchema.parse(await response.json());
  assert.deepEqual([me.displayName, me.role, me.school, me.class?.name, me.class?.level, me.settings.theme], ['Nguyễn Hà My', 'student', { code: 'THU', name: 'Trường dùng thử' }, '8A', 'thcs', 'dark']);
  const cookie = response.headers.getSetCookie()[0]!;
  for (const rule of [/^__Host-phien=[\w-]{43};/, /HttpOnly/, /Secure/, /SameSite=Lax/, /Path=\//]) assert.match(cookie, rule);
  assert.doesNotMatch(cookie, /Max-Age|Expires|Domain/i);
  assert.deepEqual(meSchema.parse(await (await call('GET', '/me', undefined, { cookie: cookieOf(response) })).json()), me);
});
test('ba học sinh mẫu vào đúng cấp học', async () => {
  const levels = await Promise.all(DEMO_STUDENTS.map(async ({ username }) => ((await (await signIn(username)).json()) as Me).class?.level));
  assert.deepEqual(levels, ['lop5', 'thcs', 'thpt']);
});
test('gõ thừa dấu cách, lẫn chữ hoa ở mã trường và tên đăng nhập vẫn vào được; mật khẩu thì phải đúng từng chữ', async () => {
  assert.equal((await signIn('  HaMy.8A ', DEMO_PASSWORD, {}, ' thu ')).status, 200);
  await failed(await signIn('hamy.8a', DEMO_PASSWORD.toUpperCase()), 400, 'INVALID');
  await failed(await signIn('hamy.8a', `${DEMO_PASSWORD} `), 400, 'INVALID');
});
test('giáo viên không thuộc lớp nào vẫn đăng nhập được', async () => {
  await db.sql`insert into users (school_id, role, username, display_name, password_hash) select school_id, 'teacher', 'colan', 'Cô Lan', password_hash from users limit 1`;
  assert.deepEqual([meSchema.parse(await (await signIn('colan')).json())].map(({ role, class: room }) => [role, room]), [['teacher', null]]);
});

test('sai trường, sai tên, sai mật khẩu, tài khoản đã khóa, gửi thiếu hay dị dạng: cùng một câu, không có cookie', async () => {
  await db.sql`update users set disabled_at = now() where username = 'minhan.5a'`;
  const right = { schoolCode: 'THU', username: 'hamy.8a', password: DEMO_PASSWORD }, messages = new Set<string>();
  const wrong: unknown[] = [
    { ...right, schoolCode: 'KHAC' }, { ...right, username: 'khong.co' }, { ...right, password: 'sai' }, { ...right, username: 'minhan.5a' },
    {}, { ...right, password: '' }, { ...right, password: 12345678 }, { ...right, password: 'a'.repeat(5000) }, { ...right, username: ['hamy.8a'] }, { ...right, username: 'hamy.8a\0' }, { ...right, username: 'a'.repeat(5000) }, { ...right, schoolCode: null }, { ...right, username: "' or 1=1 --" },
  ];
  for (const body of wrong) {
    const response = await call('POST', '/auth/login', body);
    assert.deepEqual(response.headers.getSetCookie(), []);
    messages.add(await failed(response, 400, 'INVALID'));
  }
  assert.equal(messages.size, 1);
});
test('thân yêu cầu không phải object JSON thì báo lỗi khuôn, không phải lỗi máy chủ', async () => {
  for (const body of ['', '{', 'null', '[]', '"x"', '5']) await failed(await call('POST', '/auth/login', body), 400, 'INVALID');
  await failed(await call('POST', '/auth/login', { schoolCode: 'THU', username: 'hamy.8a', password: DEMO_PASSWORD }, { headers: { 'content-type': 'text/plain' } }), 400, 'INVALID');
  await failed(await call('POST', '/auth/login', { password: 'a'.repeat(300_000) }), 413, 'INVALID');
});
test('tên không có thật cũng tốn thời gian băm như tên có thật', async () => {
  const time = async (username: string): Promise<number> => { const spent: number[] = []; for (let i = 0; i < 7; i++) { const began = performance.now(); await signIn(username, 'sai'); spent.push(performance.now() - began); } return spent.sort((a, b) => a - b)[3]!; };
  await signIn('khoi.dong', 'sai');
  const [real, fake] = [await time('hamy.8a'), await time('khong.co')];
  assert.ok(fake > real / 3, `có thật ${real.toFixed(1)} ms, không có ${fake.toFixed(1)} ms`);
});

test('sai 10 lần thì khóa, kể cả gõ đúng; tài khoản khác không bị ảnh hưởng; qua 15 phút thì mở', async () => {
  for (let i = 0; i < MAX_TRIES; i++) await failed(await signIn('hamy.8a', 'sai'), 400, 'INVALID');
  assert.match(await failed(await signIn(), 429, 'RATE_LIMITED'), /15 phút/);
  assert.equal((await signIn('minhan.5a')).status, 200);
  await db.sql`update login_tries set tried_at = tried_at - interval '16 minutes'`;
  assert.equal((await signIn()).status, 200);
});
test('viết hoa hay thêm dấu cách không được thêm lượt đoán', async () => {
  const spellings = ['hamy.8a', 'HAMY.8A', ' hamy.8a', 'Hamy.8a '];
  for (let i = 0; i < MAX_TRIES; i++) await signIn(spellings[i % spellings.length], 'sai', {}, i % 2 ? 'thu' : ' THU');
  await failed(await signIn(), 429, 'RATE_LIMITED');
});
test('tên không có thật cũng bị khóa y như vậy, để không lộ tên nào có thật', async () => {
  for (let i = 0; i < MAX_TRIES; i++) await signIn('khong.co', 'sai');
  await failed(await signIn('khong.co', 'sai'), 429, 'RATE_LIMITED');
});
test('gửi 40 lần đoán cùng lúc: chỉ 10 lần được so mật khẩu', async () => {
  const statuses = await Promise.all(Array.from({ length: 40 }, async () => (await signIn('hamy.8a', 'sai')).status));
  assert.deepEqual([statuses.filter((s) => s === 400).length, statuses.filter((s) => s === 429).length], [MAX_TRIES, 40 - MAX_TRIES]);
});
test('đăng nhập đúng thì đếm lại từ đầu', async () => {
  for (let round = 0; round < 2; round++) { for (let i = 0; i < MAX_TRIES - 1; i++) await signIn('hamy.8a', 'sai'); assert.equal((await signIn()).status, 200); }
});

test('chưa đăng nhập, cookie bịa, phiên hết hạn hoặc tài khoản vừa bị khóa: báo đăng nhập lại', async () => {
  const cookie = await session();
  for (const extra of [{}, { cookie: '__Host-phien=' }, { cookie: '__Host-phien=bia-dat' }, { cookie: 'phien=x' }]) for (const [method, path, body] of [['GET', '/me'], ['PATCH', '/me/settings', {}], ['POST', '/me/password', { current: 'a', next: 'b' }]] as const) await failed(await call(method, path, body, extra), 401, 'UNAUTHENTICATED');
  await db.sql`update sessions set expires_at = now() - interval '1 second'`;
  assert.equal(await signedIn(cookie), false);
  const again = await session();
  await db.sql`update users set disabled_at = now() where username = 'hamy.8a'`;
  assert.equal(await signedIn(again), false);
});
test('phiên dài 8 giờ, cơ sở dữ liệu không giữ token, phiên cũ được dọn', async () => {
  await session('minhan.5a');
  await db.sql`update sessions set expires_at = now() - interval '1 second'`;
  const token = (await session()).split('=')[1]!, rows = await db.sql<{ hash: Buffer; hours: number }[]>`select token_hash as hash, extract(epoch from expires_at - now()) / 3600 as hours from sessions`;
  assert.equal(rows.length, 1);
  assert.ok(Math.abs(Number(rows[0]!.hours) - 8) < 0.01);
  assert.ok(!rows[0]!.hash.includes(Buffer.from(token)) && !rows[0]!.hash.equals(Buffer.from(token, 'base64url')));
});
test('đăng xuất thì cookie cũ hết dùng được, phiên ở máy khác vẫn còn; đăng xuất lần nữa không lỗi', async () => {
  const [here, elsewhere] = [await session(), await session()], response = await call('POST', '/auth/logout', undefined, { cookie: here });
  assert.equal(response.status, 204);
  assert.match(response.headers.getSetCookie()[0]!, /^__Host-phien=;.*Max-Age=0/);
  assert.deepEqual([await signedIn(here), await signedIn(elsewhere)], [false, true]);
  for (const extra of [{ cookie: here }, {}]) assert.equal((await call('POST', '/auth/logout', undefined, extra)).status, 204);
});
test('máy dùng chung: bạn sau đăng nhập đè lên thì phiên của bạn trước hết luôn', async () => {
  const first = await session(), second = cookieOf(await signIn('minhan.5a', DEMO_PASSWORD, { cookie: first }));
  assert.notEqual(first, second);
  assert.deepEqual([await signedIn(first), await signedIn(second)], [false, true]);
});
test('trang đang hiện học sinh khác với người đang đăng nhập thì bị từ chối, không ghi gì', async () => {
  const [mine, other] = await Promise.all(['hamy.8a', 'minhan.5a'].map(async (name) => ((await (await signIn(name)).json()) as Me).id)), cookie = await session();
  assert.equal((await call('PATCH', '/me/settings', { theme: 'light' }, { cookie, headers: { 'x-user-id': mine! } })).status, 200);
  await failed(await call('PATCH', '/me/settings', { theme: 'dark' }, { cookie, headers: { 'x-user-id': other! } }), 401, 'UNAUTHENTICATED');
  assert.equal(((await (await call('GET', '/me', undefined, { cookie })).json()) as Me).settings.theme, 'light');
});

test('cài đặt: đổi một phần thì giữ phần còn lại, đăng nhập lại vẫn còn, hai tab đổi cùng lúc không mất cái nào', async () => {
  const cookie = await session();
  const [a, b] = await Promise.all([call('PATCH', '/me/settings', { theme: 'light' }, { cookie }), call('PATCH', '/me/settings', { sound: 'off' }, { cookie })]);
  assert.deepEqual([a!.status, b!.status], [200, 200]);
  assert.deepEqual(settingsSchema.parse(await (await call('PATCH', '/me/settings', {}, { cookie })).json()), { theme: 'light', textSize: 'normal', motion: 'full', sound: 'off' });
  assert.equal(((await (await signIn()).json()) as Me).settings.theme, 'light');
});
test('cài đặt lạ hoặc sai giá trị thì từ chối cả gói, không ghi phần đúng', async () => {
  const cookie = await session();
  for (const change of [{ theme: 'tím' }, { theme: 'light', quyen: 'admin' }, { theme: 'light', sound: null }, { __proto__: null, constructor: 1 }]) await failed(await call('PATCH', '/me/settings', change, { cookie }), 400, 'INVALID');
  assert.equal(((await (await call('GET', '/me', undefined, { cookie })).json()) as Me).settings.theme, 'dark');
});
test('tài khoản tạo từ trước khi có thêm một cài đặt vẫn đủ các phần', async () => {
  await db.sql`update users set settings = '{"theme":"light"}'`;
  assert.deepEqual(meSchema.parse(await (await signIn()).json()).settings, { theme: 'light', textSize: 'normal', motion: 'full', sound: 'on' });
});

const change = (cookie: string, current: unknown, next: unknown): Promise<Response> => call('POST', '/me/password', { current, next }, { cookie });
test('đổi mật khẩu: phiên này còn, phiên khác hết, mật khẩu cũ hết dùng được, thôi bắt đổi', async () => {
  await db.sql`update users set must_change_password = true`;
  assert.equal(meSchema.parse(await (await signIn()).json()).mustChangePassword, true);
  const [here, elsewhere, friend] = [await session(), await session(), await session('minhan.5a')];
  assert.equal((await change(here, DEMO_PASSWORD, 'mật khẩu mới 🤖')).status, 204);
  assert.deepEqual([await signedIn(here), await signedIn(elsewhere), await signedIn(friend)], [true, false, true]);
  await failed(await signIn(), 400, 'INVALID');
  assert.equal(meSchema.parse(await (await signIn('hamy.8a', 'mật khẩu mới 🤖')).json()).mustChangePassword, false);
  const rows = await db.sql<{ username: string; must: boolean; hash: string }[]>`select username, must_change_password as must, password_hash as hash from users order by username`;
  assert.deepEqual(rows.map(({ username, must }) => [username, must]), [['hamy.8a', false], ['minhan.5a', true], ['quanghuy.11b', true]]);
  assert.match(rows[0]!.hash, /^\$argon2id\$/);
});
test('đổi mật khẩu: sai mật khẩu cũ, quá ngắn, quá dài, trùng mật khẩu cũ, sai kiểu thì từ chối và nói đúng lý do', async () => {
  const cookie = await session();
  for (const [current, next, says] of [['sai', 'mat-khau-moi', /hiện tại chưa đúng/], [DEMO_PASSWORD, '1234567', /ít nhất 8/], [DEMO_PASSWORD, 'a'.repeat(201), /dài nhất 200/], [DEMO_PASSWORD, DEMO_PASSWORD, /phải khác/], [DEMO_PASSWORD, 12345678, /khuôn/], [undefined, 'mat-khau-moi', /khuôn/]] as const) assert.match(await failed(await change(cookie, current, next), 400, 'INVALID'), says);
  assert.equal((await signIn()).status, 200);
});
test('ngồi vào máy bạn bỏ quên để dò mật khẩu cũ: sai 10 lần thì khóa, nhưng bạn ấy vẫn đăng nhập được', async () => {
  const cookie = await session();
  for (let i = 0; i < MAX_TRIES; i++) await change(cookie, 'sai', 'mat-khau-moi');
  await failed(await change(cookie, DEMO_PASSWORD, 'mat-khau-moi'), 429, 'RATE_LIMITED');
  assert.equal((await signIn()).status, 200);
});
test('hai tab cùng đổi mật khẩu: chỉ một tab được', async () => {
  const cookies = [await session(), await session()], results = await Promise.all(cookies.map((cookie, i) => change(cookie, DEMO_PASSWORD, `mat-khau-tab-${i}`))), won = results.findIndex(({ status }) => status === 204);
  assert.equal(results.filter(({ status }) => status === 204).length, 1);
  assert.equal((await signIn('hamy.8a', `mat-khau-tab-${won}`)).status, 200);
  assert.equal(await signedIn(cookies[won]!), true);
});

test('đường dẫn lạ trả 404 theo ApiError; mọi câu trả lời đều cấm lưu lại', async () => {
  const response = await call('GET', '/khong-co');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  await failed(response, 404, 'NOT_FOUND');
  assert.equal((await signIn()).headers.get('cache-control'), 'no-store');
});
test('log có mã yêu cầu nhưng không có tên, mật khẩu hay token, kể cả khi hỏng', async () => {
  const cookie = await session(), response = await signIn('hamy.8a', 'mat-khau-bi-mat');
  await change(cookie, 'mat-khau-bi-mat', 'mat-khau-moi');
  assert.equal(logs.length, 3);
  assert.equal(logs[1]!.id, response.headers.get('x-request-id'));
  assert.doesNotMatch(JSON.stringify(logs), new RegExp(['hamy', 'Hà My', 'bi-mat', DEMO_PASSWORD, cookie.split('=')[1]].join('|')));
});
test('cơ sở dữ liệu hỏng: trả câu chung, không lộ chi tiết, log chỉ có mã lỗi', async () => {
  await db.sql`alter table sessions rename to sessions_mat`;
  try {
    assert.doesNotMatch(await failed(await call('GET', '/me', undefined, { cookie: '__Host-phien=x' }), 500, 'INTERNAL'), /sessions|relation/);
    assert.match(logs.at(-1)!.error!, /42P01$/);
    assert.doesNotMatch(JSON.stringify(logs), /sessions/);
  } finally { await db.sql`alter table sessions_mat rename to sessions`; }
});
test('không thêm tài khoản mẫu vào cơ sở dữ liệu đã có trường', async () => {
  await assert.rejects(addDemo(db.sql), /đã có trường/);
  assert.equal((await db.sql`select 1 from users`).length, 3);
});

test('nơi chạy hỏi thăm: sống thì 200, mất cơ sở dữ liệu thì 503 và nói rõ, không cần đăng nhập, không lộ gì khác', async () => {
  const fine = await call('GET', '/health');
  assert.deepEqual([fine.status, await fine.json()], [200, { database: true }]);
  const lost = connect('postgres://postgres@127.0.0.1:1/khong_co'), response = await createApp(lost, openContent({ drafts: false }), () => undefined).request('/api/v1/health');
  assert.deepEqual([response.status, await response.json()], [503, { database: false }]);
  await lost.end({ timeout: 1 });
});
test('chạy như thật: mở cổng, đăng nhập qua mạng, nhận tín hiệu tắt thì tắt gọn', async () => {
  const child = spawn(process.execPath, [new URL('./server.ts', import.meta.url).pathname], { env: { ...process.env, DATABASE_URL: db.url, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    const { listening } = JSON.parse(String(await new Promise((resolve) => child.stdout.once('data', resolve)))) as { listening: string };
    const response = await fetch(`http://${listening}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ schoolCode: 'THU', username: 'hamy.8a', password: DEMO_PASSWORD }) });
    assert.equal(meSchema.parse(await response.json()).username, 'hamy.8a');
    // Đăng xuất là 204. Worker của Cloudflare gọi thì phải có thân, gọi thẳng thì vẫn trống như thường.
    const leave = async (headers: Record<string, string>): Promise<unknown[]> => { const out = await fetch(`http://${listening}/api/v1/auth/logout`, { method: 'POST', headers: { cookie: response.headers.getSetCookie()[0]!.split(';')[0]!, ...headers } }); return [out.status, await out.text(), out.headers.get('x-empty-status'), out.headers.getSetCookie().length]; };
    assert.deepEqual([await leave({ 'x-no-empty': '1' }), await leave({})], [[200, '-', '204', 1], [204, '', null, 1]]);
    child.kill('SIGTERM');
    assert.deepEqual(await new Promise((resolve) => child.once('exit', (code, signal) => resolve([code, signal]))), [0, null]);
  } finally { child.kill('SIGKILL'); }
});

test('phần làm quen: học sinh mới chưa xem gì; xem xong thì nhớ ở tài khoản, sang máy khác cũng vậy; ghi trùng hay cùng lúc vẫn một lần', async () => {
  await db.sql`update users set seen = '{}'`;
  const cookie = await session(), seenBy = async (as: string) => meSchema.parse(await (await call('GET', '/me', undefined, { cookie: as })).json()).seen;
  assert.deepEqual(await seenBy(cookie), []);
  assert.deepEqual((await Promise.all([1, 2, 3].map(() => call('POST', '/me/seen', { intro: 'welcome' }, { cookie })))).map(({ status }) => status), [204, 204, 204]);
  await call('POST', '/me/seen', { intro: 'tour' }, { cookie });
  await call('POST', '/me/seen', { intro: 'build' }, { cookie });
  await call('POST', '/me/seen', { intro: 'playground' }, { cookie });
  assert.deepEqual([await seenBy(await session()), await seenBy(await session('minhan.5a'))], [['welcome', 'tour', 'build', 'playground'], []]);
  for (const body of [{}, { intro: 'khac' }, { intro: null }, { intro: ['tour'] }]) await failed(await call('POST', '/me/seen', body, { cookie }), 400, 'INVALID');
  await failed(await call('POST', '/me/seen', { intro: 'tour' }), 401, 'UNAUTHENTICATED');
});
test('cơ sở dữ liệu tạo từ bản trước: chạy lại api:setup thì có thêm cột, dữ liệu cũ còn nguyên', async () => {
  await db.sql`alter table users drop column seen`;
  await db.sql`drop table robot_looks`;
  await upgrade(db.sql); await upgrade(db.sql);
  const me = meSchema.parse(await (await signIn()).json());
  assert.deepEqual([me.displayName, me.seen, (await db.sql`select 1 from robot_looks`).length], ['Nguyễn Hà My', [], 0]);
});
