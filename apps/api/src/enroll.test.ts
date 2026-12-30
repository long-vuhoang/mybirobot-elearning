/** Nhập danh sách qua API thật, trên PostgreSQL thật. Từng câu báo lỗi kiểm ở roster.test.ts. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { type RosterImport, type RosterReply, type RosterRow, rosterReplySchema } from 'contracts';
import { createApp, type LogLine } from './app.ts';
import { openContent } from './content.ts';
import { ADMIN_USERNAME, addSchool } from './schools.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const logs: LogLine[] = [];
let db: TestDb, app: ReturnType<typeof createApp>, admin: string;
before(async () => { db = await openTestDb(); app = createApp(db.sql, openContent({ drafts: true }), (line) => { logs.push(line); }); });
after(() => db?.close());

const call = async (method: string, path: string, body?: object, cookie = admin, more: Record<string, string> = {}): Promise<Response> => app.request(`/api/v1${path}`, { method, headers: { cookie, 'content-type': 'application/json', ...more }, ...(body && { body: JSON.stringify(body) }) });
const login = (schoolCode: string, username: string, password: string): Promise<Response> => call('POST', '/auth/login', { schoolCode, username, password }, '');
async function newAdmin(code: string): Promise<string> {
  const first = (await addSchool(db.sql, code, `Trường ${code}`)).password!, cookie = (await login(code, ADMIN_USERNAME, first)).headers.getSetCookie()[0]!.split(';')[0]!;
  assert.equal((await call('POST', '/me/password', { current: first, next: 'mat-khau-rieng' }, cookie)).status, 204);
  return cookie;
}
beforeEach(async () => { await db.sql`truncate schools, login_tries, audit_log cascade`; logs.length = 0; admin = await newAdmin('ABC'); });

const pupil = (displayName: string, className = '8A'): Omit<RosterRow, 'line'> => ({ displayName, grade: /^\d+/.exec(className)![0], className });
const sheet = (pupils: Omit<RosterRow, 'line'>[], more: Partial<RosterImport> = {}): object => ({ schoolYear: '2026-2027', save: true, confirmed: false, rows: pupils.map((one, i) => ({ line: i + 2, ...one })), ...more });
const send = async (pupils: Omit<RosterRow, 'line'>[], more?: Partial<RosterImport>, cookie?: string): Promise<RosterReply> => { const response = await call('POST', '/school/roster', sheet(pupils, more), cookie); assert.equal(response.status, 200); return rosterReplySchema.parse(await response.json()); };
const count = async (table: 'classes' | 'users' | 'audit_log' | 'replies'): Promise<number> => (await db.sql<{ n: number }[]>`select count(*)::int as n from ${db.sql(table)}`)[0]!.n;
const THREE = [pupil('Nguyễn Hà My'), pupil('Vũ Hoàng Long'), pupil('Trần Minh An', '5A')];

test('chỉ kiểm tra: nói sẽ tạo gì, theo thứ tự lớp, và không ghi gì', async () => {
  assert.deepEqual(await send([...THREE, pupil('Lê Huy', '10A'), pupil('Lê An', '8A10'), pupil('Lê Na', '8A2')], { save: false }), {
    problems: [], warnings: [], slips: [], classes: [['5A', 5, 1], ['8A', 8, 2], ['8A2', 8, 1], ['8A10', 8, 1], ['10A', 10, 1]].map(([name, grade, added]) => ({ name, grade, added, kept: 0 })),
  });
  assert.deepEqual([await count('classes'), await count('users'), await count('audit_log')], [0, 1, 0]);
});
test('có một học sinh lớp 4: không ghi dòng nào, báo đúng số dòng', async () => {
  const { problems, classes, slips } = await send([...THREE, { displayName: 'Trần Gia Hân', grade: '4', className: '4A' }]);
  assert.deepEqual([problems, classes, slips], [[{ line: 5, column: 'grade', message: 'Dòng 5: chưa hỗ trợ lớp 4.' }], [], []]);
  assert.deepEqual([await count('classes'), await count('users')], [0, 1]);
});
test('tạo tài khoản: phiếu theo thứ tự trong tệp, em nào cũng đăng nhập được, phải đổi mật khẩu rồi mới học', async () => {
  const { slips, classes } = await send(THREE);
  assert.deepEqual(slips.map(({ displayName, className }) => [displayName, className]), [['Nguyễn Hà My', '8A'], ['Vũ Hoàng Long', '8A'], ['Trần Minh An', '5A']]);
  assert.match(slips[1]!.username, /^longvh\d{2,}$/);
  assert.deepEqual(classes.map(({ added }) => added), [1, 2]);
  for (const { studentId, username, password, className } of slips) {
    const response = await login('ABC', username, password), me = await response.json() as { id: string; class: { name: string }; mustChangePassword: boolean; seen: string[] };
    assert.deepEqual([response.status, me.id, me.class.name, me.mustChangePassword, me.seen], [200, studentId, className, true, []]);
    assert.equal((await call('GET', '/me/progress', undefined, response.headers.getSetCookie()[0]!.split(';')[0]!)).status, 403);
  }
  assert.deepEqual([...await db.sql`select action, target from audit_log`], [{ action: 'roster', target: '3' }]);
});
test('mật khẩu không nằm lại ở đâu: cơ sở dữ liệu, câu trả lời giữ để gửi lại, log', async () => {
  const response = await call('POST', '/school/roster', sheet(THREE), admin, { 'idempotency-key': 'mot-lan' }), { slips } = rosterReplySchema.parse(await response.json());
  const everything = JSON.stringify([logs, await db.sql`select u::text from users u`, await db.sql`select a::text from audit_log a`, await db.sql`select r::text from replies r`]);
  for (const { password } of slips) assert.ok(!everything.includes(password));
  assert.ok(!JSON.stringify([logs, await db.sql`select a::text from audit_log a`]).includes('My'), 'log và nhật ký cũng không có họ tên');
  assert.equal(await count('replies'), 0);
});
test('hỏng giữa chừng: không còn lớp hay em nào dở dang', async () => {
  await db.sql.unsafe(`create function hong() returns trigger language plpgsql as $$ begin if new.display_name = 'Trần Minh An' then raise 'hong'; end if; return new; end $$; create trigger hong before insert on users for each row execute function hong()`);
  try { assert.equal((await call('POST', '/school/roster', sheet(THREE))).status, 500); } finally { await db.sql.unsafe('drop trigger hong on users; drop function hong()'); }
  assert.deepEqual([await count('classes'), await count('users'), await count('audit_log')], [0, 1, 0]);
  assert.equal((await send(THREE)).slips.length, 3, 'thử lại thì được');
});
test('nhập lại cùng tệp: không tạo trùng, mật khẩu cũ vẫn dùng được, dù viết hoa hay mã hóa dấu khác', async () => {
  const { slips: [my] } = await send(THREE);
  for (const again of [THREE, THREE.map((one) => ({ ...one, displayName: one.displayName.toUpperCase(), className: one.className.toLowerCase() })), THREE.map((one) => ({ ...one, displayName: one.displayName.normalize('NFD') }))]) {
    const { slips, classes } = await send(again);
    assert.deepEqual([slips, classes.map(({ name, added, kept }) => [name, added, kept])], [[], [['5A', 0, 1], ['8A', 0, 2]]]);
  }
  assert.deepEqual([await count('classes'), await count('users'), await count('audit_log')], [2, 4, 1]);
  assert.equal((await login('ABC', my!.username, my!.password)).status, 200);
});
test('tệp thêm em mới, bớt em cũ: chỉ tạo em mới, em vắng mặt không bị đụng tới', async () => {
  const { slips: [my] } = await send(THREE), { slips, classes } = await send([THREE[1]!, pupil('Lê Na'), pupil('Lê Huy', '9B')]);
  assert.deepEqual([slips.map(({ displayName }) => displayName), classes.map(({ name, added, kept }) => [name, added, kept])], [['Lê Na', 'Lê Huy'], [['8A', 1, 1], ['9B', 1, 0]]]);
  assert.equal((await login('ABC', my!.username, my!.password)).status, 200);
});
test('bấm hai lần, hai máy cùng nhập một tệp: chỉ một lần được tạo', async () => {
  // Lớp có sẵn rồi, nếu không thì luật không trùng tên lớp của cơ sở dữ liệu đã chặn hộ. Ghi chậm lại để ba lần chắc chắn chồng lên nhau.
  await send([pupil('Lê Na'), pupil('Lê Na', '5A')]);
  await db.sql.unsafe(`create function cham() returns trigger language plpgsql as $$ begin perform pg_sleep(0.4); return null; end $$; create trigger cham after insert on users for each statement execute function cham()`);
  try {
    const replies = await Promise.all([send(THREE), send(THREE), send(THREE)]);
    assert.deepEqual(replies.map(({ slips }) => slips.length).sort(), [0, 0, 3]);
  } finally { await db.sql.unsafe('drop trigger cham on users; drop function cham()'); }
  assert.deepEqual([await count('classes'), await count('users')], [2, 6]);
});
test('hai trường không lẫn vào nhau, dù trùng tên lớp và tên học sinh', async () => {
  const other = await newAdmin('XYZ'), mine = await send(THREE), theirs = await send(THREE, {}, other);
  assert.deepEqual([mine.slips.length, theirs.slips.length], [3, 3]);
  const rows = await db.sql<{ n: number }[]>`select count(*)::int as n from users u join classes c on c.id = u.class_id where c.school_id <> u.school_id`;
  assert.equal(rows[0]!.n, 0);
  for (const { username, password } of theirs.slips) assert.equal((await login('XYZ', username, password)).status, 200);
});
test('có thể tạo trùng tài khoản thì phải xác nhận: em cùng tên ở lớp khác, hoặc chọn nhầm năm học', async () => {
  await send(THREE);
  for (const [pupils, more, says] of [[[pupil('Nguyễn Hà My', '8B')], {}, /Dòng 2: Nguyễn Hà My đã có tài khoản ở lớp 8A/], [THREE, { schoolYear: '2025-2026' }, /^3 học sinh trùng họ tên với học sinh đã có ở năm học 2026-2027/]] as const) {
    const before = await count('users'), asked = await send([...pupils], more);
    assert.deepEqual([asked.slips, asked.warnings.length, await count('users')], [[], 1, before]);
    assert.match(asked.warnings[0]!.message, says);
    assert.equal((await send([...pupils], { ...more, confirmed: true })).slips.length, pupils.length);
  }
});
test('dữ liệu sai khuôn: cột thừa, quá 500 dòng, năm học sai, thiếu save', async () => {
  const many = Array.from({ length: 501 }, (_, i) => pupil(`Em ${'x'.repeat(i % 50)}`)), good = sheet(THREE) as { rows: object[] };
  for (const body of [{ ...good, rows: [{ ...good.rows[0], ngaySinh: '2013' }] }, sheet(many), sheet(THREE, { schoolYear: '2026' }), sheet([]), { ...good, confirmed: undefined }, { rows: good.rows }, {}]) assert.equal((await call('POST', '/school/roster', body)).status, 400);
  assert.equal(await count('users'), 1);
});
