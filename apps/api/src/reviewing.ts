/** Ôn chương: mở một lần ôn, trả lời từng câu, nộp. Luật ở docs/06. Đáp án và lời giải thích của một câu chỉ rời máy chủ sau khi câu đó đã được trả lời. */
import type { LessonRef, Review, ReviewFinish, ReviewLesson } from 'contracts';
import { Hono } from 'hono';
import { REVIEW_QUESTIONS } from 'scoring';
import { readBody } from './account.ts';
import type { Content, Track } from './content.ts';
import type { Sql, Tx } from './db.ts';
import { Failure } from './failure.ts';
import { finishLesson, type Place, readProgress, studentOf, withLesson } from './learning.ts';
import { answerOf, type BankQuestion, originalOf, pickQuestions, questionOf } from './review.ts';

const SAY = {
  noChapter: 'Không tìm thấy phần ôn của chương này.',
  noReview: 'Không tìm thấy lần ôn này.',
  noQuestion: 'Câu này không có trong lần ôn.',
  answer: 'Câu trả lời không hợp lệ.',
  notDone: 'Còn câu chưa trả lời.',
  closed: 'Lần ôn này đã nộp rồi.',
};

/** Theo thứ tự gốc của lựa chọn. */
type Answers = Record<string, number>;
interface Row { id: string; chapterId: string; questionIds: string[]; answers: Answers; done: boolean }
const rowFields = (tx: Tx | Sql) => tx`id, chapter_id as "chapterId", question_ids as "questionIds", answers, finished_at is not null as done`;

const reviewLessonOf = ({ course }: Track, chapterId: string): LessonRef | undefined => course.chapters.find(({ id }) => id === chapterId)?.lessons.find(({ kind }) => kind === 'review');

/** Các câu của một lần ôn, đúng thứ tự. null khi ngân hàng đã đổi và có câu không còn nữa. */
function questionsOf({ questionIds }: Row, { bank }: ReviewLesson): BankQuestion[] | null {
  const byId = new Map(bank.map((question) => [question.id, question])), found = questionIds.flatMap((id) => byId.get(id) ?? []);
  return found.length === questionIds.length ? found : null;
}
const reviewOf = ({ id, chapterId, answers }: Row, questions: BankQuestion[]): Review => ({
  id, chapterId, questions: questions.map((question) => questionOf(id, question)),
  answered: questions.filter((question) => Object.hasOwn(answers, question.id)).map((question) => answerOf(id, question, answers[question.id]!)),
});

/** Những bài học sinh từng trả lời sai lần đầu, bỏ qua, hoặc xem gợi ý. Câu đoán thì không xét. */
async function weakLessonsOf({ tx, user, track }: Place, content: Content, chapterId: string): Promise<Set<string>> {
  const lessons = track.course.chapters.find(({ id }) => id === chapterId)!.lessons.map(({ id }) => id);
  const firsts = await tx<{ lessonId: string; stepId: string; weak: boolean }[]>`
    select distinct on (lesson_id, step_id) lesson_id as "lessonId", step_id as "stepId", (not correct or used_hint) as weak
    from step_attempts where user_id = ${user.id} and lesson_id in ${tx(lessons)} order by lesson_id, step_id, client_at, id`;
  return new Set(firsts.filter(({ lessonId, stepId, weak }) => weak && content.theory(lessonId)?.steps.some(({ id, guess }) => id === stepId && !guess)).map(({ lessonId }) => lessonId));
}

