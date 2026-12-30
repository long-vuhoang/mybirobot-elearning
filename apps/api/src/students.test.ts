/** Quản lý lớp và học sinh qua API thật, trên PostgreSQL thật. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { type AccountSlip, accountSlipSchema, apiErrorSchema, type AuditEntry, auditEntrySchema, type SchoolClass, schoolClassSchema, type SchoolOverview, schoolOverviewSchema, type SchoolStudent, schoolStudentSchema } from 'contracts';
import { createApp, type LogLine } from './app.ts';
import { openContent } from './content.ts';
import { ADMIN_USERNAME, addSchool, resetAdmin } from './schools.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const logs: LogLine[] = [], YEAR = '2026-2027', LESSON = 'thcs.c1.b1', content = openContent({ drafts: true });
let db: TestDb, app: ReturnType<typeof createApp>, admin: string, slips: AccountSlip[];
before(async () => { db = await openTestDb(); app = createApp(db.sql, content, (line) => { logs.push(line); }); });
after(() => db?.close());

const call = async (method: string, path: string, body?: object, cookie = admin): Promise<Response> => app.request(`/api/v1${path}`, { method, headers: { cookie, 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
const get = async <T>(path: string, schema: { parse(value: unknown): T }, cookie?: string): Promise<T> => { const response = await call('GET', path, undefined, cookie); assert.equal(response.status, 200, path); return schema.parse(await response.json()); };
const login = (code: string, username: string, password: string): Promise<Response> => call('POST', '/auth/login', { schoolCode: code, username, password }, '');
const cookieOf = (response: Response): string => response.headers.getSetCookie()[0]!.split(';')[0]!;
const signIn = async (username: string, password: string, code = 'ABC'): Promise<string> => { const response = await login(code, username, password); assert.equal(response.status, 200, username); return cookieOf(response); };
/** Đăng nhập bằng phiếu rồi tự đặt mật khẩu mới. */
const settle = async ({ username, password }: AccountSlip, next = 'mat-khau-cua-em'): Promise<string> => { const cookie = await signIn(username, password); assert.equal((await call('POST', '/me/password', { current: password, next }, cookie)).status, 204); return cookie; };
async function newSchool(code: string, pupils: [string, string][]): Promise<{ cookie: string; slips: AccountSlip[] }> {
  const { password } = await addSchool(db.sql, code, `Trường ${code}`), cookie = await signIn(ADMIN_USERNAME, password!, code);
  await call('POST', '/me/password', { current: password, next: 'mat-khau-rieng' }, cookie);
  const response = await call('POST', '/school/roster', { schoolYear: YEAR, save: true, confirmed: true, rows: pupils.map(([displayName, className], i) => ({ line: i + 2, displayName, grade: String(Number.parseInt(className, 10)), className })) }, cookie);
  return { cookie, slips: ((await response.json()) as { slips: AccountSlip[] }).slips };
}
beforeEach(async () => {
  await db.sql`truncate schools, login_tries, audit_log cascade`;
  logs.length = 0;
  ({ cookie: admin, slips } = await newSchool('ABC', [['Nguyễn Hà My', '8A'], ['Vũ Hoàng Long', '8A'], ['Trần Thị Ánh', '8A'], ['Lê Văn Đức', '10A1']]));
  await db.sql`truncate audit_log`;
});
const classes = (): Promise<SchoolClass[]> => get('/school/classes', schoolClassSchema.array());
const inClass = async (name: string): Promise<SchoolStudent[]> => get(`/school/students?class=${(await classes()).find((room) => room.name === name)!.id}`, schoolStudentSchema.array());
const student = (id: string): Promise<SchoolStudent> => get(`/school/students/${id}`, schoolStudentSchema);
const change = async (id: string, body: object): Promise<SchoolStudent> => { const response = await call('PATCH', `/school/students/${id}`, body); assert.equal(response.status, 200); return schoolStudentSchema.parse(await response.json()); };
const actions = async (): Promise<string[]> => (await db.sql<{ action: string }[]>`select action from audit_log order by id`).map(({ action }) => action);
const refused = async (response: Response | Promise<Response>, status: number, says: RegExp): Promise<void> => { const answer = await response; assert.equal(answer.status, status); assert.match(apiErrorSchema.parse(await answer.json()).error.message, says); };
const [MY, LONG, ANH, DUC] = [0, 1, 2, 3];

