/** Số liệu của các màn kết quả trong bản dùng thử. Ba lớp mẫu chỉ có một em thật, nên bịa thêm bạn cùng lớp cho màn có gì để xem. Bạn bịa chỉ nằm ở các màn này, không có tài khoản. */
import type { ClassLearning, Course, Effect, LessonRef, Opinion, OpinionResult, PupilLearning, StudentLearning } from 'contracts';
import { byNeed, percent, votesToShow, watchOf } from 'contracts/report';
import { chapterScore, REVIEW_QUESTIONS, scoreLabel, STARS_PER_LAB } from 'scoring';
import { isLab, lessonsOf } from './course.ts';
import { shiftDay } from './streak.ts';

const WEEKS = 8, CLASSMATES = 34;
interface Chapter { done: number; right: number; answered: number; hints: number; stars: number; maxStars: number; score: number | null; finished: boolean }
export interface Learner { id: string; name: string; room: string; signedIn: boolean; daysAgo: number | null; /** Tám tuần gần nhất, tuần này sau cùng. */ weeks: boolean[]; chapters: Chapter[]; stuck: { lesson: string; tries: number } | null; again: StudentLearning['again'] }

const total = (list: readonly number[]): number => list.reduce((sum, one) => sum + one, 0);
const labsIn = (lessons: readonly LessonRef[]): number => lessons.filter(isLab).length;
/** Số trong khoảng 0 tới 1, cùng hạt giống thì luôn ra cùng số, để tải lại trang không đổi. */
const chance = (seed: number): number => { const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const seedOf = (text: string): number => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);

const scoreOf = (lessons: readonly LessonRef[], correct: number, stars: number): number | null => (labsIn(lessons) ? chapterScore({ correct, questions: REVIEW_QUESTIONS, stars, maxStars: labsIn(lessons) * STARS_PER_LAB }) : null);

// ───────────── Bạn cùng lớp bịa ─────────────
const FAMILY = 'Nguyễn Trần Lê Phạm Hoàng Vũ Đặng Bùi Đỗ Hồ'.split(' '), MIDDLE = 'Hà Minh Quang Thu Khánh Gia Bảo Ngọc Đức Thanh'.split(' '), GIVEN = 'My An Huy Linh Long Nam Trang Phúc Vy Khoa Chi Sơn'.split(' ');
const MADE_UP = 'mau~';
export const isMadeUp = (id: string): boolean => id.startsWith(MADE_UP);
/** weekday: hôm nay là thứ mấy trong tuần, 0 là thứ Hai. */
export function classmates(room: string, course: Course, weekday: number): Learner[] {
  const lessons = lessonsOf(course), start = seedOf(room);
  return Array.from({ length: CLASSMATES }, (_, i): Learner => {
    const seed = start + i * 13, skill = 0.35 + 0.6 * chance(seed), signedIn = i < CLASSMATES - 3, done = signedIn ? Math.floor(2 + lessons.length * 0.75 * (0.25 + 0.75 * chance(seed + 500))) : 0;
    let left = done;
    const chapters = course.chapters.map(({ lessons: inside }, no): Chapter => {
      const here = Math.min(inside.length, left), finished = here === inside.length, answered = 6 * inside.slice(0, here).filter(({ kind }) => kind === 'theory').length, share = Math.min(0.97, Math.max(0.25, skill + 0.16 - no * 0.05 + 0.2 * (chance(seed + no * 31) - 0.5)));
      const stars = total(inside.slice(0, here).filter(isLab).map((_lab, nth) => Math.max(1, Math.round(STARS_PER_LAB * Math.min(1, skill + 0.3 * chance(seed + no * 7 + nth))))));
      left -= here;
      return { done: here, right: Math.round(answered * share), answered, hints: Math.round(answered * (1 - share) * 0.4), stars, maxStars: labsIn(inside) * STARS_PER_LAB, finished, score: finished ? scoreOf(inside, Math.round(REVIEW_QUESTIONS * share), stars) : null };
    });
    const daysAgo = signedIn ? Math.floor(chance(seed + 900) ** 3.4 * 24) : null, last = daysAgo === null ? -1 : WEEKS - 1 - Math.ceil(Math.max(0, daysAgo - weekday) / 7), first = Math.floor(chance(seed + 40) * 3), nextLab = lessons.slice(done).find(isLab);
    const again = course.chapters.flatMap(({ lessons: inside }, no) => { const { done: here, right, answered } = chapters[no]!, read = inside.slice(0, here).filter(({ kind }) => kind === 'theory'), wrong = Math.min(5, Math.round((answered - right) * 0.6)); return read.length && right < answered * 0.65 && wrong > 1 ? [{ lesson: read[Math.floor(chance(seed + no) * read.length)]!.title, chapter: no + 1, wrong, of: 6, hints: Math.round(wrong / 2) }] : []; });
    return { id: `${MADE_UP}${room}~${i + 1}`, name: `${FAMILY[(start + i) % 10]} ${MIDDLE[Math.floor(chance(seed + 2) * 10)]} ${GIVEN[(start + i * 5) % 12]}`, room, signedIn, daysAgo, weeks: Array.from({ length: WEEKS }, (_week, no) => no === last || (no < last && no >= first && chance(seed + no * 17) < 0.85)), chapters, stuck: signedIn && nextLab && chance(seed + 321) > 0.93 ? { lesson: nextLab.title, tries: 4 } : null, again };
  });
}

