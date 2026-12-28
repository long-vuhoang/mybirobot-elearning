/** Tiến độ, lượt trả lời, qua bài, nộp bài và xếp hạng, chạy trên PostgreSQL thật với nội dung thật. Cần Docker hoặc TEST_DATABASE_URL. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { apiErrorSchema, type ClassRank, classRankSchema, lessonFinishSchema, type Progress, progressSchema, type Submission, submissionSchema, type XpGain, xpGainSchema } from 'contracts';
import { createApp } from './app.ts';
import { openContent } from './content.ts';
import { addDemo, DEMO_PASSWORD } from './demo.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const content = openContent({ drafts: true }), LESSON = 'thcs.c2.b2', LAB2D = 'thcs.c5.b2', LAB3D = 'thcs.c1.b3';
const { steps } = content.theory(LESSON)!, required = steps.filter((step) => !step.guess && !step.bonus), choice = required.find((step) => 'choice' in step.answer)!;
let db: TestDb, app: ReturnType<typeof createApp>, cookie: string;
before(async () => { db = await openTestDb(); app = createApp(db.sql, content, () => undefined); });
after(() => db?.close());

type Extra = { as?: string; key?: string; on?: typeof app };
const call = async (method: string, path: string, body?: unknown, { as = cookie, key, on = app }: Extra = {}): Promise<Response> => on.request(`/api/v1${path}`, { method, headers: { cookie: as, 'content-type': 'application/json', ...(key !== undefined && { 'idempotency-key': key }) }, ...(body !== undefined && { body: JSON.stringify(body) }) });
const signIn = async (username: string): Promise<string> => { const response = await call('POST', '/auth/login', { schoolCode: 'THU', username, password: DEMO_PASSWORD }, { as: '' }); assert.equal(response.status, 200); return response.headers.getSetCookie()[0]!.split(';')[0]!; };
const failed = async (response: Response, status: number, code: string): Promise<void> => { assert.deepEqual([response.status, apiErrorSchema.parse(await response.json()).error.code], [status, code]); };
const ok = async <T>(response: Response, schema: { parse(value: unknown): T }, status = 200): Promise<T> => { assert.equal(response.status, status); return schema.parse(await response.json()); };
const progress = async (extra?: Extra): Promise<Progress> => ok(await call('GET', '/me/progress', undefined, extra), progressSchema);

/** Học sinh đang đứng ở bài lessonId: mọi bài phía trước đã xong. */
async function stand(lessonId: string, username = 'hamy.8a'): Promise<void> {
  const { lessons, at } = content.track(lessonId.split('.')[0] as 'thcs');
  for (const { id } of lessons.slice(0, at.get(lessonId))) await db.sql`insert into lesson_progress (user_id, lesson_id, completed_at) select id, ${id}, now() from users where username = ${username}`;
}
beforeEach(async () => { await db.sql`truncate schools, login_tries cascade`; await addDemo(db.sql); cookie = await signIn('hamy.8a'); await stand(LESSON); });

type Step = (typeof steps)[number];
const right = (step: Step): number => ('min' in step.answer ? step.answer.min : step.answer.choice), wrong = (step: Step): number => ('min' in step.answer ? step.answer.max + 5 : step.answer.choice + 1);
let tick = 0;
/** Mỗi lượt một thời điểm khác nhau, đều vừa mới xong. */
const moment = (): string => new Date(Date.now() - 60_000 + ++tick).toISOString();
const attempt = (step: Step, answer: number | null = right(step), more: object = {}) => ({ stepId: step.id, answer, correct: answer !== null && answer === right(step), usedHint: false, at: moment(), ...more });
const post = (attempts: unknown, extra?: Extra, id = LESSON): Promise<Response> => call('POST', `/me/lessons/${id}/attempts`, { attempts }, extra);
const send = async (attempts: unknown, extra?: Extra): Promise<XpGain> => ok(await post(attempts, extra), xpGainSchema);
const complete = async (id = LESSON) => ok(await call('POST', `/me/lessons/${id}/complete`), lessonFinishSchema);
const count = async (table: string): Promise<number> => (await db.sql<{ n: number }[]>`select count(*)::int as n from ${db.sql(table)}`)[0]!.n;
const totalXp = async (): Promise<number> => (await progress()).xp;

