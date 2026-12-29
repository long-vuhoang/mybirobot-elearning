import type { Lab3dLesson, SubmissionPayload } from 'contracts';
import type { Graded } from 'grading/lab3d';
import { LESSONS } from 'lessons';
import type { PoseFrame } from 'mybirobot-sdk';
import { lazy, type ReactNode, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'ui';
import { showResult } from '../celebrate/index.ts';
import { pictureUrl } from '../pictures/index.ts';
import type { BlockProgram } from './BlockEditor.tsx';
import { Fold } from './Fold.tsx';
import { FaultPanel } from './FaultPanel.tsx';
import { type FaultValues, sceneWithFaults } from './faults.ts';
import type { Theme } from './palette.ts';
import { type LabResult, type Remark, remarkOn, remarkOnFaults, resultOf } from './remark.ts';
import { Scene3d } from './scene3d.ts';
import { TEXT } from './text.ts';
import { useCalmMoment } from './useCalmMoment.ts';
import { type Play, type Screen, useRobot } from './useRobot.ts';
import { VelocityChart } from './VelocityChart.tsx';
import { ViewTools } from './ViewTools.tsx';
import './lab3d.css';

const CodeEditor = lazy(() => import('./CodeEditor.tsx')), BlockEditor = lazy(() => import('./BlockEditor.tsx'));
const SPEEDS = [1, 2, 4], NO_BLOCKS: string[] = [];

export type Lab3dPayload = Extract<SubmissionPayload, { kind: 'lab3d' }>;
export interface Lab3dProps {
  lesson: Lab3dLesson;
  /** Màn tải lúc vào bài đã đi hẳn, học sinh thấy trọn đề bài. */
  opened: boolean;
  kid: boolean;
  theme: Theme;
  /** Chương trình đang làm dở, lấy từ lần trước. */
  draft: unknown;
  exit: ReactNode;
  tools: ReactNode;
  /** Hàng ba sao, do màn học đưa vào để các phòng thực hành vẽ giống nhau. */
  stars(earned: number): ReactNode;
  submission: 'ready' | 'sending' | 'failed';
  /** Hiện số hình mỗi giây, chỉ ở bản duyệt, để đo trên máy thật. */
  showFps: boolean;
  onDraft(payload: Lab3dPayload): void;
  onGraded(stars: number): void;
  onSubmit(payload: Lab3dPayload, result: LabResult): void;
}

/** Bài trong SDK ứng với bài này. Cảnh, code cho sẵn và điều kiện sao 1 đọc từ đó, không chép lại. */
export const playOf = (lesson: Lab3dLesson): Play | undefined => LESSONS.find(({ id }) => id === lesson.sdkLesson)?.play;
/** Chương trình lúc mở bài. Bản nháp khác chế độ hoặc hỏng thì bỏ qua. count là số khối, null với bài viết code. */
interface Program { payload: Lab3dPayload; code: string; count: number | null }
function startProgram({ mode, starterCode = '' }: Play, draft: unknown): Program {
  const saved = draft as { mode?: unknown; code?: unknown; workspace?: unknown } | null;
  if (mode === 'blocks') return { payload: { kind: 'lab3d', mode, workspace: saved?.mode === mode ? saved.workspace : null }, code: '', count: 0 };
  const code = saved?.mode === mode && typeof saved.code === 'string' ? saved.code : starterCode;
  return { payload: { kind: 'lab3d', mode, code }, code, count: null };
}

export function Lab3d({ lesson, opened: entered, kid, theme, draft, exit, tools, stars, submission, showFps, onDraft, onGraded, onSubmit }: Lab3dProps) {
  const play = useMemo(() => playOf(lesson)!, [lesson]), { scene, checks, faultControls } = play;
  const [program, setProgram] = useState(() => startProgram(play, draft)), { payload, code, count } = program, usesBlocks = play.mode === 'blocks', [opened] = useState(payload);
  const holder = useRef<HTMLDivElement>(null), cube = useRef<HTMLButtonElement>(null), foot = useRef<HTMLElement>(null), clock = useRef<HTMLSpanElement>(null), rate = useRef<HTMLSpanElement>(null), screen = useRef<Screen | null>(null), scene3d = useRef<Scene3d | null>(null);
  // Đề bài và khung soạn chương trình phải hiện trọn đã, rồi mới dựng khung 3D và nạp robot.
  const [editorShown, setEditorShown] = useState(false), onShown = useCallback(() => setEditorShown(true), []), start = useCalmMoment(entered && editorShown);
  const [folded, setFolded] = useState(false), [noWebgl, setNoWebgl] = useState(false), [faults, setFaults] = useState<FaultValues>({});

  // Phải là layout effect: nó được dọn khi khung vẽ còn nằm trong trang.
  useLayoutEffect(() => {
    if (!start) return;
    let view: Scene3d;
    try { view = new Scene3d(holder.current!, cube.current!, showFps ? (fps) => { if (rate.current) rate.current.textContent = TEXT.fps(fps); } : undefined); } catch { setNoWebgl(true); return; }
    scene3d.current = view;
    return () => { scene3d.current = null; view.dispose(); };
  }, [start, showFps]);
  useEffect(() => {
    // Đồng hồ và robot đổi 60 lần mỗi giây nên sửa thẳng vào trang, không vẽ lại cả màn.
    screen.current = {
      show: (where, shapes) => scene3d.current?.show(where, shapes),
      push: (frame: PoseFrame) => { scene3d.current?.push(frame); if (clock.current) clock.current.textContent = TEXT.seconds(frame.time); },
      clearTrail: () => scene3d.current?.clearTrail(),
    };
  }, []);

  const { engine, work, messages, speed, setSpeed, run, reset, retry } = useRobot(lesson, play, start, screen, useCallback((graded: Graded) => onGraded(graded.stars), [onGraded]));
  const busy = work.status === 'running' || work.status === 'checking', first = work.status === 'done' || work.status === 'checking' ? work.first : null;
  // Sửa chương trình rồi thì kết quả cũ không còn là của chương trình đang thấy, nên không cho nộp nữa.
  const changed = work.status === 'done' && work.first.code !== code, done = work.status === 'done' && !changed ? work : null;
  const won = !!done && done.graded.stars > 0;
  useEffect(() => { if (won) showResult(foot.current); }, [won]);
  const say = TEXT.remark;
  const remark: Remark | { tone?: undefined; title: string; text: string } = work.status === 'running' ? { title: say.running, text: say.runningNote }
    : work.status === 'checking' ? work.done === 0 ? { title: say.checkingPlain, text: say.checkingPlainNote } : { title: say.checking, text: say.checkingNote(work.done, work.all) }
    : done ? (faultControls ? remarkOnFaults(done.graded, done.first, checks, faultControls) : remarkOn(done.graded, done.first, checks))
    : changed ? { title: say.changed, text: say.changedNote }
    : usesBlocks ? (scene.goal ? { title: say.goal(scene.goal.radius), text: say.startNoteBlocks } : { title: say.noGoalBlocks, text: say.noGoalNoteBlocks })
    : { title: scene.goal ? say.goal(scene.goal.radius) : say.noGoal, text: say.startNote };
  const edit = useCallback((next: Program) => { setProgram(next); onDraft(next.payload); }, [onDraft]);
  const editCode = useCallback((next: string) => edit({ payload: { kind: 'lab3d', mode: 'code', code: next }, code: next, count: null }), [edit]);
  const editBlocks = useCallback((next: BlockProgram) => edit({ payload: { kind: 'lab3d', mode: 'blocks', workspace: next.workspace }, code: next.code, count: next.count }), [edit]);

  return (
    <div className="bot" data-kid={kid || undefined} data-mode={play.mode}>
      <header className="bot-top">{exit}<h1>{lesson.title}</h1>{tools}</header>
      <main className="bot-body">
        <section className="bot-frame bot-editor" aria-label={TEXT.editor}>
          <h2 className="scalable">{lesson.task}</h2>
          <Suspense fallback={<p className="bot-wait muted" role="status">{usesBlocks ? TEXT.loadingBlocks : TEXT.loadingEditor}</p>}>
            {opened.mode === 'blocks' ? <BlockEditor blocks={play.blocks ?? NO_BLOCKS} object={scene.objects?.[0]?.name} start={opened.workspace} code={code} onChange={editBlocks} onShown={onShown} />
              : <CodeEditor code={code} robot={scene.robot} badLine={done?.first.report.error?.line ?? null} onChange={editCode} onShown={onShown} />}
          </Suspense>
          {messages.length > 0 && <ol className="bot-messages" aria-label={TEXT.messages}>{messages.map(({ kind, text, count }, i) => <li key={i} data-kind={kind}>{text}{count > 1 && <span>{TEXT.times(count)}</span>}</li>)}</ol>}
        </section>
        <section className="bot-frame bot-stage" aria-label={TEXT.stage}>
          <div className="bot-view" data-folded={folded || undefined}>
            <div ref={holder} className="bot-canvas" role="img" aria-label={TEXT.robotStage} hidden={noWebgl} />
            {(noWebgl || engine.status !== 'ready') && (
              <div className="bot-cover">
                {(['dark', 'light'] as const).map((name) => name === theme && <img key={name} src={pictureUrl(`${scene.robot}-${name}`)} alt="" />)}
                {engine.status === 'failed' ? <><p role="alert">{TEXT.loadFailed}</p><Button kind="quiet" onClick={retry}>{TEXT.tryAgain}</Button></>
                  : engine.status === 'ready' ? <p>{TEXT.noWebgl}</p>
                  : <><p role="status">{engine.share < 1 ? TEXT.loading(Math.round(engine.share * 100)) : TEXT.starting}</p><div className="bot-progress" aria-hidden="true"><i style={{ width: `${engine.share * 100}%` }} /></div></>}
              </div>
            )}
            <ViewTools cube={cube} scene={() => scene3d.current} hidden={noWebgl || engine.status !== 'ready'} />
            <p className="bot-clock"><span ref={rate} /><span ref={clock} /></p>
            <div className="bot-controls">
              <Button disabled={busy || engine.status !== 'ready' || !code} onClick={() => { setFolded(false); void run({ code, blocks: count, scene: faultControls ? sceneWithFaults(scene, faultControls, faults) : scene }); }}>{work.status === 'running' ? TEXT.running : work.status === 'checking' ? TEXT.checking : TEXT.run}</Button>
              <Button kind="quiet" disabled={engine.status !== 'ready'} onClick={reset}>{busy ? TEXT.stop : TEXT.reset}</Button>
              <div role="group" aria-label={TEXT.speed} className="bot-speed">{SPEEDS.map((n) => <button key={n} type="button" aria-pressed={speed === n} disabled={work.status === 'checking'} onClick={() => setSpeed(n)}>{TEXT.speedOf(n)}</button>)}</div>
            </div>
            <Fold folded={folded} onFold={setFolded} />
          </div>
          {faultControls && <FaultPanel controls={faultControls} values={faults} disabled={busy} onChange={setFaults} />}
          {!usesBlocks && <VelocityChart recording={first?.recording ?? null} showZone={work.status === 'done' && work.graded.stars === 0} />}
        </section>
      </main>
      <footer ref={foot} className="bot-foot scalable" aria-live="polite" data-tone={remark.tone}>
        {done && done.graded.stars > 0 && stars(done.graded.stars)}
        <div className="bot-remark"><strong>{remark.title}</strong><p>{submission === 'failed' && done ? TEXT.submitFailed : remark.text}</p></div>
        {done && done.graded.stars > 0 && <Button disabled={submission === 'sending'} onClick={() => onSubmit(payload, resultOf(done.graded, done.first, checks))}>{submission === 'sending' ? TEXT.submitting : TEXT.submit}</Button>}
      </footer>
    </div>
  );
}
