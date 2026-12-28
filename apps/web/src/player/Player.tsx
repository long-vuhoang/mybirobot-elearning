import type { StepAttempt, TheoryLesson } from 'contracts';
import { type ReactNode, useEffect, useReducer, useRef, useState } from 'react';
import { Button, Choice, FeedbackBar, Icon, IconButton, StepDots, type Verdict } from 'ui';
import type { Voice } from '../lang/index.ts';
import { drawsOptions, noteFor, StepWidget } from '../widgets/index.ts';
import { answerOf, canAdvance, canCheck, feedbackOf, isCorrect, openStep, reduce, type PlayerAction, type PlayerState } from './machine.ts';
import { HintButton } from './HintButton.tsx';
import { ScratchPad } from './ScratchPad.tsx';
import { TEXT } from './text.ts';
import './player.css';

/** Bấm Tiếp tục thì câu cũ mờ đi trong chừng này rồi câu mới mới trượt vào. Dài hơn tiếng búng tay (0,18 giây), để tiếng kêu xong rồi mới thấy câu mới. */
const LEAVE_MS = 280;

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
  const [pad, setPad] = useState(false), [leaving, setLeaving] = useState(false), [skipped, setSkipped] = useState(before), [first] = useState(state.index);
  const title = useRef<HTMLHeadingElement>(null), action = useRef<HTMLButtonElement>(null), scroller = useRef<HTMLElement>(null), opened = useRef(state.index), turning = useRef<ReturnType<typeof setTimeout>>(undefined);
  const step = steps[state.index]!, feedback = feedbackOf(steps, state);
  const verdict: Verdict = state.status === 'correct' ? 'ok' : state.status === 'wrong' ? 'retry' : null;

  // Học bằng bàn phím: sang bước mới thì về đầu bài, có phản hồi thì tới nút kế tiếp.
  useEffect(() => {
    if (opened.current === state.index) return;
    opened.current = state.index;
    // Câu mới còn đang trượt từ mép phải vào. Để trình duyệt tự cuộn tới tiêu đề thì cả khung lệch ngang.
    title.current?.focus({ preventScroll: true });
    scroller.current?.scrollTo(0, 0);
  }, [state.index]);
  useEffect(() => () => clearTimeout(turning.current), []);
  useEffect(() => { if (state.status !== 'idle') action.current?.focus({ preventScroll: true }); }, [state.status]);

  const go = (type: 'next' | 'skip'): void => {
    // Hai cú bấm dồn một nhịp thì leaving chưa kịp đổi, nên khóa bằng chính bộ hẹn giờ.
    if (turning.current) return;
    setLeaving(true);
    onStep(state.index + 1);
    turning.current = setTimeout(() => { turning.current = undefined; dispatch({ type }); setLeaving(false); }, LEAVE_MS);
  };
  const skip = (): void => {
    if (turning.current) return;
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
    <div className="player" data-kid={kid || undefined} data-correct={verdict === 'ok' || undefined}>
      <header className="player-top">
        {exit}
        <StepDots label={TEXT.lessonProgress} count={steps.length} index={state.index} done={canAdvance(step, state)} skipped={steps.flatMap(({ id }, i) => (skipped.includes(id) ? [i] : []))} />
        {tools}
      </header>
      <div className="player-frame">
        {pad && <ScratchPad key={state.index} />}
        <IconButton className="pad-button" label={pad ? TEXT.closePad : TEXT.openPad} aria-pressed={pad} onClick={() => setPad(!pad)}><Icon name="pen" /></IconButton>
        <HintButton lit={state.status === 'hint'} disabled={state.status !== 'idle' || leaving} onClick={() => dispatch({ type: 'hint' })} />
        <main ref={scroller} className="player-scroll">
          <div key={state.index} className="player-step scalable" data-options={step.options ? '' : undefined} data-slides={state.index !== first || undefined} data-leaving={leaving || undefined}>
            <div><h1 ref={title} tabIndex={-1}>{step.title}</h1><p className="muted">{step.guess ? TEXT.guessNote : step.bonus ? `${TEXT.bonusNote} ${noteFor(step)}` : noteFor(step)}</p></div>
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
              {feedback.button === 'next' && <Button ref={action} onClick={() => go('next')}>{TEXT.next}</Button>}
              {feedback.button === 'finish' && <Button ref={action} onClick={onFinish}>{TEXT.finish}</Button>}
            </FeedbackBar>
          ) : (
            <div className="player-actions">
              <Button kind="quiet" onClick={skip}>{TEXT.dontKnow(voice)}</Button>
              <Button className="check" disabled={!canCheck(step, state)} onClick={check}>{TEXT.check}</Button>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