test('học sinh mới: bài đầu mở, các bài sau khóa', async () => {
  const mine = await progress({ as: await signIn('minhan.5a') }), statuses = Object.values(mine.lessons).map(({ status }) => status);
  assert.deepEqual([mine.level, mine.next?.lessonId, mine.next?.stepIndex, mine.xp, mine.streak.days, mine.contentVersion], ['lop5', 'lop5.c1.b1', 0, 0, 0, content.version]);
  assert.deepEqual([statuses[0], new Set(statuses.slice(1))], ['current', new Set(['locked'])]);
});
test('học trọn một bài: được XP, mở bài sau, chuỗi ngày thêm một', async () => {
  const sum = await send(steps.map((step) => attempt(step)));
  assert.ok(sum.gained > 0 && sum.gained === sum.worth && sum.xp === sum.gained);
  const { redo, progress: now } = await complete();
  assert.deepEqual([redo, now.lessons[LESSON]!.status, now.lessons['thcs.c2.b3']!.status, now.next?.lessonId, now.streak.days, now.streak.today, now.xp], [[], 'done', 'current', 'thcs.c2.b3', 1, true, sum.xp]);
  assert.deepEqual(await send(steps.map((step) => attempt(step))), { ...sum, gained: 0 }, 'ôn lại thì số vẫn nhảy, XP thật không đổi');
});
test('ôn lại bài đã xong cho tốt hơn: lượt trả lời vẫn được ghi, XP thật không cộng thêm', async () => {
  const half = await send(steps.map((step) => attempt(step, undefined, { usedHint: true })));
  assert.deepEqual((await complete()).redo, []);
  const again = await send(steps.map((step) => attempt(step)));
  assert.ok(again.worth > half.worth);
  assert.deepEqual([again.gained, again.xp, await count('step_attempts')], [0, half.xp, steps.length * 2]);
});
test('chưa đủ điểm: không mở bài sau, vào lại ở câu đầu tiên phải làm lại', async () => {
  await send(steps.map((step) => attempt(step, null)));
  const { redo, progress: now } = await complete();
  assert.deepEqual(redo, required.map(({ id }) => id));
  assert.deepEqual([now.next?.lessonId, now.next?.stepIndex, now.lessons['thcs.c2.b3']!.status], [LESSON, steps.indexOf(required[0]!), 'locked']);
});

test('bài đang khóa: mọi việc ghi đều trả 403 và không để lại gì', async () => {
  for (const [method, path, body] of [['PUT', 'thcs.c2.b3/step', { stepIndex: 0 }], ['POST', 'thcs.c2.b3/attempts', { attempts: [attempt(choice)] }], ['POST', 'thcs.c2.b3/complete'], ['POST', `${LAB2D}/submissions`, { payload: { kind: 'lab2d', mode: 'cards', card: 'up' }, stars: 3 }]] as const) await failed(await call(method, `/me/lessons/${path}`, body), 403, 'LOCKED');
  assert.deepEqual([await count('step_attempts'), await count('submissions'), await count('xp_awards')], [0, 0, 0]);
});
test('bài không có thật hoặc của cấp khác thì 404', async () => {
  for (const id of ['khong-co', 'lop5.c1.b1', 'constructor', '__proto__', '%00', 'THCS.C2.B2']) await failed(await call('POST', `/me/lessons/${id}/complete`), 404, 'NOT_FOUND');
});
test('máy chủ tự xét đúng sai, không tin correct của trình duyệt', async () => {
  assert.equal((await send([attempt(choice, wrong(choice), { correct: true })])).gained, 0);
  assert.equal((await progress()).streak.today, false);
  const other = required.find((step) => step !== choice)!;
  assert.ok((await send([attempt(other, right(other), { correct: false })])).gained > 0);
  assert.deepEqual((await db.sql`select correct from step_attempts order by client_at`).map(({ correct }) => correct), [false, true]);
});

