/** Phiếu ý kiến cuối chương, luật ở docs/16. Phần lớn bài thử ở đây là để giữ lời hứa ẩn danh với các em. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { type AccountSlip, apiErrorSchema, auditEntrySchema, type Opinion, progressSchema, schoolClassSchema } from 'contracts';
import { createApp, type LogLine } from './app.ts';
import { openContent } from './content.ts';
import { upgrade } from './db.ts';
import { ADMIN_USERNAME, addSchool } from './schools.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const content = openContent({ drafts: true }), logs: LogLine[] = [], C1 = 'thcs.c1', C2 = 'thcs.c2', GOOD: Opinion = { fit: 'right', liking: 'like', more: 'yes', helps: 'a_little' }, OPEN = { open: true, supervised: true, parentsTold: true };
let db: TestDb, app: ReturnType<typeof createApp>, admin: string, pupils: { id: string; cookie: string }[], room: string;
before(async () => { db = await openTestDb(); app = createApp(db.sql, content, (line) => { logs.push(line); }); });
after(() => db?.close());

const call = async (method: string, path: string, body?: unknown, cookie = admin): Promise<Response> => app.request(`/api/v1${path}`, { method, headers: { cookie, 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) });
const cookieOf = (response: Response): string => response.headers.getSetCookie()[0]!.split(';')[0]!;
const signIn = async (schoolCode: string, username: string, password: string, next: string): Promise<string> => { const cookie = cookieOf(await call('POST', '/auth/login', { schoolCode, username, password }, '')); assert.equal((await call('POST', '/me/password', { current: password, next }, cookie)).status, 204); return cookie; };
async function newSchool(code: string, names: string[]): Promise<{ admin: string; slips: AccountSlip[] }> {
  const { password } = await addSchool(db.sql, code, `Trường ${code}`), cookie = await signIn(code, ADMIN_USERNAME, password!, 'mat-khau-rieng');
  const made = await call('POST', '/school/roster', { schoolYear: '2026-2027', save: true, confirmed: true, rows: names.map((displayName, i) => ({ line: i + 2, displayName, grade: '8', className: '8A' })) }, cookie);
  return { admin: cookie, slips: ((await made.json()) as { slips: AccountSlip[] }).slips };
}
const classId = async (cookie = admin): Promise<string> => schoolClassSchema.array().parse(await (await call('GET', '/school/classes', undefined, cookie)).json())[0]!.id;
/** Em này đã xong mọi bài của những chương này. */
const finished = async (id: string, ...chapters: string[]): Promise<void> => { for (const lesson of content.track('thcs').lessons.filter(({ id: one }) => chapters.some((chapter) => one.startsWith(`${chapter}.`)))) await db.sql`insert into lesson_progress (user_id, lesson_id, completed_at) values (${id}, ${lesson.id}, now()) on conflict (user_id, lesson_id) do update set completed_at = now()`; };
const wanted = async (cookie: string): Promise<string | null> => progressSchema.parse(await (await call('GET', '/me/progress', undefined, cookie)).json()).survey;
const send = (opinion: unknown, cookie = pupils[0]!.cookie, chapter = C1): Promise<Response> => call('POST', `/me/chapters/${chapter}/opinion`, { opinion }, cookie);
const flip = (change: unknown = OPEN, id = room, cookie = admin): Promise<Response> => call('POST', `/school/classes/${id}/survey`, change, cookie);
const votes = async (): Promise<unknown[]> => (await db.sql`select chapter_id as chapter, fit, liking, more, helps, votes from opinions order by votes desc, fit`).map((row) => ({ ...row }));
const refused = async (response: Response, status: number, code: string): Promise<void> => { assert.deepEqual([response.status, apiErrorSchema.parse(await response.json()).error.code], [status, code]); };

