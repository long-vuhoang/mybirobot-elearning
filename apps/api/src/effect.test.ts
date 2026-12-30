/** Kết quả học và kết quả phiếu cho nhà trường, trên PostgreSQL thật. Luật ở docs/16. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { type AccountSlip, apiErrorSchema, type ClassLearning, classLearningSchema, type Effect, effectSchema, type Opinion, opinionResultSchema, pollResultSchema, pollSchema, schoolClassSchema, type StudentLearning, studentLearningSchema } from 'contracts';
import { createApp } from './app.ts';
import { openContent } from './content.ts';
import { ADMIN_USERNAME, addSchool } from './schools.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const content = openContent({ drafts: true }), YEAR = '2026-2027', C1 = content.track('thcs').course.chapters[0] as any, LAB = C1.lessons.find(({ kind }: { kind: string }) => kind.startsWith('lab')).id as string, READ = C1.lessons.filter(({ kind }: { kind: string }) => kind === 'theory').map(({ id }: { id: string }) => id) as string[];
const realSteps = (lesson: string) => content.theory(lesson)!.steps.filter(({ guess }) => !guess).map(({ id }) => id);
let db: TestDb, app: ReturnType<typeof createApp>, admin: string, other: string, ids: string[], rooms: Record<string, string>;
before(async () => { db = await openTestDb(); app = createApp(db.sql, content, () => undefined); });
after(() => db?.close());

const call = async (method: string, path: string, body?: unknown, cookie = admin): Promise<Response> => app.request(`/api/v1${path}`, { method, headers: { cookie, 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) });
const signIn = async (schoolCode: string, password: string): Promise<string> => { const cookie = (await call('POST', '/auth/login', { schoolCode, username: ADMIN_USERNAME, password }, '')).headers.getSetCookie()[0]!.split(';')[0]!; await call('POST', '/me/password', { current: password, next: 'mat-khau-rieng' }, cookie); return cookie; };
const get = async <T>(path: string, schema: { parse(value: unknown): T }): Promise<T> => { const response = await call('GET', path); assert.equal(response.status, 200, await response.clone().text()); return schema.parse(await response.json()); };
const inClass = (name = '8A'): Promise<ClassLearning> => get(`/school/learning/classes/${rooms[name]}`, classLearningSchema), one = (i: number): Promise<StudentLearning> => get(`/school/learning/students/${ids[i]}`, studentLearningSchema), effect = (query = `year=${YEAR}&grade=8`): Promise<Effect> => get(`/school/effect?${query}`, effectSchema);
let tick = 0;
/** Em i trả lời một câu, cách đây days ngày. */
const answer = (i: number, lesson: string, step: string, correct: boolean, { hint = false, days = 0 } = {}) => db.sql`insert into step_attempts (user_id, lesson_id, step_id, content_version, answer, correct, used_hint, client_at, answered_at) values (${ids[i]!}, ${lesson}, ${step}, 'x', 1, ${correct}, ${hint}, now() - ${days} * interval '1 day' + ${++tick} * interval '1 millisecond', now() - ${days} * interval '1 day')`;
const finish = async (i: number, lessons: string[], stars: number | null = null): Promise<void> => { for (const lesson of lessons) await db.sql`insert into lesson_progress (user_id, lesson_id, completed_at, best_stars) values (${ids[i]!}, ${lesson}, now(), ${C1.lessons.some(({ id, kind }: { id: string; kind: string }) => id === lesson && kind.startsWith('lab')) ? stars : null})`; };
const hand = (i: number, lesson: string, stars: number, status = 'verified') => db.sql`insert into submissions (user_id, lesson_id, content_version, sdk_version, payload, client_stars, stars, status) values (${ids[i]!}, ${lesson}, 'x', 'x', '{}', ${stars}, ${status === 'verified' ? stars : null}, ${status})`;
const review = (i: number, chapter: string, correct: number) => db.sql`insert into review_attempts (user_id, chapter_id, content_version, question_ids, correct_count, finished_at) values (${ids[i]!}, ${chapter}, 'x', ${Array(8).fill('x')}, ${correct}, now())`;
const signedIn = (...who: number[]) => db.sql`update users set must_change_password = false where id in ${db.sql(who.map((i) => ids[i]!))}`;