test('gửi trùng, kể cả không có Idempotency-Key: không ghi thêm, không cộng thêm', async () => {
  const batch = [attempt(choice, wrong(choice)), attempt(choice)], first = await send(batch);
  assert.equal(first.gained, 5);
  assert.deepEqual(await send(batch), { ...first, gained: 0 });
  assert.deepEqual(await send([...batch, ...batch]), { ...first, gained: 0 });
  assert.equal(await count('step_attempts'), 2);
});
test('mạng đứt lúc đang trả lời: gửi lại cùng khóa thì nhận đúng câu trả lời cũ, cả khi 10 yêu cầu tới cùng lúc', async () => {
  const batch = [attempt(choice)], replies = await Promise.all(Array.from({ length: 10 }, () => send(batch, { key: 'lan-1' })));
  assert.deepEqual(new Set(replies.map((reply) => JSON.stringify(Object.entries(reply).sort()))).size, 1);
  assert.equal(replies[0]!.gained, 10);
  assert.deepEqual([await totalXp(), await count('step_attempts')], [10, 1]);
});
test('khóa dùng cho việc khác hoặc viết sai thì từ chối; việc hỏng không bị nhớ; mỗi học sinh một bộ khóa riêng', async () => {
  await failed(await post([{ x: 1 }], { key: 'k' }), 400, 'INVALID');
  assert.equal((await send([attempt(choice)], { key: 'k' })).gained, 10);
  await failed(await post([attempt({ ...choice })], { key: 'k' }, 'thcs.c2.b1'), 400, 'INVALID');
  for (const key of ['', 'a b', 'a'.repeat(101), "'; drop table users"]) await failed(await post([attempt(choice)], { key }), 400, 'INVALID');
  const friend = await signIn('minhan.5a'), theirs = content.theory('lop5.c1.b1')!.steps[0]!;
  assert.ok((await ok(await post([attempt(theirs)], { key: 'k', as: friend }, 'lop5.c1.b1'), xpGainSchema)).gained > 0);
});
test('20 lượt đúng của cùng một câu tới cùng lúc: chỉ cộng XP một lần', async () => {
  const gains = await Promise.all(Array.from({ length: 20 }, () => send([attempt(choice)])));
  assert.equal(gains.reduce((sum, { gained }) => sum + gained, 0), 10);
  assert.deepEqual([await totalXp(), await count('step_attempts')], [10, 20]);
});

const DAY = 86_400_000, vietnamDay = (at: Date): string => at.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
test('học lúc mất mạng rồi gửi bù: tính vào đúng ngày đã học, và đúng nửa đêm giờ Việt Nam', async () => {
  const midnight = Date.parse(`${vietnamDay(new Date())}T00:00:00+07:00`);
  await send([attempt(required[0]!, undefined, { at: new Date(midnight - DAY - 1).toISOString() }), attempt(required[1]!, undefined, { at: new Date(midnight - 1).toISOString() })]);
  const { streak } = await progress();
  assert.deepEqual([streak.days, streak.today, streak.week], [2, false, [false, false, false, false, true, true, false]]);
  assert.deepEqual((await db.sql<{ at: Date }[]>`select earned_at as at from xp_awards order by earned_at`).map(({ at }) => at.getTime()), [midnight - DAY - 1, midnight - 1]);
  await send([attempt(required[2]!)]);
  assert.equal((await progress()).streak.days, 3);
});
test('đồng hồ của máy sai nhiều năm: vẫn tính vào hôm nay, gửi lại vẫn nhận ra là trùng', async () => {
  for (const [i, at] of ['2009-01-01T00:00:00.000Z', '2099-01-01T00:00:00.000Z'].entries()) {
    const batch = [attempt(required[i]!, undefined, { at })];
    assert.ok((await send(batch)).gained > 0);
    assert.equal((await send(batch)).gained, 0);
  }
  assert.deepEqual([await count('step_attempts'), (await progress()).streak.days, (await progress()).streak.today], [2, 1, true]);
});
test('lô gửi bù bị đảo thứ tự: xếp lại theo giờ trả lời, câu từng sai chỉ được một nửa', async () => {
  const missed = attempt(choice, wrong(choice)), then = attempt(choice);
  assert.equal((await send([then, missed])).gained, 5);
});
test('lượt sai cũ hơn tới muộn: XP đã cộng không bị lấy lại', async () => {
  const missed = attempt(choice, wrong(choice)), then = attempt(choice);
  assert.equal((await send([then])).gained, 10);
  assert.deepEqual(await send([missed]), { worth: 0, gained: 0, xp: 10 });
});

