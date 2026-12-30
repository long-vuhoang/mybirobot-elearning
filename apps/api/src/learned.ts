/** Từ những dòng đã cộng sẵn trong cơ sở dữ liệu tính ra em học tới đâu, học thế nào. Hàm thuần, luật ở docs/16. */
import type { ChapterLearning, Level, PupilLearning } from 'contracts';
import { percent, watchOf } from 'contracts/report';
import { chapterScore, REVIEW_QUESTIONS, STARS_PER_LAB, scoreLabel } from 'scoring';
import type { Track } from './content.ts';

/** right: số câu đúng ngay lần đầu và không xem gợi ý. */
export interface Answered { answered: number; right: number; hints: number }
export interface Handed { tries: number; best: number; /** Còn bài đang chờ chấm nên sao chưa chính thức. */ waiting: boolean }
/** Mọi thứ của một em. Khóa là mã bài, riêng reviews là mã chương. */
export interface Facts { id: string; displayName: string; signedIn: boolean; daysAgo: number | null; lessons: Map<string, { done: boolean; stars: number | null }>; answers: Map<string, Answered>; handed: Map<string, Handed>; reviews: Map<string, number> }

const LABS = ['lab2d', 'lab3d', 'verify'];
const sum = (list: readonly number[]): number => list.reduce((total, one) => total + one, 0);
export const averageMark = (level: Level, scores: readonly number[]): string | null => (scores.length ? scoreLabel(level, Math.round((10 * sum(scores)) / scores.length) / 10) : null);

export interface Chapter extends ChapterLearning { right: number; answered: number; hints: number; /** Đã nộp bài ôn, và không còn bài nào đang chấm. */ score: number | null; finished: boolean }
export function chaptersOf({ course }: Track, { lessons, answers, handed, reviews }: Facts): Chapter[] {
  return course.chapters.map(({ id, title, lessons: inside }) => {
    const labs = inside.filter(({ kind }) => LABS.includes(kind)), read = inside.flatMap((lesson) => answers.get(lesson.id) ?? []), right = sum(read.map((one) => one.right)), answered = sum(read.map((one) => one.answered));
    const stars = sum(labs.map((lab) => lessons.get(lab.id)?.stars ?? 0)), maxStars = labs.length * STARS_PER_LAB, correct = reviews.get(id) ?? null, settled = !labs.some((lab) => handed.get(lab.id)?.waiting);
    const score = correct !== null && maxStars && settled ? chapterScore({ correct, questions: REVIEW_QUESTIONS, stars, maxStars }) : null, done = inside.filter((lesson) => lessons.get(lesson.id)?.done).length;
    return { id, title, done, of: inside.length, first: percent(right, answered), stars, maxStars, mark: score === null ? null : scoreLabel(course.level, score), right, answered, hints: sum(read.map((one) => one.hints)), score, finished: done === inside.length };
  });
}

export function pupilOf(track: Track, facts: Facts, chapters = chaptersOf(track, facts)): PupilLearning {
  const { id, displayName, signedIn, daysAgo, lessons, handed } = facts, started = daysAgo !== null || lessons.size > 0;
  const next = track.lessons.find((lesson) => !lessons.get(lesson.id)?.done), at = next ? track.course.chapters.findIndex((chapter) => chapter.lessons.includes(next)) : chapters.length - 1;
  // Vừa sang chương mới, chưa trả lời câu nào, thì xét chương ngay trước.
  const now = [chapters[at], chapters[at - 1]].find((chapter) => chapter?.answered), stuck = track.lessons.flatMap((lesson) => { const tries = handed.get(lesson.id); return tries && !tries.best ? [{ lesson: lesson.title, tries: tries.tries }] : []; }).sort((a, b) => b.tries - a.tries)[0];
  return {
    id, displayName, signedIn, daysAgo, chapter: started ? at + 1 : null, done: track.lessons.filter((lesson) => lessons.get(lesson.id)?.done).length,
    first: percent(sum(chapters.map((one) => one.right)), sum(chapters.map((one) => one.answered))), mark: averageMark(track.course.level, chapters.flatMap(({ score }) => score ?? [])),
    watch: watchOf({ daysAgo, now: now ? { no: chapters.indexOf(now) + 1, right: now.right, answered: now.answered } : null, stuck: stuck ?? null }),
  };
}

/** Cần để ý lên đầu, rồi tới em đang học, em học được nhiều trước. Em chưa đăng nhập xuống cuối. */
export const byNeed = (a: PupilLearning, b: PupilLearning): number => Number(!!b.watch) - Number(!!a.watch) || Number(b.signedIn) - Number(a.signedIn) || b.done - a.done || a.displayName.localeCompare(b.displayName, 'vi');
