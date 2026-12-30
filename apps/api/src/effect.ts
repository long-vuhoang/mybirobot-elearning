/** Kết quả học tập cho nhà trường: một lớp, một em, một khối. Luật và định nghĩa ở docs/16. Em bị khóa thì không tính. */
import type { ClassLearning, Effect, StudentLearning } from 'contracts';
import { byNeed, FEWEST_ANSWERS, percent } from 'contracts/report';
import type { Hono } from 'hono';
import type postgres from 'postgres';
import { levelOfGrade } from 'scoring';
import type { Content, Track } from './content.ts';
import type { Sql } from './db.ts';
import { averageMark, chaptersOf, type Facts, pupilOf } from './learned.ts';
import { type AdminEnv, classIn, groupOf, studentIn } from './reach.ts';

const VIETNAM = 'Asia/Ho_Chi_Minh', WEEKS = 8, MOST_HARD = 5, MOST_AGAIN = 5;

/** Những câu được tính, dạng "bài/câu". Câu đoán đầu bài thì không, và câu đã bỏ khỏi bài cũng không. */
const countedSteps = (track: Track, content: Content): string[] => track.lessons.flatMap(({ id }) => content.theory(id)?.steps.filter(({ guess }) => !guess).map((step) => `${id}/${step.id}`) ?? []);

/** Đọc một lần cho cả nhóm. Cơ sở dữ liệu cộng sẵn theo từng em và từng bài, vì một khối có thể có hàng trăm nghìn lượt trả lời. */
async function readFacts(sql: Sql, content: Content, track: Track, where: { rooms: string[] } | { student: string }): Promise<(Facts & { room: string })[]> {
  const people = await sql<{ id: string; displayName: string; signedIn: boolean; room: string }[]>`select id, display_name as "displayName", not must_change_password as "signedIn", class_id as room from users where role = 'student' and ${'student' in where ? sql`id = ${where.student}` : sql`disabled_at is null and class_id in ${sql(where.rooms)}`}`;
  if (!people.length) return [];
  const mine = sql`user_id = any(${people.map(({ id }) => id)}::uuid[])`, steps = countedSteps(track, content);
  const [lessons, answers, handed, reviews, days] = await Promise.all([
    sql<{ user: string; lesson: string; done: boolean; stars: number | null }[]>`select user_id as user, lesson_id as lesson, completed_at is not null as done, best_stars as stars from lesson_progress where ${mine}`,
    sql<{ user: string; lesson: string; answered: number; right: number; hints: number }[]>`
      with firsts as (select distinct on (user_id, lesson_id, step_id) user_id, lesson_id, step_id, correct and not used_hint as ok from step_attempts where ${mine} and lesson_id || '/' || step_id = any(${steps}::text[]) order by user_id, lesson_id, step_id, client_at, id),
        hinted as (select user_id, lesson_id, count(distinct step_id)::int as hints from step_attempts where ${mine} and used_hint and lesson_id || '/' || step_id = any(${steps}::text[]) group by 1, 2)
      select f.user_id as user, f.lesson_id as lesson, count(*)::int as answered, (count(*) filter (where f.ok))::int as right, coalesce(max(h.hints), 0)::int as hints from firsts f left join hinted h using (user_id, lesson_id) group by 1, 2`,
    sql<{ user: string; lesson: string; tries: number; best: number; waiting: boolean }[]>`select user_id as user, lesson_id as lesson, count(*)::int as tries, max(coalesce(stars, client_stars))::int as best, bool_or(status = 'provisional') as waiting from submissions where ${mine} group by 1, 2`,
    sql<{ user: string; chapter: string; correct: number }[]>`select user_id as user, chapter_id as chapter, max(correct_count)::int as correct from review_attempts where ${mine} and finished_at is not null group by 1, 2`,
    sql<{ user: string; days: number }[]>`select user_id as user, ((now() at time zone ${VIETNAM})::date - (max(at) at time zone ${VIETNAM})::date)::int as days from (${activity(sql, mine)}) seen group by 1`,
  ]);
  const byUser = <Row extends { user: string }>(rows: readonly Row[]): Map<string, Row[]> => { const found = new Map<string, Row[]>(); for (const row of rows) found.set(row.user, [...found.get(row.user) ?? [], row]); return found; }, [L, A, H, R, D] = [byUser(lessons), byUser(answers), byUser(handed), byUser(reviews), byUser(days)];
  return people.map((one) => ({
    ...one, daysAgo: D.has(one.id) ? Math.max(0, D.get(one.id)![0]!.days) : null,
    lessons: new Map(L.get(one.id)?.map(({ lesson, done, stars }) => [lesson, { done, stars }])), answers: new Map(A.get(one.id)?.map(({ lesson, answered, right, hints }) => [lesson, { answered, right, hints }])),
    handed: new Map(H.get(one.id)?.map(({ lesson, tries, best, waiting }) => [lesson, { tries, best, waiting }])), reviews: new Map(R.get(one.id)?.map(({ chapter, correct }) => [chapter, correct])),
  }));
}
/** Mọi lúc em có học: trả lời, nộp bài, ôn chương. Cùng cách tính với activeThisWeek ở Tổng quan. */
const activity = (sql: Sql, mine: postgres.Fragment): postgres.Fragment => sql`select user_id, answered_at as at from step_attempts where ${mine} union all select user_id, created_at from submissions where ${mine} union all select user_id, started_at from review_attempts where ${mine}`;