// ───────────── Em thật của bản dùng thử ─────────────
interface Studied { done: Record<string, number | null>; days: string[]; attempts: Record<string, { stepId: string; correct: boolean; usedHint: boolean }[]>; /** Số câu đúng nhiều nhất của mỗi chương đã ôn. */ reviews: Record<string, number> }
/** guesses: những câu đoán đầu bài, không tính. Cùng cách tính với máy chủ, xem docs/16. */
export function learnerOf({ id, name, room, signedIn }: Pick<Learner, 'id' | 'name' | 'room' | 'signedIn'>, course: Course, { done, days, attempts, reviews }: Studied, guesses: ReadonlySet<string>, today: string, monday: string): Learner {
  const answersOf = (lesson: string): { right: number; answered: number; hints: number } => {
    const firsts = new Map<string, boolean>(), hinted = new Set<string>();
    for (const { stepId, correct, usedHint } of attempts[lesson] ?? []) { if (guesses.has(`${lesson}/${stepId}`)) continue; if (!firsts.has(stepId)) firsts.set(stepId, correct && !usedHint); if (usedHint) hinted.add(stepId); }
    return { right: [...firsts.values()].filter(Boolean).length, answered: firsts.size, hints: hinted.size };
  };
  const latest = [...days].sort().at(-1);
  return {
    id, name, room, signedIn, stuck: null,
    daysAgo: latest === undefined ? null : Math.max(0, Math.round((Date.parse(today) - Date.parse(latest)) / 86_400_000)),
    weeks: Array.from({ length: WEEKS }, (_, no) => { const from = shiftDay(monday, 7 * (no - WEEKS + 1)), to = shiftDay(from, 7); return days.some((day) => day >= from && day < to); }),
    chapters: course.chapters.map(({ id: chapter, lessons }): Chapter => { const read = lessons.map((lesson) => answersOf(lesson.id)), stars = total(lessons.filter(isLab).map((lab) => done[lab.id] ?? 0)), correct = reviews[chapter]; return { done: lessons.filter((lesson) => lesson.id in done).length, right: total(read.map((one) => one.right)), answered: total(read.map((one) => one.answered)), hints: total(read.map((one) => one.hints)), stars, maxStars: labsIn(lessons) * STARS_PER_LAB, finished: lessons.every((lesson) => lesson.id in done), score: correct === undefined ? null : scoreOf(lessons, correct, stars) }; }),
    again: course.chapters.flatMap(({ lessons }, no) => lessons.flatMap((lesson) => { const { right, answered, hints } = answersOf(lesson.id), wrong = answered - right; return wrong >= 2 && wrong * 3 >= answered ? [{ lesson: lesson.title, chapter: no + 1, wrong, of: answered, hints }] : []; })),
  };
}

