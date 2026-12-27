import type { Step, StepAttempt, TheoryLesson } from 'contracts';
import { useEffect, useReducer, useRef, useState } from 'react';
import { Button, Choice, FeedbackBar, Icon, IconButton, StepDots, type Verdict } from 'ui';
import { Link } from 'wouter';
import { ThemeButton } from '../Shell.tsx';
import { TEXT } from '../text.ts';
import { answerOf, answersByDragging, canAdvance, canCheck, feedbackOf, isCorrect, openStep, reduce, type PlayerAction, type PlayerState } from './machine.ts';
import { ScratchPad } from './ScratchPad.tsx';
import { ArmAngle } from './widgets/ArmAngle.tsx';
import { ArmCompare } from './widgets/ArmCompare.tsx';
import { ArmSlider } from './widgets/ArmSlider.tsx';
import { Formula, Picture, RobotJoint } from './widgets/still.tsx';

interface Props {
  lesson: TheoryLesson;
  startAt: number;
  kid: boolean;
  onAttempt(attempt: StepAttempt): void;
  onStep(index: number): void;
  onFinish(): void;
}

function noteOf(step: Step): string {
  if (step.guess) return TEXT.note.guess;
  if (answersByDragging(step)) return TEXT.note.drag;
  if (step.widget.type === 'armSlider' || step.widget.type === 'armAngle') return TEXT.note.dragThenPick;
  return step.widget.type === 'robotJoint' ? TEXT.note.joint : TEXT.note.pick;
}

function StepWidget({ step, state, verdict, dispatch }: { step: Step; state: PlayerState; verdict: Verdict; dispatch(action: PlayerAction): void }) {
  const { widget } = step, drag = (value: number): void => dispatch({ type: 'drag', value });
  switch (widget.type) {
    case 'none': return null;
    case 'image': return <Picture params={widget} />;
    case 'armCompare': return <ArmCompare params={widget} options={step.options ?? []} choice={state.choice} verdict={verdict} onPick={(choice) => dispatch({ type: 'pick', choice })} />;
    case 'armSlider': return <ArmSlider params={widget} value={state.value} onChange={drag} />;
    case 'armAngle': return <ArmAngle params={widget} value={state.value} onChange={drag} />;
    case 'formula': return <Formula params={widget} />;
    case 'robotJoint': return <RobotJoint params={widget} choice={state.choice} />;
  }
}

export function Player({ lesson, startAt, kid, onAttempt, onStep, onFinish }: Props) {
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

  const check = (): void => {
    const answer = answerOf(step, state);
    if (answer === null) return;
    onAttempt({ stepId: step.id, answer, correct: isCorrect(step, answer), usedHint: state.usedHint, at: new Date().toISOString() });
    dispatch({ type: 'check' });
  };

  return (
    <div className="player" data-kid={kid || undefined}>
      <header className="player-top">
        <Link href="/lo-trinh" className="icon-button" aria-label={TEXT.exitLesson}><Icon name="close" size={22} /></Link>
        <StepDots label={TEXT.lessonProgress} count={steps.length} index={state.index} done={canAdvance(step, state)} />
        <ThemeButton />
      </header>
      <div className="player-frame">
        {pad && <ScratchPad key={state.index} />}
        <IconButton className="pad-button" label={pad ? TEXT.closePad : TEXT.openPad} aria-pressed={pad} onClick={() => setPad(!pad)}><Icon name="pen" /></IconButton>
        <main className="player-scroll">
          <div key={state.index} className="player-step scalable">
            <div><h1 ref={title} tabIndex={-1}>{step.title}</h1><p className="muted">{noteOf(step)}</p></div>
            <StepWidget step={step} state={state} verdict={verdict} dispatch={dispatch} />
            {step.options && step.widget.type !== 'armCompare' && (
              <div className="options" data-count={Math.min(4, step.options.length)}>
                {step.options.map((option, i) => <Choice key={i} picked={state.choice === i} verdict={verdict} onClick={() => dispatch({ type: 'pick', choice: i })}>{option}</Choice>)}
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
              <Button kind="quiet" onClick={() => dispatch({ type: 'hint' })}>{TEXT.dontKnow}</Button>
              <Button className="check" disabled={!canCheck(step, state)} onClick={check}>{TEXT.check}</Button>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
