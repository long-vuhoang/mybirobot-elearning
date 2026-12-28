import type { StepAttempt, TheoryLesson } from 'contracts';
import { type ReactNode, useEffect, useReducer, useRef, useState } from 'react';
import { Button, FeedbackBar, StepDots, type Verdict } from 'ui';
import type { Voice } from '../lang/index.ts';
import { noteFor } from '../widgets/index.ts';
import { answerOf, canAdvance, canCheck, feedbackOf, isCorrect, openStep, reduce, type PlayerAction, type PlayerState } from './machine.ts';
import { HintButton } from './HintButton.tsx';
import { StepFrame, useTurning } from './StepFrame.tsx';
import { TEXT } from './text.ts';

export interface PlayerProps {
  lesson: TheoryLesson;
  startAt: number;
  /** Những câu đã bỏ qua từ lần học trước, để vạch của chúng không sáng. */
  skipped?: readonly string[];
  kid: boolean;
  voice: Voice;
  /** Nút thoát và nút đổi nền do màn chứa trình phát đưa vào. */
  exit: ReactNode;
  tools: ReactNode;
  /** Vừa chọn một đáp án, chưa kiểm tra. */
  onPick?(): void;
  /** Vừa kiểm tra một câu trả lời, hoặc vừa bỏ qua câu (answer là null). */
  onAttempt(attempt: StepAttempt): void;
  /** Vừa bấm Tiếp tục hoặc bỏ qua để sang bước index. Gọi ngay lúc bấm, trước khi câu mới hiện ra. */
  onStep(index: number): void;
  onFinish(): void;
}

export function Player({ lesson, startAt, skipped: before = [], kid, voice, exit, tools, onPick, onAttempt, onStep, onFinish }: PlayerProps) {
  const { steps } = lesson;
  const [state, dispatch] = useReducer((current: PlayerState, action: PlayerAction) => reduce(steps, current, action), openStep(steps, startAt));
  const turning = useTurning(state.index), { leaving } = turning, [skipped, setSkipped] = useState(before), action = useRef<HTMLButtonElement>(null);
  const step = steps[state.index]!, feedback = feedbackOf(steps, state);
  const verdict: Verdict = state.status === 'correct' ? 'ok' : state.status === 'wrong' ? 'retry' : null;

  // Học bằng bàn phím: có phản hồi thì tới nút kế tiếp.
  useEffect(() => { if (state.status !== 'idle') action.current?.focus({ preventScroll: true }); }, [state.status]);

  const go = (type: 'next' | 'skip'): void => {
    if (turning.busy()) return;
    onStep(state.index + 1);
    turning.turn(() => dispatch({ type }));
  };
  const skip = (): void => {
    if (turning.busy()) return;
    onAttempt({ stepId: step.id, answer: null, correct: false, usedHint: state.usedHint, at: new Date().toISOString() });
    setSkipped([...skipped, step.id]);
    if (state.index === steps.length - 1) onFinish(); else go('skip');
  };
  const pick = (choice: number): void => {
    if (leaving) return;
    const action = { type: 'pick', choice } as const;
    // Đã đúng, hoặc câu trả lời bằng cách kéo, thì bấm vào lựa chọn không có tác dụng gì.
    if (reduce(steps, state, action) !== state) onPick?.();
    dispatch(action);
  };
  const check = (): void => {
    const answer = answerOf(step, state);
    // Vừa bỏ qua thì câu cũ còn trên màn một thoáng, không nhận trả lời nữa.
    if (answer === null || leaving) return;
    const correct = isCorrect(step, answer);
    onAttempt({ stepId: step.id, answer, correct, usedHint: state.usedHint, at: new Date().toISOString() });
    dispatch({ type: 'check' });
  };

  return (
    <StepFrame step={step} index={state.index} note={step.guess ? TEXT.guessNote : step.bonus ? `${TEXT.bonusNote} ${noteFor(step)}` : noteFor(step)} choice={state.choice} value={state.value} verdict={verdict} kid={kid} turning={turning}
      exit={exit} tools={tools} dots={<StepDots label={TEXT.lessonProgress} count={steps.length} index={state.index} done={canAdvance(step, state)} skipped={steps.flatMap(({ id }, i) => (skipped.includes(id) ? [i] : []))} />}
      hint={<HintButton lit={state.status === 'hint'} disabled={state.status !== 'idle' || leaving} onClick={() => dispatch({ type: 'hint' })} />}
      onPick={pick} onDrag={(value) => dispatch({ type: 'drag', value })}>
      {feedback ? (
        <FeedbackBar tone={feedback.tone} title={TEXT.feedback[feedback.title]} text={feedback.text}>
          {feedback.button === 'retry' && <Button ref={action} kind="quiet" onClick={() => dispatch({ type: 'retry' })}>{TEXT.retry}</Button>}
          {feedback.button === 'next' && <Button ref={action} onClick={() => go('next')}>{TEXT.next}</Button>}
          {feedback.button === 'finish' && <Button ref={action} onClick={onFinish}>{TEXT.finish}</Button>}
        </FeedbackBar>
      ) : (
        <div className="player-actions">
          <Button kind="quiet" onClick={skip}>{TEXT.dontKnow(voice)}</Button>
          <Button className="check" disabled={!canCheck(step, state)} onClick={check}>{TEXT.check}</Button>
        </div>
      )}
    </StepFrame>
  );
}
