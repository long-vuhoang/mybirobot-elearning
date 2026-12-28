/** Ôn chương của dữ liệu giả. Ngân hàng câu ôn không được gửi xuống trình duyệt, nên bản dùng thử mượn câu của các bài lý thuyết, vốn đã công khai. */
import type { Course, LessonRef, ReviewAnswer, ReviewQuestion, Step } from 'contracts';

export interface FakeReview { id: string; questionIds: string[]; answers: Record<string, ReviewAnswer>; done: boolean }
export interface FakeQuestion { id: string; step: Step }

/** Mã câu chỉ riêng trong một bài, nên ghép thêm mã bài. */
const keyOf = (lessonId: string, stepId: string): string => `${lessonId}/${stepId}`;
export const lessonOfQuestion = (questionId: string): string => questionId.split('/')[0]!;

/** Bài lý thuyết của chương trước, rồi tới các bài khác, vì có chương chưa đủ 8 câu. */
export function lendersOf({ chapters }: Course, chapterId: string): LessonRef[] {
  const written = (inside: boolean): LessonRef[] => chapters.filter(({ id }) => (id === chapterId) === inside).flatMap(({ lessons }) => lessons).filter(({ kind, status }) => kind === 'theory' && status === 'ready');
  return [...written(true), ...written(false)];
}

export const questionsIn = (lessonId: string, steps: readonly Step[]): FakeQuestion[] => steps.filter(({ guess }) => !guess).map((step) => ({ id: keyOf(lessonId, step.id), step }));

/** Tránh câu của lần ôn ngay trước. Không đủ câu mới thì lấy lại câu cũ. */
export function pickFake(pool: readonly FakeQuestion[], wanted: number, previous: readonly string[]): string[] {
  const ids = pool.map(({ id }) => id);
  return [...ids.filter((id) => !previous.includes(id)), ...ids.filter((id) => previous.includes(id))].slice(0, wanted);
}

export const questionFake = ({ id, step: { title, widget, options } }: FakeQuestion): ReviewQuestion => ({ id, title, widget, ...(options && { options }) });

/** Cùng cách chấm với apps/api/src/review.ts. */
export function answerFake({ id, step: { answer: right, feedback } }: FakeQuestion, answer: number): ReviewAnswer {
  const correct = 'min' in right ? answer >= right.min - 1e-9 && answer <= right.max + 1e-9 : answer === right.choice;
  const wrong = 'min' in right ? (answer > right.max ? feedback.tooHigh : feedback.tooLow) ?? feedback.wrong : feedback.wrong;
  return { questionId: id, answer, correct, explanation: correct ? feedback.correct : wrong };
}

export const correctIn = ({ answers }: FakeReview): number => Object.values(answers).filter(({ correct }) => correct).length;
