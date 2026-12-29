/** Bộ điều khiển trên màn. Máy tính: các nút có ghi phím, sáng lên theo phím đang bấm. Cảm ứng: cần gạt bên trái và nút Chạy bên phải, như tay cầm chơi game. */
import { type KeyboardEvent, type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Back, Next } from '../icons.tsx';
import { type Held, readStick, REST, type Stick } from '../steering.ts';
import { TEXT } from '../text.ts';

/** Đang chơi bằng tay cảm ứng hay bằng phím và chuột. Laptop cảm ứng thì theo thứ vừa dùng. */
export function useTouch(): boolean {
  const [touch, setTouch] = useState(() => matchMedia('(pointer: coarse)').matches);
  useEffect(() => {
    const onPointer = ({ pointerType }: globalThis.PointerEvent): void => setTouch(pointerType !== 'mouse'), onKey = (): void => setTouch(false);
    window.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('pointerdown', onPointer); window.removeEventListener('keydown', onKey); };
  }, []);
  return touch;
}

function Hold({ label, keys, big, round, down, onHold, children }: { label?: string; keys?: readonly string[]; big?: boolean; round?: boolean; down: boolean; onHold(on: boolean): void; children: ReactNode }) {
  const mine = useRef(false), hold = (on: boolean): void => { if (mine.current === on) return; mine.current = on; onHold(on); }, latest = useRef(hold);
  latest.current = hold;
  // Đổi từ chạm sang phím giữa chừng thì nút biến mất, không bao giờ nhận được lúc nhả.
  useEffect(() => () => latest.current(false), []);
  const press = (event: PointerEvent<HTMLButtonElement>): void => { event.currentTarget.setPointerCapture(event.pointerId); hold(true); }, letGo = (): void => hold(false);
  const key = (on: boolean) => (event: KeyboardEvent): void => { if (event.key === 'Enter' && !event.repeat) hold(on); };
  return (
    <button type="button" className="pg-key" data-big={big || undefined} data-round={round || undefined} data-down={down || undefined} aria-label={label} onPointerDown={press} onPointerUp={letGo} onPointerCancel={letGo} onKeyDown={key(true)} onKeyUp={key(false)} onBlur={letGo} onContextMenu={(event) => event.preventDefault()}>
      <span>{children}</span>{keys && <Caps keys={keys} />}
    </button>
  );
}
/** Hình phím. Chỉ để nhìn, trình đọc màn hình đã có tên nút. */
const Caps = ({ keys }: { keys: readonly string[] }) => <span className="pg-caps" aria-hidden="true">{keys.map((one) => <kbd key={one}>{one}</kbd>)}</span>;

/** Cần gạt ảo. Chạm chỗ nào trong vành cũng được, núm chạy theo ngón tay, thả ra thì về giữa. */
function Joystick({ withGas, onStick }: { withGas: boolean; onStick(stick: Stick): void }) {
  const knob = useRef<HTMLElement>(null), finger = useRef<number | null>(null), latest = useRef(onStick);
  latest.current = onStick;
  useEffect(() => () => latest.current(REST), []);
  const show = (stick: Stick): void => { knob.current!.style.translate = `${stick.x * 50}% ${-stick.y * 50}%`; onStick(stick); };
  const follow = (event: PointerEvent<HTMLDivElement>): void => { if (event.pointerId !== finger.current) return; const { left, top, width, height } = event.currentTarget.getBoundingClientRect(); show(readStick(event.clientX - left - width / 2, event.clientY - top - height / 2, width / 2 - 18, withGas)); };
  const grab = (event: PointerEvent<HTMLDivElement>): void => { if (finger.current !== null) return; finger.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); follow(event); };
  const drop = (event: PointerEvent): void => { if (event.pointerId !== finger.current) return; finger.current = null; show(REST); };
  return <div className="pg-stick" aria-hidden="true" onPointerDown={grab} onPointerMove={follow} onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop} onContextMenu={(event) => event.preventDefault()}><Back size={20} /><Next size={20} />{withGas && <Back size={20} />}<i ref={knob} /></div>;
}

interface Controls { drives: readonly Held[]; touch: boolean; down: Record<Held, boolean>; onHold(key: Held, on: boolean): void; onStick(stick: Stick): void }
export function Pad({ drives, touch, down, onHold, onStick }: Controls) {
  const steers = drives.includes('left'), gas = drives.includes('gas');
  if (touch) return <div className="pg-pad">{steers && <Joystick withGas={gas} onStick={onStick} />}{gas && <Hold big round down={down.gas} onHold={(on) => onHold('gas', on)}>{TEXT.runShort}</Hold>}</div>;
  return (
    <div className="pg-drive">
      {steers && <Hold label={TEXT.left} keys={['A']} down={down.left} onHold={(on) => onHold('left', on)}><Back size={30} /></Hold>}
      {gas && <Hold big keys={['↑', 'W']} down={down.gas} onHold={(on) => onHold('gas', on)}>{TEXT.run}</Hold>}
      {steers && <Hold label={TEXT.right} keys={['D']} down={down.right} onHold={(on) => onHold('right', on)}><Next size={30} /></Hold>}
    </div>
  );
}

/** Dòng chỉ cách điều khiển trong bảng cách chơi, đúng với thứ học sinh đang cầm. */
export function PadHint({ drives, touch, jumps }: { drives: readonly Held[] | undefined; touch: boolean; jumps: boolean }) {
  const steers = drives?.includes('left'), gas = drives?.includes('gas');
  return (
    <ul className="pg-hint" aria-label={TEXT.controls}>
      {steers && <li>{touch ? <b>{TEXT.stick}</b> : <Caps keys={['←', '→']} />}<span>{touch ? '' : <span className="sr-only">{TEXT.arrowKeys}: </span>}{TEXT.toSteer}</span></li>}
      {jumps && <li>{touch ? <b>{TEXT.button}</b> : <Caps keys={[TEXT.space]} />}<span>{gas ? TEXT.toStart : TEXT.toJump}</span></li>}
      {gas && <li>{touch ? <b>{TEXT.runShort}</b> : <Caps keys={['↑']} />}<span>{TEXT.toRun}</span></li>}
    </ul>
  );
}