export function addEffectRoutes(routes: Hono<AdminEnv>, sql: Sql, content: Content): void {
  routes.get('/school/learning/classes/:id', async (c) => {
    const { id, grade } = await classIn(sql, c.get('admin'), c.req.param('id')), track = content.track(levelOfGrade(grade));
    return c.json({ lessons: track.lessons.length, pupils: (await readFacts(sql, content, track, { rooms: [id] })).map((facts) => pupilOf(track, facts)).sort(byNeed) } satisfies ClassLearning);
  });

  routes.get('/school/learning/students/:id', async (c) => {
    const admin = c.get('admin'), { id, classId } = await studentIn(sql, admin, c.req.param('id')), room = await classIn(sql, admin, classId), track = content.track(levelOfGrade(room.grade)), [facts] = await readFacts(sql, content, track, { student: id });
    const chapters = chaptersOf(track, facts!), again = track.course.chapters.flatMap((chapter, i) => chapter.lessons.flatMap((lesson) => { const read = facts!.answers.get(lesson.id); return read ? [{ lesson: lesson.title, chapter: i + 1, wrong: read.answered - read.right, of: read.answered, hints: read.hints }] : []; }));
    return c.json({
      ...pupilOf(track, facts!, chapters), class: { id: room.id, name: room.name }, lessons: track.lessons.length, stars: chapters.reduce((total, one) => total + one.stars, 0), maxStars: chapters.reduce((total, one) => total + one.maxStars, 0), hints: chapters.reduce((total, one) => total + one.hints, 0),
      chapters: chapters.map(({ id: chapter, title, done, of, first, stars, maxStars, mark }) => ({ id: chapter, title, done, of, first, stars, maxStars, mark })),
      // Sai một câu là chuyện thường. Từ hai câu, và từ một phần ba số câu trở lên, thì mới nên học lại.
      again: again.filter(({ wrong, of }) => wrong >= 2 && wrong * 3 >= of).sort((a, b) => b.wrong / b.of - a.wrong / a.of || b.wrong - a.wrong).slice(0, MOST_AGAIN),
    } satisfies StudentLearning);
  });

  routes.get('/school/effect', async (c) => {
    const { rooms, track } = await groupOf(c, sql, content), ids = rooms.map(({ id }) => id), everyone = await readFacts(sql, content, track, { rooms: ids }), { level, chapters } = track.course;
    const learned = everyone.map((facts) => { const inside = chaptersOf(track, facts); return { room: facts.room, chapters: inside, pupil: pupilOf(track, facts, inside) }; });
    const firstOf = (list: { right: number; answered: number }[]): number | null => percent(list.reduce((total, one) => total + one.right, 0), list.reduce((total, one) => total + one.answered, 0));
    const inRooms = sql`user_id in (select id from users where role = 'student' and disabled_at is null and class_id in ${sql(ids)})`;
    const weeks = await sql<{ from: string; students: number }[]>`
      with week as (select generate_series(date_trunc('week', now() at time zone ${VIETNAM}) - ${WEEKS - 1} * interval '7 days', date_trunc('week', now() at time zone ${VIETNAM}), interval '7 days') as start)
      select to_char(w.start, 'YYYY-MM-DD') as from, count(distinct s.user_id)::int as students from week w left join (${activity(sql, inRooms)}) s on date_trunc('week', s.at at time zone ${VIETNAM}) = w.start group by w.start order by w.start`;
    const hard = await sql<{ lesson: string; step: string; wrong: number; of: number }[]>`
      with firsts as (select distinct on (user_id, lesson_id, step_id) lesson_id, step_id, correct and not used_hint as ok from step_attempts where ${inRooms} and lesson_id || '/' || step_id = any(${countedSteps(track, content)}::text[]) order by user_id, lesson_id, step_id, client_at, id)
      select lesson_id as lesson, step_id as step, (count(*) filter (where not ok))::int as wrong, count(*)::int as of from firsts group by 1, 2 having count(*) >= ${FEWEST_ANSWERS} and count(*) filter (where not ok) > 0 order by (count(*) filter (where not ok))::float / count(*) desc, count(*) desc, 1, 2 limit ${MOST_HARD}`;
    return c.json({
      students: learned.length, signedIn: learned.filter(({ pupil }) => pupil.signedIn).length, first: firstOf(learned.flatMap((one) => one.chapters)), weeks: [...weeks],
      chapters: chapters.map(({ id, title }, i) => { const here = learned.map((one) => one.chapters[i]!); return { id, title, finished: here.filter(({ finished }) => finished).length, first: firstOf(here), mark: averageMark(level, here.flatMap(({ score }) => score ?? [])) }; }),
      hard: hard.map(({ lesson, step, wrong, of }) => ({ ask: content.theory(lesson)!.steps.find(({ id }) => id === step)!.title, lesson: track.lessons[track.at.get(lesson)!]!.title, chapter: chapters.findIndex((chapter) => chapter.lessons.some(({ id }) => id === lesson)) + 1, wrong, of })),
      rooms: rooms.map(({ id, name }) => { const here = learned.filter(({ room }) => room === id); return { id, name, students: here.length, signedIn: here.filter(({ pupil }) => pupil.signedIn).length, first: firstOf(here.flatMap((one) => one.chapters)), watch: here.filter(({ pupil }) => pupil.watch).length }; }),
    } satisfies Effect);
  });
}
