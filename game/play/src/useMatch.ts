/** Một ván chơi nhìn từ giao diện: nối khung 3D với Worker mô phỏng, và biết đang ở đoạn nào. */
import type { RobotLook } from 'contracts';
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { chime, countSound, gateSound, goalSound, landSound, oopsSound, popSound, tapSound } from '../../../apps/web/src/celebrate/index.ts';
import { Arena } from './arena/Arena.ts';
import type { Game } from './games.ts';
import { keep } from './records.ts';
import { type Call, GATES, isTuned, type Live, type Move, type Pace, rangeOf, type Why } from './rules/index.ts';
import type { Ask, Tell } from './umpire.ts';

export type Stage = 'loading' | 'intro' | 'count' | 'play' | 'result' | 'broken' | 'noWebgl';
export interface Outcome { value: number | null; why: Why; kept: 'first' | 'record' | 'same' | null }
const COUNT_FROM = 3, COUNT_MS = 700;
/** Để học sinh kịp thấy robot về đích hay ngã rồi mới hiện kết quả. */
const RESULT_MS = 800;

export interface MatchView {
  stage: Stage; /** Vì sao hỏng, nguyên văn. */ cause: string; count: number; tries: { value: number; fell: boolean }[]; gates: boolean[]; outcome: Outcome | null;
  /** Đang giữa một lượt nhảy hay leo, chưa chọn lượt mới được. */
  busy: boolean;
  /** Độ khó đang chọn, chỉ có nghĩa ở trò có thanh trượt. */
  setting: number;
  start(pace: Pace): void; again(): void; move(move: Move): void; tune(setting: number): void; leaveRoom(right: number, bottom: number): void;
}
/** onLive được gọi 50 lần mỗi giây, nên nơi gọi tự ghi thẳng vào trang chứ không đặt state. */
export function useMatch(game: Game, username: string, look: RobotLook, finishName: string, box: RefObject<HTMLDivElement | null>, onLive: (live: Live) => void): MatchView {
  const [stage, setStage] = useState<Stage>('loading'), [cause, setCause] = useState(''), [count, setCount] = useState(COUNT_FROM), [tries, setTries] = useState<MatchView['tries']>([]), [gates, setGates] = useState<boolean[]>([]), [outcome, setOutcome] = useState<Outcome | null>(null), [busy, setBusy] = useState(false), [setting, setSetting] = useState<number>(isTuned(game.id) ? rangeOf(game.id).first : 0), [robotHere, setRobotHere] = useState(false), [simReady, setSimReady] = useState(false);
  const arena = useRef<Arena | null>(null), worker = useRef<Worker | null>(null), latest = useRef({ onLive, call: (_: Call): void => undefined }), best = useRef(0), /** Lượt vừa rồi hỏng và đã kêu rồi, hết ván khỏi kêu lần nữa. */ fell = useRef(false), /** Qua mấy cổng liền. */ inRow = useRef(0), later = useRef<ReturnType<typeof setTimeout>>(undefined);
  const broke = useCallback((error: unknown): void => { setCause((first) => first || String(error)); setStage('broken'); }, []);
  const ask = useCallback((one: Ask): void => worker.current?.postMessage(one), []);

  latest.current = {
    onLive,
    call: (call) => {
      if (call.call === 'try') { setTries((all) => [...all, { value: call.value, fell: call.fell }]); setBusy(false); best.current = Math.max(best.current, call.value); arena.current?.mark(best.current); fell.current = !call.value; if (fell.current) oopsSound(); else tapSound(); }
      if (call.call === 'land') landSound();
      if (call.call === 'gate') { setGates((all) => [...all, call.hit]); arena.current?.gate(call.nth, call.hit); if (call.hit) gateSound(inRow.current++); else { inRow.current = 0; popSound(); } }
      if (call.call === 'done') { const { value, why } = call, kept = value === null ? null : keep(username, game, value); later.current = setTimeout(() => { setOutcome({ value, why, kept }); setStage('result'); if (value !== null) { if (game.id === 'ball') goalSound(); else chime(); } else if (!fell.current) oopsSound(); }, RESULT_MS); }
    },
  };
  // Layout effect: phải dọn khi khung vẽ còn nằm trong trang, cùng lý do với Lab3d.
  useLayoutEffect(() => {
    let made: Arena;
    try { made = new Arena(box.current!, game.id, finishName); } catch { setStage('noWebgl'); return; }
    arena.current = made;
    return () => { arena.current = null; made.dispose(); };
  }, [game.id, finishName, box]);
  useEffect(() => { arena.current?.dress(() => look).then((here) => { if (here) setRobotHere(true); }, broke); }, [look, broke]);
  useEffect(() => {
    if (!arena.current) return;
    const one = new Worker(new URL('./simulation-play.ts', import.meta.url), { type: 'module', name: 'simulation-play' });
    worker.current = one;
    one.onerror = ({ message }) => broke(message || 'simulation-play');
    one.onmessage = ({ data }: MessageEvent<Tell>) => {
      if (data.tell === 'ready') { arena.current?.meet(data.bodies); setSimReady(true); }
      if (data.tell === 'step') { arena.current?.step(data.poses); latest.current.onLive(data.live); }
      if (data.tell === 'call') latest.current.call(data.call);
      if (data.tell === 'error') broke(data.message);
    };
    ask({ ask: 'open', game: game.id });
    const hide = (): void => ask({ ask: 'pause', on: document.hidden });
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); clearTimeout(later.current); worker.current = null; one.terminate(); };
  }, [game.id, ask, broke]);
  // Có đủ cả robot lẫn mô phỏng rồi mới mời bấm Bắt đầu.
  useEffect(() => { if (robotHere && simReady) setStage((now) => (now === 'loading' ? 'intro' : now)); }, [robotHere, simReady]);
  useEffect(() => {
    if (stage !== 'count') return;
    countSound(count);
    const timer = setTimeout(() => { if (count > 1) setCount(count - 1); else { countSound(0); ask({ ask: 'go' }); setStage('play'); } }, COUNT_MS);
    return () => clearTimeout(timer);
  }, [stage, count, ask]);

  const countDown = (): void => { fell.current = false; inRow.current = 0; setCount(COUNT_FROM); setStage('count'); };
  return {
    stage, cause, count, tries, gates, outcome, busy, setting,
    start: (pace) => { ask({ ask: 'pace', pace }); countDown(); },
    again: () => { setTries([]); setGates([]); setOutcome(null); setBusy(false); best.current = 0; arena.current?.mark(null); GATES.forEach((_, nth) => arena.current?.gate(nth, null)); ask({ ask: 'again' }); countDown(); },
    move: (move) => { if (move.act === 'jump' || move.act === 'leap') { if (busy) return; setBusy(true); } ask({ ask: 'move', move }); },
    tune: (next) => { setSetting(next); arena.current?.tune(next); ask({ ask: 'tune', setting: next }); },
    leaveRoom: useCallback((right, bottom) => arena.current?.leaveRoom(right, bottom), []),
  };
}
