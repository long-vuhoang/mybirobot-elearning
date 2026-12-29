/** Bước ba, phần bảng bên phải: chọn pin, gạt công tắc, lời giải thích và tay cầm. */
import { type PointerEvent, useEffect, useRef } from 'react';
import { Button } from 'ui';
import { useVoice } from '../../../apps/web/src/data/index.ts';
import { Card } from './Card.tsx';
import { Pack } from './icons.tsx';
import { VOLTS, type Volts } from './parts.ts';
import type { Verdict } from './rules.ts';
import { TEXT } from './text.ts';

/** x sang phải, y lên trên, từ −1 tới 1. */
export interface Stick { x: number; y: number }
const KEYS: Record<string, Partial<Stick>> = { ArrowLeft: { x: -1 }, KeyA: { x: -1 }, ArrowRight: { x: 1 }, KeyD: { x: 1 }, ArrowUp: { y: 1 }, KeyW: { y: 1 }, ArrowDown: { y: -1 }, KeyS: { y: -1 } };
const REACH = 26;

/** Tay cầm vẽ. Cần gạt trái kéo được cả khi robot không nghe, vì đó chính là điều học sinh cần thấy. */
function Gamepad({ live, heard, onStick }: { /** Robot đang đứng, gạt cần thì có gì đó để xem. */ live: boolean; heard: boolean; onStick(stick: Stick): void }) {
  const knob = useRef<SVGCircleElement>(null), base = useRef<SVGCircleElement>(null), finger = useRef<number | null>(null), latest = useRef(onStick);
  latest.current = onStick;
  const show = (stick: Stick): void => { knob.current?.setAttribute('transform', `translate(${stick.x * 12} ${-stick.y * 12})`); latest.current(stick); };
  const follow = (event: PointerEvent): void => {
    if (event.pointerId !== finger.current) return;
    const { left, top, width, height } = base.current!.getBoundingClientRect(), x = (event.clientX - left - width / 2) / REACH, y = -(event.clientY - top - height / 2) / REACH, far = Math.max(1, Math.hypot(x, y));
    show({ x: x / far, y: y / far });
  };
  const drop = (event: PointerEvent): void => { if (event.pointerId === finger.current) { finger.current = null; show({ x: 0, y: 0 }); } };
  useEffect(() => {
    if (!live) return;
    const held = new Set<string>(), tell = (): void => { const sum = (axis: 'x' | 'y'): number => Math.max(-1, Math.min(1, [...held].reduce((all, code) => all + (KEYS[code]![axis] ?? 0), 0))), stick = { x: sum('x'), y: sum('y') }; knob.current?.setAttribute('transform', `translate(${stick.x * 12} ${-stick.y * 12})`); latest.current(stick); };
    const down = (event: KeyboardEvent): void => { if (!KEYS[event.code]) return; event.preventDefault(); if (!event.repeat) { held.add(event.code); tell(); } }, up = (event: KeyboardEvent): void => { if (held.delete(event.code)) tell(); }, blur = (): void => { held.clear(); tell(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); blur(); };
  }, [live]);
  return (
    <svg viewBox="0 0 200 106" className="lap-pad" data-live={live || undefined} aria-hidden="true" onPointerDown={(event) => { if (!live || finger.current !== null) return; finger.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); follow(event); }} onPointerMove={follow} onPointerUp={drop} onPointerCancel={drop}>
      <path d="M44 12h112c30 0 44 40 40 68-3 20-22 20-34 4l-12-16H50L38 84C26 100 7 100 4 80 0 52 14 12 44 12z" fill="rgb(33 39 44)" stroke="dimgray" strokeWidth={2} />
      <circle ref={base} cx={60} cy={44} r={22} fill="rgb(66 78 87)" /><circle ref={knob} cx={60} cy={44} r={14} className="lap-knob" />
      <circle cx={140} cy={44} r={18} fill="rgb(66 78 87)" /><circle cx={140} cy={44} r={11} fill="slategray" /><circle cx={100} cy={26} r={5} fill={heard ? 'limegreen' : 'crimson'} />
    </svg>
  );
}

export function PowerCard({ volts, on, busy, ready, verdict, onVolts, onPower, onStick, onBoards, onFinish }: {
  volts: Volts | null; on: boolean; /** Vừa gạt công tắc, đang xem chuyện gì xảy ra. */ busy: boolean; /** Bộ mô phỏng đã sẵn sàng. */ ready: boolean; verdict: Verdict | null;
  onVolts(volts: Volts | null): void; onPower(on: boolean): void; onStick(stick: Stick): void; onBoards(): void; onFinish(): void;
}) {
  const voice = useVoice(), standing = verdict?.ending === 'good' || verdict?.ending === 'deaf', said = verdict && volts ? TEXT.verdict(verdict, volts, voice) : volts ? { title: TEXT.ready, text: TEXT.readyNote } : { title: TEXT.chooseBattery, text: TEXT.chooseBatteryNote(voice) };
  const byVolts = verdict?.cause === 'highVolts' || verdict?.cause === 'lowVolts';
  return (
    <Card>
      <div className="lap-verdict" data-ending={verdict?.ending}>
        <div role="status"><h2>{said.title}</h2><p>{said.text}</p></div>
        {verdict?.ending === 'good' && <Button onClick={onFinish}>{TEXT.finish}</Button>}
        {byVolts && <Button onClick={() => onVolts(null)}>{TEXT.otherBattery}</Button>}
        {verdict && verdict.missing.length > 0 && <Button kind={byVolts ? 'quiet' : 'primary'} onClick={onBoards}>{TEXT.backToBoards}</Button>}
      </div>
      <h3>{TEXT.battery}</h3>
      <div className="lap-packs" role="group" aria-label={TEXT.battery}>{VOLTS.map((one) => <button key={one} type="button" aria-pressed={volts === one} disabled={on || busy} onClick={() => onVolts(one)}><Pack label={TEXT.volts(one)} /><small aria-hidden="true">{TEXT.batteries[one]}</small><span className="sr-only">{TEXT.battery} {TEXT.volts(one)}</span></button>)}</div>
      <h3 id="lap-power">{TEXT.power}</h3>
      <button type="button" className="lap-switch" role="switch" aria-checked={on} aria-labelledby="lap-power" disabled={!volts || busy || !ready} onClick={() => onPower(!on)}><i /><span>{!ready ? TEXT.loading : on ? TEXT.on : TEXT.off}</span></button>
      <h3>{TEXT.pad}</h3>
      <Gamepad live={standing && on} heard={verdict?.ending === 'good' && on} onStick={onStick} />
      {standing && on && <p className="muted small">{TEXT.padUse}</p>}
    </Card>
  );
}
