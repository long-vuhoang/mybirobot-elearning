/** Màn Kiểm định policy: đọc bảng số liệu đã đo, xem lại từng lần chạy, rồi trả lời ba câu. Mỗi câu ứng với một sao. */
import type { PolicyPack, VerifyTask } from 'contracts';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Button } from 'ui';
import type { Voice } from '../lang/index.ts';
import type { Theme } from './palette.ts';
import { ReplayView, type ReplayViewProps } from './ReplayView.tsx';
import { TEXT } from './text.ts';
import { useCalmMoment } from './useCalmMoment.ts';
import { type Answers, heatOf, LAST_STEP, levelText, readAnswers, type Report, type VerifyPayload } from './verifying.ts';
import './lab3d.css';
import './verify.css';

/** Bằng giới hạn của máy chủ, ở apps/api/src/learning.ts. */
const MAX_NOTE = 2000;
const NEVER = 'khong-nga';

export interface VerifyProps extends Pick<ReplayViewProps, 'loadShapes' | 'loadReplay'> {
  lesson: VerifyTask;
  /** Mọi gói policy. Có từ hai gói thì cho chọn gói để xem, còn câu hỏi luôn là về gói của bài. */
  packs: PolicyPack[];
  shown: PolicyPack;
  /** Số liệu của gói đang xem, undefined khi đang tải. */
  report: Report | undefined;
  /** Số liệu của gói trong bài. */
  asked: Report;
  onShow(policyId: string): void;
  /** Màn tải lúc vào bài đã đi hẳn. */
  opened: boolean;
  theme: Theme;
  voice: Voice;
  /** Câu trả lời đang làm dở, lấy từ lần trước. */
  draft: unknown;
  exit: ReactNode;
  tools: ReactNode;
  submission: 'ready' | 'sending' | 'failed';
  onDraft(answers: Answers): void;
  onSubmit(payload: VerifyPayload): void;
}

