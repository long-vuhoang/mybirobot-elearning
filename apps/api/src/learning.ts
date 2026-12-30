/** Việc học của học sinh: tiến độ, lượt trả lời, qua bài, nộp bài thực hành, xếp hạng. Luật ở docs/06. */
import { readFileSync } from 'node:fs';
import { type ClassRank, type LessonFinish, type LessonRef, type Progress, type StepAttempt, stepAttemptSchema, type Submission, type SubmissionPayload, submissionPayloadSchema, type TheoryLesson, type XpGain } from 'contracts';
import { type Context, Hono } from 'hono';
import { attemptXps, levelOfGrade, REVIEW_QUESTIONS, STAR_XP, starXp, stepsToRedo } from 'scoring';
import { readBody, sessionOf } from './account.ts';
import type { Content, Track } from './content.ts';
import type { Sql, Tx } from './db.ts';
import { Failure } from './failure.ts';
import { type Attempt, isOpen, isRight, nextOf, type Opened, progressOf } from './progress.ts';
import { rankRows, shortName } from './ranking.ts';
import { once } from './replies.ts';
import type { User } from './sessions.ts';
import { gradeVerify, isPossible, type VerifyPayload } from './verifying.ts';

const VIETNAM = 'Asia/Ho_Chi_Minh';
const SDK_VERSION = (JSON.parse(readFileSync(new URL('../../../packages/mybirobot-sdk/package.json', import.meta.url), 'utf8')) as { version: string }).version;
/** Một lần gửi bù sau khi mất mạng cũng không nhiều hơn chừng này. */
const MAX_ATTEMPTS = 500;
/** Phần kết luận của bài kiểm định, chừng một trang viết tay. */
const MAX_NOTE = 2000;
/** Học lúc mất mạng được tính đúng ngày trong chừng này. Lâu hơn, hoặc ở tương lai, thì là đồng hồ của máy sai. */
const TRUSTED_MS = 7 * 86_400_000;

const SAY = {
  studentsOnly: 'Phần này chỉ dành cho học sinh.',
  firstPassword: 'Cần đặt mật khẩu mới trước khi vào học.',
  noLesson: 'Không tìm thấy bài này.',
  locked: 'Bài này chưa mở. Cần học xong bài trước đã.',
  shape: 'Dữ liệu gửi lên không đúng khuôn.',
  wrongKind: 'Bài này không nhận kiểu trả lời đó.',
  notReady: 'Bài này chưa học được.',
  longNote: 'Phần kết luận dài quá. Viết gọn trong 2000 ký tự.',
  letters: 'Bài làm có ký tự không lưu được. Xóa ký tự lạ rồi nộp lại.',
};

export interface Student { user: User; track: Track }
export interface Place extends Student { tx: Tx; opened: Map<string, Opened>; index: number; lesson: LessonRef }

export const studentOf = async (c: Context, sql: Sql, content: Content): Promise<Student> => {
  const { user } = await sessionOf(c, sql);
  if (user.role !== 'student' || user.grade === null) throw new Failure('FORBIDDEN', SAY.studentsOnly);
  // Mật khẩu nhà trường phát được in ra giấy, bạn khác có thể đã thấy.
  if (user.mustChangePassword) throw new Failure('FORBIDDEN', SAY.firstPassword);
  return { user, track: content.track(levelOfGrade(user.grade)) };
};

async function openedOf(tx: Tx, userId: string): Promise<Map<string, Opened>> {
  const rows = await tx<(Opened & { id: string })[]>`select lesson_id as id, step_index as "stepIndex", best_stars as stars, completed_at is not null as done from lesson_progress where user_id = ${userId}`;
  return new Map(rows.map(({ id, ...opened }) => [id, opened]));
}
/** Xếp theo đồng hồ của máy học sinh, vì gửi bù có thể tới không đúng thứ tự. */
const attemptsOf = (tx: Tx, userId: string, lessonId: string) => tx<(Attempt & { clientAt: Date; answeredAt: Date })[]>`
  select step_id as "stepId", answer, correct, used_hint as "usedHint", client_at as "clientAt", answered_at as "answeredAt"
  from step_attempts where user_id = ${userId} and lesson_id = ${lessonId} order by client_at, id`;

