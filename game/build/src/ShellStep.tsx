/** Bước một: khay khối của chân trái, thẻ thông tin và bản vẽ. Khung 3D nằm ở Build vì bước ba còn dùng lại. */
import { type PointerEvent, useRef, useState } from 'react';
import { Button, Icon } from 'ui';
import { Guide } from '../../../apps/web/src/shell/index.ts';
import { Card } from './Card.tsx';
import { InfoCard } from './InfoCard.tsx';
import { isMotor, kindOf, LINKS, MOTOR_PIECES, type MotorKind, type MotorPiece, type Piece } from './parts.ts';
import { Popup } from './Popup.tsx';
import type { ShellCheck, Spots } from './rules.ts';
import { TEXT } from './text.ts';
import type { Workbench } from './workbench.ts';

const KINDS: readonly MotorKind[] = ['rs02', 'rs00', 'rs05'];
export function ShellTray({ bench, locked, spots, picked, onPick, onNudge, onReturn }: { bench: Workbench; /** Đã kiểm tra đạt: không tháo ra lắp vào nữa. */ locked: boolean; spots: Spots; picked: Piece | null; onPick(piece: Piece): void; /** Bàn phím: đưa mảnh sang chỗ gắn kế tiếp. */ onNudge(piece: Piece): void; /** Trả hết động cơ loại này về khay. */ onReturn(kind: MotorKind): void }) {
  const finger = useRef<number | null>(null), tray = useRef<HTMLElement>(null), [guiding, setGuiding] = useState(!Object.keys(spots).length);
  /** Chỉ thả vào vùng hông robot, không trỏ vào khớp nào: tìm đúng chỗ là việc của học sinh. */
  const demoSpot = (): { x: number; y: number } | null => { const box = tray.current?.parentElement?.querySelector('.lap-stage')?.getBoundingClientRect(); return box ? { x: box.left + box.width / 2, y: box.top + box.height * 0.45 } : null; };
  const move = (event: PointerEvent): void => { if (event.pointerId === finger.current) bench.drag(event.clientX, event.clientY); };
  const release = (event: PointerEvent): void => { if (event.pointerId !== finger.current) return; finger.current = null; bench.drop(event.clientX, event.clientY); };
  /** piece: mảnh sẽ lấy ra. Động cơ cùng loại thì lấy cái còn trong khay trước. */
  const hands = (piece: Piece) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>): void => { if (!event.isPrimary) return; event.currentTarget.setPointerCapture(event.pointerId); finger.current = event.pointerId; onPick(piece); bench.take(piece, event.clientX, event.clientY, event.pointerType === 'touch'); },
    onPointerMove: move, onPointerUp: release, onPointerCancel: release,
    onClick: ({ detail }: { detail: number }): void => { if (!detail) onNudge(piece); },
  });
  return (
    <>
    <aside ref={tray} className="lap-tray scalable" inert={locked} data-locked={locked || undefined}>
      <h2>{TEXT.tray('left')}</h2>
      <h3>{TEXT.motors3}</h3>
      <ul className="lap-motors">{KINDS.map((kind) => {
        const all = MOTOR_PIECES.filter((piece) => kindOf(piece) === kind), rest = all.filter((piece) => !spots[piece]), next = rest[0] ?? (picked && all.includes(picked as MotorPiece) ? (picked as MotorPiece) : all[0]!);
        return <li key={kind}><button type="button" className="lap-item" data-kind={kind} data-out={!rest.length || undefined} aria-pressed={!!picked && isMotor(picked) && kindOf(picked) === kind} {...hands(next)}
          onClick={({ detail }) => { if (detail) return; if (rest.length) onNudge(rest[0]!); else onReturn(kind); }}
          onKeyDown={(event) => { const mine = all.find((piece) => piece === picked && spots[piece]) ?? [...all].reverse().find((piece) => spots[piece]); if (event.key !== 'ArrowDown' || !mine) return; event.preventDefault(); onNudge(mine); }}><img src={bench.pictures[kind]} alt="" draggable={false} /><b>{TEXT.motorShort(kind)}</b><small>{TEXT.left(rest.length)}</small><span className="sr-only">. {TEXT.motorKeys}</span></button></li>;
      })}</ul>
      <h3>{TEXT.shells}</h3>
      <ul>{LINKS.map((link) => {
        const out = !!spots[link];
        return <li key={link}><button type="button" className="lap-item" data-link={link} data-out={out || undefined} aria-pressed={picked === link} {...hands(link)}><img src={bench.pictures[link]} alt="" draggable={false} /><span><b>{TEXT.piece(link)}</b><small>{TEXT.need(link)}</small>{out && <span className="sr-only">, {TEXT.onRobot}</span>}</span></button></li>;
      })}</ul>
    </aside>
    {/* Đứng sau khay: lúc nó đo chỗ thì khay phải nằm trong trang rồi. */}
    {guiding && <Guide how="drag" screen=".lap" from={() => tray.current?.querySelector(`[data-link="${LINKS[0]}"] img`) ?? null} to={demoSpot} small={0.6} onPress={() => setGuiding(false)}><img src={bench.pictures[LINKS[0]!]} alt="" className="lap-demo" /></Guide>}
    </>
  );
}