beforeEach(async () => {
  await db.sql`truncate schools, login_tries, audit_log cascade`;
  const made = await newSchool('ABC', ['Nguyễn Hà My', 'Vũ Hoàng Long', 'Trần Thị Ánh']);
  admin = made.admin;
  pupils = await Promise.all(made.slips.map(async ({ studentId, username, password }) => ({ id: studentId, cookie: await signIn('ABC', username, password, 'mat-khau-cua-em') })));
  room = await classId();
  await db.sql`truncate audit_log`;
  logs.length = 0;
});

test('mặc định tắt: em không được hỏi, và gửi thẳng cũng không nhận', async () => {
  await finished(pupils[0]!.id, C1);
  assert.equal(await wanted(pupils[0]!.cookie), null);
  await refused(await send(GOOD), 403, 'FORBIDDEN');
  assert.deepEqual(await votes(), []);
});
test('mở phiếu phải xác nhận đủ hai điều; mở và tắt đều vào nhật ký, bấm lại thì không ghi thêm', async () => {
  for (const missing of [{ open: true }, { open: true, supervised: true }, { ...OPEN, parentsTold: false }, { ...OPEN, more: 1 }, {}, { open: 'true' }]) await refused(await flip(missing), 400, 'INVALID');
  assert.deepEqual([(await flip()).status, (await flip()).status, (await flip({ open: false })).status], [204, 204, 204]);
  const entries = auditEntrySchema.array().parse(await (await call('GET', '/school/audit')).json());
  assert.deepEqual(entries.map(({ action, className, student, actor }) => [action, className, student, actor !== null]), [['survey_close', '8A', null, true], ['survey_open', '8A', null, true]]);
});
test('hỏi về chương xong gần nhất, một lần; chưa xong chương nào thì không hỏi', async () => {
  const { id, cookie } = pupils[0]!;
  await flip();
  assert.equal(await wanted(cookie), null);
  await refused(await send(GOOD), 403, 'LOCKED');
  await finished(id, C1, C2);
  assert.equal(await wanted(cookie), C2);
  assert.equal((await send(GOOD, cookie, C2)).status, 204);
  assert.equal(await wanted(cookie), null, 'chương 1 đã qua lâu thì không hỏi nữa');
  await finished(id, 'thcs.c3');
  assert.equal(await wanted(cookie), 'thcs.c3');
});
test('phiếu giống nhau thì cộng dồn, khác nhau thì tách; gửi lại hay gửi cùng lúc vẫn một phiếu', async () => {
  await flip();
  for (const { id } of pupils) await finished(id, C1);
  assert.deepEqual((await Promise.all([1, 2, 3, 4].map(() => send(GOOD)))).map(({ status }) => status), [204, 204, 204, 204]);
  await send({ ...GOOD, fit: 'too_hard' });
  await send(GOOD, pupils[1]!.cookie);
  await send({ ...GOOD, fit: 'hard' }, pupils[2]!.cookie);
  assert.deepEqual(await votes(), [{ chapter: C1, ...GOOD, votes: 2 }, { chapter: C1, ...GOOD, fit: 'hard', votes: 1 }]);
});
test('bỏ qua: không lưu câu trả lời nào, và không hỏi lại', async () => {
  const { id, cookie } = pupils[0]!;
  await flip();
  await finished(id, C1);
  assert.equal((await send(null)).status, 204);
  assert.deepEqual([await votes(), await wanted(cookie)], [[], null]);
});
test('phiếu sai khuôn thì không nhận gì, và em vẫn được trả lời lại', async () => {
  await flip();
  await finished(pupils[0]!.id, C1);
  for (const bad of [undefined, 'right', {}, { ...GOOD, fit: 'x' }, { ...GOOD, note: 'em tên là My' }, { fit: 'right' }, [GOOD]]) await refused(await send(bad), 400, 'INVALID');
  await refused(await send(GOOD, undefined, 'thcs.c99'), 404, 'NOT_FOUND');
  await refused(await send(GOOD, undefined, 'lop5.c1'), 404, 'NOT_FOUND');
  assert.equal(await wanted(pupils[0]!.cookie), C1);
});