async function xpOf(tx: Tx, userId: string): Promise<number> {
  const [row] = await tx<{ xp: number }[]>`select coalesce(sum(gained), 0)::int as xp from xp_awards where user_id = ${userId}`;
  return row!.xp;
}

export async function readProgress(tx: Tx, { user, track }: Student, content: Content): Promise<Progress> {
  const opened = await openedOf(tx, user.id), next = nextOf(track, opened), steps = (next && content.theory(next.id)?.steps) ?? [];
  const [clock] = await tx<{ today: string }[]>`select to_char(now() at time zone ${VIETNAM}, 'YYYY-MM-DD') as today`;
  const days = await tx<{ day: string }[]>`
    select to_char(day, 'YYYY-MM-DD') as day from (
      select (answered_at at time zone ${VIETNAM})::date as day from step_attempts where user_id = ${user.id} and correct
      union select (created_at at time zone ${VIETNAM})::date from submissions where user_id = ${user.id}
    ) studied`;
  const reviews = await tx<{ chapter: string; correct: number }[]>`select chapter_id as chapter, max(correct_count)::int as correct from review_attempts where user_id = ${user.id} and finished_at is not null group by chapter_id`;
  const grading = await tx<{ lesson: string }[]>`select distinct lesson_id as lesson from submissions where user_id = ${user.id} and status = 'provisional'`;
  const chapter = next?.kind === 'review' ? track.course.chapters.find(({ lessons }) => lessons.includes(next))?.id : undefined;
  const [doing] = chapter ? await tx<{ answered: number }[]>`select (select count(*) from jsonb_object_keys(answers))::int as answered from review_attempts where user_id = ${user.id} and chapter_id = ${chapter} and finished_at is null` : [];
  const [room] = await tx<{ open: boolean; asked: string[] }[]>`select survey_open as open, array(select chapter_id from survey_done where user_id = ${user.id}) as asked from classes where id = ${user.classId}`;
  return progressOf(track, content.version, { asked: room?.open ? new Set(room.asked) : null, reviews: new Map(reviews.map((row) => [row.chapter, row.correct])), grading: new Set(grading.map((row) => row.lesson)), answered: Math.min(doing?.answered ?? 0, REVIEW_QUESTIONS - 1), opened, xp: await xpOf(tx, user.id), days: days.map(({ day }) => day), today: clock!.today, attempts: steps.length ? await attemptsOf(tx, user.id, next!.id) : [], steps });
}

/** Ghi bài đã xong và mở bài kế tiếp. */
export async function finishLesson({ tx, user, track, index, lesson }: Place): Promise<void> {
  await tx`insert into lesson_progress (user_id, lesson_id, completed_at) values (${user.id}, ${lesson.id}, now())
    on conflict (user_id, lesson_id) do update set completed_at = coalesce(lesson_progress.completed_at, now()), updated_at = now()`;
  const after = track.lessons[index + 1];
  if (after) await tx`insert into lesson_progress (user_id, lesson_id) values (${user.id}, ${after.id}) on conflict do nothing`;
}