beforeEach(async () => {
  await db.sql`truncate schools, login_tries, audit_log cascade`;
  const mine = await addSchool(db.sql, 'ABC', 'Trường ABC'), theirs = await addSchool(db.sql, 'XYZ', 'Trường XYZ');
  admin = await signIn('ABC', mine.password!); other = await signIn('XYZ', theirs.password!);
  const rows = [['An', '8A'], ['Bình', '8A'], ['Chi', '8A'], ['Dung', '8B'], ['Em', '5A']].map(([name, className], i) => ({ line: i + 2, displayName: `Lê ${name}`, grade: className![0]!, className: className! })), { slips } = (await (await call('POST', '/school/roster', { schoolYear: YEAR, save: true, confirmed: true, rows })).json()) as { slips: AccountSlip[] };
  ids = rows.map(({ displayName }) => slips.find((slip) => slip.displayName === displayName)!.studentId);
  rooms = Object.fromEntries((await get('/school/classes', schoolClassSchema.array())).map(({ id, name }) => [name, id]));
});

test('chưa ai học: không số nào bị tính ra 0% hay chia cho 0', async () => {
  const { pupils, lessons } = await inClass(), whole = await effect();
  assert.deepEqual([pupils.map(({ displayName, first, mark, daysAgo, chapter, watch }) => [displayName, first, mark, daysAgo, chapter, watch])[0], lessons], [['Lê An', null, null, null, null, null], content.track('thcs').lessons.length]);
  assert.deepEqual([whole.students, whole.signedIn, whole.first, whole.hard, whole.weeks.length, whole.weeks.every(({ students }) => students === 0)], [4, 0, null, [], 8, true]);
  assert.deepEqual(whole.rooms.map(({ name, students }) => [name, students]), [['8A', 3], ['8B', 1]]);
});
test('đúng ngay lần đầu: chỉ xét lượt đầu, xem gợi ý thì không tính là đúng, câu đoán thì bỏ ra ngoài', async () => {
  const lesson = READ[0]!, [a, b, c, d] = realSteps(lesson) as [string, string, string, string], guess = content.theory(lesson)!.steps.find((step) => step.guess)?.id;
  await answer(0, lesson, a, true);
  await answer(0, lesson, b, false);
  await answer(0, lesson, b, true);
  await answer(0, lesson, c, true, { hint: true });
  await answer(0, lesson, d, true);
  await answer(0, lesson, d, false);
  if (guess) await answer(0, lesson, guess, false);
  await answer(0, lesson, 'cau-da-bo', false);
  const me = await one(0);
  assert.deepEqual([me.first, me.hints, me.chapters[0]!.first, me.chapter, me.daysAgo], [50, 1, 50, 1, 0]);
  assert.deepEqual(me.again, [{ lesson: content.theory(lesson)!.title, chapter: 1, wrong: 2, of: 4, hints: 1 }]);
});
test('điểm chương chỉ có khi đã ôn và không còn bài chờ chấm; lớp 5 thấy lời nhận xét, không thấy số', async () => {
  await finish(0, C1.lessons.map(({ id }: { id: string }) => id), 3);
  assert.equal((await one(0)).chapters[0]!.mark, null, 'chưa ôn thì chưa có điểm');
  await review(0, C1.id, 8);
  await hand(0, LAB, 3, 'provisional');
  assert.equal((await one(0)).chapters[0]!.mark, null, 'còn bài đang chấm');
  await db.sql`update submissions set status = 'verified', stars = 3`;
  const me = await one(0), whole = await effect();
  assert.deepEqual([me.chapters[0]!.mark, me.mark, me.done, me.chapter], ['10,0', '10,0', C1.lessons.length, 2]);
  assert.deepEqual([whole.chapters[0]!.finished, whole.chapters[0]!.mark, whole.chapters[1]!.finished], [1, '10,0', 0]);
  const kid = content.track('lop5').course.chapters[0]!;
  await db.sql`insert into review_attempts (user_id, chapter_id, content_version, question_ids, correct_count, finished_at) values (${ids[4]!}, ${kid.id}, 'x', ${Array(8).fill('x')}, 8, now())`;
  assert.match((await one(4)).chapters[0]!.mark ?? '', /oàn thành/);
});
test('cần để ý: 14 ngày chưa học, nộp mãi chưa có sao, đúng dưới một nửa; em đó lên đầu danh sách và nói rõ vì sao', async () => {
  await signedIn(0, 1, 2);
  const steps = realSteps(READ[0]!);
  for (const step of steps.slice(0, 4)) { await answer(0, READ[0]!, step, true); await answer(1, READ[0]!, step, true, { days: 20 }); await answer(2, READ[0]!, step, step === steps[0]); }
  const { pupils } = await inClass();
  assert.deepEqual(pupils.map(({ displayName, watch }) => [displayName, watch]), [['Lê Bình', { why: 'idle', days: 20 }], ['Lê Chi', { why: 'hard', percent: 25, chapter: 1 }], ['Lê An', null]]);
  for (let i = 0; i < 3; i++) await hand(0, LAB, 0);
  assert.deepEqual((await one(0)).watch, { why: 'stuck', lesson: C1.lessons.find(({ id }: { id: string }) => id === LAB).title, tries: 3 });
  assert.equal((await effect()).rooms[0]!.watch, 3);
  await hand(0, LAB, 1);
  assert.equal((await one(0)).watch, null);
});
test('màn Hiệu quả: đếm em học theo tuần, câu nhiều em sai nhất; em bị khóa và lớp khối khác không tính', async () => {
  const [a, b] = realSteps(READ[0]!) as [string, string];
  for (const i of [0, 1, 2, 3]) { await answer(i, READ[0]!, a, i === 0); await answer(i, READ[0]!, b, true); }
  await answer(0, READ[0]!, a, true, { days: 7 });
  let whole = await effect();
  assert.deepEqual([whole.weeks.at(-1)!.students, whole.weeks.at(-2)!.students], [4, 1]);
  // Lượt một tuần trước của em An là lượt đầu tiên, và nó đúng.
  assert.deepEqual(whole.hard, [{ ask: content.theory(READ[0]!)!.steps.find(({ id }) => id === a)!.title, lesson: content.theory(READ[0]!)!.title, chapter: 1, wrong: 3, of: 4 }]);
  assert.deepEqual([(await effect(`class=${rooms['8B']}`)).students, (await effect(`year=${YEAR}&grade=5`)).students], [1, 1]);
  await call('PATCH', `/school/students/${ids[3]}`, { locked: true });
  whole = await effect();
  assert.deepEqual([whole.students, whole.weeks.at(-1)!.students, whole.hard.length], [3, 3, 0]);
  // Mở trang của đúng em đó thì vẫn xem được, vì em có thể sắp quay lại học.
  assert.equal((await one(3)).displayName, 'Lê Dung');
});

