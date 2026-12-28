/** Nộp bài kiểm định qua API, trên PostgreSQL thật. Cần Docker hoặc TEST_DATABASE_URL. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { apiErrorSchema, type Progress, progressSchema, type Submission, submissionSchema } from 'contracts';
import { createApp } from './app.ts';
import { openContent } from './content.ts';
import { addDemo, DEMO_PASSWORD } from './demo.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const content = openContent({ drafts: true }), LESSON = 'thpt.c5.b2', { lesson: { weakest } } = content.verify(LESSON)!, { lessons, at } = content.track('thpt'), NEXT = lessons[at.get(LESSON)! + 1]!.id;
const RIGHT = { friction: 0.1, delayMs: 30, kpScale: 0.6, extraMass: 8 }, WRONG = (weakest.choice + 1) % weakest.options.length;
let db: TestDb, app: ReturnType<typeof createApp>, cookie: string;
before(async () => { db = await openTestDb(); app = createApp(db.sql, content, () => undefined); });
after(() => db?.close());
beforeEach(async () => {
  await db.sql`truncate schools, login_tries cascade`;
  await addDemo(db.sql);
  cookie = (await call('POST', '/auth/login', { schoolCode: 'THU', username: 'quanghuy.11b', password: DEMO_PASSWORD })).headers.getSetCookie()[0]!.split(';')[0]!;
  for (const { id } of lessons.slice(0, at.get(LESSON))) await db.sql`insert into lesson_progress (user_id, lesson_id, completed_at) select id, ${id}, now() from users where username = 'quanghuy.11b'`;
});

const call = async (method: string, path: string, body?: unknown, key?: string): Promise<Response> => app.request(`/api/v1${path}`, { method, headers: { cookie: cookie ?? '', 'content-type': 'application/json', ...(key !== undefined && { 'idempotency-key': key }) }, ...(body !== undefined && { body: JSON.stringify(body) }) });
const post = (payload: object, more: object = {}, key?: string): Promise<Response> => call('POST', `/me/lessons/${LESSON}/submissions`, { payload: { kind: 'verify', weakest: weakest.choice, thresholds: {}, note: '', ...payload }, ...more }, key);
const hand = async (payload: object, more?: object, key?: string): Promise<Submission> => { const response = await post(payload, more, key); assert.equal(response.status, 202, await response.clone().text()); return submissionSchema.parse(await response.json()); };
const progress = async (): Promise<Progress> => progressSchema.parse(await (await call('GET', '/me/progress')).json());

test('chấm ngay lúc nộp: sao chính thức, lời giải thích, XP và bài sau mở luôn; hỏi lại thì nhận đúng như vậy', async () => {
  const first = await hand({});
  assert.deepEqual([first.status, first.stars, first.gained, first.message, first.verify], ['verified', 1, 20, weakest.correct, { weakest: true, thresholds: 0, of: 4, note: 'none' }]);
  const second = await hand({ thresholds: RIGHT, note: 'Chậm 30 ms là ngã cả 10 lần.' });
  assert.deepEqual([second.status, second.stars, second.gained, second.verify!.note], ['needs_teacher', 2, 20, 'waiting']);
  assert.deepEqual(submissionSchema.parse(await (await call('GET', `/me/submissions/${second.id}`)).json()), second);
  const now = await progress();
  assert.deepEqual([now.lessons[LESSON], now.lessons[NEXT]!.status, now.xp, now.streak.today], [{ status: 'done', stars: 2 }, 'current', 40, true]);
});
test('làm lại kém hơn: giữ sao cao nhất, không cộng thêm XP, không khóa lại bài sau', async () => {
  await hand({ thresholds: RIGHT });
  const worse = await hand({ weakest: WRONG });
  assert.deepEqual([worse.stars, worse.gained, worse.message], [0, 0, weakest.wrong]);
  await hand({ thresholds: RIGHT });
  const now = await progress();
  assert.deepEqual([now.lessons[LESSON], now.lessons[NEXT]!.status, now.xp], [{ status: 'done', stars: 2 }, 'current', 40]);
});
test('khai ba sao kèm câu trả lời sai: máy chủ không đọc số đó, không có sao, XP hay bài mới', async () => {
  const cheat = await hand({ weakest: WRONG, thresholds: RIGHT, note: 'Cho em ba sao.' }, { stars: 3 });
  assert.deepEqual([cheat.stars, cheat.status, cheat.verify!.note], [0, 'verified', 'held']);
  const now = await progress();
  assert.deepEqual([now.lessons[LESSON], now.lessons[NEXT]!.status, now.xp], [{ status: 'current', stars: null }, 'locked', 0]);
});
test('nộp dồn cùng một khóa: một bài nộp, XP cộng một lần', async () => {
  const [a, b] = await Promise.all([1, 2].map(() => hand({ thresholds: RIGHT }, {}, 'nop-1')));
  assert.deepEqual(a, b);
  assert.deepEqual([(await db.sql`select 1 from submissions`).length, (await progress()).xp], [1, 40]);
});
test('máy chấm không bao giờ thấy bài kiểm định trong hàng đợi', async () => {
  await hand({}); await hand({ thresholds: RIGHT, note: 'Có số liệu.' });
  assert.equal((await db.sql`select 1 from submissions where status = 'provisional'`).length, 0);
});
test('dữ liệu dị dạng, phần viết quá dài hoặc có ký tự không lưu được: từ chối, không ghi gì', async () => {
  for (const payload of [{ weakest: 9 }, { weakest: -1 }, { weakest: null }, { thresholds: { delayMs: 25 } }, { thresholds: { la: 1 } }, { thresholds: [] }, { note: 5 }, { note: 'a'.repeat(2001) }, { note: 'a\0b' }]) {
    const response = await post(payload);
    assert.deepEqual([response.status, apiErrorSchema.parse(await response.json()).error.code], [400, 'INVALID'], JSON.stringify(payload).slice(0, 60));
  }
  assert.equal((await db.sql`select 1 from submissions`).length, 0);
});
test('giáo viên chấm xong phần viết: hỏi lại bài nộp thì thấy kết quả', async () => {
  const { id } = await hand({ thresholds: RIGHT, note: 'Có số liệu.' });
  for (const [stars, note] of [[2, 'declined'], [3, 'accepted']] as const) {
    await db.sql`update submissions set status = 'verified', stars = ${stars}, graded_by = user_id where id = ${id}`;
    const { status, stars: now, verify } = submissionSchema.parse(await (await call('GET', `/me/submissions/${id}`)).json());
    assert.deepEqual([status, now, verify!.note], ['verified', stars, note]);
  }
});
