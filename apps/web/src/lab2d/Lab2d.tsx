import type { Lab2dLesson } from 'contracts';
import { type ReactNode, useCallback, useState } from 'react';
import { Button } from 'ui';
import type { Voice } from '../lang/index.ts';
import { Curve } from './Curve.tsx';
import { type LabResult, remarkOn, resultOf } from './remark.ts';
import { type Lab2dPayload, startPayload } from './reward.ts';
import { RewardPanel } from './RewardPanel.tsx';
import { Stage } from './Stage.tsx';
import { Stars } from './Stars.tsx';
import { grade } from './stars.ts';
import { TEXT } from './text.ts';
import type { Outcome } from './training.ts';
import { Trials } from './Trials.tsx';
import { useTraining } from './useTraining.ts';
import './lab2d.css';

/** Lần thử được phát lại: lần thứ ba. */
const REPLAYED = 2;

export interface Lab2dProps {
  lesson: Lab2dLesson;
  kid: boolean;
  voice: Voice;
  /** Phần thưởng đang làm dở, lấy từ lần trước. */
  draft: unknown;
  exit: ReactNode;
  tools: ReactNode;
  submission: 'ready' | 'sending' | 'failed';
  onDraft(payload: Lab2dPayload): void;
  onTrained(stars: number): void;
  onSubmit(payload: Lab2dPayload, result: LabResult): void;
}

export function Lab2d({ lesson, kid, voice, draft, exit, tools, submission, onDraft, onTrained, onSubmit }: Lab2dProps) {
  const { mode, seeds } = lesson, [payload, setPayload] = useState(() => startPayload(lesson, draft));
  const [training, train] = useTraining(seeds, useCallback((outcome: Outcome) => onTrained(grade(lesson, outcome).stars), [lesson, onTrained]));
  const { status } = training, done = status === 'done' ? training : null, progress = status === 'busy' || status === 'done' ? training.progress : null;
  // Đổi phần thưởng rồi thì sao cũ không còn là của phần thưởng đang thấy, nên không cho nộp nữa.
  const changed = (status === 'done' || status === 'failed') && JSON.stringify(training.payload) !== JSON.stringify(payload);
  const graded = done && !changed ? grade(lesson, done.outcome) : null, problem = status === 'failed' && !changed ? training.problem : null;
  const [title, text] = status === 'busy' ? TEXT.remark.busy() : problem ? TEXT.remark.failed(problem) : graded && done ? remarkOn(lesson, done.outcome, graded, kid, voice) : changed ? TEXT.remark.changed(kid) : TEXT.remark.start(kid, voice);
  const edit = (next: Lab2dPayload): void => { setPayload(next); onDraft(next); };

  return (
    <div className="lab" data-kid={kid || undefined} data-mode={mode}>
      <header className="lab-top">{exit}<h1>{lesson.title}</h1>{tools}</header>
      <main className="lab-body">
        <section className="lab-frame lab-stage" aria-label={TEXT.stage}>
          <div className="lab-inner scalable">
            <h2>{lesson.task}</h2>
            <Stage angle={progress?.angle ?? Math.PI} replay={done?.outcome.trials[REPLAYED]?.path ?? null} />
            <Trials trials={done?.outcome.trials ?? null} torque={done && !kid ? done.outcome.results[0]!.meanTorque : null} />
          </div>
        </section>
        <section className="lab-frame lab-panel" aria-label={TEXT.panel}>
          <div className="lab-inner scalable">
            <h2>{TEXT.panelTitle[mode as keyof typeof TEXT.panelTitle]}</h2>
            <RewardPanel payload={payload} onChange={edit} />
            <Button disabled={status === 'busy'} onClick={() => train(payload)}>{status === 'busy' ? TEXT.training : done ? TEXT.trainAgain : TEXT.train[mode as keyof typeof TEXT.train]}</Button>
            {!kid && <Curve curves={progress?.curves ?? seeds.map(() => [])} episodes={progress?.episodes ?? 0} />}
          </div>
        </section>
      </main>
      <footer className="lab-foot scalable" aria-live="polite" data-tone={graded ? (graded.stars ? 'ok' : 'retry') : problem ? 'retry' : undefined}>
        <Stars earned={graded?.stars ?? 0} size={34} />
        <div className="lab-remark"><strong>{title}</strong><p>{submission === 'failed' && graded ? TEXT.submitFailed : text}</p></div>
        {graded && graded.stars > 0 && <Button disabled={submission === 'sending'} onClick={() => onSubmit(payload, resultOf(graded, kid))}>{submission === 'sending' ? TEXT.submitting : TEXT.submit}</Button>}
      </footer>
    </div>
  );
}
