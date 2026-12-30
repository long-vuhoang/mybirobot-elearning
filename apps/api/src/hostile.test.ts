/** Tấn công máy chủ bằng cách gọi thẳng API, bỏ qua mọi thứ web đã chặn: SQL, HTML, sai kiểu dữ liệu, thân yêu cầu dị dạng. Trên PostgreSQL thật. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { apiErrorSchema, type RosterReply, rosterReplySchema } from 'contracts';
import { createApp, type LogLine } from './app.ts';
import { openContent } from './content.ts';
import { addDemo, DEMO_PASSWORD, DEMO_SCHOOL } from './demo.ts';
import { ADMIN_USERNAME, addSchool } from './schools.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const logs: LogLine[] = [];
let db: TestDb, app: ReturnType<typeof createApp>, admin: string, tables: number;
const countTables = async (): Promise<number> => (await db.sql<{ n: number }[]>`select count(*)::int as n from information_schema.tables where table_schema = 'public'`)[0]!.n;
before(async () => { db = await openTestDb(); app = createApp(db.sql, openContent({ drafts: true }), (line) => { logs.push(line); }); tables = await countTables(); });
after(() => db?.close());

const raw = async (method: string, path: string, body?: string, headers: Record<string, string> = {}): Promise<Response> => app.request(`/api/v1${path}`, { method, headers: { cookie: admin, 'content-type': 'application/json', ...headers }, ...(body !== undefined && { body }) });
const login = (schoolCode: unknown, username: unknown, password: unknown): Promise<Response> => raw('POST', '/auth/login', JSON.stringify({ schoolCode, username, password }), { cookie: '' });
beforeEach(async () => {
  await db.sql`truncate schools, login_tries, audit_log cascade`;
  await addDemo(db.sql);
  logs.length = 0;
  const { password } = await addSchool(db.sql, DEMO_SCHOOL, 'x');
  admin = (await login(DEMO_SCHOOL, ADMIN_USERNAME, password)).headers.getSetCookie()[0]!.split(';')[0]!;
  assert.equal((await raw('POST', '/me/password', JSON.stringify({ current: password, next: 'mat-khau-rieng' }))).status, 204);
});
const body = (rows: unknown, more: object = {}): string => JSON.stringify({ schoolYear: '2026-2027', save: true, confirmed: true, rows, ...more });
const row = (more: object = {}): object => ({ line: 2, displayName: 'Vũ Hoàng Long', grade: '8', className: '8A', ...more });
const send = async (rows: unknown, more?: object): Promise<RosterReply> => { const response = await raw('POST', '/school/roster', body(rows, more)); assert.equal(response.status, 200); return rosterReplySchema.parse(await response.json()); };
/** Các bảng còn nguyên, và đúng chừng này người. */
const intact = async (users: number): Promise<void> => {
  assert.deepEqual([(await db.sql<{ n: number }[]>`select count(*)::int as n from users`)[0]!.n, await countTables()], [users, tables]);
  assert.deepEqual(logs.filter(({ status }) => status >= 500), [], 'không yêu cầu nào làm máy chủ hỏng');
};

