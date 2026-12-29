/** Tự tay lắp robot: vỏ, mạch, pin và bật thử. Lắp xong mới mở phần trang trí và các trò chơi. Khung 3D dùng chung cho bước một và bước ba, nên nằm ở đây. */
import type { Me } from 'contracts';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button, Icon } from 'ui';
import { boomSound, chime, confetti, motorSound, popSound, shellSound, snapSound, tapSound } from '../../../apps/web/src/celebrate/index.ts';
import { FullScreenButton, MailButton } from '../../../apps/web/src/shell/index.ts';
import { BoardPicture, SIZE } from './boards.tsx';
import { BoardStep, type Flying } from './BoardStep.tsx';
import type { Drive } from './Driver.tsx';
import { LockIcon } from './icons.tsx';
import { type BoardId, isMotor, kindOf, LINKS, type MotorKind, type MotorPiece, type Piece, PIECES, type Volts } from './parts.ts';
import { type Busy, PowerCard, PowerReport } from './PowerStep.tsx';
import { checkShell, powerOn, type ShellCheck, SLOTS, type Spots, type Verdict } from './rules.ts';
import { FRESH, load, save, type Step } from './saved.ts';
import { ShellCard, ShellReport, ShellTray } from './ShellStep.tsx';
import type { Ask, Tell } from './simulation-build.ts';
import { TEXT } from './text.ts';
import { isPhone, usePhone } from './usePhone.ts';
import { FLY_IN_MS, type Rig, type Stage, Workbench } from './workbench.ts';
import './build.css';

const ORDER: Step[] = ['shell', 'boards', 'power'];
const ALL = LINKS.length;
/** Chân phải tự lắp theo, mỗi khối cách nhau chừng này. */
const MIRROR_MS = 380;
/** Để học sinh xem robot ngã hay đứng vững rồi mới nói. */
const SHOW_MS = { good: 1100, deaf: 1100, fall: 1300, /** Để lửa và khói lên cho thỏa mắt. */ boom: 2600 } as const;
const FORWARD = 0.6, BACKWARD = 0.4, SIDE = 0.4, TURN = 1.4;
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Khay khối vỏ. Trên điện thoại nó đè lên khung 3D nên phải đo, để robot nằm giữa phần còn trống. Nằm ngang thì khay chỉ che giá đỡ, nên tính một nửa cho robot được to. */
const trayIn = (box: HTMLElement | null): HTMLElement | null | undefined => box?.closest('.lap')?.querySelector<HTMLElement>('.lap-tray');