// ───────────── Gộp lại thành từng màn ─────────────
const markOf = ({ level }: Course, scores: readonly number[]): string | null => (scores.length ? scoreLabel(level, Math.round((10 * total(scores)) / scores.length) / 10) : null);
const firstOf = (chapters: readonly Chapter[]): number | null => percent(total(chapters.map((one) => one.right)), total(chapters.map((one) => one.answered)));
function pupilOf(course: Course, { id, name, signedIn, daysAgo, chapters, stuck }: Learner): PupilLearning {
  const done = total(chapters.map((one) => one.done)), unfinished = chapters.findIndex(({ finished }) => !finished), at = unfinished < 0 ? chapters.length - 1 : unfinished, now = [at, at - 1].find((no) => chapters[no]?.answered);
  return { id, displayName: name, signedIn, daysAgo, chapter: daysAgo !== null || done ? at + 1 : null, done, first: firstOf(chapters), mark: markOf(course, chapters.flatMap(({ score }) => score ?? [])), watch: watchOf({ daysAgo, stuck, now: now === undefined ? null : { no: now + 1, right: chapters[now]!.right, answered: chapters[now]!.answered } }) };
}
export const classReport = (course: Course, learners: readonly Learner[]): ClassLearning => ({ lessons: lessonsOf(course).length, pupils: learners.map((one) => pupilOf(course, one)).sort(byNeed) });
export const studentReport = (course: Course, learner: Learner, room: { id: string; name: string }): StudentLearning => ({
  ...pupilOf(course, learner), class: { id: room.id, name: room.name }, lessons: lessonsOf(course).length, stars: total(learner.chapters.map((one) => one.stars)), maxStars: total(learner.chapters.map((one) => one.maxStars)), hints: total(learner.chapters.map((one) => one.hints)),
  chapters: course.chapters.map(({ id, title, lessons }, no) => { const { done, stars, maxStars, score } = learner.chapters[no]!; return { id, title, done, of: lessons.length, first: firstOf([learner.chapters[no]!]), stars, maxStars, mark: markOf(course, score === null ? [] : [score]) }; }),
  again: [...learner.again].sort((a, b) => b.wrong / b.of - a.wrong / a.of || b.wrong - a.wrong).slice(0, 5),
});
/** asks: vài câu có thật trong bài, mỗi chương một câu. Tỉ lệ sai là bịa. */
export function effectReport(course: Course, rooms: readonly { id: string; name: string }[], learners: readonly Learner[], asks: readonly { ask: string; lesson: string; chapter: number }[], monday: string): Effect {
  const pupils = learners.map((one) => ({ room: one.room, ...pupilOf(course, one) }));
  return {
    students: learners.length, signedIn: learners.filter(({ signedIn }) => signedIn).length, first: firstOf(learners.flatMap(({ chapters }) => chapters)),
    weeks: Array.from({ length: WEEKS }, (_, no) => ({ from: shiftDay(monday, 7 * (no - WEEKS + 1)), students: learners.filter(({ weeks }) => weeks[no]).length })),
    chapters: course.chapters.map(({ id, title }, no) => { const here = learners.map(({ chapters }) => chapters[no]!); return { id, title, finished: here.filter(({ finished }) => finished).length, first: firstOf(here), mark: markOf(course, here.flatMap(({ score }) => score ?? [])) }; }),
    hard: asks.flatMap((ask) => { const of = learners.filter(({ id, chapters }) => isMadeUp(id) && chapters[ask.chapter - 1]!.answered).length, wrong = Math.round(of * (0.64 - ask.chapter * 0.07)); return of > 3 ? [{ ...ask, wrong, of }] : []; }),
    rooms: rooms.map(({ id, name }) => { const here = learners.filter(({ room }) => room === id); return { id, name, students: here.length, signedIn: here.filter(({ signedIn }) => signedIn).length, first: firstOf(here.flatMap(({ chapters }) => chapters)), watch: pupils.filter(({ room, watch }) => room === id && watch).length }; }),
  };
}

const CHOICES = { fit: ['too_easy', 'right', 'hard', 'too_hard'], liking: ['love', 'like', 'neutral', 'dislike'], more: ['yes', 'maybe', 'no'], helps: ['a_lot', 'a_little', 'not_yet', 'not_taught'] } as const satisfies { [K in keyof Opinion]: readonly Opinion[K][] };
const LEAN: { [K in keyof Opinion]: readonly number[] } = { fit: [0.08, 0.66, 0.94], liking: [0.35, 0.78, 0.94], more: [0.68, 0.92], helps: [0.3, 0.68, 0.79] };
/** Phiếu bịa của các bạn bịa, cùng dạng với phiếu thật cất trong máy: "lớp|chương|bốn câu". */
export function madeUpOpinions(course: Course, learners: readonly Learner[]): string[] {
  return learners.filter(({ id }) => isMadeUp(id)).flatMap(({ id, room, chapters }) => course.chapters.flatMap((chapter, no) => {
    const seed = seedOf(`${id}${no}`), pick = (ask: keyof Opinion, nth: number): string => { const value = chance(seed + nth * 53), at = LEAN[ask].findIndex((edge) => value < edge); return CHOICES[ask].at(at)!; };
    return chapters[no]!.finished && chance(seed) < 0.9 ? [[room, chapter.id, pick('fit', 1), pick('liking', 2), pick('more', 3), pick('helps', 4)].join('|')] : [];
  }));
}
/** Cùng luật 5 phiếu với máy chủ. */
export function opinionReport(course: Course, rooms: readonly { id: string; name: string }[], counts: Readonly<Record<string, number>>): OpinionResult[] {
  const all = Object.entries(counts).map(([key, votes]) => { const [room, chapter, fit, liking, more, helps] = key.split('|') as [string, string, string, string, string, string]; return { room, chapter, fit, liking, more, helps, votes }; });
  return course.chapters.map(({ id, title }) => {
    const here = all.filter(({ chapter }) => chapter === id), votesOf = (list: readonly { votes: number }[]): number => total(list.map(({ votes }) => votes)), { shown, leftOut } = votesToShow(rooms.map((room) => ({ ...room, votes: votesOf(here.filter((one) => one.room === room.id)) }))), kept = here.filter((one) => shown.some((room) => room.id === one.room));
    const tally = <K extends keyof Opinion>(ask: K) => Object.fromEntries(CHOICES[ask].map((choice) => [choice, votesOf(kept.filter((one) => one[ask] === choice))])) as Record<Opinion[K], number>;
    return { chapterId: id, title, votes: votesOf(kept), counts: kept.length ? { fit: tally('fit'), liking: tally('liking'), more: tally('more'), helps: tally('helps') } : null, leftOut: leftOut.map(({ name }) => name) };
  });
}