export function reviewRoutes(sql: Sql, content: Content): Hono {
  const routes = new Hono();

  routes.post('/me/chapters/:id/reviews', async (c) => {
    const chapterId = c.req.param('id'), { track } = await studentOf(c, sql, content), lesson = reviewLessonOf(track, chapterId), source = lesson && content.review(lesson.id);
    if (!lesson || !source) throw new Failure('NOT_FOUND', SAY.noChapter);
    return c.json(await withLesson(c, sql, content, lesson.id, async (place): Promise<Review> => {
      const { tx, user } = place, [open] = await tx<Row[]>`select ${rowFields(tx)} from review_attempts where user_id = ${user.id} and chapter_id = ${chapterId} and finished_at is null`;
      if (open) {
        const questions = questionsOf(open, source);
        if (questions) return reviewOf(open, questions);
        // Có câu vừa bị bỏ khỏi ngân hàng thì lần ôn dở không làm tiếp được nữa.
        await tx`delete from review_attempts where id = ${open.id}`;
      }
      const [last] = await tx<{ questionIds: string[] }[]>`select question_ids as "questionIds" from review_attempts where user_id = ${user.id} and chapter_id = ${chapterId} order by finished_at desc limit 1`;
      const id = crypto.randomUUID(), picked = pickQuestions(source.bank, REVIEW_QUESTIONS, await weakLessonsOf(place, content, chapterId), new Set(last?.questionIds), id);
      const [row] = await tx<Row[]>`insert into review_attempts (id, user_id, chapter_id, content_version, question_ids) values (${id}, ${user.id}, ${chapterId}, ${content.version}, ${picked}) returning ${rowFields(tx)}`;
      return reviewOf(row!, questionsOf(row!, source)!);
    }));
  });

  /** Lần ôn của chính học sinh này, và các câu của nó. */
  const inReview = async <T>(c: Parameters<typeof withLesson>[0], work: (place: Place, row: Row, questions: BankQuestion[]) => Promise<T>): Promise<T> => {
    const { user, track } = await studentOf(c, sql, content), id = c.req.param('id')!;
    const [found] = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? await sql<{ chapterId: string }[]>`select chapter_id as "chapterId" from review_attempts where id = ${id} and user_id = ${user.id}` : [];
    const lesson = found && reviewLessonOf(track, found.chapterId), source = lesson && content.review(lesson.id);
    if (!lesson || !source) throw new Failure('NOT_FOUND', SAY.noReview);
    return withLesson(c, sql, content, lesson.id, async (place) => {
      // Đọc lại sau khi đã giữ khóa: hai tab có thể đang trả lời cùng một câu.
      const [row] = await place.tx<Row[]>`select ${rowFields(place.tx)} from review_attempts where id = ${id}`, questions = row && questionsOf(row, source);
      if (!row || !questions) throw new Failure('NOT_FOUND', SAY.noReview);
      return work(place, row, questions);
    });
  };

  routes.post('/me/reviews/:id/answers', async (c) => {
    const { questionId, answer } = await readBody(c);
    return c.json(await inReview(c, async ({ tx }, { id, answers, done }, questions) => {
      const question = questions.find((one) => one.id === questionId);
      if (!question) throw new Failure('INVALID', SAY.noQuestion);
      // Chỉ nhận câu trả lời đầu tiên. Gửi lại, dù khác, thì nhận đúng kết quả cũ: mạng chập chờn không thành lỗi, mà cũng không đổi được.
      if (Object.hasOwn(answers, question.id)) return answerOf(id, question, answers[question.id]!);
      if (done) throw new Failure('INVALID', SAY.closed);
      const original = originalOf(id, question, answer);
      if (original === null) throw new Failure('INVALID', SAY.answer);
      await tx`update review_attempts set answers = answers || ${tx.json({ [question.id]: original })} where id = ${id}`;
      return answerOf(id, question, original);
    }));
  });

  routes.post('/me/reviews/:id/finish', async (c) => c.json(await inReview(c, async (place, { id, answers, done }, questions): Promise<ReviewFinish> => {
    if (questions.some((question) => !Object.hasOwn(answers, question.id))) throw new Failure('INVALID', SAY.notDone);
    const wrong = questions.filter((question) => !answerOf(id, question, answers[question.id]!).correct), correct = questions.length - wrong.length, { tx, track } = place;
    if (!done) {
      await tx`update review_attempts set correct_count = ${correct}, finished_at = now() where id = ${id}`;
      // Nộp đủ 8 câu là mở chương sau, không xét điểm. Chủ dự án chốt ngày 2026-12-29.
      await finishLesson(place);
    }
    const missed = new Set(wrong.map(({ lessonId }) => lessonId));
    return { correct: track.course.level === 'lop5' ? null : correct, weakLessons: track.lessons.filter((lesson) => missed.has(lesson.id)).map((lesson) => lesson.id), progress: await readProgress(tx, place, content) };
  })));

  return routes;
}
