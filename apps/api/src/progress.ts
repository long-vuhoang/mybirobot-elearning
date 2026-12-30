/** Từ những gì đã lưu tính ra bài nào mở, bài nào kế tiếp. Hàm thuần. */
import type { Lesson, LessonRef, Progress, Step } from 'contracts';
import { chapterScore, REVIEW_QUESTIONS, scoreLabel, STARS_PER_LAB, stepXps } from 'scoring';
import type { Track } from './content.ts';
import { streakOf } from './days.ts';

/** stars là 0 khi đã nộp mà chưa có sao nào. Web chỉ cần biết là chưa có sao. */
export interface Opened { stepIndex: number; stars: number | null; done: boolean }
export interface Attempt { stepId: string; answer: number | null; correct: boolean; usedHint: boolean }

const isLab = ({ kind }: LessonRef): boolean => (['lab2d', 'lab3d', 'verify'] as Lesson['kind'][]).includes(kind);

/** Chương xong gần nhất, tức là đã nộp bài ôn của nó. Các chương trước đó mà chưa hỏi thì thôi: hỏi muộn quá thì em không còn nhớ. */
export const lastFinished = ({ course }: Track, opened: ReadonlyMap<string, Opened>): string | null => course.chapters.filter(({ lessons }) => lessons.some(({ id, kind }) => kind === 'review' && opened.get(id)?.done)).at(-1)?.id ?? null;

/** Bài đầu tiên, bài đã từng mở, và bài ngay sau một bài đã xong. Điều cuối cần cho bài mới được chèn vào giữa lộ trình. */
export function isOpen({ lessons }: Track, opened: ReadonlyMap<string, Opened>, index: number): boolean {
  return index === 0 || opened.has(lessons[index]!.id) || !!opened.get(lessons[index - 1]!.id)?.done;
}
export const nextOf = ({ lessons }: Track, opened: ReadonlyMap<string, Opened>): LessonRef | undefined => lessons.find(({ id }) => !opened.get(id)?.done);

/** Đúng hay sai theo đáp án của bài. Thanh kéo có bước lẻ như 0,05 nên chừa một chút sai số làm tròn. Cùng luật với isCorrect của web/player. */
export const isRight = ({ answer: right }: Step, answer: number): boolean => ('min' in right ? answer >= right.min - 1e-9 && answer <= right.max + 1e-9 : answer === right.choice);

export interface Stored { /** Những chương đã hỏi ý kiến. null khi lớp không mở phiếu. */ asked: ReadonlySet<string> | null; opened: ReadonlyMap<string, Opened>; xp: number; days: string[]; today: string; /** Các lượt trả lời của bài kế tiếp. */ attempts: Attempt[]; /** Các câu của bài kế tiếp, trống nếu không phải bài lý thuyết. */ steps: Step[]; /** Số câu đúng của lần ôn tốt nhất, theo mã chương. */ reviews: ReadonlyMap<string, number>; /** Bài thực hành còn đang chấm lại. */ grading: ReadonlySet<string>; /** Đã trả lời mấy câu của lần ôn đang dở, khi bài kế tiếp là bài ôn. */ answered: number }
export function progressOf(track: Track, contentVersion: string, { opened, xp, days, today, attempts, steps, reviews, grading, answered, asked }: Stored): Progress {
  const { course, lessons } = track, next = nextOf(track, opened), finished = asked && lastFinished(track, opened);
  // Bài có thể vừa được bỏ bớt câu.
  const reviewing = next?.kind === 'review', at = !next ? 0 : reviewing ? answered : Math.min(opened.get(next.id)?.stepIndex ?? 0, Math.max(0, steps.length - 1)), best = stepXps(steps, attempts);
  return {
    level: course.level, contentVersion,
    next: next ? { lessonId: next.id, stepIndex: at, steps: reviewing ? REVIEW_QUESTIONS : steps.length || 1, skipped: steps.slice(0, at).filter(({ id }) => !best[id]).map(({ id }) => id) } : null,
    streak: streakOf(days, today), xp,
    lessons: Object.fromEntries(lessons.map(({ id }, i) => [id, { status: opened.get(id)?.done ? 'done' : isOpen(track, opened, i) ? 'current' : 'locked', stars: opened.get(id)?.stars || null }])),
    chapters: Object.fromEntries(course.chapters.map(({ id, lessons: inside }) => {
      const labs = inside.filter(isLab);
      const correct = reviews.get(id) ?? null, stars = labs.reduce((sum, lab) => sum + (opened.get(lab.id)?.stars ?? 0), 0), maxStars = labs.length * STARS_PER_LAB;
      const score = maxStars ? chapterScore({ correct, questions: REVIEW_QUESTIONS, stars, maxStars }) : null, numbers = course.level !== 'lop5';
      return [id, {
        // Lớp 5 không nhận con số nào. Có số câu đúng cạnh số sao là tính ngược ra điểm được.
        correct: numbers ? correct : null, score: numbers ? score : null, label: scoreLabel(course.level, score),
        questions: REVIEW_QUESTIONS, stars, maxStars, provisional: score !== null && labs.some((lab) => grading.has(lab.id)),
      }];
    })),
    survey: finished && !asked.has(finished) ? finished : null,
  };
}