test('lượt trả lời dị dạng thì từ chối cả lô, không phải lỗi máy chủ', async () => {
  const good = attempt(choice);
  for (const attempts of [undefined, null, 'x', {}, [], Array(501).fill(good), [good, null], [{ ...good, at: 'hôm qua' }], [{ ...good, at: '+275760-09-13T00:00:00.000Z' }], [{ ...good, at: '-000001-01-01T00:00:00.000Z' }], [{ ...good, answer: '1' }], [{ ...good, stepId: '' }], [{ ...good, quyen: 'admin' }]]) await failed(await post(attempts), 400, 'INVALID');
  assert.equal(await count('step_attempts'), 0);
});
test('web còn mở nội dung bản cũ: câu đã bị bỏ thì bỏ qua, các câu khác vẫn được ghi', async () => {
  assert.equal((await send([{ ...attempt(choice), stepId: 'cau-cu\0' }, { ...attempt(choice), stepId: '__proto__' }, attempt(choice)])).gained, 10);
  assert.deepEqual(await send([{ ...attempt(choice), stepId: 'cau-cu' }]), { worth: 0, gained: 0, xp: 10 });
});
test('câu đang dở: nhớ lại được, số vô lý thì từ chối, bài đã xong thì không ghi', async () => {
  const put = (stepIndex: unknown, id = LESSON): Promise<Response> => call('PUT', `/me/lessons/${id}/step`, { stepIndex });
  assert.equal((await put(2)).status, 204);
  assert.deepEqual((await progress()).next, { lessonId: LESSON, stepIndex: 2, steps: steps.length, skipped: steps.slice(0, 2).map(({ id }) => id) });
  for (const bad of [-1, 1.5, steps.length, '1', null, undefined]) await failed(await put(bad), 400, 'INVALID');
  assert.equal((await put(1, 'thcs.c2.b1')).status, 204);
  assert.equal((await progress()).next?.stepIndex, 2);
  await db.sql`update lesson_progress set step_index = 99 where lesson_id = ${LESSON}`;
  assert.equal((await progress()).next?.stepIndex, steps.length - 1, 'bài vừa bị bớt câu thì mở câu cuối');
});

