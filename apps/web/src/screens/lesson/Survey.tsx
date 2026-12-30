/** Phiếu ý kiến cuối chương, luật ở docs/16. Hiện sau màn điểm chương, hoặc mở từ thẻ mời ở Trang chủ. Không thưởng gì và không chọn sẵn gì, để em trả lời thật. */
import type { Level, Opinion } from 'contracts';
import { useEffect, useRef, useState } from 'react';
import { Button, Choice, StepDots } from 'ui';
import { Redirect, useLocation } from 'wouter';
import { useHistoryState } from 'wouter/use-browser-location';
import { tapSound } from '../../celebrate/index.ts';
import { findLesson, sendOpinion, useCourse, useMe, useVoice } from '../../data/index.ts';
import { leaveTo, LoadFailed } from '../../shell/index.ts';
import { TEXT } from './text.ts';
import './result.css';
import './survey.css';

/** back: mở từ màn nào thì xong về màn đó. Không có thì về Lộ trình, mang theo bài vừa xong để sao rơi như thường. */
export interface SurveyState { finished?: string; first?: boolean; back?: '/' }
const ASKS = ['fit', 'liking', 'more', 'helps'] as const;
/** Để em kịp thấy mình vừa chọn gì. */
const SHOW_PICK_MS = 220;

export function Survey({ id, level }: { id: string; level: Level }) {
  const { data, failed, retry } = useCourse(level), [, navigate] = useLocation(), state = useHistoryState() as SurveyState | null, voice = useVoice(), sound = useMe().data?.settings.sound !== 'off';
  /** -1 là màn mở đầu. */
  const [at, setAt] = useState(-1), [picks, setPicks] = useState<Partial<Opinion>>({}), [busy, setBusy] = useState(false), [left, setLeft] = useState(false), heading = useRef<HTMLHeadingElement>(null);
  // Sang câu khác thì máy đọc màn hình đọc câu đó, và phím Tab đi tiếp từ đây.
  useEffect(() => { if (at >= 0) heading.current?.focus(); }, [at]);
  if (left) return null;
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  const chapter = findLesson(data.course, id)?.chapter, kid = level === 'lop5', T = TEXT.survey;
  // Mở thẳng địa chỉ này mà không có gì để hỏi: lớp chưa mở phiếu, hoặc đã trả lời rồi.
  if (!chapter || data.progress.survey !== chapter.id) return <Redirect to={state?.back ?? '/lo-trinh'} replace />;

  const send = (opinion: Opinion | null): void => {
    setLeft(true);
    sendOpinion(chapter.id, opinion);
    if (state?.back) leaveTo(navigate, state.back); else leaveTo(navigate, '/lo-trinh', { finished: state?.finished, first: !!state?.first });
  };
  const key = ASKS[at];
  if (!key) return (
    <div className="result survey" data-kid={kid || undefined}>
      <main className="result-frame">
        <div className="result-body scalable">
          <h1>{T.title(voice)}</h1>
          <ul className="survey-facts">{T.facts.map((fact, i) => <li key={i}><Sign path={SIGNS[i]!} /><span>{fact(voice)}</span></li>)}</ul>
        </div>
        <div className="result-actions scalable"><Button kind="quiet" onClick={() => send(null)}>{T.skip}</Button><Button onClick={() => setAt(0)}>{T.start}</Button></div>
      </main>
    </div>
  );
  const { ask, options } = T.asks[key];
  const pick = (option: string): void => {
    if (busy) return;
    const next = { ...picks, [key]: option };
    setPicks(next);
    setBusy(true);
    if (sound) tapSound();
    setTimeout(() => { setBusy(false); if (at < ASKS.length - 1) setAt(at + 1); else send(next as Opinion); }, SHOW_PICK_MS);
  };
  return (
    <div className="result survey" data-kid={kid || undefined}>
      <main className="result-frame">
        <div className="survey-top"><StepDots label={T.step(at + 1, ASKS.length)} count={ASKS.length} index={at} done={false} /><Button kind="quiet" onClick={() => send(null)}>{T.skip}</Button></div>
        <div className="result-body scalable">
          <h1 ref={heading} tabIndex={-1}>{ask(voice)}</h1>
          <div className="survey-options" role="group" aria-label={ask(voice)}>
            {Object.entries(options).map(([option, label]) => <Choice key={option} picked={picks[key] === option} verdict={null} onClick={() => pick(option)}>{typeof label === 'function' ? label(voice) : label}</Choice>)}
          </div>
        </div>
        <div className="result-actions scalable"><button type="button" className="survey-back" onClick={() => { if (!busy) setAt(at - 1); }}>{T.back}</button></div>
      </main>
    </div>
  );
}

/** Bình thí nghiệm, mắt bị che, dấu cấm: đúng thứ tự ba dòng mở đầu. */
const SIGNS = [
  'M9 3h6M10 3v6l-6 11h16L14 9V3M7 15h10',
  'M4 4l16 16M10 5.2A11 11 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3.3 4M6.5 6.8A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 4.500-1.100M9.900 9.900a3 3 0 0 0 4.200 4.200',
  'M5 5l14 14M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
];
const Sign = ({ path }: { path: string }) => <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;