export function Build({ me, again, onDone, onExit }: { me: Me; /** Đã lắp xong một lần, giờ lắp lại cho vui. */ again: boolean; onDone(): void; onExit(): void }) {
  const phone = usePhone(), { username } = me, kid = me.class?.level === 'lop5', [start] = useState(() => (again ? FRESH : load(username)));
  const [step, setStep] = useState<Step>(start.step), [spots, setSpots] = useState<Spots>(start.spots), [right, setRight] = useState(start.step === 'shell' ? 0 : ALL), [passed, setPassed] = useState(start.step !== 'shell'), [have, setHave] = useState<BoardId[]>(start.have), [wanted, setWanted] = useState<BoardId[]>([]);
  const [bench, setBench] = useState<Workbench | null>(null), [stages, setStages] = useState<Stage[]>([]), [trouble, setTrouble] = useState<'broken' | 'noWebgl' | null>(null), [cause, setCause] = useState(''), [picked, setPicked] = useState<Piece | null>(null), [note, setNote] = useState<string>(TEXT.pick), [report, setReport] = useState<ShellCheck | null>(null);
  const [volts, setVolts] = useState<Volts | null>(null), [on, setOn] = useState(false), [busy, setBusy] = useState<Busy>('idle'), [verdict, setVerdict] = useState<Verdict | null>(null), [told, setTold] = useState(true), [boom, setBoom] = useState(false), [flying, setFlying] = useState<Flying[]>([]);
  const box = useRef<HTMLDivElement>(null), stage = useRef<HTMLElement>(null), lights = useRef<HTMLParagraphElement>(null), foot = useRef<HTMLDivElement>(null), title = useRef<HTMLHeadingElement>(null), worker = useRef<Worker | null>(null), hung = useRef<(() => void) | null>(null), hanging = useRef(true), latest = useRef({ picked: (_: Piece): void => undefined, placed: (_: Piece, __: Spots[Piece] | null): void => undefined });
  /** Mỗi lần đổi ý là một lượt mới. Cảnh đang diễn dở thấy lượt đã qua thì tự dừng. */
  const turn = useRef(0);
  const shellDone = passed && right === ALL, full = PIECES.every((piece) => spots[piece]);

  // ───────────── Tải hết một lần ─────────────
  // Layout effect: phải dọn khi khung vẽ còn nằm trong trang, cùng lý do với Lab3d.
  useLayoutEffect(() => {
    let made: Workbench;
    const broke = (error: unknown): void => { setCause((first) => first || String(error)); setTrouble('broken'); };
    try { made = new Workbench(box.current!, { picked: (piece) => latest.current.picked(piece), placed: (piece, spot) => latest.current.placed(piece, spot), covered: (x, y) => { const tray = trayIn(box.current)?.getBoundingClientRect(); return !!tray && x >= tray.left && x <= tray.right && y >= tray.top && y <= tray.bottom; }, headroom: () => (isPhone() ? (trayIn(box.current)?.offsetHeight ?? 0) * (window.innerHeight < window.innerWidth ? 0.5 : 1) : 0) }); } catch { setTrouble('noWebgl'); return; }
    const one = new Worker(new URL('./simulation-build.ts', import.meta.url), { type: 'module', name: 'simulation-build' }), rig = new Promise<Rig>((ready, fail) => {
      one.onerror = () => fail(new Error('Không mở được mô phỏng'));
      one.onmessage = ({ data }: MessageEvent<Tell>) => {
        if (data.tell === 'ready') ready(data);
        // Đang treo trên giá thì khung 3D tự giữ, lời nhắn tới muộn bỏ qua.
        if (data.tell === 'step' && !hanging.current) made.follow(data.poses, data.moved);
        if (data.tell === 'hung') hung.current?.();
        if (data.tell === 'error') { fail(data.message); broke(data.message); }
      };
    });
    worker.current = one;
    made.load(rig, (done) => setStages((all) => [...all, done])).then((here) => { if (here) setBench(made); }, broke);
    return () => { worker.current = null; turn.current++; one.terminate(); made.dispose(); };
  }, []);
  const ask = (one: Ask): void => worker.current?.postMessage(one);
  useEffect(() => { if (!again) save(username, { step, spots, have }); }, [again, username, step, spots, have]);

  // ───────────── Bước một ─────────────
  useEffect(() => { bench?.arrange(spots, right, right > 0 && !shellDone); }, [bench, spots, right, shellDone]);
  useEffect(() => { if (bench) { bench.editable = step === 'shell'; bench.locked = passed; } }, [bench, step, passed]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: khay hiện ra hay cất đi theo hai thứ này
  useEffect(() => { bench?.refit(); }, [bench, phone, step]);
  latest.current = {
    picked: (piece) => setPicked(piece),
    placed: (piece, spot) => {
      // Đã kiểm tra đạt thì phần vỏ chốt lại. Tay còn đang kéo dở lúc bấm Kiểm tra thì mảnh về chỗ cũ.
      if (passed) { bench?.arrange(spots, right); return; }
      const { [piece]: _, ...rest } = spots, next: Spots = spot ? { ...rest, [piece]: spot } : rest;
      setSpots(next); bench?.forgive(piece);
      if (spot?.slot) (isMotor(piece) ? motorSound : shellSound)();
      setNote(!spot ? TEXT.returned(piece) : PIECES.every((one) => next[one]) ? TEXT.checkNote : spot.slot ? TEXT.attached(piece) : TEXT.floating(piece));
    },
  };
  const nudge = (piece: Piece): void => { setPicked(piece); const spot = bench!.nudge(piece); latest.current.placed(piece, spot); if (spot?.slot) setNote(TEXT.spot(piece, SLOTS.indexOf(spot.slot) + 1, SLOTS.length)); };
  const giveBack = (kind: MotorKind): void => { setSpots(Object.fromEntries(Object.entries(spots).filter(([piece]) => !isMotor(piece as Piece) || kindOf(piece as MotorPiece) !== kind)) as Spots); bench?.accuse([]); setNote(TEXT.returnedAll(kind)); };
  const check = (): void => {
    const result = checkShell(spots);
    if (!result.good) { popSound(); bench?.accuse(result.mistakes.map(({ piece }) => piece)); setReport(result); return; }
    chime(); bench?.accuse([]); setPicked(null); setPassed(true); setNote(TEXT.mirror);
  };
  useEffect(() => {
    if (!passed || right >= ALL) return;
    const timer = setTimeout(() => { setTimeout(shellSound, lessMotion() ? 0 : FLY_IN_MS); setRight(right + 1); if (right + 1 === ALL) setNote(TEXT.shellDone); }, lessMotion() ? 0 : right ? MIRROR_MS : 900);
    return () => clearTimeout(timer);
  }, [passed, right]);

  // ───────────── Bước ba ─────────────
  const wait = (ms: number): Promise<void> => new Promise((done) => { setTimeout(done, ms); });
  /** Về giá ngay, không diễn. Dùng khi rời bước ba. */
  const reset = (): void => { turn.current++; ask({ ask: 'hang' }); hanging.current = true; bench?.hung(true); bench?.arrange(spots, right); bench?.clearBattery(); setOn(false); setBusy('idle'); setVerdict(null); setTold(true); setBoom(false); setVolts(null); };
  /** Tắt điện: giá từ xa trở lại, rồi nhấc robot lên. Trả về false nếu giữa chừng học sinh đã làm việc khác. */
  const rise = async (): Promise<boolean> => {
    if (hanging.current) return true;
    const mine = ++turn.current, up = new Promise<void>((done) => { hung.current = done; });
    setOn(false); setBusy('rising'); setBoom(false);
    bench!.douse();
    await bench!.rackBack();
    if (turn.current !== mine) return false;
    ask({ ask: 'lift' });
    await up;
    if (turn.current !== mine) return false;
    hanging.current = true;
    bench!.hung();
    snapSound();
    setBusy('idle');
    return true;
  };
  const chooseVolts = async (next: Volts | null): Promise<void> => {
    setVerdict(null); setTold(true); setVolts(next);
    if (!await rise() || !next) return;
    const mine = ++turn.current;
    setBusy('sliding');
    await bench!.loadBattery(next, () => { if (turn.current === mine) snapSound(); });
    if (turn.current !== mine) return;
    setBusy('idle');
  };
  const power = async (next: boolean): Promise<void> => {
    if (!next || !volts) { setVerdict(null); await rise(); return; }
    setVerdict(null);
    if (!await rise()) return;
    const mine = ++turn.current, outcome = powerOn(have, volts), standing = outcome.ending === 'good' || outcome.ending === 'deaf', stale = (): boolean => turn.current !== mine;
    setOn(true); setBusy('dropping'); tapSound();
    // Có điện thì chân khuỵu xuống trước khi giá buông tay.
    if (standing) { hanging.current = false; ask({ ask: 'bend' }); }
    if (outcome.ending === 'boom') { boomSound(); bench!.boom(); setBoom(true); void bench!.shake(); }
    await wait(lessMotion() ? 0 : standing ? 420 : outcome.ending === 'boom' ? 700 : 200);
    if (stale()) return;
    await bench!.rackAway();
    if (stale()) return;
    hanging.current = false;
    ask({ ask: 'run', how: standing ? 'stand' : 'limp' });
    await wait(SHOW_MS[outcome.ending]);
    if (stale()) return;
    setVerdict(outcome); setBusy('idle'); setBoom(false); setTold(outcome.ending === 'good'); setWanted(outcome.missing);
    if (!standing) setOn(false);
    if (outcome.ending === 'good') { chime(); if (stage.current) confetti(stage.current); } else popSound();
  };
  const drive = ({ ahead, turn: yaw, side }: Drive): void => { if (verdict?.ending === 'good') ask({ ask: 'drive', speed: ahead * (ahead > 0 ? FORWARD : BACKWARD), turn: yaw * TURN, side: side * SIDE }); };
  /** Đọc xong bảng lỗi: robot đang nằm thì nhấc lên giá. Đang đứng thì để đó cho học sinh thử tay cầm. */
  const closeReport = (): void => { setTold(true); if (verdict?.ending === 'fall' || verdict?.ending === 'boom') void rise(); };

  const goTo = (next: Step): void => { reset(); setPicked(null); setStep(next); if (next === 'shell') setNote(TEXT.shellDone); title.current?.focus(); };
  const insert = (from: Flying[]): void => { goTo('power'); setWanted([]); setFlying(lessMotion() ? [] : from); };
  const finish = (): void => { if (!again) save(username, null); onDone(); };
  const landed = useCallback((): void => { setFlying([]); snapSound(); }, []);
  const light = boom || verdict?.ending === 'fall' || verdict?.ending === 'boom' ? 'bad' : on ? (verdict ? 'good' : 'start') : 'off', loaded = stages.length / Object.keys(TEXT.stages).length, waitingFor = (Object.keys(TEXT.stages) as Stage[]).find((one) => !stages.includes(one));

  return (
    <main className="lap" data-step={step} data-phone={phone || undefined}>
      <header>
        <button type="button" className="icon-button" aria-label={TEXT.exit} onClick={onExit}><Icon name="close" size={22} /></button>
        <h1 ref={title} tabIndex={-1}>{TEXT.title}</h1>
        <ol aria-label={TEXT.stepsLabel}>{TEXT.steps.map((name, i) => { const at = ORDER.indexOf(step), state = i < at ? 'done' : i === at ? 'now' : 'later'; return <li key={name} data-state={state} aria-current={state === 'now' ? 'step' : undefined}><i aria-hidden="true">{state === 'done' ? <Icon name="check" size={16} /> : i + 1}</i><span>{name}</span>{i === 3 && !again && <><LockIcon /><span className="sr-only">, {TEXT.locked}</span></>}{state === 'done' && <span className="sr-only">, {TEXT.done}</span>}</li>; })}</ol>
        <FullScreenButton swipes /><MailButton />
      </header>
      {trouble && <section className="lap-trouble scalable" role="alert"><h2>{trouble === 'broken' ? TEXT.broken : TEXT.noWebgl}</h2><p>{trouble === 'broken' ? TEXT.brokenNote(cause) : TEXT.noWebglNote}</p>{cause && <small className="muted">{TEXT.cause(cause)}</small>}{trouble === 'broken' && <Button onClick={() => location.reload()}>{TEXT.retry}</Button>}</section>}
      {!bench && !trouble && <section className="lap-load scalable"><h2>{TEXT.loading}</h2><div role="progressbar" aria-label={TEXT.loading} aria-valuenow={Math.round(loaded * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(6, loaded * 100)}%` }} /></div><p className="muted">{waitingFor && TEXT.stages[waitingFor]}</p></section>}
      <div className="lap-body" hidden={!!trouble} data-loading={!bench || undefined} inert={!bench}>
        {bench && step === 'shell' && <ShellTray bench={bench} locked={passed} spots={spots} picked={picked} onPick={setPicked} onNudge={nudge} onReturn={giveBack} />}
        <section ref={stage} className="lap-stage" hidden={step === 'boards'}>
          <div ref={box} className="lap-canvas" role="img" aria-label={TEXT.stage} />
          {bench && step === 'shell' && <p className="lap-say" role="status">{note}</p>}
          {boom && <b className="lap-boom" aria-hidden="true">{TEXT.boom}</b>}
          {step === 'power' && <p ref={lights} className="lap-lights" data-light={light}><i /><i /><span>{TEXT.lights[light]}</span></p>}
          {step === 'power' && <div className="lap-back"><Button kind="quiet" onClick={() => goTo('boards')}>{TEXT.back}</Button></div>}
          {bench && step === 'shell' && !passed && <div ref={foot} className="lap-check"><Button disabled={!full} onClick={check}>{TEXT.check}</Button></div>}
        </section>
        {bench && step === 'shell' && <ShellCard phone={phone} bench={bench} picked={picked} done={shellDone} kid={kid} onNext={() => goTo('boards')} />}
        {step === 'boards' && <BoardStep have={have} wanted={wanted} onHave={setHave} onBack={() => goTo('shell')} onInsert={insert} kid={kid} />}
        {step === 'power' && <PowerCard phone={phone} volts={volts} on={on} busy={flying.length ? 'sliding' : busy} verdict={verdict} onVolts={(next) => void chooseVolts(next)} onPower={(next) => void power(next)} onDrive={drive} onBoards={() => goTo('boards')} onFinish={finish} />}
      </div>
      {report && bench && <ShellReport bench={bench} check={report} from={() => foot.current?.getBoundingClientRect() ?? null} onClose={() => setReport(null)} />}
      {verdict && volts && !told && <PowerReport verdict={verdict} volts={volts} from={() => lights.current?.getBoundingClientRect() ?? null} onVolts={() => void chooseVolts(null)} onBoards={() => goTo('boards')} onClose={closeReport} />}
      {flying.length > 0 && bench && <Flight pieces={flying} to={() => bench.torso()} onLand={landed} />}
    </main>
  );
}

/** Các khối mạch bay từ bàn lắp vào thân robot, nhỏ dần rồi biến mất. */
function Flight({ pieces, to, onLand }: { pieces: Flying[]; to(): { x: number; y: number }; onLand(): void }) {
  const layer = useRef<HTMLDivElement>(null), aim = useRef(to);
  useEffect(() => {
    let gone = false;
    // Khung 3D vừa hiện lại, chờ nó có kích thước rồi mới biết thân robot ở đâu.
    const timer = setTimeout(() => {
      const { x, y } = aim.current(), flights = [...layer.current!.children].map((one, i) => { const { left, top, width, height } = one.getBoundingClientRect(); return one.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(x - left - width / 2) * 0.6}px, ${(y - top - height / 2) * 0.6 - 50}px) scale(.6)`, opacity: 1, offset: 0.6 }, { transform: `translate(${x - left - width / 2}px, ${y - top - height / 2}px) scale(.05)`, opacity: 0 }], { duration: 900, delay: i * 90, easing: 'ease-in-out', fill: 'both' }).finished; });
      void Promise.allSettled(flights).then(() => { if (!gone) onLand(); });
    }, 80);
    return () => { gone = true; clearTimeout(timer); };
  }, [onLand]);
  return <div ref={layer} className="lap-flight" aria-hidden="true">{pieces.map(({ id, left, top, width }) => <div key={id} style={{ left, top }}><BoardPicture id={id} scale={width / SIZE[id][0]} /></div>)}</div>;
}
