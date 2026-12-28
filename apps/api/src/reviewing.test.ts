/** Ôn chương qua API, trên PostgreSQL thật với ngân hàng câu thật. Cần Docker hoặc TEST_DATABASE_URL. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { apiErrorSchema, type Progress, progressSchema, type Review, type ReviewAnswer, reviewAnswerSchema, type ReviewFinish, reviewFinishSchema, reviewSchema, type Step } from 'contracts';
import { createApp } from './app.ts';
import { openContent } from './content.ts';
import { addDemo, DEMO_PASSWORD } from './demo.ts';
import type { BankQuestion } from './review.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const content = openContent({ drafts: true }), CHAPTER = 'thcs.c2', REVIEW = 'thcs.c2.b6', KID = 'lop5.c1', KID_REVIEW = 'lop5.c1.b5';
const bankOf = (id: string): Map<string, BankQuestion> => new Map(content.review(id)!.bank.map((question) => [question.id, question]));
let db: TestDb, app: ReturnType<typeof createApp>, cookie: string;
before(async () => { db = await openTestDb(); app = createApp(db.sql, content, () => undefined); });
after(() => db?.close());

const call = async (method: string, path: string, body?: unknown, as = cookie): Promise<Response> => app.request(`/api/v1${path}`, { method, headers: { cookie: as, 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) });
const ok = async <T>(response: Response, schema: { parse(value: unknown): T }): Promise<T> => { assert.equal(response.status, 200, await response.clone().text()); return schema.parse(await response.json()); };
const failed = async (response: Response, status: number, code: string): Promise<void> => { assert.deepEqual([response.status, apiErrorSchema.parse(await response.json()).error.code], [status, code]); };
const signIn = async (username: string): Promise<string> => (await call('POST', '/auth/login', { schoolCode: 'THU', username, password: DEMO_PASSWORD }, '')).headers.getSetCookie()[0]!.split(';')[0]!;
/** Mọi bài phía trước đã xong. */
async function stand(username: string, lessonId: string): Promise<void> {
  const { lessons, at } = content.track(lessonId.split('.')[0] as 'thcs');
  for (const { id, kind } of lessons.slice(0, at.get(lessonId))) await db.sql`insert into lesson_progress (user_id, lesson_id, completed_at, best_stars) select id, ${id}, now(), ${kind.startsWith('lab') ? 2 : null} from users where username = ${username}`;
}
beforeEach(async () => { await db.sql`truncate schools, login_tries cascade`; await addDemo(db.sql); cookie = await signIn('hamy.8a'); await stand('hamy.8a', REVIEW); });

const start = async (chapter = CHAPTER, as = cookie): Promise<Review> => ok(await call('POST', `/me/chapters/${chapter}/reviews`, undefined, as), reviewSchema);
const send = (review: Review, questionId: unknown, answer: unknown, as = cookie): Promise<Response> => call('POST', `/me/reviews/${review.id}/answers`, { questionId, answer }, as);
const finish = (review: Review, as = cookie): Promise<Response> => call('POST', `/me/reviews/${review.id}/finish`, undefined, as);
const progress = async (as = cookie): Promise<Progress> => ok(await call('GET', '/me/progress', undefined, as), progressSchema);
/** Vị trí đang hiện của đáp án đúng, và của một đáp án sai. */
const spots = (review: Review, id: string, bank = bankOf(REVIEW)): { right: number; wrong: number } => { const { options, answer } = bank.get(id)!, right = review.questions.find((one) => one.id === id)!.options!.indexOf(options![(answer as { choice: number }).choice]!); return { right, wrong: (right + 1) % options!.length }; };
/** Làm trọn một lần ôn với chừng này câu đúng. */
async function take(correct: number, chapter = CHAPTER, bank = bankOf(REVIEW), as = cookie): Promise<ReviewFinish> {
  const review = await start(chapter, as);
  for (const [i, { id }] of review.questions.entries()) { const { right, wrong } = spots(review, id, bank); assert.equal((await ok(await send(review, id, i < correct ? right : wrong, as), reviewAnswerSchema)).correct, i < correct); }
  return ok(await finish(review, as), reviewFinishSchema);
}

