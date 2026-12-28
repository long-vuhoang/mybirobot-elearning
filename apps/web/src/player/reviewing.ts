/** Trạng thái khi làm bài ôn chương. Hàm thuần. Khác bài lý thuyết ở chỗ: máy chủ chấm, và mỗi câu chỉ trả lời một lần. */
import type { Review, ReviewAnswer, ReviewQuestion } from 'contracts';
import { sliderOf } from 'contracts/slider';

export interface ReviewState { index: number; choice: number | null; value: number; moved: boolean; /** Câu đang hiện đã được máy chủ chấm. */ result: ReviewAnswer | null }

/** Câu không có lựa chọn thì trả lời bằng cách kéo. */
export const answersByDragging = ({ options }: ReviewQuestion): boolean => !options;
export const openQuestion = (questions: readonly ReviewQuestion[], index: number): ReviewState => ({ index, choice: null, value: sliderOf(questions[index]!.widget)?.from ?? 0, moved: false, result: null });

/** Câu trả lời hiện trên màn là câu máy chủ đã nhận. Nó có thể khác câu vừa bấm, khi lần gửi trước đã tới nơi mà trả lời bị mất trên đường về. */
export const graded = (state: ReviewState, question: ReviewQuestion, result: ReviewAnswer): ReviewState => ({ ...state, result, ...(answersByDragging(question) ? { value: result.answer, moved: true } : { choice: result.answer }) });

/** Mở đúng câu đang dở. Đã trả lời hết mà chưa nộp thì đứng ở câu cuối, còn đúng một việc là nộp. */
export function openReview({ questions, answered }: Review): ReviewState {
  const next = questions.findIndex(({ id }) => !answered.some(({ questionId }) => questionId === id)), last = questions.length - 1;
  if (next !== -1) return openQuestion(questions, next);
  return graded(openQuestion(questions, last), questions[last]!, answered.find(({ questionId }) => questionId === questions[last]!.id)!);
}

export const answerIn = (question: ReviewQuestion, { choice, value, moved }: ReviewState): number | null => (answersByDragging(question) ? (moved ? value : null) : choice);
export function pickIn(state: ReviewState, question: ReviewQuestion, choice: number): ReviewState { return state.result || answersByDragging(question) ? state : { ...state, choice }; }
/** Hình chỉ để thử thì kéo thoải mái, kể cả khi đã chấm. */
export function dragIn(state: ReviewState, question: ReviewQuestion, value: number): ReviewState { return state.result && answersByDragging(question) ? state : { ...state, value, moved: true }; }
