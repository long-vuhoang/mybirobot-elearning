/** Mở và tắt phiếu ý kiến của một lớp. Mở thì phải xác nhận có thầy cô ở đó và đã báo phụ huynh, theo docs/16. */
import type { SchoolClass } from 'contracts';
import { useState } from 'react';
import { Button } from 'ui';
import { useSwitchSurvey } from '../../data/index.ts';
import { TEXT } from './text.ts';

export function SurveyBox({ room: { id, name, surveyOpen } }: { room: SchoolClass }) {
  const [asking, setAsking] = useState(false), [supervised, setSupervised] = useState(false), [parentsTold, setParentsTold] = useState(false), flip = useSwitchSurvey(), T = TEXT.survey;
  const close = (): void => { flip.reset(); setAsking(false); setSupervised(false); setParentsTold(false); }, problem = flip.isError && <p className="form-error" role="alert">{flip.error.message}</p>;
  if (surveyOpen || !asking) return (
    <section className="ad-act" aria-labelledby="ad-survey">
      <div><b id="ad-survey" role="status">{surveyOpen ? T.on : T.off}</b><p className="muted small">{surveyOpen ? T.onNote : T.offNote}</p>{problem}</div>
      {surveyOpen ? <Button kind="quiet" disabled={flip.isPending} onClick={() => flip.mutate({ classId: id, change: { open: false } }, { onSuccess: close })}>{T.close}</Button> : <Button kind="quiet" onClick={() => setAsking(true)}>{T.open}</Button>}
    </section>
  );
  return (
    <section className="ad-box" aria-labelledby="ad-survey">
      <h2 id="ad-survey">{T.ask(name)}</h2>
      <p>{T.anonymous}</p>
      <p>{T.purpose}</p>
      <div>
        <label className="ad-agree"><input type="checkbox" checked={supervised} onChange={(event) => setSupervised(event.target.checked)} />{T.supervised}</label>
        <label className="ad-agree"><input type="checkbox" checked={parentsTold} onChange={(event) => setParentsTold(event.target.checked)} />{T.parentsTold}</label>
      </div>
      {problem}
      <div className="ad-row"><Button disabled={!supervised || !parentsTold || flip.isPending} onClick={() => flip.mutate({ classId: id, change: { open: true, supervised: true, parentsTold: true } }, { onSuccess: close })}>{T.yes}</Button><Button kind="quiet" disabled={flip.isPending} onClick={close}>{TEXT.never}</Button></div>
    </section>
  );
}
