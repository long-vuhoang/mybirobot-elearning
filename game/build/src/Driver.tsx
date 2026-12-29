/** Tay cầm vẽ và hình bàn phím WASD. Cả hai điều khiển cùng một robot: kéo hai cần gạt, bấm phím thật, hoặc bấm thẳng vào phím trên màn. */
import { useEffect, useRef, useState } from 'react';
import { Gamepad, REST, type Stick } from './pad/index.ts';
import { TEXT } from './text.ts';

/** Từ −1 tới 1. ahead: tiến. turn: rẽ trái. side: đi ngang sang trái. */
export interface Drive { ahead: number; turn: number; side: number }
type Key = 'q' | 'w' | 'e' | 'a' | 's' | 'd';
const CODES: Record<string, Key | undefined> = { KeyQ: 'q', KeyE: 'e', KeyW: 'w', ArrowUp: 'w', KeyA: 'a', ArrowLeft: 'a', KeyS: 's', ArrowDown: 's', KeyD: 'd', ArrowRight: 'd' };
const ORDER: readonly Key[] = ['q', 'w', 'e', 'a', 's', 'd'];
const NONE: Record<Key, boolean> = { q: false, w: false, e: false, a: false, s: false, d: false };
const clip = (value: number): number => Math.max(-1, Math.min(1, value));

export function Driver({ live, heard, onDrive }: { /** Robot đang đứng, gạt cần thì có gì đó để xem. */ live: boolean; /** Robot nghe được tay cầm. */ heard: boolean; onDrive(drive: Drive): void }) {
  const [down, setDown] = useState(NONE), held = useRef({ ...NONE }), sticks = useRef({ left: REST, right: REST }), latest = useRef(onDrive);
  latest.current = onDrive;
  const send = (): void => { const { q, w, e, a, s, d } = held.current, { left, right } = sticks.current; latest.current({ ahead: clip(Number(w) - Number(s) + left.y + right.y), turn: clip(Number(a) - Number(d) - left.x), side: clip(Number(q) - Number(e) - right.x) }); };
  const push = (hand: 'left' | 'right') => (to: Stick): void => { sticks.current[hand] = to; send(); };
  const press = useRef((key: Key, on: boolean): void => { if (held.current[key] === on) return; held.current[key] = on; setDown({ ...held.current }); send(); });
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
      <div className="lap-pad"><Gamepad live={live} onLeft={push('left')} onRight={push('right')} spare={TEXT.spare}><span className="lap-heard" data-on={heard || undefined} /></Gamepad></div>
      <h3 className="lap-keys-title">{TEXT.keyboard}</h3>
      <div className="lap-keys" role="group" aria-label={TEXT.keysLabel}>{ORDER.map((key) => <button key={key} type="button" data-key={key} data-down={down[key] || undefined} disabled={!live} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); press.current(key, true); }} onPointerUp={() => press.current(key, false)} onPointerCancel={() => press.current(key, false)} onContextMenu={(event) => event.preventDefault()}><kbd>{key.toUpperCase()}</kbd><small>{TEXT.keys[key]}</small></button>)}</div>
    </div>
  );
}
