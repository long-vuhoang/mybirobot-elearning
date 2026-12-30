/** Hộp hỏi ý kiến: lời mời có hình, rồi từng câu một, tất cả trong một hộp giữa màn hình. Luật ở docs/16.
 *  Hình chỉ có ở lời mời, không có cạnh câu hỏi, để không làm lệch câu trả lời. Không chọn sẵn, không thưởng, và lúc nào cũng từ chối được. */
import { isPrivate, OTHER_PRIVATE, POLL_LIMITS } from 'contracts/poll';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Button, Choice, Icon, StepDots } from 'ui';
import { tapSound } from '../celebrate/index.ts';
import { TEXT } from './text.ts';
import './ask.css';

export interface AskQuestion { id: string; ask: string; options: string[]; /** Chọn được nhiều đáp án. */ many?: boolean; /** Có ô "Khác..." để tự viết. */ other?: boolean }
/** picks là vị trí đáp án đã chọn. other là chữ ở ô "Khác...", null khi không chọn ô đó. */
export interface AskAnswer { picks: number[]; other: string | null }
const NOTHING: AskAnswer = { picks: [], other: null };
/** Để kịp thấy mình vừa chọn gì. */
const SHOW_PICK_MS = 220;

export interface AskBoxProps { picture: string | null; title: string; intro: ReactNode; questions: readonly AskQuestion[]; sound: boolean; kid: boolean; onSend(answers: AskAnswer[]): void; /** Lần đăng nhập sau hỏi lại. */ onLater(): void; /** Không bao giờ hỏi lại phiếu này. */ onNever(): void }

export function AskBox({ picture, title, intro, questions, sound, kid, onSend, onLater, onNever }: AskBoxProps) {
  const T = TEXT.survey, box = useRef<HTMLDialogElement>(null), heading = useRef<HTMLHeadingElement>(null), /** -1 là lời mời. */ [at, setAt] = useState(-1), [answers, setAnswers] = useState<Record<string, AskAnswer>>({}), [busy, setBusy] = useState(false);
  useEffect(() => { box.current?.showModal(); }, []);
  // Sang câu khác thì máy đọc màn hình đọc câu đó, và phím Tab đi tiếp từ đây.
  useEffect(() => { if (at >= 0) heading.current?.focus(); }, [at]);

  const question = questions[at], now = (question && answers[question.id]) ?? NOTHING, last = at === questions.length - 1;
  const goOn = (all: Record<string, AskAnswer>): void => { if (last) onSend(questions.map(({ id }) => all[id] ?? NOTHING)); else setAt(at + 1); };
  const change = (answer: AskAnswer, advance = false): void => {
    if (busy || !question) return;
    const all = { ...answers, [question.id]: answer };
    setAnswers(all);
    if (sound) tapSound();
    if (!advance) return;
    setBusy(true);
    setTimeout(() => { setBusy(false); goOn(all); }, SHOW_PICK_MS);
  };
  const secret = now.other !== null && isPrivate(now.other), ready = !secret && (now.other === null ? now.picks.length > 0 : !!now.other.trim()), toggle = (option: number): number[] => (now.picks.includes(option) ? now.picks.filter((one) => one !== option) : [...now.picks, option].sort((a, b) => a - b));
  return (
    // Bấm Esc là Để sau.
    <dialog ref={box} className="ask" data-kid={kid || undefined} aria-labelledby="ask-title" onCancel={(event) => { event.preventDefault(); onLater(); }}>
      {!question ? (
        <>
          {picture && <img src={picture} alt="" />}
          <h2 id="ask-title">{title}</h2>
          {intro}
          <div className="ask-row"><Button autoFocus onClick={() => setAt(0)}>{T.start}</Button><Button kind="quiet" onClick={onLater}>{T.later}</Button></div>
          <button type="button" className="ask-link" onClick={onNever}>{T.never}</button>
        </>
      ) : (
        <>
          <div className="ask-top"><StepDots label={T.step(at + 1, questions.length)} count={questions.length} index={at} done={false} /><button type="button" className="ask-link" onClick={onNever}>{T.skip}</button></div>
          <h2 id="ask-title" ref={heading} tabIndex={-1}>{question.ask}</h2>
          {question.many && <p className="muted">{T.many}</p>}
          <div className="ask-options" role="group" aria-labelledby="ask-title">
            {question.options.map((label, option) => (question.many
              ? <Choice key={label} className="ask-many" picked={now.picks.includes(option)} verdict={null} onClick={() => change({ ...now, picks: toggle(option) })}><i>{now.picks.includes(option) && <Icon name="check" size={16} />}</i>{label}</Choice>
              : <Choice key={label} picked={now.picks.includes(option)} verdict={null} onClick={() => change({ picks: [option], other: null }, true)}>{label}</Choice>))}
            {question.other && <Choice className={question.many ? 'ask-many' : ''} picked={now.other !== null} verdict={null} onClick={() => change(question.many ? { ...now, other: now.other === null ? '' : null } : { picks: [], other: now.other ?? '' })}>{question.many && <i>{now.other !== null && <Icon name="check" size={16} />}</i>}{T.other}</Choice>}
            {now.other !== null && <label className="ask-other"><span className="sr-only">{T.otherLabel}</span><input value={now.other} maxLength={POLL_LIMITS.other} aria-invalid={secret || undefined} autoComplete="off" onChange={(event) => setAnswers({ ...answers, [question.id]: { ...now, other: event.target.value } })} /><span className={secret ? 'form-error' : 'muted'} role={secret ? 'alert' : undefined}>{secret ? OTHER_PRIVATE : T.otherNote}</span></label>}
          </div>
          <div className="ask-row">
            {at > 0 && <Button kind="quiet" onClick={() => { if (!busy) setAt(at - 1); }}>{T.back}</Button>}
            {(question.many || now.other !== null) && <Button disabled={!ready} onClick={() => { if (!busy) goOn(answers); }}>{last ? T.send : T.next}</Button>}
          </div>
        </>
      )}
    </dialog>
  );
}