test('ôn trọn 8 câu: đúng 6 câu và 2 trên 3 sao là 7,0 điểm, mở chương sau', async () => {
  const done = await take(6), chapter = done.progress.chapters[CHAPTER]!;
  assert.deepEqual([done.correct, chapter.correct, chapter.stars, chapter.maxStars, chapter.score, chapter.label, chapter.provisional], [6, 6, 2, 3, 7, '7,0', false]);
  assert.deepEqual([done.progress.lessons[REVIEW]!.status, done.progress.next?.lessonId, done.progress.lessons['thcs.c3.b1']!.status], ['done', 'thcs.c3.b1', 'current']);
  assert.ok(done.weakLessons.length >= 1 && done.weakLessons.length <= 2 && done.weakLessons.every((id) => id.startsWith('thcs.c2.')));
});
test('sai hết vẫn mở chương sau, điểm chỉ còn phần thực hành', async () => {
  const done = await take(0);
  assert.deepEqual([done.progress.chapters[CHAPTER]!.score, done.progress.lessons['thcs.c3.b1']!.status], [4, 'current']);
});

/** Mọi câu giải thích dài của ngân hàng, đủ riêng để dò trong câu trả lời. */
const secrets = (id: string): [string, string][] => [...bankOf(id).values()].flatMap(({ id: key, feedback, options, title }) => Object.values(feedback).filter((text) => text.length > 12 && !options!.includes(text) && !title.includes(text)).map((text): [string, string] => [key, text]));
test('không câu trả lời nào của API lộ đáp án hay lời giải thích của câu chưa trả lời', async () => {
  const review = await start(), first = review.questions[0]!.id, hidden = secrets(REVIEW), leaks = (text: string): string[] => hidden.filter(([, secret]) => text.includes(JSON.stringify(secret).slice(1, -1))).map(([id]) => id);
  assert.ok(hidden.length > 16);
  assert.deepEqual([...new Set(review.questions.flatMap((question) => Object.keys(question)))].sort(), ['id', 'options', 'title', 'widget']);
  assert.deepEqual(leaks(JSON.stringify(review)), []);
  const reply = await (await send(review, first, 0)).text();
  assert.deepEqual([...new Set(leaks(reply))].filter((id) => id !== first), []);
  for (const response of [await call('POST', `/me/chapters/${CHAPTER}/reviews`), await finish(review), await send(review, review.questions[1]!.id, 99), await send(review, 'khong-co', 0), await call('GET', '/me/progress')]) assert.deepEqual([...new Set(leaks(await response.text()))].filter((id) => id !== first), []);
});
test('lớp 5: không con số điểm hay số câu đúng nào, chỉ có lời nhận xét', async () => {
  const an = await signIn('minhan.5a');
  await stand('minhan.5a', KID_REVIEW);
  for (const [correct, label] of [[8, 'Hoàn thành tốt'], [2, 'Hoàn thành tốt']] as const) {
    const done = await take(correct, KID, bankOf(KID_REVIEW), an), chapter = done.progress.chapters[KID]!;
    assert.deepEqual([done.correct, chapter.correct, chapter.score, chapter.label], [null, null, null, label], 'giữ lần tốt nhất');
  }
  for (const { correct, score } of Object.values((await progress(an)).chapters)) assert.deepEqual([correct, score], [null, null]);
});

