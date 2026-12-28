/** Máy trạng thái của trình phát bài lý thuyết, theo bảng trong docs/06. Hàm thuần, không biết gì về React hay mạng. */
import type { Step } from 'contracts';
import { sliderOf } from 'contracts/slider';

export type Status = 'idle' | 'correct' | 'wrong' | 'hint';
export interface PlayerState {
  index: number;
  status: Status;
  choice: number | null;
  /** Vị trí thanh kéo của hình, đơn vị theo hình (cm hoặc độ). */
  value: number;
  moved: boolean;
  usedHint: boolean;
}
export type PlayerAction =
  | { type: 'pick'; choice: number }
  | { type: 'drag'; value: number }
  | { type: 'check' | 'hint' | 'retry' | 'next' | 'skip' };

export interface Feedback { tone: 'ok' | 'retry' | 'hint'; title: 'correct' | 'guessWrong' | 'wrong' | 'hint'; text: string; button: 'next' | 'finish' | 'retry' }

/** Câu trả lời bằng cách kéo tới một khoảng, không phải bằng cách chọn. */
export const answersByDragging = (step: Step): boolean => 'min' in step.answer;

const startValue = ({ widget }: Step): number => sliderOf(widget)?.from ?? 0;

export function openStep(steps: Step[], index: number): PlayerState {
  const safe = Math.max(0, Math.min(index, steps.length - 1));
  return { index: safe, status: 'idle', choice: null, value: startValue(steps[safe]!), moved: false, usedHint: false };
}

export const answerOf = (step: Step, state: PlayerState): number | null =>
  answersByDragging(step) ? (state.moved ? state.value : null) : state.choice;

export function isCorrect(step: Step, answer: number): boolean {
  // Thanh kéo có bước lẻ như 0,05 nên chừa một chút sai số làm tròn.
  return 'min' in step.answer ? answer >= step.answer.min - 1e-9 && answer <= step.answer.max + 1e-9 : answer === step.answer.choice;
}

/** Xong bước này chưa: đã đúng, hoặc là câu đoán đã kiểm tra. */
export const canAdvance = (step: Step, state: PlayerState): boolean => state.status === 'correct' || (state.status === 'wrong' && !!step.guess);
export const canCheck = (step: Step, state: PlayerState): boolean => state.status === 'idle' && answerOf(step, state) !== null;

export function reduce(steps: Step[], state: PlayerState, action: PlayerAction): PlayerState {
  const step = steps[state.index]!;
  switch (action.type) {
    case 'pick':
      if (state.status === 'correct' || answersByDragging(step)) return state;
      return { ...state, choice: action.choice, status: 'idle' };
    case 'drag':
      // Hình chỉ để thử thì kéo thoải mái, dải phản hồi vẫn nằm đó để học sinh vừa đọc vừa kéo.
      if (!answersByDragging(step)) return { ...state, value: action.value, moved: true };
      return state.status === 'correct' ? state : { ...state, value: action.value, moved: true, status: 'idle' };
    case 'check': {
      const answer = answerOf(step, state);
      if (state.status !== 'idle' || answer === null) return state;
      return { ...state, status: isCorrect(step, answer) ? 'correct' : 'wrong' };
    }
    case 'hint':
      return state.status === 'idle' ? { ...state, status: 'hint', usedHint: true } : state;
    case 'retry':
      if (state.status !== 'hint' && state.status !== 'wrong') return state;
      return { ...state, status: 'idle', choice: null, moved: false };
    case 'next':
      return canAdvance(step, state) && state.index < steps.length - 1 ? openStep(steps, state.index + 1) : state;
    // Bỏ qua câu chưa biết. Không có lượt trả lời nào được ghi nên không có XP.
    case 'skip':
      return state.status === 'idle' && state.index < steps.length - 1 ? openStep(steps, state.index + 1) : state;
  }
}

/** Câu nói với học sinh khi chưa đúng hoặc khi xin gợi ý. */
function tryAgainText(step: Step, value: number): string {
  if ('min' in step.answer) {
    if (value > step.answer.max && step.feedback.tooHigh) return step.feedback.tooHigh;
    if (value < step.answer.min && step.feedback.tooLow) return step.feedback.tooLow;
  }
  return step.feedback.wrong;
}

export function feedbackOf(steps: Step[], state: PlayerState): Feedback | null {
  const step = steps[state.index]!, onward = state.index === steps.length - 1 ? 'finish' as const : 'next' as const;
  switch (state.status) {
    case 'idle': return null;
    case 'correct': return { tone: 'ok', title: 'correct', text: step.feedback.correct, button: onward };
    case 'hint': return { tone: 'hint', title: 'hint', text: tryAgainText(step, state.value), button: 'retry' };
    case 'wrong': return step.guess
      ? { tone: 'retry', title: 'guessWrong', text: step.feedback.wrong, button: onward }
      : { tone: 'retry', title: 'wrong', text: tryAgainText(step, state.value), button: 'retry' };
  }
}