/** Ghi các lượt trả lời, rồi cộng phần XP hơn lần tốt nhất trước đó. */
async function saveAttempts({ tx, user, opened }: Place, lesson: TheoryLesson, sent: StepAttempt[], version: string): Promise<XpGain> {
  const { id, steps } = lesson, byId = new Map(steps.map((step) => [step.id, step])), now = Date.now();
  // Web đang mở có thể còn nội dung bản cũ. Câu đã bị bỏ khỏi bài thì không xét được đúng sai, nên bỏ qua.
  const rows = sent.flatMap(({ stepId, answer, usedHint, at }) => {
    const step = byId.get(stepId), clientAt = new Date(at), trusted = clientAt.getTime() <= now && clientAt.getTime() > now - TRUSTED_MS;
    return step ? [{ user_id: user.id, lesson_id: id, step_id: stepId, content_version: version, answer, correct: answer !== null && isRight(step, answer), used_hint: usedHint, client_at: clientAt, answered_at: trusted ? clientAt : new Date(now) }] : [];
  });
  if (rows.length) await tx`insert into step_attempts ${tx(rows)} on conflict do nothing`;
  const all = await attemptsOf(tx, user.id, id), xps = attemptXps(steps, all), keyOf = (stepId: string, at: Date): string => `${stepId} ${at.getTime()}`, mine = new Set(rows.map((row) => keyOf(row.step_id, row.client_at)));
  const worth = all.reduce((sum, { stepId, clientAt }, i) => (mine.has(keyOf(stepId, clientAt)) ? sum + xps[i]! : sum), 0);
  let gained = 0;
  // Bài đã xong thì chỉ là ôn lại: vẫn ghi lượt trả lời, không cộng XP thật.
  if (!opened.get(id)?.done) {
    const paid = await tx<{ source: string; best: number }[]>`select source, max(best)::int as best from xp_awards where user_id = ${user.id} and lesson_id = ${id} group by source`, best = new Map(paid.map((row) => [row.source, row.best]));
    // So với sổ chứ không tính lại từ đầu: XP đã cộng thì không bao giờ bị lấy lại, kể cả khi một lượt sai cũ hơn tới muộn.
    for (const [i, { stepId, answeredAt }] of all.entries()) {
      const before = best.get(stepId) ?? 0, xp = xps[i]!;
      if (xp <= before) continue;
      await tx`insert into xp_awards (user_id, lesson_id, source, best, gained, earned_at) values (${user.id}, ${id}, ${stepId}, ${xp}, ${xp - before}, ${answeredAt})`;
      best.set(stepId, xp);
      gained += xp - before;
    }
  }
  return { worth, gained, xp: await xpOf(tx, user.id) };
}

/** Số sao cao nhất của một bài thực hành: sao máy chấm đã ghi, hoặc sao tạm khi chưa chấm. */
async function bestStars(tx: Tx, userId: string, lessonId: string): Promise<number> {
  const [row] = await tx<{ best: number }[]>`select coalesce(max(coalesce(stars, client_stars)), 0)::int as best from submissions where user_id = ${userId} and lesson_id = ${lessonId}`;
  return row!.best;
}

/** Cộng XP cho những sao chính thức chưa từng được cộng. Bài do máy chấm chấm thì apps/grader làm việc này. */
async function payStars({ tx, user, lesson }: Place, stars: number): Promise<void> {
  const [paid] = await tx<{ best: number }[]>`select coalesce(max(best), 0)::int as best from xp_awards where user_id = ${user.id} and lesson_id = ${lesson.id} and source = 'stars'`;
  const worth = stars * STAR_XP, gained = worth - paid!.best;
  if (gained > 0) await tx`insert into xp_awards (user_id, lesson_id, source, best, gained, earned_at) values (${user.id}, ${lesson.id}, 'stars', ${worth}, ${gained}, now())`;
}

/** PostgreSQL không lưu được ký tự 0 và nửa ký tự lẻ trong JSON. */
const isStorable = (value: unknown): boolean => {
  const bad = (text: string): boolean => text.includes('\0') || /\p{Surrogate}/u.test(text);
  if (typeof value === 'string') return !bad(value);
  return typeof value !== 'object' || value === null || Object.entries(value).every(([key, inside]) => !bad(key) && isStorable(inside));
};
const isMoment = (at: string): boolean => { const year = new Date(at).getUTCFullYear(); return year >= 1970 && year < 3000; };

interface SubmissionRow { id: string; lessonId: string; status: Submission['status']; stars: number; before: number; message: string | null; createdAt: Date; payload: SubmissionPayload; /** Giáo viên đã chấm phần viết. */ marked: boolean }
function submissionOf({ id, lessonId, status, stars, before, message, createdAt, payload, marked }: SubmissionRow, content: Content): Submission {
  const source = payload.kind === 'verify' ? content.verify(lessonId) : null;
  return {
    id, lessonId, status, stars, gained: starXp(before, stars), message: message ?? '', createdAt: createdAt.toISOString(),
    ...(source && { verify: gradeVerify(source, payload as VerifyPayload, marked ? stars === source.lesson.stars.length : undefined).result }),
  };
}
const rowFields = (sql: Sql | Tx) => sql`s.id, s.lesson_id as "lessonId", s.status, coalesce(s.stars, s.client_stars) as stars, s.message, s.created_at as "createdAt", s.payload, s.graded_by is not null as marked`;