test('chỉ nhận câu trả lời đầu tiên: gửi lại khác đi vẫn nhận kết quả cũ, kể cả 10 lần cùng lúc', async () => {
  const review = await start(), { id } = review.questions[0]!, { right, wrong } = spots(review, id), first = await ok(await send(review, id, wrong), reviewAnswerSchema);
  assert.deepEqual([first.correct, first.answer], [false, wrong]);
  const again = await Promise.all(Array.from({ length: 10 }, async () => ok(await send(review, id, right), reviewAnswerSchema)));
  for (const answer of again) assert.deepEqual(answer, first);
  const other = review.questions[1]!.id, racing: ReviewAnswer[] = await Promise.all([0, 1, 2].map(async (at) => ok(await send(review, other, at), reviewAnswerSchema)));
  assert.equal(new Set(racing.map(({ answer }) => answer)).size, 1);
});
test('thoát giữa chừng: quay lại đúng lần ôn đó, đúng thứ tự lựa chọn, các câu đã làm vẫn còn', async () => {
  const review = await start(), answered: ReviewAnswer[] = [];
  for (const { id } of review.questions.slice(0, 3)) answered.push(await ok(await send(review, id, 1), reviewAnswerSchema));
  const [back, twin] = await Promise.all([start(), start()]);
  assert.deepEqual(back, { ...review, answered });
  assert.deepEqual(twin, back);
  assert.deepEqual((await progress()).next, { lessonId: REVIEW, stepIndex: 3, steps: 8, skipped: [] });
});
test('còn câu chưa trả lời thì chưa nộp được; nộp rồi thì nộp lại vẫn ra kết quả cũ, không trả lời thêm được', async () => {
  const review = await start();
  await failed(await finish(review), 400, 'INVALID');
  for (const { id } of review.questions) await send(review, id, 0);
  const [one, two] = await Promise.all([finish(review), finish(review)].map(async (response) => ok(await response, reviewFinishSchema)));
  assert.deepEqual(one, two);
  assert.equal((await db.sql`select 1 from review_attempts`).length, 1);
});
test('ôn lần nữa: 8 câu khác hẳn lần trước, giữ lần có nhiều câu đúng nhất, không khóa chương đã mở', async () => {
  const first = await start();
  for (const { id } of first.questions) await send(first, id, spots(first, id).right);
  await finish(first);
  const second = await start();
  assert.deepEqual(second.questions.filter(({ id }) => first.questions.some((one) => one.id === id)), []);
  for (const { id } of second.questions) await send(second, id, spots(second, id).wrong);
  const done = await ok(await finish(second), reviewFinishSchema);
  assert.deepEqual([done.correct, done.progress.chapters[CHAPTER]!.correct, done.progress.chapters[CHAPTER]!.score, done.progress.lessons['thcs.c3.b1']!.status], [0, 8, 8, 'current']);
});
test('ưu tiên câu của bài từng sai lần đầu hoặc xem gợi ý; câu đoán sai thì không tính', async () => {
  const attempt = async (lessonId: string, stepId: string, correct: boolean, usedHint = false, at = new Date()): Promise<void> => { await db.sql`insert into step_attempts (user_id, lesson_id, step_id, content_version, answer, correct, used_hint, client_at, answered_at) select id, ${lessonId}, ${stepId}, 'v', 0, ${correct}, ${usedHint}, ${at}, now() from users where username = 'hamy.8a'`; };
  const [one, two, three] = ['thcs.c2.b1', 'thcs.c2.b2', 'thcs.c2.b3'].map((id) => content.theory(id)!.steps) as [Step[], Step[], Step[]];
  await attempt('thcs.c2.b1', one.find((step) => step.guess)!.id, false);
  // Đúng ngay lần đầu, sau này ôn lại mới sai: không phải bài yếu.
  const known = two.find((step) => !step.guess)!.id;
  await attempt('thcs.c2.b2', known, true, false, new Date(Date.now() - 60_000)); await attempt('thcs.c2.b2', known, false);
  await attempt('thcs.c2.b3', three.find((step) => !step.guess)!.id, true, true);
  const bank = bankOf(REVIEW), tally: Record<string, number> = {};
  for (const { id } of (await start()).questions) { const { lessonId } = bank.get(id)!; tally[lessonId] = (tally[lessonId] ?? 0) + 1; }
  assert.equal(tally['thcs.c2.b3'], [...bank.values()].filter(({ lessonId }) => lessonId === 'thcs.c2.b3').length, JSON.stringify(tally));
  // Ba câu của bài yếu, năm câu còn lại chia đều cho ba bài kia: không bài nào quá hai câu. Bị coi nhầm là bài yếu thì lấy hết câu.
  for (const id of ['thcs.c2.b1', 'thcs.c2.b2', 'thcs.c2.b4']) assert.ok(tally[id]! >= 1 && tally[id]! <= 2, `${id}: ${JSON.stringify(tally)}`);
});
test('bài thực hành còn đang chấm lại thì điểm là điểm tạm, chấm xong thì thôi', async () => {
  await db.sql`insert into submissions (user_id, lesson_id, content_version, sdk_version, payload, client_stars) select id, 'thcs.c2.b5', 'v', '1', '{}', 2 from users where username = 'hamy.8a'`;
  assert.equal((await progress()).chapters[CHAPTER]!.provisional, false, 'chưa có điểm thì không có gì là tạm');
  assert.equal((await take(8)).progress.chapters[CHAPTER]!.provisional, true);
  await db.sql`update submissions set status = 'verified', stars = 2`;
  assert.equal((await progress()).chapters[CHAPTER]!.provisional, false);
});