const SQL = ["'; DROP TABLE users;--", "' OR '1'='1", "' OR 1=1--", "\\'; DELETE FROM users;--", "x' UNION SELECT password_hash FROM users--", "'||(SELECT version())||'", "'; SELECT pg_sleep(5);--", '$1', '$' + '{1}', "%' OR ''='", 'null', "'::uuid"];
test('SQL ở ô đăng nhập: không vào được, không hỏng, không ngủ', async () => {
  const began = performance.now();
  for (const bad of SQL) for (const [code, name, secret] of [[bad, 'hamy.8a', DEMO_PASSWORD], [DEMO_SCHOOL, bad, DEMO_PASSWORD], [DEMO_SCHOOL, 'hamy.8a', bad]]) {
    await db.sql`truncate login_tries`;
    assert.equal((await login(code, name, secret)).status, 400, JSON.stringify([code, name, secret]));
  }
  assert.ok(performance.now() - began < 8000);
  await intact(4);
});
test('SQL ở mọi ô của danh sách: từ chối, không ghi gì', async () => {
  for (const bad of SQL.filter((one) => one !== 'null')) for (const column of ['displayName', 'grade', 'className']) {
    const { problems, slips } = await send([row({ [column]: bad })]);
    assert.ok(problems.length > 0 && !slips.length, `${column}: ${bad}`);
  }
  for (const bad of SQL) assert.equal((await raw('POST', '/school/roster', body([row()], { schoolYear: bad }))).status, 400, bad);
  await intact(4);
});
test('họ tên có dấu nháy thật: lưu và tìm lại đúng từng chữ, nhập lại không trùng', async () => {
  const rows = ["H'Hen Niê", "K’Đăm O'Brien", 'Null', "N'Trang Lơng"].map((displayName, i) => row({ line: i + 2, displayName })), { slips } = await send(rows);
  assert.deepEqual(slips.map(({ displayName }) => displayName), ["H'Hen Niê", "K'Đăm O'Brien", 'Null', "N'Trang Lơng"]);
  for (const { username, password, displayName } of slips) assert.equal(((await (await login(DEMO_SCHOOL, username, password)).json()) as { displayName: string }).displayName, displayName);
  assert.deepEqual((await send(rows)).slips, []);
  await intact(8);
});
test('HTML và mã script gọi thẳng API: từ chối; câu trả lời luôn là JSON nên trình duyệt không chạy', async () => {
  for (const bad of ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '8<svg onload=alert(1)>', '"><b>']) for (const column of ['displayName', 'className', 'grade']) {
    const response = await raw('POST', '/school/roster', body([row({ [column]: bad })]));
    assert.match(response.headers.get('content-type')!, /^application\/json/);
    assert.ok(rosterReplySchema.parse(await response.json()).problems.length, `${column}: ${bad}`);
  }
  await intact(4);
});
test('sai kiểu dữ liệu ở từng ô, từng trường: 400 với câu lỗi đúng khuôn, không bao giờ 500', async () => {
  const wrong: unknown[] = [null, 5, 8.5, true, [], ['8A'], {}, { toString: 'x' }, 'x'.repeat(201)];
  for (const value of wrong) for (const column of ['displayName', 'grade', 'className']) assert.equal((await raw('POST', '/school/roster', body([row({ [column]: value })]))).status, 400, `${column}: ${JSON.stringify(value)?.slice(0, 40)}`);
  for (const line of [0, -1, 1.5, '2', null, Number.MAX_VALUE]) assert.equal((await raw('POST', '/school/roster', body([row({ line })]))).status, 400, `line ${line}`);
  for (const more of [{ save: 'true' }, { save: 1 }, { confirmed: null }, { schoolYear: 2026 }, { schoolYear: '2026-2027 ' }, { rows: {} }, { rows: 'x' }, { rows: null }, { rows: [null] }, { rows: [[]] }, { them: 1 }]) assert.equal((await raw('POST', '/school/roster', body([row()], more))).status, 400, JSON.stringify(more));
  await intact(4);
});
test('thân yêu cầu dị dạng: hỏng, lồng quá sâu, quá lớn, sai loại, khóa __proto__', async () => {
  const code = async (text: string, headers?: Record<string, string>): Promise<number> => { const response = await raw('POST', '/school/roster', text, headers); apiErrorSchema.parse(await response.json()); return response.status; };
  for (const text of ['', '{', 'null', '[]', '"x"', '123', '{"rows":', '\0', '\ud800', `${'['.repeat(1e5)}`, `{"a":${'['.repeat(5e4)}${']'.repeat(5e4)}}`]) assert.equal(await code(text), 400, JSON.stringify(text.slice(0, 20)));
  assert.equal(await code(body([row({ displayName: 'x'.repeat(300_000) })])), 413);
  for (const type of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data', 'text/csv']) assert.equal(await code(body([row()]), { 'content-type': type }), 400, type);
  for (const text of [`{"__proto__":{"role":"school_admin"},${body([row()]).slice(1)}`, body([row()]).replace('"line"', '"constructor":{"prototype":{"x":1}},"line"')]) assert.equal(await code(text), 400);
  assert.equal(({} as { role?: string }).role, undefined);
  await intact(4);
});
test('đủ 500 dòng rác một lúc: báo đủ lỗi, nhanh, không ghi gì', async () => {
  const junk = ['<b>', '😀', '123', '', 'An\u0000', '=1+1', 'a'.repeat(200), "'; DROP TABLE users;--"], began = performance.now();
  const { problems } = await send(Array.from({ length: 500 }, (_, i) => row({ line: i + 2, displayName: junk[i % junk.length], grade: junk[(i * 3) % junk.length], className: junk[(i * 5) % junk.length] })));
  assert.equal(new Set(problems.map(({ line }) => line)).size, 500);
  assert.ok(performance.now() - began < 3000);
  await intact(4);
});
test('300 yêu cầu ngẫu nhiên: máy chủ không hỏng lần nào, mọi em được tạo đều có tên và lớp sạch', async () => {
  let state = 7;
  const next = (below: number): number => { state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0; return Math.floor((state / 2 ** 32) * below); };
  const names = ['Lê Na', 'TRẦN an', "H'hen", 'An 2', '😀', '', ' ', '\u200b', '\ud800', 'x\0', '<i>', '\u0410n', 'nguyễn hà my'.normalize('NFD'), 'constructor', 'null'], grades = ['8', ' 8', '10', '4', 'x', '', '９'], rooms = ['8A', '8 b', '10a1', '10 D1', '9/1', '8!', '', '０8a', 'A8'];
  for (let i = 0; i < 300; i++) {
    const rows = Array.from({ length: 1 + next(2) }, (_, line) => row({ line: line + 2, displayName: names[next(names.length)], grade: grades[next(grades.length)], className: rooms[next(rooms.length)] }));
    assert.equal((await raw('POST', '/school/roster', body(rows, { save: next(4) > 0, confirmed: next(3) > 0 }))).status, 200);
  }
  const made = await db.sql<{ name: string; username: string; room: string; grade: number }[]>`select u.display_name as name, u.username, c.name as room, c.grade from users u join classes c on c.id = u.class_id where u.username !~ '[.]'`;
  assert.ok(made.length > 5);
  for (const { name, username, room, grade } of made) { assert.match(name, /^[\p{L}\p{M}' -]+$/u); assert.match(username, /^[a-z]+\d{2,}$/); assert.match(room, /^\d{1,2}[\p{Lu}\d/]*$/u); assert.equal(Number.parseInt(room, 10), grade); }
  assert.equal(new Set(made.map(({ name, room }) => `${name}/${room}`)).size, made.length, 'không em nào bị tạo hai lần');
  assert.deepEqual(logs.filter(({ status }) => status >= 500), []);
});
test('học sinh và người ngoài không gọi được, dù giả làm quản trị trong dữ liệu gửi lên', async () => {
  const student = (await login(DEMO_SCHOOL, 'hamy.8a', DEMO_PASSWORD)).headers.getSetCookie()[0]!.split(';')[0]!;
  for (const [cookie, status] of [['', 401], [student, 403], ['__Host-phien=x', 401], ["__Host-phien=' OR 1=1--", 401]] as const) for (const more of [{}, { role: 'school_admin', schoolId: 'x' }]) assert.equal((await raw('POST', '/school/roster', body([row()], more), { cookie })).status, status);
  assert.equal((await raw('POST', '/school/roster', body([row()]), { 'x-user-id': "' OR 1=1--" })).status, 401);
  await intact(4);
});
