/** Phiếu khảo sát do trường tự soạn, luật ở docs/16. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { type AccountSlip, apiErrorSchema, auditEntrySchema, type Poll, type PollAnswer, pollAskSchema, type PollDraft, pollSchema, schoolClassSchema } from 'contracts';
import { createApp, type LogLine } from './app.ts';
import { openContent } from './content.ts';
import { upgrade } from './db.ts';
import { ADMIN_USERNAME, addSchool } from './schools.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const logs: LogLine[] = [], OPEN = { open: true, supervised: true, parentsTold: true }, SHUT = { open: false };
const DRAFT: PollDraft = { title: 'Câu lạc bộ robot', picture: 'kitten', questions: [{ id: 'a', ask: 'Em có tham gia không?', kind: 'yes_no', options: [], other: false }, { id: 'b', ask: 'Họp lúc nào?', kind: 'one', options: ['Sáng', 'Chiều'], other: true }, { id: 'c', ask: 'Thích làm gì?', kind: 'many', options: ['Lắp', 'Viết', 'Vẽ'], other: false }] };
const say = (one: number[], two: number[] | string, three: number[]): PollAnswer[] => [{ questionId: 'c1', picks: one, other: null }, { questionId: 'c2', picks: typeof two === 'string' ? [] : two, other: typeof two === 'string' ? two : null }, { questionId: 'c3', picks: three, other: null }], GOOD = say([0], [1], [0, 2]);
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
let db: TestDb, app: ReturnType<typeof createApp>, admin: string, other: string, pupils: { id: string; cookie: string }[], stranger: { id: string; cookie: string }, rooms: { a: string; b: string };
before(async () => { db = await openTestDb(); app = createApp(db.sql, openContent({ drafts: true }), (line) => { logs.push(line); }); });
after(() => db?.close());

const call = async (method: string, path: string, body?: unknown, cookie = admin): Promise<Response> => app.request(`/api/v1${path}`, { method, headers: { cookie, ...(!(body instanceof Uint8Array) && { 'content-type': 'application/json' }) }, ...(body !== undefined && { body: body instanceof Uint8Array ? new Uint8Array(body) : JSON.stringify(body) }) });
const signIn = async (schoolCode: string, username: string, password: string, next: string): Promise<string> => { const cookie = (await call('POST', '/auth/login', { schoolCode, username, password }, '')).headers.getSetCookie()[0]!.split(';')[0]!; assert.equal((await call('POST', '/me/password', { current: password, next }, cookie)).status, 204); return cookie; };
async function newSchool(code: string, names: [string, string][]): Promise<{ admin: string; pupils: { id: string; cookie: string }[] }> {
  const { password } = await addSchool(db.sql, code, `Trường ${code}`), cookie = await signIn(code, ADMIN_USERNAME, password!, 'mat-khau-rieng');
  const { slips } = (await (await call('POST', '/school/roster', { schoolYear: '2026-2027', save: true, confirmed: true, rows: names.map(([displayName, className], i) => ({ line: i + 2, displayName, grade: '8', className })) }, cookie)).json()) as { slips: AccountSlip[] };
  return { admin: cookie, pupils: await Promise.all(names.map(async ([name]) => { const slip = slips.find(({ displayName }) => displayName === name)!; return { id: slip.studentId, cookie: await signIn(code, slip.username, slip.password, 'mat-khau-cua-em') }; })) };
}
const good = async <T>(response: Promise<Response>, schema: { parse(value: unknown): T }): Promise<T> => { const answer = await response; assert.equal(answer.status, 200, await answer.clone().text()); return schema.parse(await answer.json()); };
const refused = async (response: Promise<Response>, status: number, says: RegExp): Promise<void> => { const answer = await response, { error } = apiErrorSchema.parse(await answer.json()); assert.equal(answer.status, status, error.message); assert.match(error.message, says); };
const make = (draft: unknown = DRAFT): Promise<Poll> => good(call('POST', '/school/polls', draft), pollSchema), list = (cookie = admin): Promise<Poll[]> => good(call('GET', '/school/polls', undefined, cookie), pollSchema.array());
const flip = (id: string, room: string, change: unknown = OPEN, cookie = admin): Promise<Response> => call('POST', `/school/polls/${id}/classes/${room}`, change, cookie);
const asked = async (cookie: string): Promise<string | null> => { const { poll } = (await (await call('GET', '/me/poll', undefined, cookie)).json()) as { poll: unknown }; return poll === null ? null : pollAskSchema.parse(poll).title; };
const send = (id: string, answers: unknown, cookie = pupils[0]!.cookie): Promise<Response> => call('POST', `/me/polls/${id}/answers`, { answers }, cookie);
const votes = async (): Promise<Record<string, number>> => Object.fromEntries((await db.sql<{ key: string; votes: number }[]>`select question_id || ':' || option as key, sum(votes)::int as votes from poll_votes group by 1 order by 1`).map(({ key, votes: n }) => [key, n]));

beforeEach(async () => {
  await db.sql`truncate schools, login_tries, audit_log cascade`;
  const mine = await newSchool('ABC', [['Nguyễn Hà My', '8A'], ['Vũ Hoàng Long', '8A'], ['Trần Thị Ánh', '8B']]), theirs = await newSchool('XYZ', [['Lê Văn Đức', '8A']]);
  admin = mine.admin; pupils = mine.pupils; other = theirs.admin; stranger = theirs.pupils[0]!;
  const all = schoolClassSchema.array().parse(await (await call('GET', '/school/classes')).json());
  rooms = { a: all.find(({ name }) => name === '8A')!.id, b: all.find(({ name }) => name === '8B')!.id };
  await db.sql`truncate audit_log`;
  logs.length = 0;
});

test('tạo, sửa, xem, xóa phiếu; phiếu thiếu gì thì nói rõ', async () => {
  const made = await make();
  assert.deepEqual([made.questions.map(({ id }) => id), made.answered, made.classes], [['c1', 'c2', 'c3'], 0, []]);
  assert.equal((await good(call('PUT', `/school/polls/${made.id}`, { ...DRAFT, title: ' Tên  mới ' }), pollSchema)).title, 'Tên mới');
  await refused(call('POST', '/school/polls', { ...DRAFT, questions: [] }), 400, /chưa có câu hỏi/);
  await refused(call('PUT', `/school/polls/${made.id}`, { ...DRAFT, questions: [{ ...DRAFT.questions[1], options: ['Sáng', ' '] }] }), 400, /ít nhất 2 đáp án/);
  for (const bad of [{}, { ...DRAFT, note: 1 }, { ...DRAFT, picture: 'x' }, { ...DRAFT, questions: [{ ask: 'x' }] }]) await refused(call('POST', '/school/polls', bad), 400, /khuôn/);
  assert.equal((await list()).length, 1);
  assert.equal((await call('POST', `/school/polls/${made.id}/delete`)).status, 204);
  assert.deepEqual(await list(), []);
});
test('mở theo từng lớp: chỉ lớp đó thấy; tắt thì hết thấy; phải xác nhận hai điều', async () => {
  const { id } = await make();
  assert.equal(await asked(pupils[0]!.cookie), null);
  await refused(flip(id, rooms.a, { open: true }), 400, /thầy cô.*phụ huynh/);
  await good(flip(id, rooms.a), pollSchema);
  assert.deepEqual([await asked(pupils[0]!.cookie), await asked(pupils[2]!.cookie), await asked(stranger.cookie)], ['Câu lạc bộ robot', null, null]);
  await refused(send(id, GOOD, pupils[2]!.cookie), 403, /không còn mở/);
  await good(flip(id, rooms.a, SHUT), pollSchema);
  assert.equal(await asked(pupils[0]!.cookie), null);
  await refused(send(id, GOOD), 403, /không còn mở/);
});
test('trả lời: đếm đúng từng đáp án, mỗi em một lần kể cả gửi cùng lúc; hết phiếu này thì tới phiếu sau', async () => {
  const first = await make(), second = await make({ ...DRAFT, title: 'Phòng máy' });
  for (const { id } of [first, second]) await flip(id, rooms.a);
  assert.deepEqual((await Promise.all([1, 2, 3, 4].map(() => send(first.id, GOOD)))).map(({ status }) => status), [204, 204, 204, 204]);
  await send(first.id, say([1], 'Buổi  tối ', [2]), pupils[1]!.cookie);
  assert.deepEqual(await votes(), { 'c1:0': 1, 'c1:1': 1, 'c2:-1': 1, 'c2:1': 1, 'c3:0': 1, 'c3:2': 2 });
  assert.deepEqual((await db.sql`select text from poll_others`).map(({ text }) => text), ['Buổi tối']);
  assert.deepEqual((await list()).find(({ id }) => id === first.id)!.classes, [{ id: rooms.a, open: true, answered: 2 }]);
  assert.equal(await asked(pupils[0]!.cookie), 'Phòng máy');
});
test('không muốn trả lời: không đếm vào đâu, và không hỏi lại', async () => {
  const { id } = await make();
  await flip(id, rooms.a);
  assert.equal((await send(id, null)).status, 204);
  assert.deepEqual([await asked(pupils[0]!.cookie), await votes(), (await list())[0]!.answered], [null, {}, 0]);
});
test('câu trả lời sai khuôn, hay có số điện thoại, thì không nhận gì và em sửa lại gửi được', async () => {
  const { id } = await make();
  await flip(id, rooms.a);
  for (const bad of [undefined, [], GOOD.slice(1), say([5], [0], [0]), say([0, 1], [0], [0]), say([0], '   ', [0]), say([0], [0], []), 'x']) await refused(send(id, bad), 400, /khuôn/);
  await refused(send(id, say([0], 'gọi em 0912 345 678', [0])), 400, /số điện thoại/);
  assert.deepEqual([await votes(), await asked(pupils[0]!.cookie)], [{}, 'Câu lạc bộ robot']);
  assert.equal((await send(id, GOOD)).status, 204);
});
test('đang mở thì chưa sửa được, để em đang trả lời không bị ghi nhầm đáp án; tắt đi thì sửa được', async () => {
  const { id } = await make();
  await flip(id, rooms.a);
  await refused(call('PUT', `/school/polls/${id}`, DRAFT), 400, /Tắt phiếu/);
  await refused(call('POST', `/school/polls/${id}/picture`, GIF), 400, /Tắt phiếu/);
  await flip(id, rooms.a, SHUT);
  await good(call('PUT', `/school/polls/${id}`, DRAFT), pollSchema);
});
test('có người trả lời rồi thì khóa câu hỏi và hình; nhân bản thì sửa được, và bản sao bắt đầu từ 0', async () => {
  const { id } = await make();
  await flip(id, rooms.a);
  await send(id, GOOD);
  await refused(call('PUT', `/school/polls/${id}`, DRAFT), 400, /Nhân bản/);
  await refused(call('POST', `/school/polls/${id}/picture`, GIF), 400, /Nhân bản/);
  const copy = await good(call('POST', `/school/polls/${id}/copy`), pollSchema);
  assert.deepEqual([copy.title, copy.answered, copy.classes], ['Câu lạc bộ robot (bản sao)', 0, []]);
  await good(call('PUT', `/school/polls/${copy.id}`, { ...DRAFT, title: 'Khác' }), pollSchema);
  assert.equal((await good(call('POST', `/school/polls/${copy.id}/copy`), pollSchema)).title, 'Khác (bản sao)');
});
test('hình tải lên: chỉ nhận GIF, PNG, WebP thật; người trường khác không xem được; nhân bản mang theo hình', async () => {
  const { id } = await make();
  await refused(call('PUT', `/school/polls/${id}`, { ...DRAFT, picture: 'own' }), 400, /chưa có hình/);
  await refused(call('POST', '/school/polls', { ...DRAFT, picture: 'own' }), 400, /chưa có hình/);
  for (const bad of [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'), Buffer.from('<html>'), Buffer.from('\xff\xd8\xff\xe0', 'latin1'), Buffer.alloc(0), Buffer.concat([GIF, Buffer.alloc(2 * 1024 * 1024)])]) await refused(call('POST', `/school/polls/${id}/picture`, bad), 400, /GIF, PNG hoặc WebP/);
  assert.equal((await call('POST', `/school/polls/${id}/picture`, Buffer.concat([GIF, Buffer.alloc(3 * 1024 * 1024)]))).status, 413);
  assert.equal((await good(call('POST', `/school/polls/${id}/picture`, GIF), pollSchema)).picture, 'own');
  await flip(id, rooms.a);
  const copy = await good(call('POST', `/school/polls/${id}/copy`), pollSchema);
  for (const [one, cookie] of [[id, admin], [id, pupils[0]!.cookie], [copy.id, admin]] as const) {
    const response = await call('GET', `/polls/${one}/picture`, undefined, cookie);
    assert.deepEqual([response.status, response.headers.get('content-type'), response.headers.get('x-content-type-options'), Buffer.from(await response.arrayBuffer()).equals(GIF)], [200, 'image/gif', 'nosniff', true]);
  }
  for (const cookie of [other, stranger.cookie]) await refused(call('GET', `/polls/${id}/picture`, undefined, cookie), 404, /hình/);
  assert.equal((await call('GET', `/polls/${id}/picture`, undefined, '')).status, 401);
});
test('trường khác, học sinh, và người chưa đăng nhập không làm được gì với phiếu của trường này', async () => {
  const { id } = await make();
  await flip(id, rooms.a);
  assert.deepEqual(await list(other), []);
  for (const [method, path, body] of [['PUT', '', DRAFT], ['POST', '/copy'], ['POST', '/delete'], ['POST', `/classes/${rooms.a}`, OPEN], ['POST', '/picture', GIF]] as const) {
    await refused(call(method, `/school/polls/${id}${path}`, body, other), 404, /Không tìm thấy phiếu/);
    await refused(call(method, `/school/polls/${id}${path}`, body, pupils[0]!.cookie), 403, /quản trị/);
    assert.equal((await call(method, `/school/polls/${id}${path}`, body, '')).status, 401);
  }
  await refused(send(id, GOOD, stranger.cookie), 404, /Không tìm thấy phiếu/);
  await refused(send(id, GOOD, admin), 403, /học sinh/);
  await refused(send('x', GOOD), 404, /Không tìm thấy phiếu/);
  // Phiếu của mình, lớp của trường khác.
  const theirs = schoolClassSchema.array().parse(await (await call('GET', '/school/classes', undefined, other)).json())[0]!.id;
  await refused(flip(id, theirs), 404, /lớp này/);
});
test('ẩn danh: bảng câu trả lời không có cột nào chỉ tới học sinh hay thời gian, log cũng không', async () => {
  const { id } = await make();
  await flip(id, rooms.a);
  for (const { cookie } of pupils.slice(0, 2)) await send(id, say([0], 'Buổi tối', [0]), cookie);
  const columns = async (table: string): Promise<string[]> => (await db.sql<{ name: string }[]>`select column_name as name from information_schema.columns where table_name = ${table} order by ordinal_position`).map(({ name }) => name);
  assert.deepEqual([await columns('poll_votes'), await columns('poll_others'), await columns('poll_done')], [['poll_id', 'class_id', 'question_id', 'option', 'votes'], ['id', 'poll_id', 'class_id', 'question_id', 'text'], ['poll_id', 'user_id']]);
  assert.equal((await db.sql`select 1 from replies where request like '%polls%'`).length, 0);
  assert.doesNotMatch(JSON.stringify(logs), new RegExp(`${pupils[0]!.id}|Buổi tối`));
});
test('nhật ký ghi tên phiếu và tên lớp; xóa phiếu rồi thì chỉ biết là một phiếu đã xóa', async () => {
  const { id } = await make(), entries = async (): Promise<unknown[]> => auditEntrySchema.array().parse(await (await call('GET', '/school/audit')).json()).map(({ action, poll, className, count, student }) => [action, poll, className, count, student]);
  await flip(id, rooms.a);
  await flip(id, rooms.a);
  await flip(id, rooms.a, SHUT);
  assert.deepEqual(await entries(), [['poll_close', 'Câu lạc bộ robot', '8A', null, null], ['poll_open', 'Câu lạc bộ robot', '8A', null, null], ['poll_add', 'Câu lạc bộ robot', null, null, null]]);
  await call('POST', `/school/polls/${id}/delete`);
  assert.deepEqual((await entries())[0], ['poll_delete', null, null, null, null]);
  assert.deepEqual((await (await call('GET', '/school/audit', undefined, other)).json()), []);
});
test('xóa hẳn một em, hoặc nâng cấp cơ sở dữ liệu cũ: số đếm còn nguyên, chạy được', async () => {
  const { id } = await make();
  await flip(id, rooms.a);
  await send(id, GOOD);
  await call('POST', `/school/students/${pupils[0]!.id}/delete`, { displayName: 'Nguyễn Hà My' });
  assert.deepEqual([(await db.sql`select 1 from poll_done`).length, (await list())[0]!.answered], [0, 1]);
  await db.sql`drop table poll_others, poll_votes, poll_done, poll_classes, poll_pictures, polls`;
  await upgrade(db.sql);
  await upgrade(db.sql);
  const again = await make();
  await flip(again.id, rooms.a);
  assert.equal((await send(again.id, GOOD, pupils[1]!.cookie)).status, 204);
});