test('danh sách lớp và học sinh: đúng số, xếp theo tên chứ không theo họ, không có điểm hay mật khẩu', async () => {
  await settle(slips[LONG]!);
  assert.deepEqual((await classes()).map(({ name, grade, students, onFirstPassword }) => [name, grade, students, onFirstPassword]), [['8A', 8, 3, 2], ['10A1', 10, 1, 1]]);
  assert.deepEqual((await inClass('8A')).map(({ displayName, onFirstPassword, locked }) => [displayName, onFirstPassword, locked]), [['Trần Thị Ánh', true, false], ['Vũ Hoàng Long', false, false], ['Nguyễn Hà My', true, false]]);
});
test('tìm: gõ không dấu, gõ có dấu, viết hoa, một phần tên, tên đăng nhập đều ra; gõ quá ngắn thì nhắc', async () => {
  const find = async (text: string): Promise<string[]> => (await get(`/school/students?find=${encodeURIComponent(text)}`, schoolStudentSchema.array())).map(({ displayName }) => displayName);
  for (const text of ['ha my', 'Hà My', 'HÀ MY', 'nguyen', 'hamy', slips[MY]!.username, 'Hà My'.normalize('NFD')]) assert.deepEqual(await find(text), ['Nguyễn Hà My'], text);
  assert.deepEqual(await find('anh'), ['Trần Thị Ánh']);
  assert.deepEqual(await find('duc'), ['Lê Văn Đức'], 'chữ đ');
  await db.sql`update users set username = 'duc.10a1' where id = ${slips[DUC]!.studentId}`;
  assert.deepEqual(await find('duc.10a1'), ['Lê Văn Đức'], 'tên đăng nhập kiểu cũ có dấu chấm');
  for (const text of ['khong co ai', "' or 1=1--", '%%', '<script>']) if (text.replace(/[^a-z0-9]/g, '').length >= 2) assert.deepEqual(await find(text), [], text);
  for (const text of ['', 'a', '  ', '%', '😀']) await refused(call('GET', `/school/students?find=${encodeURIComponent(text)}`), 400, /ít nhất 2 chữ/);
});
test('đặt lại mật khẩu: mật khẩu và phiên cũ hết dùng được, kể cả đang bị chặn vì gõ sai; phải đổi mật khẩu lại', async () => {
  const { studentId, username } = slips[MY]!, old = await settle(slips[MY]!);
  for (let i = 0; i < 10; i++) await login('ABC', username, 'sai');
  const slip = accountSlipSchema.parse(await (await call('POST', `/school/students/${studentId}/password`)).json());
  assert.deepEqual([slip.studentId, slip.username, slip.displayName, slip.className], [studentId, username, 'Nguyễn Hà My', '8A']);
  assert.equal((await call('GET', '/me', undefined, old)).status, 401);
  assert.equal((await login('ABC', username, 'mat-khau-cua-em')).status, 400);
  assert.equal(((await (await login('ABC', username, slip.password)).json()) as { mustChangePassword: boolean }).mustChangePassword, true);
  assert.equal((await student(studentId)).onFirstPassword, true);
  assert.deepEqual(await actions(), ['reset_password']);
  assert.ok(!JSON.stringify([logs, await db.sql`select a::text from audit_log a`]).includes(slip.password));
});
test('cấp lại phiếu cả lớp: chỉ em chưa tự đặt mật khẩu và không bị khóa; phiếu cũ hết dùng, em khác không đổi gì', async () => {
  const long = await settle(slips[LONG]!), { id } = (await classes()).find(({ name }) => name === '8A')!;
  await change(slips[ANH]!.studentId, { locked: true });
  const again = accountSlipSchema.array().parse(await (await call('POST', `/school/classes/${id}/slips`)).json());
  assert.deepEqual(again.map(({ displayName, username }) => [displayName, username]), [['Nguyễn Hà My', slips[MY]!.username]]);
  assert.equal((await login('ABC', slips[MY]!.username, slips[MY]!.password)).status, 400);
  assert.equal((await login('ABC', again[0]!.username, again[0]!.password)).status, 200);
  assert.equal((await call('GET', '/me', undefined, long)).status, 200, 'em đã tự đặt mật khẩu vẫn đang học');
  assert.equal((await login('ABC', slips[DUC]!.username, slips[DUC]!.password)).status, 200, 'lớp khác không đổi');
  assert.deepEqual([...await db.sql`select action, target from audit_log where action = 'reissue'`], [{ action: 'reissue', target: '1' }]);
  await settle(again[0]!);
  await refused(call('POST', `/school/classes/${id}/slips`), 400, /không còn em nào/);
});
test('khóa: đăng xuất ngay, không vào lại được; mở khóa thì còn đủ bài, nhưng phiên cũ không sống lại', async () => {
  const { studentId, username } = slips[MY]!, cookie = await settle(slips[MY]!), step = content.theory(LESSON)!.steps[0]!;
  await call('POST', `/me/lessons/${LESSON}/attempts`, { attempts: [{ stepId: step.id, answer: 'min' in step.answer ? step.answer.min : step.answer.choice, correct: true, usedHint: false, at: new Date().toISOString() }] }, cookie);
  const xp = ((await (await call('GET', '/me/progress', undefined, cookie)).json()) as { xp: number }).xp;
  assert.ok(xp > 0);
  assert.equal((await change(studentId, { locked: true })).locked, true);
  assert.equal((await call('GET', '/me', undefined, cookie)).status, 401);
  assert.equal((await login('ABC', username, 'mat-khau-cua-em')).status, 400);
  assert.equal((await change(studentId, { locked: false })).locked, false);
  assert.equal((await call('GET', '/me', undefined, cookie)).status, 401, 'phiên trước khi khóa');
  assert.equal(((await (await call('GET', '/me/progress', undefined, await signIn(username, 'mat-khau-cua-em'))).json()) as { xp: number }).xp, xp);
  assert.deepEqual(await actions(), ['lock', 'unlock']);
});
test('thêm một em: có phiếu, đăng nhập được, viết lại họ tên cho đúng kiểu; trùng hẳn tên với em khác vẫn thêm được', async () => {
  const { id } = (await classes())[0]!, add = (displayName: string): Promise<Response> => call('POST', '/school/students', { displayName, classId: id });
  const made = await Promise.all(['NGUYỄN hà my', 'Nguyễn Hà My', 'Nguyễn Hà My'].map(async (name) => accountSlipSchema.parse(await (await add(name)).json())));
  assert.deepEqual(new Set(made.map(({ displayName }) => displayName)), new Set(['Nguyễn Hà My']));
  assert.equal(new Set([...made, ...slips].map(({ username }) => username)).size, 7);
  await settle(made[0]!);
  for (const [name, says] of [['An 2', /^Họ tên không được có số/], ['<b>An</b>', /^Họ tên có ký tự lạ/], ['a'.repeat(61), /^Họ tên dài quá 60/], ['\u200b', /^Chưa có họ tên/], ['   ', /khuôn/]] as const) await refused(add(name), 400, says);
  assert.deepEqual(await actions(), ['add', 'add', 'add']);
});
test('sửa tên và chuyển lớp: tên đăng nhập, mật khẩu và bài học giữ nguyên; không đổi gì thì nhật ký không ghi', async () => {
  const { studentId, username } = slips[MY]!, cookie = await settle(slips[MY]!), [a, b] = await classes() as [SchoolClass, SchoolClass];
  const now = await change(studentId, { displayName: 'nguyễn hà mỹ', classId: b.id });
  assert.deepEqual([now.displayName, now.class.name, now.username, now.onFirstPassword], ['Nguyễn Hà Mỹ', '10A1', username, false]);
  assert.equal(((await (await call('GET', '/me', undefined, cookie)).json()) as { class: { name: string } }).class.name, '10A1', 'đang học thì không bị đăng xuất');
  await change(studentId, { displayName: 'Nguyễn Hà Mỹ', classId: b.id, locked: false });
  assert.deepEqual(await actions(), ['rename', 'move']);
  await refused(call('PATCH', `/school/students/${studentId}`, { displayName: 'My 2', classId: a.id }), 400, /không được có số/);
  assert.equal((await student(studentId)).class.name, '10A1', 'sai một thứ thì không đổi thứ nào');
  for (const body of [{}, { username: 'x' }, { locked: 'true' }, { displayName: 5 }, { role: 'school_admin' }]) await refused(call('PATCH', `/school/students/${studentId}`, body), 400, /khuôn/);
});
test('tổng quan: số liệu khớp cơ sở dữ liệu, chỉ tính năm học đang xem và tuần này theo giờ Việt Nam', async () => {
  const overview = (year = YEAR): Promise<SchoolOverview> => get(`/school/overview?year=${year}`, schoolOverviewSchema);
  assert.deepEqual(await overview(), { classes: 2, students: 4, signedIn: 0, activeThisWeek: 0 });
  for (const who of [MY, LONG, ANH]) await settle(slips[who]!);
  const learn = (id: string, at: string) => db.sql`insert into step_attempts (user_id, lesson_id, step_id, content_version, answer, correct, client_at, answered_at) values (${id}, 'x', 'x', 'x', 1, true, ${at}, ${at})`;
  const [week] = await db.sql<{ monday: Date }[]>`select date_trunc('week', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh' as monday`, monday = week!.monday.getTime();
  await learn(slips[MY]!.studentId, new Date(monday).toISOString());
  await learn(slips[LONG]!.studentId, new Date(monday - 1000).toISOString());
  await db.sql`insert into submissions (user_id, lesson_id, content_version, sdk_version, payload, client_stars) values (${slips[ANH]!.studentId}, 'x', 'x', 'x', '{}', 1)`;
  assert.deepEqual(await overview(), { classes: 2, students: 4, signedIn: 3, activeThisWeek: 2 });
  assert.deepEqual(await overview('2025-2026'), { classes: 0, students: 0, signedIn: 0, activeThisWeek: 0 });
  for (const year of ['', '2026', "2026-2027' or 1=1"]) await refused(call('GET', `/school/overview?year=${encodeURIComponent(year)}`), 400, /Năm học/);
});
test('xóa hẳn: phải gõ đúng họ tên; xong thì không bảng nào còn dấu vết của em, em khác giữ nguyên', async () => {
  const { studentId, username } = slips[MY]!, cookie = await settle(slips[MY]!), remove = (displayName: unknown): Promise<Response> => call('POST', `/school/students/${studentId}/delete`, { displayName });
  // Mỗi bảng có dữ liệu học sinh một dòng, để biết chắc bảng nào cũng được xóa.
  await db.sql`insert into lesson_progress (user_id, lesson_id) values (${studentId}, 'x')`;
  await db.sql`insert into step_attempts (user_id, lesson_id, step_id, content_version, answer, correct, client_at, answered_at) values (${studentId}, 'x', 'x', 'x', 1, true, now(), now())`;
  await db.sql`insert into submissions (user_id, lesson_id, content_version, sdk_version, payload, client_stars) values (${studentId}, 'x', 'x', 'x', '{}', 1)`;
  await db.sql`insert into xp_awards (user_id, lesson_id, source, best, gained, earned_at) values (${studentId}, 'x', 'x', 1, 1, now())`;
  await db.sql`insert into robot_looks (user_id, robot, look) values (${studentId}, 'biped', '{}')`;
  await db.sql`insert into replies (user_id, key, request, status, body) values (${studentId}, 'x', 'x', 200, '{}')`;
  await db.sql`insert into review_attempts (user_id, chapter_id, content_version, question_ids) values (${studentId}, 'x', 'x', ${Array(8).fill('x')})`;
  await db.sql`insert into survey_done (user_id, chapter_id) values (${studentId}, 'x')`;
  await login('ABC', username, 'sai');
  const tables = (await db.sql<{ name: string }[]>`select table_name as name from information_schema.tables where table_schema = 'public'`).map(({ name }) => name), traces = async (text: string): Promise<string[]> => { const found: string[] = []; for (const name of tables) if ((await db.sql`select 1 from ${db.sql(name)} t where t::text like ${`%${text}%`} limit 1`).length) found.push(name); return found.sort(); };
  assert.deepEqual(await traces(studentId), ['lesson_progress', 'replies', 'review_attempts', 'robot_looks', 'sessions', 'step_attempts', 'submissions', 'survey_done', 'users', 'xp_awards']);
  for (const wrong of ['', 'Nguyễn Hà', 'Vũ Hoàng Long', null, 5, undefined, ['Nguyễn Hà My']]) await refused(remove(wrong), 400, /Chưa xóa gì/);
  assert.equal((await student(studentId)).id, studentId);
  assert.equal((await remove(' nguyễn  hà MY ')).status, 204);
  assert.deepEqual([await traces(username), await traces('Hà My')], [[], []]);
  assert.deepEqual(await traces(studentId), ['audit_log'], 'nhật ký chỉ còn một mã không tra ra được ai');
  assert.equal((await call('GET', '/me', undefined, cookie)).status, 401);
  await refused(call('GET', `/school/students/${studentId}`), 404, /học sinh này/);
  await refused(remove('Nguyễn Hà My'), 404, /học sinh này/);
  assert.equal((await inClass('8A')).length, 2);
});
test('nhật ký: ai làm gì với em nào, mới nhất trước, từng trang 50 dòng; em đã xóa thì không còn tên', async () => {
  const audit = (query = ''): Promise<AuditEntry[]> => get(`/school/audit${query}`, auditEntrySchema.array()), { studentId } = slips[MY]!, [a, b] = await classes() as [SchoolClass, SchoolClass];
  await change(studentId, { displayName: 'Nguyễn Hà Mỹ' });
  await change(studentId, { classId: b.id });
  await call('POST', `/school/classes/${a.id}/slips`);
  await change(slips[LONG]!.studentId, { locked: true });
  await resetAdmin(db.sql, 'ABC');
  admin = await signIn(ADMIN_USERNAME, (await resetAdmin(db.sql, 'ABC')).password!);
  await db.sql`update users set must_change_password = false where role = 'school_admin'`;
  const all = await audit();
  assert.deepEqual(all.map(({ actor, action, student: who, count }) => [actor, action, who, count]), [[null, 'reset_password', null, null], [null, 'reset_password', null, null], ['Quản trị trường', 'lock', 'Vũ Hoàng Long', null], ['Quản trị trường', 'reissue', null, 2], ['Quản trị trường', 'move', 'Nguyễn Hà Mỹ', null], ['Quản trị trường', 'rename', 'Nguyễn Hà Mỹ', null]]);
  await call('POST', `/school/students/${studentId}/delete`, { displayName: 'Nguyễn Hà Mỹ' });
  const [first, , , , , moved] = await audit();
  assert.deepEqual([first!.action, first!.student, moved!.action, moved!.student], ['delete', null, 'move', null]);
  for (let i = 0; i < 60; i++) await change(slips[ANH]!.studentId, { locked: i % 2 === 0 });
  const page = await audit(), rest = await audit(`?before=${page.at(-1)!.id}`);
  assert.deepEqual([page.length, rest.length, new Set([...page, ...rest].map(({ id }) => id)).size], [50, 17, 67]);
  for (const bad of ['x', "1' or 1=1", '-1', '9'.repeat(30)]) await refused(call('GET', `/school/audit?before=${encodeURIComponent(bad)}`), 400, /khuôn/);
});
test('trường khác: không thấy, không tìm ra, không sửa được, và không chuyển học sinh sang được', async () => {
  const other = await newSchool('XYZ', [['Nguyễn Hà My', '8A']]), { studentId } = slips[MY]!, [mine] = await classes() as [SchoolClass], [theirs] = await get('/school/classes', schoolClassSchema.array(), other.cookie) as [SchoolClass];
  await db.sql`truncate audit_log`;
  assert.deepEqual((await get('/school/students?find=ha my', schoolStudentSchema.array(), other.cookie)).map(({ id }) => id), [other.slips[0]!.studentId]);
  for (const [method, path, body] of [['GET', `/school/students?class=${mine.id}`], ['GET', `/school/students/${studentId}`], ['PATCH', `/school/students/${studentId}`, { locked: true }], ['POST', `/school/students/${studentId}/password`], ['POST', `/school/classes/${mine.id}/slips`], ['POST', `/school/students/${studentId}/delete`, { displayName: 'Nguyễn Hà My' }], ['POST', '/school/students', { displayName: 'Lê Na', classId: mine.id }], ['PATCH', `/school/students/${other.slips[0]!.studentId}`, { classId: mine.id }], ['GET', "/school/students/' or 1=1"], ['GET', '/school/students?class=x']] as const) await refused(call(method, path, body, other.cookie), 404, /^Không tìm thấy/);
  await refused(call('PATCH', `/school/students/${studentId}`, { classId: theirs.id }), 404, /lớp này/);
  // Chính quản trị cũng không khóa hay đặt lại được qua đường của học sinh.
  const [self] = await db.sql<{ id: string }[]>`select u.id from users u join schools s on s.id = u.school_id where s.code = 'ABC' and u.role = 'school_admin'`;
  await refused(call('PATCH', `/school/students/${self!.id}`, { locked: true }), 404, /học sinh này/);
  assert.deepEqual(await actions(), []);
  await change(studentId, { locked: true });
  await change(studentId, { locked: false });
  assert.deepEqual(await get('/school/audit', auditEntrySchema.array(), other.cookie), [], 'nhật ký cũng không lẫn');
  assert.equal((await login('ABC', slips[MY]!.username, slips[MY]!.password)).status, 200);
});
test('học sinh không gọi được lệnh nào', async () => {
  const cookie = await settle(slips[MY]!), { studentId } = slips[LONG]!;
  for (const [method, path] of [['GET', '/school/classes'], ['GET', `/school/overview?year=${YEAR}`], ['GET', '/school/students?find=long'], ['GET', `/school/students/${studentId}`], ['PATCH', `/school/students/${studentId}`], ['POST', `/school/students/${studentId}/password`], ['POST', '/school/students'], ['POST', '/school/classes/x/slips'], ['POST', `/school/students/${studentId}/delete`], ['GET', '/school/audit']] as const) assert.equal((await call(method, path, undefined, cookie)).status, 403, `${method} ${path}`);
});
