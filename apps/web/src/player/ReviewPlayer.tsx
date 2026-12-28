/** Trình phát bài ôn chương: khung của bài lý thuyết, không có gợi ý, không bỏ qua, không sửa câu đã trả lời. Đúng hay sai do máy chủ nói. */
import type { Review, ReviewAnswer } from 'contracts';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Button, FeedbackBar, StepDots, type Verdict } from 'ui';
import { answerIn, dragIn, graded, openQuestion, openReview, pickIn } from './reviewing.ts';
import { StepFrame, useTurning } from './StepFrame.tsx';
import { TEXT } from './text.ts';

/** Chưa gửi được, thường vì mất mạng. action: việc phải làm trước khi thử lại, nếu có. */
export interface Problem { title: string; text: string; action?: ReactNode }

export interface ReviewPlayerProps {
  review: Review;
  /** Số thứ tự của chương, đếm từ 1. */
  chapterNo: number;
  kid: boolean;
  exit: ReactNode;
  tools: ReactNode;
  onPick?(): void;
  onAnswer(questionId: string, answer: number): Promise<ReviewAnswer | Problem>;
  /** Vừa bấm sang câu kế tiếp. */
  onStep?(): void;
  /** Nộp cả lần ôn. Nộp được thì màn khác thay chỗ, nên chỉ trả về khi có vấn đề. */
  onFinish(): Promise<Problem | null>;
}

export function ReviewPlayer({ review, chapterNo, kid, exit, tools, onPick, onAnswer, onStep, onFinish }: ReviewPlayerProps) {
  const { questions } = review, [state, setState] = useState(() => openReview(review)), [problem, setProblem] = useState<Problem | null>(null), [sending, setSending] = useState(false);
  const turning = useTurning(state.index), action = useRef<HTMLButtonElement>(null), inFlight = useRef(false);
  const question = questions[state.index]!, { result } = state, answer = answerIn(question, state), last = state.index === questions.length - 1;
  const verdict: Verdict = result ? (result.correct ? 'ok' : 'retry') : null;
  useEffect(() => { if (result || problem) action.current?.focus({ preventScroll: true }); }, [result, problem]);

  /** Mỗi lúc chỉ gửi một việc. Hai cú bấm dồn một nhịp thì sending chưa kịp đổi. */
  const send = async (work: () => Promise<Problem | null>): Promise<void> => {
    if (inFlight.current || turning.busy()) return;
    inFlight.current = true;
    setSending(true);
    const trouble = await work();
    inFlight.current = false;
    setSending(false);
    setProblem(trouble);
  };
  const check = (given: number): Promise<void> => send(async () => {
    const reply = await onAnswer(question.id, given);
    if ('title' in reply) return reply;
    setState((now) => graded(now, question, reply));
    return null;
  });
  const next = (): void => {
    if (turning.busy()) return;
    onStep?.();
    turning.turn(() => setState(openQuestion(questions, state.index + 1)));
  };
  const finish = (): Promise<void> => send(onFinish);
  const change = (after: typeof state): void => { if (sending || turning.leaving || after === state) return; setProblem(null); setState(after); };

  return (
    <StepFrame step={question} index={state.index} note={TEXT.reviewNote(chapterNo, state.index + 1, questions.length)} choice={state.choice} value={state.value} verdict={verdict} kid={kid} turning={turning}
      exit={exit} tools={tools} dots={<StepDots label={TEXT.reviewProgress} count={questions.length} index={state.index} done={!!result} />}
      onPick={(choice) => { const after = pickIn(state, question, choice); if (after !== state && !sending && !turning.leaving) onPick?.(); change(after); }} onDrag={(value) => change(dragIn(state, question, value))}>
      {problem ? (
        <FeedbackBar tone="retry" title={problem.title} text={problem.text}>
          {problem.action}
          <Button ref={action} disabled={sending} onClick={() => void (result ? finish() : answer !== null && check(answer))}>{TEXT.retry}</Button>
        </FeedbackBar>
      ) : result ? (
        <FeedbackBar tone={result.correct ? 'ok' : 'retry'} title={result.correct ? TEXT.feedback.correct : TEXT.reviewWrong} text={result.explanation}>
          {last ? <Button ref={action} disabled={sending} onClick={() => void finish()}>{kid ? TEXT.seeResult : TEXT.seeScore}</Button> : <Button ref={action} onClick={next}>{TEXT.nextQuestion}</Button>}
        </FeedbackBar>
      ) : (
        <div className="player-actions"><Button className="check" disabled={answer === null || sending} onClick={() => { if (answer !== null) void check(answer); }}>{TEXT.check}</Button></div>
      )}
    </StepFrame>
  );
}