const GOOD: Opinion = { fit: 'right', liking: 'like', more: 'yes', helps: 'a_lot' };
const vote = (room: string, votes: number, opinion = GOOD) => db.sql`insert into opinions (class_id, chapter_id, fit, liking, more, helps, votes) values (${rooms[room]!}, ${C1.id}, ${opinion.fit}, ${opinion.liking}, ${opinion.more}, ${opinion.helps}, ${votes})`;
test('phiếu cuối chương: dưới 5 phiếu thì máy chủ không trả nội dung; xem cả khối thì không trừ ra được lớp nhỏ', async () => {
  const read = async (query: string) => (await get(`/school/opinions?${query}`, opinionResultSchema.array()))[0]!, all = `year=${YEAR}&grade=8`;
  await vote('8A', 4);
  assert.deepEqual([(await read(`class=${rooms['8A']}`)).counts, (await read(`class=${rooms['8A']}`)).leftOut], [null, ['8A']]);
  await vote('8A', 3, { ...GOOD, fit: 'hard' });
  await vote('8B', 2, { ...GOOD, fit: 'too_hard' });
  const whole = await read(all);
  assert.deepEqual([whole.votes, whole.counts!.fit, whole.leftOut], [7, { too_easy: 0, right: 4, hard: 3, too_hard: 0 }, ['8B']]);
  assert.doesNotMatch(await (await call('GET', `/school/opinions?${all}`)).text(), /"too_hard":[1-9]/);
  assert.deepEqual(whole.counts, (await read(`class=${rooms['8A']}`)).counts);
});
test('kết quả phiếu của trường: đếm đúng, chặn dưới 5 phiếu, chữ ở ô Khác xếp theo bảng chữ cái và xóa được', async () => {
  const poll = pollSchema.parse(await (await call('POST', '/school/polls', { title: 'X', picture: 'none', questions: [{ id: '', ask: 'A?', kind: 'yes_no', options: [], other: false }, { id: '', ask: 'B?', kind: 'many', options: ['Một', 'Hai'], other: true }] })).json()), read = (query = '') => get(`/school/polls/${poll.id}/result${query}`, pollResultSchema);
  assert.deepEqual(await read(), { votes: 0, questions: null, others: [], leftOut: [] });
  const fill = async (room: string, answered: number, votes: [string, number, number][], others: string[]): Promise<void> => {
    await db.sql`insert into poll_classes (poll_id, class_id, open, answered) values (${poll.id}, ${rooms[room]!}, true, ${answered})`;
    for (const [question, option, n] of votes) await db.sql`insert into poll_votes values (${poll.id}, ${rooms[room]!}, ${question}, ${option}, ${n})`;
    for (const text of others) await db.sql`insert into poll_others (poll_id, class_id, question_id, text) values (${poll.id}, ${rooms[room]!}, 'c2', ${text})`;
  };
  await fill('8A', 6, [['c1', 0, 4], ['c1', 1, 2], ['c2', 1, 5], ['c2', -1, 2]], ['Ơ', 'An']);
  await fill('8B', 3, [['c1', 1, 3], ['c2', -1, 3]], ['chữ của lớp nhỏ']);
  const whole = await read();
  assert.deepEqual([whole.votes, whole.questions, whole.others.map(({ text }) => text), whole.leftOut], [6, [{ id: 'c1', picks: [4, 2], other: 0 }, { id: 'c2', picks: [0, 5], other: 2 }], ['An', 'Ơ'], ['8B']]);
  assert.deepEqual(await read(`?class=${rooms['8B']}`), { votes: 0, questions: null, others: [], leftOut: ['8B'] });
  assert.equal((await call('POST', `/school/polls/${poll.id}/others/${whole.others[0]!.id}/delete`)).status, 204);
  const less = await read();
  assert.deepEqual([less.others.map(({ text }) => text), less.questions![1]!.other], [['Ơ'], 2], 'xóa chữ thì số đếm giữ nguyên');
});
test('quyền: học sinh và trường khác không xem được gì; nhóm không có thật thì 404', async () => {
  const poll = pollSchema.parse(await (await call('POST', '/school/polls', { title: 'X', picture: 'none', questions: [{ id: '', ask: 'A?', kind: 'yes_no', options: [], other: false }] })).json());
  for (const path of [`/school/learning/classes/${rooms['8A']}`, `/school/learning/students/${ids[0]}`, `/school/effect?class=${rooms['8A']}`, `/school/effect?year=${YEAR}&grade=8`, `/school/opinions?class=${rooms['8A']}`, `/school/opinions?year=${YEAR}&grade=8`, `/school/polls/${poll.id}/result`]) {
    const response = await call('GET', path, undefined, other);
    assert.deepEqual([response.status, apiErrorSchema.parse(await response.json()).error.code], [404, 'NOT_FOUND'], path);
    assert.equal((await call('GET', path, undefined, '')).status, 401, path);
  }
  for (const path of ['/school/effect', '/school/effect?grade=x&year=1', `/school/effect?year=${YEAR}&grade=9`, '/school/effect?class=x', '/school/learning/classes/x', '/school/learning/students/x', '/school/polls/x/result']) assert.equal((await call('GET', path)).status, 404, path);
});