const Prints = ({ bench, hidden }: { bench: Workbench; /** Nằm trong nút đã có tên, trình đọc khỏi đọc thêm. */ hidden?: boolean }) => <>{(['front', 'side'] as const).map((face) => <figure key={face} aria-hidden={hidden}><img src={bench.prints[face]} alt="" draggable={false} /><figcaption>{TEXT.faces[face]}</figcaption></figure>)}</>;
export function ShellCard({ phone, bench, picked, done, kid, onNext }: { phone: boolean; bench: Workbench; picked: Piece | null; done: boolean; kid: boolean; onNext(): void }) {
  const [open, setOpen] = useState(false), [reading, setReading] = useState(false), small = useRef<HTMLButtonElement>(null), about = useRef<HTMLButtonElement>(null), info = <InfoCard info={picked ? TEXT.info(picked) : done ? TEXT.shellDoneInfo : TEXT.shellIntro} kid={kid} />;
  return (
    <Card>
      {!phone && info}
      {done && <Button onClick={onNext}>{TEXT.toBoards}</Button>}
      <button ref={small} type="button" className="lap-print" data-open={open || undefined} onClick={() => setOpen(true)}><span className="sr-only">{TEXT.zoom}</span><Prints bench={bench} hidden /></button>
      {phone && <button ref={about} type="button" className="lap-about" onClick={() => setReading(true)}>{TEXT.about(picked)}</button>}
      {reading && <Popup label={TEXT.about(picked)} kind="info" from={() => about.current?.getBoundingClientRect() ?? null} onClose={() => setReading(false)}>{(close) => <>{info}<Button autoFocus onClick={() => close()}>{TEXT.close}</Button></>}</Popup>}
      {open && <Popup label={TEXT.blueprint} kind="print" from={() => small.current?.getBoundingClientRect() ?? null} onClose={() => setOpen(false)}>{(close) => <div className="lap-print" data-big=""><Prints bench={bench} /><button type="button" className="icon-button" aria-label={TEXT.close} onClick={() => close()}><Icon name="close" size={22} /></button></div>}</Popup>}
    </Card>
  );
}

/** Bảng lỗi kể nhiều nhất chừng này mảnh, dài quá thì học sinh không đọc. Sửa xong kiểm tra lại sẽ thấy phần còn lại. */
const MOST = 4;
/** Bấm Kiểm tra mà chưa đúng: chặn lại, nói mảnh nào cần xem và gợi ý, không chỉ thẳng chỗ đúng. */
export function ShellReport({ bench, check, from, onClose }: { bench: Workbench; check: ShellCheck; from(): DOMRect | null; onClose(): void }) {
  const title = TEXT.shellWrong(check.mistakes.length + check.missing.length), more = check.mistakes.length - MOST;
  return (
    <Popup label={title} kind="error" from={from} onClose={onClose}>{(close) => (
      <>
        <span className="lap-code">{TEXT.code(TEXT.shellCode)}</span>
        <h2>{title}</h2>
        {check.missing.length > 0 && <p>{TEXT.shellMissing(check.missing)}</p>}
        <ul className="lap-mistakes">{check.mistakes.slice(0, MOST).map((mistake) => <li key={mistake.piece}><img src={bench.pictures[isMotor(mistake.piece) ? kindOf(mistake.piece) : mistake.piece]} alt="" /><p><b>{TEXT.piece(mistake.piece)}</b>{TEXT.mistake(mistake)}</p></li>)}</ul>
        {more > 0 && <p>{TEXT.shellMore(more)}</p>}
        {check.mistakes.length > 0 && <p className="muted">{TEXT.redHint}</p>}
        <Button autoFocus onClick={() => close()}>{TEXT.lookAgain}</Button>
      </>
    )}</Popup>
  );
}
