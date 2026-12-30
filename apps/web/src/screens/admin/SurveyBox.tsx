/** Mở và tắt phiếu ý kiến cuối chương của một lớp. */
import type { SchoolClass } from 'contracts';
import { useState } from 'react';
import { Button } from 'ui';
import { useSwitchSurvey } from '../../data/index.ts';
import { Confirm, OPENED, SHUT } from './Confirm.tsx';
import { TEXT } from './text.ts';

export function SurveyBox({ room: { id, name, surveyOpen } }: { room: SchoolClass }) {
  const [asking, setAsking] = useState(false), flip = useSwitchSurvey(), T = TEXT.survey, problem = flip.isError ? flip.error.message : null;
  const close = (): void => { flip.reset(); setAsking(false); };
  if (!surveyOpen && asking) return <Confirm title={T.ask(name)} problem={problem} busy={flip.isPending} onYes={() => flip.mutate({ classId: id, change: OPENED }, { onSuccess: close })} onNo={close} />;
  return (
    <section className="ad-act" aria-labelledby="ad-survey">
      <div><b id="ad-survey" role="status">{surveyOpen ? T.on : T.off}</b><p className="muted small">{surveyOpen ? T.onNote : T.offNote}</p>{problem && <p className="form-error" role="alert">{problem}</p>}</div>
      {surveyOpen ? <Button kind="quiet" disabled={flip.isPending} onClick={() => flip.mutate({ classId: id, change: SHUT }, { onSuccess: close })}>{T.close}</Button> : <Button kind="quiet" onClick={() => setAsking(true)}>{T.open}</Button>}
    </section>
  );
}