export function Verify({ lesson, packs, shown, report, asked, onShow, opened, theme, voice, draft, exit, tools, submission, onDraft, onSubmit, loadShapes, loadReplay }: VerifyProps) {
  const [answers, setAnswers] = useState(() => readAnswers(draft, lesson, asked)), { step, weakest, thresholds, note } = answers;
  // Mở màn thì chọn ô đầu tiên, không chọn sẵn ô nào làm lộ điểm yếu.
  const [picked, setPicked] = useState({ policyId: shown.id, axis: 0, cell: 0, round: 0 }), at = picked.policyId === shown.id ? picked : { axis: 0, cell: 0, round: 0 };
  const start = useCalmMoment(opened), question = useRef<HTMLElement>(null), seen = useRef(step), noteId = useId();
  const ours = shown.id === lesson.policyId, axis = report?.axes[at.axis], cell = axis?.cells[at.cell], say = TEXT.verify;
  const change = (part: Partial<Answers>): void => { const next = { ...answers, ...part }; setAnswers(next); onDraft(next); };
  // Học bằng bàn phím và máy đọc màn hình: sang câu khác thì về đầu câu đó.
  useEffect(() => { if (seen.current !== step) { seen.current = step; question.current?.focus({ preventScroll: true }); } }, [step]);
  const submit = (): void => { if (weakest !== null) onSubmit({ kind: 'verify', weakest, thresholds, note }); };
  const back = <Button kind="quiet" onClick={() => change({ step: step - 1 })}>{say.back}</Button>;
  const seconds = report?.seconds ?? null;

  return (
    <div className="bot" data-mode="verify">
      <header className="bot-top">{exit}<h1>{lesson.title}</h1>{tools}</header>
      <main className="bot-body">
        <section className="bot-frame bot-editor verify-table scalable" aria-label={say.table}>
          {packs.length > 1 && <label className="verify-pack">{say.pack}<select aria-label={say.pack} value={shown.id} onChange={(event) => onShow(event.target.value)}>{packs.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}</select></label>}
          <div className="verify-task"><h2>{lesson.task}</h2>{report && <p className="muted">{say.howTo(report.seeds, seconds)}</p>}</div>
          {report?.axes.map((row, i) => (
            <div key={row.fault} className="verify-row" role="group" aria-label={row.label}>
              <div className="verify-head"><strong>{row.label}</strong>
                {ours && step > 1 && <label>{say.fallsFrom}
                  <select aria-label={say.fallsFromOf(row.label)} disabled={step !== 2} data-set={Object.hasOwn(thresholds, row.fault) || undefined} value={!Object.hasOwn(thresholds, row.fault) ? '' : thresholds[row.fault] ?? NEVER}
                    onChange={({ target: { value } }) => { const { [row.fault]: _, ...rest } = thresholds; change({ thresholds: value === '' ? rest : { ...rest, [row.fault]: value === NEVER ? null : Number(value) } }); }}>
                    <option value="">{say.choose}</option>
                    {row.cells.map(({ level }) => <option key={level} value={level}>{levelText(row, level)}</option>)}
                    <option value={NEVER}>{say.never}</option>
                  </select></label>}
              </div>
              <div className="verify-cells" style={{ gridTemplateColumns: `repeat(${row.cells.length}, minmax(0, 1fr))` }}>{row.cells.map(({ level, survived }, j) => (
                <button key={level} type="button" data-heat={heatOf(survived, report.seeds)} aria-pressed={at.axis === i && at.cell === j} aria-label={say.cell(row.label, levelText(row, level), survived, report.seeds)}
                  onClick={() => setPicked({ policyId: shown.id, axis: i, cell: j, round: at.axis === i && at.cell === j ? at.round + 1 : 0 })}><strong>{survived}</strong><span>{levelText(row, level)}</span></button>
              ))}</div>
            </div>
          ))}
          <p className="muted verify-source">{say.source(shown.title)}</p>
        </section>
        <section className="bot-frame bot-stage" aria-label={say.replays}>
          <div className="bot-view">
            {report && <ReplayView policyId={shown.id} robot={shown.robot} hz={report.replayHz} file={cell?.replay?.file ?? null} round={at.round} start={start} theme={theme} loadShapes={loadShapes} loadReplay={loadReplay} />}
            {axis && cell && <div className="verify-caption" role="status"><strong>{say.showing(axis.label, levelText(axis, cell.level))}</strong><p data-fell={cell.replay?.fellAt != null || undefined}>{!cell.replay ? say.noReplay : cell.replay.fellAt === null ? say.stayedUp(seconds) : say.fellAt(cell.replay.fellAt)}</p></div>}
            <div className="bot-controls"><Button disabled={!cell?.replay} onClick={() => setPicked({ policyId: shown.id, axis: at.axis, cell: at.cell, round: at.round + 1 })}>{say.again}</Button></div>
          </div>
        </section>
      </main>
      <footer className="bot-foot verify-foot scalable">
        {!ours ? <>
          <div className="bot-remark"><strong>{say.otherPack(shown.title)}</strong><p>{say.otherPackNote}</p></div><Button onClick={() => onShow(lesson.policyId)}>{say.backToPack}</Button>
        </> : <>
          <div className="bot-remark"><p className="verify-no">{say.no[step - 1]}</p><strong ref={question} id={noteId} tabIndex={-1}>{step === 1 ? lesson.weakest.question : step === 2 ? say.askThresholds : say.askNote(voice)}</strong>
            {submission === 'failed' && step === LAST_STEP ? <p role="alert">{TEXT.submitFailed}</p> : <p>{[say.weakestNote, say.thresholdsNote, say.noteNote][step - 1]}</p>}</div>
          {step === 1 && <><div className="verify-options" role="group" aria-labelledby={noteId}>{lesson.weakest.options.map((option, i) => <button key={option} type="button" aria-pressed={weakest === i} onClick={() => change({ weakest: i })}>{option}</button>)}</div>
            <Button disabled={weakest === null} onClick={() => change({ step: 2 })}>{say.next}</Button></>}
          {step === 2 && <>{back}<Button onClick={() => change({ step: LAST_STEP })}>{say.next}</Button></>}
          {step === LAST_STEP && <><textarea rows={3} maxLength={MAX_NOTE} aria-labelledby={noteId} placeholder={say.notePlaceholder} value={note} onChange={(event) => change({ note: event.target.value })} />
            <div className="verify-actions">{back}<Button disabled={submission === 'sending'} onClick={submit}>{submission === 'sending' ? TEXT.submitting : TEXT.submit}</Button></div></>}
        </>}
      </footer>
    </div>
  );
}