/** Mọi việc ghi vào một bài: giữ khóa của học sinh để các yêu cầu cùng lúc làm lần lượt, rồi kiểm tra bài có thật và đã mở. */
export async function withLesson<T>(c: Context, sql: Sql, content: Content, lessonId: string, work: (place: Place) => Promise<T>): Promise<T> {
  const student = await studentOf(c, sql, content), index = student.track.at.get(lessonId);
  if (index === undefined) throw new Failure('NOT_FOUND', SAY.noLesson);
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${`hoc/${student.user.id}`}, 0))`;
    const opened = await openedOf(tx, student.user.id);
    if (!isOpen(student.track, opened, index)) throw new Failure('LOCKED', SAY.locked);
    return work({ ...student, tx, opened, index, lesson: student.track.lessons[index]! });
  }) as Promise<T>;
}

export function learningRoutes(sql: Sql, content: Content): Hono {
  const routes = new Hono();

  const inLesson = <T>(c: Context, work: (place: Place) => Promise<T>): Promise<T> => withLesson(c, sql, content, c.req.param('id')!, work);
  const theoryAt = ({ lesson: { id } }: Place): TheoryLesson => { const lesson = content.theory(id); if (!lesson) throw new Failure('INVALID', SAY.wrongKind); return lesson; };

  routes.get('/me/progress', async (c) => {
    const student = await studentOf(c, sql, content);
    return c.json(await sql.begin('isolation level repeatable read read only', (tx) => readProgress(tx, student, content)));
  });

  routes.get('/me/rank', async (c) => {
    const { user } = await studentOf(c, sql, content);
    const [clock] = await sql<{ week: string }[]>`select to_char(date_trunc('week', now() at time zone ${VIETNAM}), 'YYYY-MM-DD') as week`;
    const mates = await sql<{ me: boolean; name: string; xp: number }[]>`
      select u.id = ${user.id} as me, u.display_name as name, coalesce(sum(x.gained), 0)::int as xp
      from users u left join xp_awards x on x.user_id = u.id and x.earned_at >= ${clock!.week}::timestamp at time zone ${VIETNAM}
      where u.class_id = ${user.classId} and u.role = 'student' and u.disabled_at is null group by u.id`;
    return c.json({ week: clock!.week, rows: rankRows(mates.map(({ me, name, xp }) => ({ name: shortName(name), xp, me }))) } satisfies ClassRank);
  });

  routes.put('/me/lessons/:id/step', async (c) => {
    const { stepIndex } = await readBody(c);
    await inLesson(c, async (place) => {
      const { tx, user, opened } = place, { id, steps } = theoryAt(place);
      if (typeof stepIndex !== 'number' || !Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex >= steps.length) throw new Failure('INVALID', SAY.shape);
      // Đang ôn lại bài đã xong thì không có câu nào là đang dở.
      if (opened.get(id)?.done) return;
      await tx`insert into lesson_progress (user_id, lesson_id, step_index) values (${user.id}, ${id}, ${stepIndex}) on conflict (user_id, lesson_id) do update set step_index = excluded.step_index, updated_at = now()`;
    });
    return c.body(null, 204);
  });

  routes.post('/me/lessons/:id/attempts', async (c) => {
    const { attempts } = await readBody(c);
    if (!Array.isArray(attempts) || !attempts.length || attempts.length > MAX_ATTEMPTS) throw new Failure('INVALID', SAY.shape);
    const sent = attempts.map((raw): StepAttempt => { const { success, data } = stepAttemptSchema.safeParse(raw); if (!success || !isMoment(data.at)) throw new Failure('INVALID', SAY.shape); return data; });
    const { status, body } = await inLesson(c, (place) => once(c, place.tx, place.user.id, async () => ({ status: 200, body: await saveAttempts(place, theoryAt(place), sent, content.version) })));
    return c.json(body, status);
  });

  routes.post('/me/lessons/:id/complete', async (c) => {
    // Không cần Idempotency-Key: bài đã xong thì hoàn thành lần nữa cũng vậy, và trả tiến độ mới nhất thì tốt hơn trả bản cũ.
    const finish = await inLesson(c, async (place): Promise<LessonFinish> => {
      const { tx, user, opened, lesson } = place, theory = content.theory(lesson.id);
      if (!theory && !content.drafts) throw new Failure('INVALID', lesson.kind === 'theory' ? SAY.notReady : SAY.wrongKind);
      const redo = theory && !opened.get(lesson.id)?.done ? stepsToRedo(theory, await attemptsOf(tx, user.id, lesson.id)) : [];
      if (theory && redo.length) {
        // Chưa qua mà thoát ra thì lần sau vào lại ở câu đầu tiên phải làm lại.
        const at = theory.steps.findIndex(({ id }) => id === redo[0]);
        await tx`insert into lesson_progress (user_id, lesson_id, step_index) values (${user.id}, ${lesson.id}, ${at}) on conflict (user_id, lesson_id) do update set step_index = excluded.step_index, updated_at = now()`;
      } else await finishLesson(place);
      return { redo, progress: await readProgress(tx, place, content) };
    });
    return c.json(finish);
  });

  routes.post('/me/lessons/:id/submissions', async (c) => {
    const { payload: raw, stars } = await readBody(c), { success, data: payload } = submissionPayloadSchema.safeParse(raw);
    // Bài kiểm định do máy chủ chấm ngay, nên không cần và không đọc số sao gửi kèm.
    const claimed = payload?.kind === 'verify' ? 0 : stars;
    if (!success || typeof claimed !== 'number' || !Number.isInteger(claimed) || claimed < 0 || claimed > 3) throw new Failure('INVALID', SAY.shape);
    if (!isStorable(payload)) throw new Failure('INVALID', SAY.letters);
    const { status, body } = await inLesson(c, (place) => once(c, place.tx, place.user.id, async () => {
      const { tx, user, lesson } = place;
      if (payload.kind !== lesson.kind) throw new Failure('INVALID', SAY.wrongKind);
      if (lesson.status !== 'ready') throw new Failure('INVALID', SAY.notReady);
      const source = content.verify(lesson.id);
      if (payload.kind === 'verify' && (!source || !isPossible(source, payload))) throw new Failure('INVALID', SAY.shape);
      if (payload.kind === 'verify' && payload.note.length > MAX_NOTE) throw new Failure('INVALID', SAY.longNote);
      const graded = payload.kind === 'verify' ? gradeVerify(source!, payload) : null, earned = graded?.stars ?? claimed;
      const before = await bestStars(tx, user.id, lesson.id);
      // Giờ lấy sau khi đã giữ khóa, để các lần nộp dồn nhau vẫn có thứ tự rõ ràng.
      const [row] = await tx<SubmissionRow[]>`
        insert into submissions as s (user_id, lesson_id, content_version, sdk_version, payload, client_stars, created_at, status, stars, message, graded_at)
        values (${user.id}, ${lesson.id}, ${content.version}, ${SDK_VERSION}, ${tx.json(payload as never)}, ${earned}, clock_timestamp(), ${graded?.status ?? 'provisional'}, ${graded?.stars ?? null}, ${graded?.message ?? null}, ${graded ? tx`now()` : null})
        returning ${rowFields(tx)}, ${before}::int as before`;
      await tx`insert into lesson_progress (user_id, lesson_id, best_stars) values (${user.id}, ${lesson.id}, ${Math.max(before, earned)}) on conflict (user_id, lesson_id) do update set best_stars = excluded.best_stars, updated_at = now()`;
      // Sao tạm cũng đủ để mở bài sau, theo docs/06. XP của sao thì chờ máy chấm.
      if (earned > 0) await finishLesson(place);
      if (graded) await payStars(place, earned);
      return { status: 202, body: submissionOf(row!, content) };
    }));
    return c.json(body, status);
  });

  routes.get('/me/submissions/:id', async (c) => {
    const { user } = await studentOf(c, sql, content), id = c.req.param('id');
    const [row] = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? await sql<SubmissionRow[]>`
      select ${rowFields(sql)},
        (select coalesce(max(coalesce(b.stars, b.client_stars)), 0)::int from submissions b where b.user_id = s.user_id and b.lesson_id = s.lesson_id and b.created_at < s.created_at) as before
      from submissions s where s.id = ${id} and s.user_id = ${user.id}` : [];
    if (!row) throw new Failure('NOT_FOUND', 'Không tìm thấy bài nộp này.');
    return c.json(submissionOf(row, content));
  });

  return routes;
}