const PAYLOAD = { kind: 'lab3d', mode: 'code', code: 'await robot.start();' }, submit = (stars: unknown, payload: unknown = PAYLOAD, extra?: Extra, id = LAB3D): Promise<Response> => call('POST', `/me/lessons/${id}/submissions`, { payload, stars }, extra);
const standAtLab = async (): Promise<void> => { await db.sql`truncate lesson_progress`; await stand(LAB3D); };
test('nộp bài thực hành: sao tạm mở bài sau, XP chờ máy chấm, nộp lại kém hơn vẫn giữ sao cao nhất', async () => {
  await standAtLab();
  assert.equal((await ok(await submit(0), submissionSchema, 202)).gained, 0);
  assert.deepEqual([(await progress()).lessons[LAB3D], (await progress()).streak.today], [{ status: 'current', stars: null }, true]);
  const replies: Submission[] = [];
  for (const stars of [2, 3, 1]) replies.push(await ok(await submit(stars), submissionSchema, 202));
  assert.deepEqual(replies.map(({ stars, gained, status }) => [stars, gained, status]), [[2, 40, 'provisional'], [3, 20, 'provisional'], [1, 0, 'provisional']]);
  const now = await progress();
  assert.deepEqual([now.lessons[LAB3D], now.next?.lessonId, now.xp, now.chapters['thcs.c1']!.stars], [{ status: 'done', stars: 3 }, 'thcs.c1.b4', 0, 3]);
  assert.deepEqual(await ok(await call('GET', `/me/submissions/${replies[2]!.id}`), submissionSchema), replies[2]);
});
test('bấm nộp hai lần cùng một khóa: chỉ một bài nộp, hai câu trả lời giống nhau', async () => {
  await standAtLab();
  const [a, b] = await Promise.all([1, 2].map(async () => ok(await submit(2, PAYLOAD, { key: 'nop-1' }), submissionSchema, 202)));
  assert.deepEqual(a, b);
  assert.equal(await count('submissions'), 1);
});
test('bài nộp sai loại, số sao vô lý hoặc có ký tự không lưu được thì từ chối, không phải lỗi máy chủ', async () => {
  await standAtLab();
  for (const stars of [4, -1, 1.5, '3', null, undefined]) await failed(await submit(stars), 400, 'INVALID');
  for (const payload of [null, {}, { kind: 'lab2d', mode: 'cards', card: 'up' }, { kind: 'verify', weakest: 0, thresholds: {}, note: '' }, { ...PAYLOAD, code: 'a\0b' }, { ...PAYLOAD, code: 'a\ud800b' }, { kind: 'lab3d', mode: 'blocks', workspace: { 'k\0': 1 } }]) await failed(await submit(3, payload), 400, 'INVALID');
  await failed(await submit(3, PAYLOAD, {}, 'thcs.c1.b1'), 400, 'INVALID');
  assert.equal(await count('submissions'), 0);
  for (const payload of [{ ...PAYLOAD, code: String.raw`log("\u0000 🤖")` }, { kind: 'lab3d', mode: 'blocks', workspace: { blocks: Array(2000).fill({ type: 'move' }) } }]) assert.equal((await submit(1, payload)).status, 202);
});
test('không xem được bài nộp của bạn khác', async () => {
  await standAtLab();
  const { id } = await ok(await submit(1), submissionSchema, 202), friend = await signIn('minhan.5a');
  await failed(await call('GET', `/me/submissions/${id}`, undefined, { as: friend }), 404, 'NOT_FOUND');
  for (const bad of ['1', "' or 1=1", crypto.randomUUID()]) await failed(await call('GET', `/me/submissions/${encodeURIComponent(bad)}`), 404, 'NOT_FOUND');
});
test('máy chấm đưa bài thực hành về 0 sao: bài đó thành chưa xong, các bài đã mở phía sau không khóa lại', async () => {
  await standAtLab();
  await submit(3);
  await db.sql`update lesson_progress set best_stars = 0, completed_at = null where lesson_id = ${LAB3D}`;
  const now = await progress();
  assert.deepEqual([now.next?.lessonId, now.lessons[LAB3D], now.lessons['thcs.c1.b4']!.status, now.lessons['thcs.c1.b5']!.status], [LAB3D, { status: 'current', stars: null }, 'current', 'locked']);
  assert.equal((await submit(1, PAYLOAD, {}, 'thcs.c1.b4')).status, 202);
});

test('bản phát hành: không tự báo xong được bài thực hành hay bài chưa có màn', async () => {
  const strict = createApp(db.sql, { ...content, drafts: false }, () => undefined);
  await standAtLab();
  await failed(await call('POST', `/me/lessons/${LAB3D}/complete`, undefined, { on: strict }), 400, 'INVALID');
  await db.sql`truncate lesson_progress`;
  await stand('thcs.c1.b5');
  await failed(await call('POST', '/me/lessons/thcs.c1.b5/complete', undefined, { on: strict }), 400, 'INVALID');
  assert.equal((await call('POST', '/me/lessons/thcs.c1.b5/complete')).status, 200, 'bản duyệt thì được, để xem các bài sau');
});
test('bản phát hành ẩn đúng những chương web ẩn', async () => {
  const web = readFileSync(new URL('../../web/src/data/course.ts', import.meta.url), 'utf8'), kinds = /BUILT_KINDS = \[([^\]]+)\]/.exec(web)![1]!.match(/\w+/g)!, release = openContent({ drafts: false });
  for (const level of ['lop5', 'thcs', 'thpt'] as const) assert.deepEqual(release.track(level).course.chapters.map(({ id }) => id), content.track(level).course.chapters.filter(({ lessons }) => lessons.every(({ kind, status }) => status === 'ready' && kinds.includes(kind))).map(({ id }) => id));
  const empty = await ok(await call('GET', '/me/progress', undefined, { on: createApp(db.sql, release, () => undefined) }), progressSchema);
  if (!release.track('thcs').lessons.length) assert.deepEqual([empty.next, empty.lessons], [null, {}]);
});

