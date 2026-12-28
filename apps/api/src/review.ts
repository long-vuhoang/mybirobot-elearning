/** Chọn câu ôn, xáo lựa chọn và chấm. Hàm thuần: cùng một lần ôn thì lúc nào hỏi lại cũng ra đúng thứ tự cũ, nên không phải lưu thứ tự. */
import { createHash } from 'node:crypto';
import type { ReviewAnswer, ReviewLesson, ReviewQuestion } from 'contracts';
import { isRight } from './progress.ts';

export type BankQuestion = ReviewLesson['bank'][number];

/** Số thứ tự trông như ngẫu nhiên nhưng cố định theo khóa. */
const rankOf = (...key: string[]): string => createHash('sha256').update(key.join('\0')).digest('hex');
const shuffled = <T>(items: readonly T[], keyOf: (item: T, index: number) => string): T[] => items.map((item, i) => ({ item, rank: keyOf(item, i) })).sort((a, b) => (a.rank < b.rank ? -1 : 1)).map(({ item }) => item);

/** Lấy lần lượt mỗi bài một câu, cho tới khi đủ. */
function evenly(pool: readonly BankQuestion[], wanted: number, seed: string): BankQuestion[] {
  const byLesson = new Map<string, BankQuestion[]>();
  for (const question of shuffled(pool, ({ id }) => rankOf(seed, 'câu', id))) byLesson.set(question.lessonId, [...(byLesson.get(question.lessonId) ?? []), question]);
  // Số câu không chia hết cho số bài thì bài nào được thêm câu cũng phải ngẫu nhiên.
  const lessons = shuffled([...byLesson.keys()], (id) => rankOf(seed, 'bài', id)), taken: BankQuestion[] = [];
  for (let round = 0; taken.length < wanted && lessons.some((id) => byLesson.get(id)!.length > round); round++) for (const id of lessons) { const question = byLesson.get(id)![round]; if (question && taken.length < wanted) taken.push(question); }
  return taken;
}

/** Theo docs/06: câu của những bài từng sai trước, thiếu thì lấy đều các bài còn lại, tránh câu của lần ôn ngay trước. */
export function pickQuestions(bank: readonly BankQuestion[], wanted: number, weakLessons: ReadonlySet<string>, previous: ReadonlySet<string>, seed: string): string[] {
  const fresh = bank.filter(({ id }) => !previous.has(id)), picked: BankQuestion[] = [];
  // Ngân hàng nhỏ quá thì đành lấy lại câu của lần trước.
  for (const pool of [fresh.filter(({ lessonId }) => weakLessons.has(lessonId)), fresh, bank]) picked.push(...evenly(pool.filter((question) => !picked.includes(question)), wanted - picked.length, seed));
  // Để câu của bài yếu không dồn hết lên đầu.
  return shuffled(picked, ({ id }) => rankOf(seed, 'thứ tự', id)).map(({ id }) => id);
}

/** Thứ tự lựa chọn của một câu trong một lần ôn: phần tử thứ i là vị trí gốc của lựa chọn đang nằm ở vị trí i. */
export const orderOf = (reviewId: string, { id, options = [] }: Pick<BankQuestion, 'id' | 'options'>): number[] => shuffled(options.map((_, i) => i), (i) => rankOf(reviewId, id, String(i)));

export function questionOf(reviewId: string, question: BankQuestion): ReviewQuestion {
  const { id, title, widget, options } = question;
  return { id, title, widget, ...(options && { options: orderOf(reviewId, question).map((at) => options[at]!) }) };
}

/** Đổi câu trả lời theo thứ tự đang thấy về thứ tự gốc. null khi không phải một câu trả lời có thể có. */
export function originalOf(reviewId: string, question: BankQuestion, answer: unknown): number | null {
  if (typeof answer !== 'number' || !Number.isFinite(answer)) return null;
  return 'choice' in question.answer ? orderOf(reviewId, question)[answer] ?? null : answer;
}

/** original là câu trả lời theo thứ tự gốc, như đã lưu. */
export function answerOf(reviewId: string, question: BankQuestion, original: number): ReviewAnswer {
  const correct = isRight(question, original), { feedback, answer } = question;
  const wrong = 'min' in answer ? (original > answer.max ? feedback.tooHigh : feedback.tooLow) ?? feedback.wrong : feedback.wrong;
  return { questionId: question.id, answer: 'choice' in answer ? orderOf(reviewId, question).indexOf(original) : original, correct, explanation: correct ? feedback.correct : wrong };
}
