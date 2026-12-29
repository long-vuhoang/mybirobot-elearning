/** Tay cầm trên màn, dùng ở xưởng lắp ráp và Playground: hai cần gạt cho hai ngón cái, và bốn nút X Y A B.
 *  Bốn nút chưa điều khiển gì, để dành cho việc đổi trạng thái và đổi policy sau này. */
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { readStick, REST, type Stick } from './stick.ts';
import './gamepad.css';

const BUTTONS = ['Y', 'X', 'B', 'A'] as const;
/** Lời nhắn khi bấm nút chưa dùng hiện chừng này. */
const NOTE_MS = 1600;

/** Chạm chỗ nào trong vành cũng được, núm chạy theo ngón tay, thả ra thì về giữa. */
function Lever({ hand, climbs, live, onPush }: { hand: 'left' | 'right'; climbs: boolean; live: boolean; onPush(stick: Stick): void }) {
  const knob = useRef<HTMLElement>(null), finger = useRef<number | null>(null), sent = useRef<Stick>(REST), latest = useRef(onPush);
  latest.current = onPush;
  const push = (to: Stick): void => { if (to.x === sent.current.x && to.y === sent.current.y) return; sent.current = to; latest.current(to); };
  const rest = useRef((): void => { finger.current = null; if (knob.current) knob.current.style.translate = ''; push(REST); });
  // Tay cầm biến mất hay bị khóa giữa lúc đang gạt thì không bao giờ nhận được lúc nhả.
  useEffect(() => { const letGo = rest.current; if (!live) letGo(); window.addEventListener('blur', letGo); return () => { window.removeEventListener('blur', letGo); letGo(); }; }, [live]);
  const follow = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.pointerId !== finger.current) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect(), { knob: at, pushed } = readStick(event.clientX - left - width / 2, event.clientY - top - height / 2, width * 0.38, climbs);
    knob.current!.style.translate = `${at.x * 50}% ${-at.y * 50}%`;
    push(pushed);
  };
  const grab = (event: PointerEvent<HTMLDivElement>): void => { if (!live || finger.current !== null) return; finger.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); follow(event); };
  const drop = (event: PointerEvent): void => { if (event.pointerId === finger.current) rest.current(); };
  return (
    <div className="gp-stick" data-hand={hand} aria-hidden="true" onPointerDown={grab} onPointerMove={follow} onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop} onContextMenu={(event) => event.preventDefault()}>
      <svg viewBox="0 0 100 100" aria-hidden="true"><path d={`M10 50l7-6v12zM90 50l-7-6v12z${climbs ? 'M50 10l-6 7h12zM50 90l-6-7h12z' : ''}`} /></svg>
      <i ref={knob} />
    </div>
  );
}

export interface GamepadProps { live: boolean; /** Cần trái có đẩy lên xuống được không. */ climbs?: boolean; /** Trò không đi ngang được thì không có cần phải. */ onLeft(stick: Stick): void; onRight?(stick: Stick): void; /** Nói gì khi bấm nút còn để dành. */ spare(button: string): string; children?: ReactNode }
/** Chỉ dành cho tay và chuột. Bàn phím có cụm phím riêng nên trình đọc màn hình bỏ qua cả khối này. */
export function Gamepad({ live, climbs = true, onLeft, onRight, spare, children }: GamepadProps) {
  const [note, setNote] = useState<string | null>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const tell = (button: string): void => { if (!live) return; clearTimeout(timer.current); setNote(spare(button)); timer.current = setTimeout(() => setNote(null), NOTE_MS); };
  return (
    <div className="gp" data-live={live || undefined} data-sticks={onRight ? 2 : 1} aria-hidden="true">
      <Lever hand="left" climbs={climbs} live={live} onPush={onLeft} />
      <div className="gp-buttons" data-buttons="">{BUTTONS.map((name) => <b key={name} data-name={name} onPointerDown={() => tell(name)}>{name}</b>)}{children}</div>
      {onRight && <Lever hand="right" climbs live={live} onPush={onRight} />}
      {note && <p className="gp-note">{note}</p>}
    </div>
  );
}
