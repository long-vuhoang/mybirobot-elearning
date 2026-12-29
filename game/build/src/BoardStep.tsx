/** Bước hai: khay mạch nằm ngay trong khung lắp ráp, kéo từng khối lên đúng chỗ trống. Đủ hai đầu thì dây tự hiện ra. Thiếu khối vẫn bỏ vào robot được, để học sinh thấy chuyện gì xảy ra. */
import { type PointerEvent, useRef, useState, useSyncExternalStore } from 'react';
import { Button } from 'ui';
import { popSound, shellSound } from '../../../apps/web/src/celebrate/index.ts';
import { Guide } from '../../../apps/web/src/shell/index.ts';
import { Board, BoardPicture, LAYOUTS, pathOf, SIZE } from './boards.tsx';
import { Card } from './Card.tsx';
import { InfoCard } from './InfoCard.tsx';
import { type BoardId, BOARDS } from './parts.ts';
import { type WireKind, wiresOf } from './rules.ts';
import { TEXT } from './text.ts';

/** Thả cách giữa chỗ trống ít hơn chừng này px thì hút vào. */
const NEAR = 46, /** Kéo ít hơn chừng này px thì coi là bấm. */ TAP = 5;
/** Khối làm mẫu: điện đi qua đây đầu tiên. */
const DEMO: BoardId = 'switch';
const NARROW = '(max-width: 760px)';
const useNarrow = (): boolean => useSyncExternalStore((tell) => { const list = matchMedia(NARROW); list.addEventListener('change', tell); return () => list.removeEventListener('change', tell); }, () => matchMedia(NARROW).matches);

