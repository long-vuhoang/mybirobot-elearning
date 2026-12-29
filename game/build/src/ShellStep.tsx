/** Bước một: khay khối của chân trái, thẻ thông tin và bản vẽ. Khung 3D nằm ở Build vì bước ba còn dùng lại. */
import { type PointerEvent, useRef, useState } from 'react';
import { Button, Icon } from 'ui';
import { Card } from './Card.tsx';
import { InfoCard } from './InfoCard.tsx';
import { LockIcon } from './icons.tsx';
import { type Link, LINKS } from './parts.ts';
import { Popup } from './Popup.tsx';
import type { ShellCheck, Spots } from './rules.ts';
import { TEXT } from './text.ts';
import type { Workbench } from './workbench.ts';

export function ShellTray({ bench, spots, picked, onPick, onNudge }: { bench: Workbench; spots: Spots; picked: Link | null; onPick(link: Link): void; /** Bàn phím: đưa khối sang chỗ gắn kế tiếp. */ onNudge(link: Link): void }) {
  const finger = useRef<number | null>(null);
  const press = (link: Link) => (event: PointerEvent<HTMLElement>): void => { if (!event.isPrimary) return; event.currentTarget.setPointerCapture(event.pointerId); finger.current = event.pointerId; onPick(link); bench.take(link, event.clientX, event.clientY); };
  const move = (event: PointerEvent): void => { if (event.pointerId === finger.current) bench.drag(event.clientX, event.clientY); };
  const release = (event: PointerEvent): void => { if (event.pointerId !== finger.current) return; finger.current = null; bench.drop(event.clientX, event.clientY); };
  return (
    <aside className="lap-tray scalable">
      <h2>{TEXT.tray('left')}</h2>
      <ul>{LINKS.map((link) => {
        const out = !!spots[link];
        return <li key={link}><button type="button" className="lap-item" data-out={out || undefined} aria-pressed={picked === link} onPointerDown={press(link)} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onClick={({ detail }) => { if (!detail) onNudge(link); }}><img src={bench.pictures[link]} alt="" draggable={false} /><span><b>{TEXT.link(link)}</b><small>{TEXT.motorShort(link)}</small>{out && <span className="sr-only">, {TEXT.onRobot}</span>}</span></button></li>;
      })}</ul>
      <div className="lap-item" data-later=""><span className="lap-pack" aria-hidden="true" /><span><b>{TEXT.battery}</b><small>{TEXT.batteryLater}</small></span><LockIcon /></div>
    </aside>
  );
}

const Prints = ({ bench, hidden }: { bench: Workbench; /** Nằm trong nút đã có tên, trình đọc khỏi đọc thêm. */ hidden?: boolean }) => <>{(['front', 'side'] as const).map((face) => <figure key={face} aria-hidden={hidden}><img src={bench.prints[face]} alt="" draggable={false} /><figcaption>{TEXT.faces[face]}</figcaption></figure>)}</>;
export function ShellCard({ bench, picked, done, kid, onNext }: { bench: Workbench; picked: Link | null; done: boolean; kid: boolean; onNext(): void }) {
  const [open, setOpen] = useState(false), small = useRef<HTMLButtonElement>(null);
  return (
    <Card>
      <InfoCard info={picked ? TEXT.linkInfo(picked) : done ? TEXT.shellDoneInfo : TEXT.shellIntro} kid={kid} />
      {done && <Button onClick={onNext}>{TEXT.toBoards}</Button>}
      <button ref={small} type="button" className="lap-print" data-open={open || undefined} onClick={() => setOpen(true)}><span className="sr-only">{TEXT.zoom}</span><Prints bench={bench} hidden /></button>
      {open && <Popup label={TEXT.blueprint} kind="print" from={() => small.current?.getBoundingClientRect() ?? null} onClose={() => setOpen(false)}>{(close) => <div className="lap-print" data-big=""><Prints bench={bench} /><button type="button" className="icon-button" aria-label={TEXT.close} onClick={() => close()}><Icon name="close" size={22} /></button></div>}</Popup>}
    </Card>
  );
}

/** Bấm Kiểm tra mà chưa đúng: chặn lại, nói khối nào cần xem và gợi ý, không chỉ thẳng chỗ đúng. */
export function ShellReport({ bench, check, from, onClose }: { bench: Workbench; check: ShellCheck; from(): DOMRect | null; onClose(): void }) {
  const title = TEXT.shellWrong(check.mistakes.length + check.missing.length);
  return (
    <Popup label={title} kind="error" from={from} onClose={onClose}>{(close) => (
      <>
        <span className="lap-code">{TEXT.code(TEXT.shellCode)}</span>
        <h2>{title}</h2>
        {check.missing.length > 0 && <p>{TEXT.shellMissing(check.missing)}</p>}
        <ul className="lap-mistakes">{check.mistakes.map((mistake) => <li key={mistake.link}><img src={bench.pictures[mistake.link]} alt="" /><p><b>{TEXT.link(mistake.link)}</b>{TEXT.mistake(mistake)}</p></li>)}</ul>
        {check.mistakes.length > 0 && <p className="muted">{TEXT.redHint}</p>}
        <Button autoFocus onClick={() => close()}>{TEXT.lookAgain}</Button>
      </>
    )}</Popup>
  );
}