const mate = async (name: string, xp: number, { className = '8A', disabled = false, earned = new Date() } = {}): Promise<void> => {
  const username = `ban.${++tick}`;
  await db.sql`insert into users (school_id, class_id, role, username, display_name, password_hash, disabled_at) select school_id, id, 'student', ${username}, ${name}, 'x', ${disabled ? new Date() : null} from classes where name = ${className}`;
  if (xp) await db.sql`insert into xp_awards select id, 'x', 'x', ${xp}, ${xp}, ${earned} from users where username = ${username}`;
};
test('xếp hạng: chỉ lớp mình, chỉ tuần này, bằng XP thì cùng hạng, chưa có XP thì chưa có hạng', async () => {
  await send([attempt(choice)]);
  const [week] = await db.sql<{ start: Date }[]>`select date_trunc('week', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh' as start`;
  await mate('Trần Bảo Ngọc', 30); await mate('Vũ Đức Anh', 10); await mate('Lý Gia Hân', 0); await mate('Đỗ Tuần Trước', 99, { earned: new Date(week!.start.getTime() - 1) }); await mate('Phạm Đầu Tuần', 5, { earned: week!.start }); await mate('Bùi Lớp Khác', 50, { className: '5A' }); await mate('Hồ Đã Nghỉ', 70, { disabled: true });
  const response = await call('GET', '/me/rank'), text = await response.clone().text(), { rows, week: monday } = await ok<ClassRank>(response, classRankSchema);
  assert.deepEqual(rows.map(({ rank, name, xp, me }) => [rank, name, xp, me]), [[1, 'Bảo Ngọc', 30, false], [2, 'Đức Anh', 10, false], [2, 'Hà My', 10, true], [4, 'Đầu Tuần', 5, false], [null, 'Gia Hân', 0, false], [null, 'Tuần Trước', 0, false]]);
  assert.equal(monday, vietnamDay(week!.start));
  assert.doesNotMatch(text, /Trần|Nguyễn|ban\.|hamy/, 'về bạn khác chỉ có tên gọi');
});
test('giáo viên và người chưa đăng nhập không vào được phần của học sinh', async () => {
  await db.sql`insert into users (school_id, role, username, display_name, password_hash) select school_id, 'teacher', 'colan', 'Cô Lan', password_hash from users limit 1`;
  const teacher = await signIn('colan');
  for (const [method, path, body] of [['GET', '/me/progress'], ['GET', '/me/rank'], ['PUT', `/me/lessons/${LESSON}/step`, { stepIndex: 0 }], ['POST', `/me/lessons/${LESSON}/attempts`, { attempts: [attempt(choice)] }], ['POST', `/me/lessons/${LESSON}/complete`], ['POST', `/me/lessons/${LAB3D}/submissions`, { payload: PAYLOAD, stars: 1 }], ['GET', `/me/submissions/${crypto.randomUUID()}`]] as const) {
    await failed(await call(method, path, body, { as: teacher }), 403, 'FORBIDDEN');
    await failed(await call(method, path, body, { as: '' }), 401, 'UNAUTHENTICATED');
  }
});
test('chưa đổi mật khẩu nhà trường phát thì chưa vào được phần học, đổi xong là vào ngay', async () => {
  await db.sql`update users set must_change_password = true where username = 'hamy.8a'`;
  for (const [method, path, body] of [['GET', '/me/progress'], ['GET', '/me/rank'], ['POST', `/me/lessons/${LESSON}/attempts`, { attempts: [attempt(choice)] }]] as const) await failed(await call(method, path, body), 403, 'FORBIDDEN');
  for (const [method, path, body] of [['GET', '/me'], ['PATCH', '/me/settings', { theme: 'light' }]] as const) assert.equal((await call(method, path, body)).status, 200);
  assert.equal((await call('POST', '/me/password', { current: DEMO_PASSWORD, next: 'mat-khau-cua-em' })).status, 204);
  assert.equal((await progress()).next?.lessonId, LESSON);
});
test('lên cấp: thấy lộ trình của cấp mới, XP và tiến độ cũ vẫn còn', async () => {
  await send([attempt(choice)]);
  await db.sql`update classes set grade = 10 where name = '8A'`;
  const up = await progress();
  assert.deepEqual([up.level, up.next?.lessonId, up.xp], ['thpt', 'thpt.c1.b1', 10]);
  await db.sql`update classes set grade = 8 where name = '8A'`;
  assert.equal((await progress()).next?.lessonId, LESSON);
});
