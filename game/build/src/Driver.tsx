/** Tay cầm vẽ và hình bàn phím WASD. Cả hai điều khiển cùng một robot: kéo cần gạt, bấm phím thật, hoặc bấm thẳng vào phím trên màn. */
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { TEXT } from './text.ts';

/** x sang phải, y lên trên, từ −1 tới 1. */
export interface Stick { x: number; y: number }
type Key = 'w' | 'a' | 's' | 'd';
const CODES: Record<string, Key | undefined> = { KeyW: 'w', ArrowUp: 'w', KeyA: 'a', ArrowLeft: 'a', KeyS: 's', ArrowDown: 's', KeyD: 'd', ArrowRight: 'd' };
const ORDER: readonly Key[] = ['w', 'a', 's', 'd'];
/** Kéo cần gạt xa chừng này px là hết cỡ. */
const REACH = 26;
const NONE: Record<Key, boolean> = { w: false, a: false, s: false, d: false };
const stickOf = ({ w, a, s, d }: Record<Key, boolean>): Stick => ({ x: Number(d) - Number(a), y: Number(w) - Number(s) });

export function Driver({ live, heard, onStick }: { /** Robot đang đứng, gạt cần thì có gì đó để xem. */ live: boolean; /** Robot nghe được tay cầm. */ heard: boolean; onStick(stick: Stick): void }) {
  const [down, setDown] = useState(NONE), knob = useRef<SVGCircleElement>(null), base = useRef<SVGCircleElement>(null), finger = useRef<number | null>(null), held = useRef({ ...NONE }), latest = useRef(onStick);
  latest.current = onStick;
  const show = (stick: Stick): void => { knob.current?.setAttribute('transform', `translate(${stick.x * 12} ${-stick.y * 12})`); latest.current(stick); };
  const press = useRef((key: Key, on: boolean): void => { if (held.current[key] === on) return; held.current[key] = on; setDown({ ...held.current }); show(stickOf(held.current)); });
  const follow = (event: PointerEvent): void => {
    if (event.pointerId !== finger.current) return;
    const { left, top, width, height } = base.current!.getBoundingClientRect(), x = (event.clientX - left - width / 2) / REACH, y = -(event.clientY - top - height / 2) / REACH, far = Math.max(1, Math.hypot(x, y));
    show({ x: x / far, y: y / far });
  };
  const drop = (event: PointerEvent): void => { if (event.pointerId === finger.current) { finger.current = null; show({ x: 0, y: 0 }); } };
  useEffect(() => {
    if (!live) return;
    const set = press.current, key = (on: boolean) => (event: KeyboardEvent): void => { const one = CODES[event.code]; if (!one || document.querySelector('dialog[open]')) return; event.preventDefault(); set(one, on); }, onDown = key(true), onUp = key(false), blur = (): void => { for (const one of ORDER) set(one, false); };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); window.removeEventListener('blur', blur); blur(); };
  }, [live]);
  return (
    <div className="lap-driver" data-live={live || undefined}>
      <h3>{TEXT.pad}</h3>
      <svg viewBox="0 0 200 106" className="lap-pad" aria-hidden="true" onPointerDown={(event) => { if (!live || finger.current !== null) return; finger.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); follow(event); }} onPointerMove={follow} onPointerUp={drop} onPointerCancel={drop}>
        <path d="M44 12h112c30 0 44 40 40 68-3 20-22 20-34 4l-12-16H50L38 84C26 100 7 100 4 80 0 52 14 12 44 12z" fill="rgb(33 39 44)" stroke="dimgray" strokeWidth={2} />
        <circle ref={base} cx={60} cy={44} r={22} fill="rgb(66 78 87)" /><circle ref={knob} cx={60} cy={44} r={14} className="lap-knob" />
        <circle cx={140} cy={44} r={18} fill="rgb(66 78 87)" /><circle cx={140} cy={44} r={11} fill="slategray" /><circle cx={100} cy={26} r={5} fill={heard ? 'limegreen' : 'crimson'} />
      </svg>
      <h3 className="lap-keys-title">{TEXT.keyboard}</h3>
      <div className="lap-keys" role="group" aria-label={TEXT.keysLabel}>{ORDER.map((key) => <button key={key} type="button" data-key={key} data-down={down[key] || undefined} disabled={!live} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); press.current(key, true); }} onPointerUp={() => press.current(key, false)} onPointerCancel={() => press.current(key, false)} onContextMenu={(event) => event.preventDefault()}><kbd>{key.toUpperCase()}</kbd><small>{TEXT.keys[key]}</small></button>)}</div>
    </div>
  );
}