export interface Flying { id: BoardId; left: number; top: number; width: number; height: number }
export function BoardStep({ have, wanted, onHave, onBack, onInsert, kid }: { have: readonly BoardId[]; /** Lần bật thử vừa rồi hỏng vì thiếu những khối này. */ wanted: readonly BoardId[]; onHave(have: BoardId[]): void; onBack(): void; /** Bỏ mạch vào robot. Kèm chỗ của từng khối trên màn, để vẽ chúng bay vào. */ onInsert(from: Flying[]): void; kid: boolean }) {
  const narrow = useNarrow(), layout = LAYOUTS[narrow ? 'tall' : 'wide'], area = useRef<HTMLDivElement>(null), grab = useRef<{ id: BoardId; x: number; y: number; moved: boolean } | null>(null);
  const [picked, setPicked] = useState<BoardId | null>(null), [drag, setDrag] = useState<{ id: BoardId; x: number; y: number; scale: number } | null>(null), [note, setNote] = useState<string>(wanted.length ? TEXT.wanted : TEXT.boardPick), [fresh, setFresh] = useState<BoardId | null>(null), [wrong, setWrong] = useState<BoardId | null>(null);
  const [guiding, setGuiding] = useState(!have.length), tray = useRef<HTMLUListElement>(null);
  const waiting = BOARDS.filter((id) => !have.includes(id)), placeOf = (id: BoardId): HTMLElement => area.current!.querySelector<HTMLElement>(`[data-place="${id}"]`)!;
  const put = (id: BoardId): void => { grab.current = null; setDrag(null); setFresh(id); setWrong(null); setPicked(id); setNote(TEXT.boardFits(id)); shellSound(); onHave([...have.filter((one) => one !== id), id]); };
  const refuse = (slot: BoardId): void => { setWrong(slot); setNote(TEXT.boardWrong(slot)); popSound(); };
  const takeOut = (id: BoardId): void => { onHave(have.filter((one) => one !== id)); setPicked(null); setNote(TEXT.boardPick); };

  const press = (id: BoardId) => (event: PointerEvent<HTMLElement>): void => { if (!event.isPrimary) return; event.currentTarget.setPointerCapture(event.pointerId); grab.current = { id, x: event.clientX, y: event.clientY, moved: false }; setPicked(id); setWrong(null); };
  const near = (id: BoardId, x: number, y: number): boolean => { const box = placeOf(id).getBoundingClientRect(); return Math.hypot(x - box.left - box.width / 2, y - box.top - box.height / 2) < NEAR; };
  const move = ({ clientX: x, clientY: y }: PointerEvent): void => {
    const now = grab.current;
    if (!now || (!now.moved && Math.hypot(x - now.x, y - now.y) < TAP)) return;
    now.moved = true;
    if (!have.includes(now.id) && near(now.id, x, y)) { put(now.id); return; }
    setDrag({ id: now.id, x, y, scale: area.current!.clientWidth / layout.wide });
  };
  const release = ({ clientX: x, clientY: y }: PointerEvent): void => {
    const now = grab.current;
    grab.current = null;
    setDrag(null);
    if (!now?.moved) return;
    // Khối đã lắp mà kéo ra khỏi chỗ thì về khay.
    if (have.includes(now.id)) { if (!near(now.id, x, y)) takeOut(now.id); return; }
    const under = waiting.find((id) => { const { left, right, top, bottom } = placeOf(id).getBoundingClientRect(); return x > left && x < right && y > top && y < bottom; });
    if (under && under !== now.id) refuse(under);
  };
  const cancel = (): void => { grab.current = null; setDrag(null); }, hands = (id: BoardId) => ({ onPointerDown: press(id), onPointerMove: move, onPointerUp: release, onPointerCancel: cancel });
  /** Cách thứ hai, cho bàn phím và trình đọc màn hình: chọn khối ở khay rồi bấm vào chỗ trống. */
  const pressSlot = (id: BoardId): void => { if (have.includes(id)) { setPicked(id); return; } if (!picked || have.includes(picked)) { setNote(TEXT.boardPick); return; } if (picked === id) put(id); else refuse(id); };
  const insert = (): void => onInsert(have.map((id) => { const { left, top, width, height } = placeOf(id).getBoundingClientRect(); return { id, left, top, width, height }; }));
  const demoSpot = (): { x: number; y: number } => { const { left, top, width, height } = placeOf(DEMO).getBoundingClientRect(); return { x: left + width / 2, y: top + height / 2 }; };
  const trayScale = (id: BoardId): number => (narrow || window.innerHeight <= 500 ? (id === 'brain' ? 0.3 : 0.42) : id === 'brain' ? 0.46 : 0.62);
  const share = (value: number, all: number): string => `${(100 * value) / all}%`;
  const kinds = Object.entries(TEXT.wires) as [WireKind, string][];

  return (
    <>
      <section className="lap-desk" aria-label={TEXT.boardArea}>
        <p className="lap-say" role="status">{note}</p>
        <div className="lap-area"><div ref={area} style={{ '--ratio': layout.wide / layout.high, aspectRatio: `${layout.wide} / ${layout.high}` } as object}>
          <svg viewBox={`0 0 ${layout.wide} ${layout.high}`} aria-hidden="true">
            {wiresOf(have).map(({ from, to, kind }) => { const path = pathOf(layout, from, to); return <g key={path} className="lap-wire" data-kind={kind} data-fresh={(fresh && (from === fresh || to === fresh)) || undefined}><path d={path} pathLength={1} data-shade="" /><path d={path} pathLength={1} /></g>; })}
            <circle cx={layout.battery[0]} cy={layout.battery[1]} r={13} className="lap-end" /><text x={layout.battery[0]} y={layout.battery[1] - 24} className="lap-word">{TEXT.fromBattery}</text>
            <circle cx={layout.motors[0]} cy={layout.motors[1]} r={10} className="lap-end" data-kind="can" /><text x={layout.motors[0] + 10} y={layout.motors[1] + 32} className="lap-word">{TEXT.motors}</text>
            {BOARDS.map((id) => { const [x, y] = layout.at[id], [w, h] = SIZE[id]; return <g key={id} transform={`translate(${x} ${y})`}>{have.includes(id) ? <g opacity={drag?.id === id ? 0.25 : 1}><Board id={id} /></g> : <g className="lap-slot" data-wrong={wrong === id || undefined} data-wanted={wanted.includes(id) || undefined}><rect width={w} height={h} rx={12} /></g>}</g>; })}
          </svg>
          {BOARDS.map((id) => { const [x, y] = layout.at[id], [w, h] = SIZE[id], here = have.includes(id); return <button key={id} type="button" className="lap-place" data-place={id} data-here={here || undefined} data-picked={(here && picked === id) || undefined} aria-label={here ? TEXT.board[id].short : TEXT.slot(id)} style={{ left: share(x, layout.wide), top: share(y, layout.high), width: share(w, layout.wide), height: share(h, layout.high) }} onClick={() => pressSlot(id)} {...(here ? hands(id) : {})}>{!here && <span>{TEXT.board[id].hint}</span>}</button>; })}
        </div></div>
        <div className="lap-boards" role="group" aria-label={TEXT.boardTray}><ul ref={tray}>{waiting.map((id) => <li key={id}><button type="button" data-board={id} aria-pressed={picked === id} data-gone={drag?.id === id || undefined} {...hands(id)} onClick={() => setPicked(id)}><BoardPicture id={id} scale={trayScale(id)} /><span className="sr-only">{TEXT.board[id].short}</span></button></li>)}</ul>{!waiting.length && <p>{TEXT.boardTrayEmpty}</p>}</div>
        <div className="lap-foot"><Button kind="quiet" onClick={onBack}>{TEXT.back}</Button><span>{waiting.length > 0 && have.length > 0 && TEXT.boardCount(have.length)}</span><Button kind={waiting.length ? 'quiet' : 'primary'} disabled={!have.length} onClick={insert}>{TEXT.insert}</Button></div>
      </section>
      <Card>
        <InfoCard info={picked ? TEXT.board[picked] : TEXT.boardIntro} kid={kid} />
        {picked && have.includes(picked) && <Button kind="quiet" onClick={() => takeOut(picked)}>{TEXT.boardOut(picked)}</Button>}
        <ul className="lap-legend">{kinds.map(([kind, name]) => <li key={kind}><i data-kind={kind} />{name}</li>)}</ul>
      </Card>
      {guiding && <Guide key={String(narrow)} how="drag" screen=".lap" from={() => tray.current?.querySelector(`[data-board="${DEMO}"] svg`) ?? null} to={demoSpot} small={0.8} onPress={() => setGuiding(false)}><BoardPicture id={DEMO} scale={trayScale(DEMO) / 0.8} /></Guide>}
      {drag && <div className="lap-dragged" style={{ left: drag.x, top: drag.y }}><BoardPicture id={drag.id} scale={drag.scale} /></div>}
    </>
  );
}