test('ẩn danh: bảng câu trả lời không có cột nào chỉ tới học sinh hay thời gian, và không nơi nào nối được hai bảng', async () => {
  await flip();
  for (const { id, cookie } of pupils) { await finished(id, C1); await send(GOOD, cookie); }
  const columns = async (table: string): Promise<string[]> => (await db.sql<{ name: string }[]>`select column_name as name from information_schema.columns where table_name = ${table} order by ordinal_position`).map(({ name }) => name);
  assert.deepEqual(await columns('opinions'), ['class_id', 'chapter_id', 'fit', 'liking', 'more', 'helps', 'votes']);
  assert.deepEqual(await columns('survey_done'), ['user_id', 'chapter_id'], 'không được cho biết em đã trả lời hay bỏ qua');
  const everything = JSON.stringify(await db.sql`select * from opinions`);
  for (const { id } of pupils) assert.ok(!everything.includes(id));
  assert.equal((await db.sql`select * from opinions`).length, 1, 'ba phiếu giống nhau là một dòng, không phải ba dòng theo thứ tự gửi');
  // Bảng nhớ câu trả lời để gửi lại, và nhật ký, cũng không được giữ gì về phiếu.
  assert.equal((await db.sql`select 1 from replies where request like '%opinion%'`).length, 0);
  assert.equal((await db.sql`select 1 from audit_log where action not in ('survey_open')`).length, 0);
  const lines = logs.filter(({ path }) => path.endsWith('/opinion'));
  assert.equal(lines.length, 3);
  for (const line of lines) assert.deepEqual(Object.keys(line).sort(), ['id', 'method', 'ms', 'path', 'status']);
});
test('nhà trường không có đường nào xem phiếu của một em, hay biết em nào đã trả lời', async () => {
  await flip();
  await finished(pupils[0]!.id, C1);
  await send(GOOD);
  const seen = await Promise.all(['/school/classes', `/school/students?class=${room}`, `/school/students/${pupils[0]!.id}`, '/school/overview?year=2026-2027', '/school/audit'].map(async (path) => (await call('GET', path)).text()));
  for (const text of seen) assert.doesNotMatch(text, /too_easy|a_little|opinion|survey_done|liking/);
});
test('xóa hẳn một em: hết dấu vết là em đã được hỏi, còn số phiếu của lớp giữ nguyên', async () => {
  await flip();
  await finished(pupils[0]!.id, C1);
  await send(GOOD);
  assert.equal((await call('POST', `/school/students/${pupils[0]!.id}/delete`, { displayName: 'Nguyễn Hà My' })).status, 204);
  assert.deepEqual([(await db.sql`select 1 from survey_done`).length, await votes()], [0, [{ chapter: C1, ...GOOD, votes: 1 }]]);
});
test('quyền: học sinh không mở được phiếu, quản trị không gửi phiếu, trường khác không với tới lớp này', async () => {
  const other = await newSchool('XYZ', ['Lê Văn Đức']);
  await refused(await flip(OPEN, room, pupils[0]!.cookie), 403, 'FORBIDDEN');
  await refused(await send(GOOD, admin), 403, 'FORBIDDEN');
  await refused(await flip(OPEN, room, other.admin), 404, 'NOT_FOUND');
  for (const bad of ['x', '00000000-0000-0000-0000-000000000000']) await refused(await flip(OPEN, bad), 404, 'NOT_FOUND');
  await flip(OPEN, await classId(other.admin), other.admin);
  await finished(pupils[0]!.id, C1);
  assert.equal(await wanted(pupils[0]!.cookie), null, 'trường khác mở phiếu thì trường này không đổi');
});
test('cơ sở dữ liệu tạo từ bản trước: chạy lại api:setup là dùng được, lớp cũ vẫn tắt phiếu', async () => {
  await db.sql`drop table opinions, survey_done`;
  await db.sql`alter table classes drop column survey_open`;
  await upgrade(db.sql);
  await upgrade(db.sql);
  await finished(pupils[0]!.id, C1);
  assert.equal(await wanted(pupils[0]!.cookie), null);
  await flip();
  assert.deepEqual([(await send(GOOD)).status, (await votes()).length], [204, 1]);
});
