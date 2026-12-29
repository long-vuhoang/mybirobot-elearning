import type { Lab2dLesson } from 'contracts';
import { grade, type Lab2dPayload, type Outcome, type Play } from 'grading/lab2d';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'ui';
import { showResult } from '../celebrate/index.ts';
import type { Voice } from '../lang/index.ts';
import { Curve, LossCurve } from './Curve.tsx';
import { Knobs } from './Knobs.tsx';
import { startPayload } from './draft.ts';
import { type LabResult, remarkOn, resultOf } from './remark.ts';
import { RewardPanel } from './RewardPanel.tsx';
import { Stage } from './Stage.tsx';
import { Stars } from './Stars.tsx';
import { TEXT } from './text.ts';
import { Trials } from './Trials.tsx';
import { type Progress, useTraining } from './useTraining.ts';
import './lab2d.css';

/** Lần thử được phát lại: lần thứ ba. */
const REPLAYED = 2;

/** Số ván đã tập khi mạng chơi lần đang phát. */
const playedGames = ({ curves, play }: Progress): number => curves[0]!.find((round) => round.play === play)?.games ?? 0;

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
  const { env, mode, seeds } = lesson, [payload, setPayload] = useState(() => startPayload(lesson, draft));
  const { training, train, stop } = useTraining(env, seeds, useCallback((outcome: Outcome) => onTrained(grade(lesson, outcome).stars), [lesson, onTrained]));
  const foot = useRef<HTMLElement>(null);
  const { status } = training, busy = status === 'busy', done = status === 'done' ? training : null, progress = busy || done ? (training as { progress: Progress }).progress : null, first = done?.outcome[0] ?? null;
  const network = payload.mode === 'code' ? payload.network : undefined, replayed = first?.trials[REPLAYED];
  // Đổi phần thưởng hoặc mạng rồi thì sao cũ không còn là của phần thưởng đang thấy, nên không cho nộp nữa.
  const changed = (status === 'done' || status === 'failed') && JSON.stringify(training.payload) !== JSON.stringify(payload), rewardSame = changed && JSON.stringify({ ...training.payload, network }) === JSON.stringify({ ...payload, network });
  const graded = done && !changed ? grade(lesson, done.outcome) : null, problem = status === 'failed' && !changed ? training.problem : null;
  // Đạt, chưa đạt hay hỏng giữa chừng thì lời nhận xét cũng nằm ở dải đáy.
  useEffect(() => { if (training.status === 'done' || training.status === 'failed') showResult(foot.current); }, [training]);
  const [title, text] = busy ? TEXT.remark.busy(env === 'cartpole') : problem ? TEXT.remark.failed(problem) : graded && first ? remarkOn(lesson, first, graded, kid, voice) : changed ? TEXT.remark.changed(kid, rewardSame ? 'network' : 'reward') : TEXT.remark.start(kid, voice);
  const curves = progress?.curves ?? seeds.map(() => []);
  const replay = useMemo((): Play | null => (replayed ? (Array.isArray(replayed) ? { env: 'cartpole', path: replayed } : { env: 'pendulum', path: replayed.path }) : progress?.play ?? null), [replayed, progress?.play]);
  const edit = (next: Lab2dPayload): void => { setPayload(next); onDraft(next); };

  return (
    <div className="lab" data-kid={kid || undefined} data-mode={mode} data-knobs={network && true}>
      <header className="lab-top">{exit}<h1>{lesson.title}</h1>{tools}</header>
      <main className="lab-body">
        <section className="lab-frame lab-stage" aria-label={TEXT.stage[env]}>
          <div className="lab-inner scalable">
            <h2>{lesson.task}</h2>
            <Stage env={env} play={replay} preview={busy} caption={busy && progress?.play ? TEXT.playing(playedGames(progress)) : null} />
            <Trials env={env} result={first} torque={!kid} />
          </div>
        </section>
        <section className="lab-frame lab-panel" aria-label={TEXT.panel}>
          <div className="lab-inner scalable">
            <h2>{TEXT.panelTitle[mode as keyof typeof TEXT.panelTitle]}</h2>
            <RewardPanel env={env} payload={payload} onChange={edit} />
            {network && payload.mode === 'code' && <Knobs env={env} network={network} disabled={busy} onChange={(next) => edit({ ...payload, network: next })} />}
            <div className="lab-actions">
              <Button disabled={busy} onClick={() => train(payload)}>{busy ? TEXT.training : done ? TEXT.trainAgain : TEXT.train[mode as keyof typeof TEXT.train]}</Button>
              {busy && <Button kind="quiet" onClick={stop}>{TEXT.stop}</Button>}
            </div>
            {!kid && <div className="lab-curves"><Curve env={env} curves={curves} />{network && <LossCurve curves={curves} />}</div>}
          </div>
        </section>
      </main>
      <footer ref={foot} className="lab-foot scalable" aria-live="polite" data-tone={graded ? (graded.stars ? 'ok' : 'retry') : problem ? 'retry' : undefined}>
        <Stars earned={graded?.stars ?? 0} size={34} counting />
        <div className="lab-remark"><strong>{title}</strong><p>{submission === 'failed' && graded ? TEXT.submitFailed : text}</p></div>
        {graded && graded.stars > 0 && <Button disabled={submission === 'sending'} onClick={() => onSubmit(payload, resultOf(graded, kid))}>{submission === 'sending' ? TEXT.submitting : TEXT.submit}</Button>}
      </footer>
    </div>
  );
}
