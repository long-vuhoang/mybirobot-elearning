/** Tự tay lắp robot: vỏ, mạch, pin và bật thử. Lắp xong mới mở phần trang trí và các trò chơi. Khung 3D dùng chung cho bước một và bước ba, nên nằm ở đây. */
import type { Me } from 'contracts';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button, Icon } from 'ui';
import { boomSound, chime, confetti, popSound, snapSound, tapSound } from '../../../apps/web/src/celebrate/index.ts';
import { BoardPicture, SIZE } from './boards.tsx';
import { BoardStep, type Flying } from './BoardStep.tsx';
import { LockIcon } from './icons.tsx';
import { type BoardId, type Link, LINKS, type Volts } from './parts.ts';
import { PowerCard, type Stick } from './PowerStep.tsx';
import { blockerOf, powerOn, type Verdict } from './rules.ts';
import { FRESH, load, save, type Step } from './saved.ts';
import { ShellCard, ShellTray } from './ShellStep.tsx';
import type { Ask, Tell } from './simulation-build.ts';
import { TEXT } from './text.ts';
import { Workbench } from './workbench.ts';
import './build.css';

const ORDER: Step[] = ['shell', 'boards', 'power'];
/** Chân phải tự lắp theo, mỗi khối cách nhau chừng này. */
const MIRROR_MS = 380;
/** Để học sinh xem robot ngã hay nổ xong rồi mới giải thích. */
const SHOW_MS = { good: 900, deaf: 900, fall: 1500, boom: 2100 } as const;
const FORWARD = 0.6, BACKWARD = 0.3, TURN = 0.8;
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Build({ me, again, onDone, onExit }: { me: Me; /** Đã lắp xong một lần, giờ lắp lại cho vui. */ again: boolean; onDone(): void; onExit(): void }) {
  const { username } = me, kid = me.class?.level === 'lop5', [start] = useState(() => (again ? FRESH : load(username)));
  const [step, setStep] = useState<Step>(start.step), [placed, setPlaced] = useState(start.placed), [right, setRight] = useState(start.placed === LINKS.length ? LINKS.length : 0), [have, setHave] = useState<BoardId[]>(start.have);
  const [bench, setBench] = useState<Workbench | null>(null), [trouble, setTrouble] = useState<'broken' | 'noWebgl' | null>(null), [picked, setPicked] = useState<Link | null>(null), [note, setNote] = useState<string>(TEXT.pick);
  const [volts, setVolts] = useState<Volts | null>(null), [on, setOn] = useState(false), [busy, setBusy] = useState(false), [verdict, setVerdict] = useState<Verdict | null>(null), [flying, setFlying] = useState<Flying[]>([]), [simReady, setSimReady] = useState(false);
  const box = useRef<HTMLDivElement>(null), stage = useRef<HTMLElement>(null), worker = useRef<Worker | null>(null), running = useRef(false), later = useRef<ReturnType<typeof setTimeout>>(undefined), title = useRef<HTMLHeadingElement>(null);
  const shellDone = placed === LINKS.length && right === LINKS.length;

  const snapped = useCallback((): void => { tapSound(); setPlaced((now) => now + 1); }, []);
  // Layout effect: phải dọn khi khung vẽ còn nằm trong trang, cùng lý do với Lab3d.
  useLayoutEffect(() => {
    let made: Workbench;
    try { made = new Workbench(box.current!, { snapped }); } catch { setTrouble('noWebgl'); return; }
    made.open().then((here) => { if (here) setBench(made); }, () => setTrouble('broken'));
    return () => made.dispose();
  }, [snapped]);
  useEffect(() => { if (!again) save(username, { step, placed, have }); }, [again, username, step, placed, have]);

  // Lắp vừa xong một khối thì mời khối kế tiếp. Đủ chân trái thì chân phải tự lắp theo.
  const before = useRef(placed);
  useEffect(() => {
    if (!bench) return;
    bench.shell(placed, right);
    if (placed === before.current) return;
    before.current = placed;
    setNote(TEXT.fits(LINKS[placed - 1]!));
  }, [bench, placed, right]);
  useEffect(() => {
    if (!bench || placed < LINKS.length || right >= LINKS.length) return;
    setPicked(null);
    const timer = setTimeout(() => { if (right === 0) setNote(TEXT.mirror); tapSound(); bench.shell(placed, right + 1, 'right'); setRight(right + 1); }, lessMotion() ? 0 : right ? MIRROR_MS : 900);
    return () => clearTimeout(timer);
  }, [bench, placed, right]);
  useEffect(() => { if (shellDone && step === 'shell') setNote(TEXT.shellDone); }, [shellDone, step]);
  const pick = (link: Link): void => { const blocker = blockerOf(link, placed); setPicked(link); bench?.hold(link, !blocker); setNote(blocker ? TEXT.waits(blocker) : TEXT.drag); };
  const attach = (): void => { if (picked && !blockerOf(picked, placed)) bench?.attach(); else popSound(); };

  // Bộ mô phỏng nặng vài MB, nên tải từ lúc lắp mạch để tới bước bật thử là có ngay.
  const wantSim = step !== 'shell';
  useEffect(() => {
    if (!wantSim || !bench) return;
    const one = new Worker(new URL('./simulation-build.ts', import.meta.url), { type: 'module', name: 'simulation-build' });
    let bodies: string[] = [];
    worker.current = one;
    one.onerror = () => setTrouble('broken');
    one.onmessage = ({ data }: MessageEvent<Tell>) => {
      if (data.tell === 'ready') { bodies = data.bodies; setSimReady(true); }
      if (data.tell === 'step' && running.current) bench.follow(bodies, data.poses);
      if (data.tell === 'error') setTrouble('broken');
    };
    return () => { worker.current = null; running.current = false; setSimReady(false); one.terminate(); };
  }, [wantSim, bench]);
  useEffect(() => () => clearTimeout(later.current), []);
  const ask = (one: Ask): void => worker.current?.postMessage(one);
  const calm = (): void => { clearTimeout(later.current); running.current = false; ask({ ask: 'stop' }); bench?.rest(); setOn(false); setBusy(false); setVerdict(null); };

  const goTo = (next: Step): void => { calm(); setVolts(null); bench?.battery(false); bench?.hold(null); setPicked(null); setStep(next); title.current?.focus(); };
  const insert = (from: Flying[]): void => { goTo('power'); setFlying(lessMotion() ? [] : from); };
  const chooseVolts = (next: Volts | null): void => { calm(); setVolts(next); bench?.battery(false); if (next) { bench?.battery(true); snapSound(); } };
  const power = (next: boolean): void => {
    if (!next || !volts) { calm(); return; }
    const outcome = powerOn(have, volts), standing = outcome.ending === 'good' || outcome.ending === 'deaf';
    calm();
    setOn(true);
    setBusy(true);
    running.current = true;
    ask({ ask: 'run', how: standing ? 'stand' : 'limp' });
    if (outcome.ending === 'boom') { boomSound(); bench?.boom(); } else tapSound();
    setBoom(outcome.ending === 'boom');
    later.current = setTimeout(() => {
      setVerdict(outcome);
      setBusy(false);
      setBoom(false);
      if (!standing) setOn(false);
      if (outcome.ending === 'good') { chime(); if (stage.current) confetti(stage.current); } else popSound();
    }, SHOW_MS[outcome.ending]);
  };
  const [boom, setBoom] = useState(false);
  const drive = ({ x, y }: Stick): void => { if (verdict?.ending === 'good') ask({ ask: 'drive', speed: y * (y > 0 ? FORWARD : BACKWARD), turn: -x * TURN }); };
  const finish = (): void => { if (!again) save(username, null); onDone(); };
  const landed = useCallback((): void => { setFlying([]); snapSound(); }, []);
  const light = verdict ? (on ? 'good' : 'bad') : boom ? 'bad' : 'off';

  return (
    <main className="lap" data-step={step}>
      <header>
        <button type="button" className="icon-button" aria-label={TEXT.exit} onClick={onExit}><Icon name="close" size={22} /></button>
        <h1 ref={title} tabIndex={-1}>{TEXT.title}</h1>
        <ol aria-label={TEXT.stepsLabel}>{TEXT.steps.map((name, i) => { const at = ORDER.indexOf(step), state = i < at ? 'done' : i === at ? 'now' : 'later'; return <li key={name} data-state={state} aria-current={state === 'now' ? 'step' : undefined}><i aria-hidden="true">{state === 'done' ? <Icon name="check" size={16} /> : i + 1}</i><span>{name}</span>{i === 3 && !again && <><LockIcon /><span className="sr-only">, {TEXT.locked}</span></>}{state === 'done' && <span className="sr-only">, {TEXT.done}</span>}</li>; })}</ol>
      </header>
      {trouble ? <section className="lap-trouble scalable" role="alert"><h2>{trouble === 'broken' ? TEXT.broken : TEXT.noWebgl}</h2><p>{trouble === 'broken' ? TEXT.brokenNote : TEXT.noWebglNote}</p>{trouble === 'broken' && <Button onClick={() => location.reload()}>{TEXT.retry}</Button>}</section> : null}
      <div className="lap-body" hidden={!!trouble}>
        {step === 'shell' && <ShellTray bench={bench} placed={placed} picked={picked} onPick={pick} onAttach={attach} />}
        <section ref={stage} className="lap-stage" hidden={step === 'boards'}>
          <div ref={box} className="lap-canvas" role="img" aria-label={TEXT.stage} />
          {!bench && <p className="lap-say" role="status">{TEXT.loading}</p>}
          {bench && step === 'shell' && <p className="lap-say" role="status">{note}</p>}
          {boom && <b className="lap-boom" aria-hidden="true">{TEXT.boom}</b>}
          {step === 'power' && <p className="lap-lights" data-light={light}><i /><i /><span>{TEXT.lights[light]}</span></p>}
        </section>
        {step === 'shell' && <ShellCard bench={bench} picked={picked} done={shellDone} kid={kid} onNext={() => goTo('boards')} />}
        {step === 'boards' && <BoardStep have={have} onHave={setHave} onInsert={insert} kid={kid} />}
        {step === 'power' && <PowerCard volts={volts} on={on} busy={busy || flying.length > 0} ready={simReady} verdict={verdict} onVolts={chooseVolts} onPower={power} onStick={drive} onBoards={() => goTo('boards')} onFinish={finish} />}
      </div>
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
