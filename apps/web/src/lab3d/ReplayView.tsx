/** Khung 3D xem lại một lần chạy đã ghi. Bấm ô khác hoặc bấm Xem lại thì phát từ đầu. */
import type { RobotKind, Shape } from 'mybirobot-sdk';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from 'ui';
import { pictureUrl } from '../pictures/index.ts';
import type { Theme } from './palette.ts';
import { framesFrom, shapesFrom } from './replay.ts';
import { Scene3d } from './scene3d.ts';
import { TEXT } from './text.ts';
import { ViewTools } from './ViewTools.tsx';

const prefersLessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface ReplayViewProps {
  policyId: string; robot: RobotKind; hz: number;
  /** null: ô này không có bản phát lại. */
  file: string | null;
  /** Số lần đã bấm Xem lại. Đổi là phát lại từ đầu. */
  round: number;
  /** Bảng đã hiện trọn và máy đã rảnh. */
  start: boolean;
  theme: Theme;
  loadShapes(policyId: string): Promise<unknown>;
  loadReplay(policyId: string, file: string): Promise<ArrayBuffer>;
}
export function ReplayView({ policyId, robot, hz, file, round, start, theme, loadShapes, loadReplay }: ReplayViewProps) {
  const holder = useRef<HTMLDivElement>(null), cube = useRef<HTMLButtonElement>(null), clock = useRef<HTMLSpanElement>(null);
  const [view, setView] = useState<Scene3d | null>(null), [body, setBody] = useState<{ policyId: string; shapes: Shape[] } | null>(null), [trouble, setTrouble] = useState<'noWebgl' | 'failed' | null>(null), [tries, setTries] = useState(0);
  const shapes = body?.policyId === policyId ? body.shapes : null;

  // Layout effect, cùng lý do với Lab3d: dọn muộn hơn thì khung vẽ đã rời khỏi trang.
  useLayoutEffect(() => {
    if (!start) return;
    let made: Scene3d;
    try { made = new Scene3d(holder.current!, cube.current!); } catch { setTrouble('noWebgl'); return; }
    setView(made);
    return () => { setView(null); made.dispose(); };
  }, [start]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tries đổi là tải lại
  useEffect(() => {
    if (!view) return;
    let left = false;
    loadShapes(policyId).then((stored) => { if (!left) setBody({ policyId, shapes: shapesFrom(stored) }); }).catch(() => { if (!left) setTrouble('failed'); });
    return () => { left = true; };
  }, [view, policyId, loadShapes, tries]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: round đổi là phát lại, tries đổi là tải lại
  useEffect(() => {
    if (!view || !shapes || file === null) return;
    let left = false, timer: ReturnType<typeof setInterval> | undefined;
    loadReplay(policyId, file).then((data) => {
      if (left) return;
      const frames = framesFrom(data, shapes.length, hz), push = (i: number): void => { view.push(frames[i]!); if (clock.current) clock.current.textContent = TEXT.seconds(frames[i]!.time); };
      view.show({ robot }, shapes);
      // Bớt chuyển động thì hiện ngay lúc cuối, vẫn đủ vết đi. Muốn xem thì bấm Xem lại.
      if (round === 0 && prefersLessMotion()) { frames.forEach((_, i) => { push(i); }); return; }
      let at = 0;
      push(0);
      timer = setInterval(() => { if (++at < frames.length) push(at); else clearInterval(timer); }, 1000 / hz);
    }).catch(() => { if (!left) setTrouble('failed'); });
    return () => { left = true; clearInterval(timer); };
  }, [view, shapes, policyId, robot, file, hz, round, loadReplay, tries]);

  const retry = (): void => { setTrouble(null); setTries(tries + 1); };
  return (
    <>
      <div ref={holder} className="bot-canvas" role="img" aria-label={TEXT.verify.stage} hidden={trouble === 'noWebgl'} />
      {(trouble || !shapes) && (
        <div className="bot-cover">
          <img src={pictureUrl(`${robot}-${theme}`)} alt="" />
          {trouble === 'failed' ? <><p role="alert">{TEXT.verify.loadFailed}</p><Button kind="quiet" onClick={retry}>{TEXT.tryAgain}</Button></> : <p role="status">{trouble === 'noWebgl' ? TEXT.verify.noWebgl : TEXT.verify.loading}</p>}
        </div>
      )}
      <ViewTools cube={cube} scene={() => view} hidden={!!trouble || !shapes} />
      <p className="bot-clock"><span ref={clock} /></p>
    </>
  );
}