test('chương chưa học tới thì khóa; chương không có thật hoặc của cấp khác thì 404', async () => {
  await failed(await call('POST', '/me/chapters/thcs.c3/reviews'), 403, 'LOCKED');
  for (const id of ['thcs.c9', KID, 'thcs.c2.b6', '__proto__', '%00']) await failed(await call('POST', `/me/chapters/${id}/reviews`), 404, 'NOT_FOUND');
  assert.equal((await db.sql`select 1 from review_attempts`).length, 0);
});
test('không đụng được vào lần ôn của bạn khác, kể cả bạn cùng lớp', async () => {
  const review = await start();
  await db.sql`insert into users (school_id, class_id, role, username, display_name, password_hash, must_change_password) select school_id, class_id, 'student', 'ban.8a', 'Bạn Cùng Lớp', password_hash, false from users where username = 'hamy.8a'`;
  await stand('ban.8a', REVIEW);
  const mate = await signIn('ban.8a');
  for (const response of [await send(review, review.questions[0]!.id, 0, mate), await finish(review, mate)]) await failed(response, 404, 'NOT_FOUND');
  assert.notEqual((await start(CHAPTER, mate)).id, review.id);
});
test('câu trả lời dị dạng hoặc câu không có trong lần ôn thì từ chối, không tính là đã trả lời', async () => {
  const review = await start(), { id } = review.questions[0]!, outside = [...bankOf(REVIEW).keys()].find((key) => !review.questions.some((one) => one.id === key))!;
  for (const answer of [3, -1, 0.5, '0', null, undefined, [0]]) await failed(await send(review, id, answer), 400, 'INVALID');
  for (const key of [outside, '__proto__', 'constructor', null, 5]) await failed(await send(review, key, 0), 400, 'INVALID');
  for (const bad of ['1', "' or 1=1", crypto.randomUUID()]) await failed(await call('POST', `/me/reviews/${encodeURIComponent(bad)}/answers`, { questionId: id, answer: 0 }), 404, 'NOT_FOUND');
  assert.deepEqual((await start()).answered, []);
});
test('ngân hàng vừa bỏ một câu của lần ôn dở: mở lần ôn mới, học sinh không bị kẹt', async () => {
  const review = await start();
  await db.sql`update review_attempts set question_ids[1] = 'cau-da-bo'`;
  await failed(await send(review, review.questions[1]!.id, 0), 404, 'NOT_FOUND');
  const fresh = await start();
  assert.notEqual(fresh.id, review.id);
  assert.equal(fresh.questions.length, 8);
});
test('mọi ngân hàng câu đều mở được một lần ôn đủ 8 câu', async () => {
  for (const [username, level] of [['minhan.5a', 'lop5'], ['hamy.8a', 'thcs'], ['quanghuy.11b', 'thpt']] as const) {
    const as = await signIn(username), { course } = content.track(level);
    for (const { id, lessons } of course.chapters) { await db.sql`truncate lesson_progress`; await stand(username, lessons.find(({ kind }) => kind === 'review')!.id); assert.equal((await start(id, as)).questions.length, 8, id); }
  }
});
