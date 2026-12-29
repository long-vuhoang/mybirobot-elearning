/** Bộ điều khiển trên màn. Máy tính: các nút có ghi phím, sáng lên theo phím đang bấm. Cảm ứng: tay cầm hai cần gạt. */
import { type KeyboardEvent, type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Back, Next } from '../icons.tsx';
import { Gamepad, type Stick } from '../../../build/src/pad/index.ts';
import type { Held } from '../steering.ts';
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

interface Controls { drives: readonly Held[]; touch: boolean; down: Record<Held, boolean>; onHold(key: Held, on: boolean): void; onLeft(stick: Stick): void; onRight(stick: Stick): void }
export function Pad({ drives, touch, down, onHold, onLeft, onRight }: Controls) {
  const steers = drives.includes('left'), gas = drives.includes('gas'), walks = drives.includes('back');
  const one = (key: Held, label: string, cap: string, picture: ReactNode): ReactNode => <Hold label={label} keys={[cap]} down={down[key]} onHold={(on) => onHold(key, on)}>{picture}</Hold>;
  if (touch) return <div className="pg-pad">{steers ? <Gamepad live climbs={walks} onLeft={onLeft} onRight={walks ? onRight : undefined} spare={TEXT.spare} /> : <Hold big round down={down.gas} onHold={(on) => onHold('gas', on)}>{TEXT.runShort}</Hold>}</div>;
  return (
    <div className="pg-drive" data-walks={walks || undefined}>
      {walks && one('sideLeft', TEXT.sideLeft, 'Q', <Slide />)}
      {steers && one('left', TEXT.left, 'A', <Back size={30} />)}
      {gas && <Hold big keys={['↑', 'W']} down={down.gas} onHold={(on) => onHold('gas', on)}>{TEXT.run}</Hold>}
      {walks && one('back', TEXT.backward, 'S', <span className="pg-down"><Back size={30} /></span>)}
      {steers && one('right', TEXT.right, 'D', <Next size={30} />)}
      {walks && one('sideRight', TEXT.sideRight, 'E', <span className="pg-flip"><Slide /></span>)}
    </div>
  );
}
/** Mũi tên có vạch chặn: bước ngang, khác với rẽ. */
const Slide = () => <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12H8M12.500 7 7.500 12l5 5M3.500 5v14" /></svg>;

/** Dòng chỉ cách điều khiển trong bảng cách chơi, đúng với thứ học sinh đang cầm. */
export function PadHint({ drives, touch, jumps }: { drives: readonly Held[] | undefined; touch: boolean; jumps: boolean }) {
  const steers = drives?.includes('left'), gas = drives?.includes('gas'), walks = drives?.includes('back');
  return (
    <ul className="pg-hint" aria-label={TEXT.controls}>
      {touch && walks && <><li><b>{TEXT.leftStick}</b><span>{TEXT.toWalk}</span></li><li><b>{TEXT.rightStick}</b><span>{TEXT.toSlide}</span></li></>}
      {steers && !(touch && walks) && <li>{touch ? <b>{TEXT.leftStick}</b> : <Caps keys={['←', '→']} />}<span>{touch ? '' : <span className="sr-only">{TEXT.arrowKeys}: </span>}{TEXT.toSteer}</span></li>}
      {jumps && <li>{touch ? <b>{TEXT.button}</b> : <Caps keys={[TEXT.space]} />}<span>{gas ? TEXT.toStart : TEXT.toJump}</span></li>}
      {gas && !(touch && walks) && <li>{touch ? <b>{TEXT.runShort}</b> : <Caps keys={['↑']} />}<span>{TEXT.toRun}</span></li>}
      {walks && !touch && <><li><Caps keys={['↓']} /><span>{TEXT.toBack}</span></li><li><Caps keys={['Q', 'E']} /><span>{TEXT.toSlide}</span></li></>}
    </ul>
  );
}
