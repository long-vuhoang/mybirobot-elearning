import type { StepAttempt, TheoryLesson } from 'contracts';
import { type ReactNode, useEffect, useReducer, useRef, useState } from 'react';
import { Button, Choice, FeedbackBar, Icon, IconButton, StepDots, type Verdict } from 'ui';
import type { Voice } from '../lang/index.ts';
import { drawsOptions, noteFor, StepWidget } from '../widgets/index.ts';
import { answerOf, canAdvance, canCheck, feedbackOf, isCorrect, openStep, reduce, type PlayerAction, type PlayerState } from './machine.ts';
import { ScratchPad } from './ScratchPad.tsx';
import { TEXT } from './text.ts';
import './player.css';

export interface PlayerProps {
  lesson: TheoryLesson;
  startAt: number;
  kid: boolean;
  voice: Voice;
  /** Nút thoát và nút đổi nền do màn chứa trình phát đưa vào. */
  exit: ReactNode;
  tools: ReactNode;
  /** Vừa chọn một đáp án, chưa kiểm tra. */
  onPick?(): void;
  /** Vừa nhấn nút Kiểm tra xuống, chưa có kết quả. */
  onPress?(): void;
  onAttempt(attempt: StepAttempt): void;
  onStep(index: number): void;
  onFinish(): void;
}

export function Player({ lesson, startAt, kid, voice, exit, tools, onPick, onPress, onAttempt, onStep, onFinish }: PlayerProps) {
  const { steps } = lesson;
  const [state, dispatch] = useReducer((current: PlayerState, action: PlayerAction) => reduce(steps, current, action), openStep(steps, startAt));
  const [pad, setPad] = useState(false);
  const title = useRef<HTMLHeadingElement>(null), action = useRef<HTMLButtonElement>(null), opened = useRef(state.index);
  const step = steps[state.index]!, feedback = feedbackOf(steps, state);
  const verdict: Verdict = state.status === 'correct' ? 'ok' : state.status === 'wrong' ? 'retry' : null;

  // Học bằng bàn phím: sang bước mới thì về đầu bài, có phản hồi thì tới nút kế tiếp.
  useEffect(() => {
    if (opened.current === state.index) return;
    opened.current = state.index;
    title.current?.focus();
    onStep(state.index);
  }, [state.index, onStep]);
  useEffect(() => { if (state.status !== 'idle') action.current?.focus({ preventScroll: true }); }, [state.status]);

  const pick = (choice: number): void => {
    const action = { type: 'pick', choice } as const;
    // Đã đúng, hoặc câu trả lời bằng cách kéo, thì bấm vào lựa chọn không có tác dụng gì.
    if (reduce(steps, state, action) !== state) onPick?.();
    dispatch(action);
  };
  const check = (): void => {
    const answer = answerOf(step, state);
    if (answer === null) return;
    const correct = isCorrect(step, answer);
    onAttempt({ stepId: step.id, answer, correct, usedHint: state.usedHint, at: new Date().toISOString() });
    dispatch({ type: 'check' });
  };

  return (
    <div className="player" data-kid={kid || undefined} data-correct={verdict === 'ok' || undefined}>
      <header className="player-top">
        {exit}
        <StepDots label={TEXT.lessonProgress} count={steps.length} index={state.index} done={canAdvance(step, state)} />
        {tools}
      </header>
      <div className="player-frame">
        {pad && <ScratchPad key={state.index} />}
        <IconButton className="pad-button" label={pad ? TEXT.closePad : TEXT.openPad} aria-pressed={pad} onClick={() => setPad(!pad)}><Icon name="pen" /></IconButton>
        <main className="player-scroll">
          <div key={state.index} className="player-step scalable" data-options={step.options ? '' : undefined}>
            <div><h1 ref={title} tabIndex={-1}>{step.title}</h1><p className="muted">{step.guess ? TEXT.guessNote : noteFor(step)}</p></div>
            <StepWidget widget={step.widget} value={state.value} options={step.options ?? []} choice={state.choice} verdict={verdict}
              onChange={(value) => dispatch({ type: 'drag', value })} onPick={pick} />
            {step.options && !drawsOptions(step.widget) && (
              <div className="options" data-count={Math.min(4, step.options.length)}>
                {step.options.map((option, i) => <Choice key={i} picked={state.choice === i} verdict={verdict} onClick={() => pick(i)}>{option}</Choice>)}
              </div>
            )}
          </div>
        </main>
        <footer className="player-foot" aria-live="polite">
          {feedback ? (
            <FeedbackBar tone={feedback.tone} title={TEXT.feedback[feedback.title]} text={feedback.text}>
              {feedback.button === 'retry' && <Button ref={action} kind="quiet" onClick={() => dispatch({ type: 'retry' })}>{TEXT.retry}</Button>}
              {feedback.button === 'next' && <Button ref={action} onClick={() => dispatch({ type: 'next' })}>{TEXT.next}</Button>}
              {feedback.button === 'finish' && <Button ref={action} onClick={onFinish}>{TEXT.finish}</Button>}
            </FeedbackBar>
          ) : (
            <div className="player-actions">
              <Button kind="quiet" onClick={() => dispatch({ type: 'hint' })}>{TEXT.dontKnow(voice)}</Button>
              <Button className="check" disabled={!canCheck(step, state)} onPointerDown={onPress} onKeyDown={(event) => { if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) onPress?.(); }} onClick={check}>{TEXT.check}</Button>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
