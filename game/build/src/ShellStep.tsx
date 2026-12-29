/** Bước một: khay khối của chân trái và thẻ thông tin. Khung 3D nằm ở Build vì bước ba còn dùng lại. */
import { type PointerEvent, useRef } from 'react';
import { Button, Icon } from 'ui';
import { Blueprint } from './Blueprint.tsx';
import { Card } from './Card.tsx';
import { InfoCard } from './InfoCard.tsx';
import { LockIcon } from './icons.tsx';
import { type Link, LINKS } from './parts.ts';
import { TEXT } from './text.ts';
import type { Workbench } from './workbench.ts';

const TAP = 5;
export function ShellTray({ bench, placed, picked, onPick, onAttach }: { bench: Workbench | null; placed: number; picked: Link | null; onPick(link: Link): void; /** Lắp bằng bàn phím: chọn rồi bấm lần nữa. */ onAttach(): void }) {
  const from = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const press = (link: Link) => (event: PointerEvent<HTMLElement>): void => { if (!event.isPrimary) return; event.currentTarget.setPointerCapture(event.pointerId); from.current = { x: event.clientX, y: event.clientY, moved: false }; if (picked !== link) onPick(link); };
  const move = ({ clientX: x, clientY: y }: PointerEvent): void => { const start = from.current; if (!start) return; start.moved ||= Math.hypot(x - start.x, y - start.y) > TAP; if (start.moved) bench?.drag(x, y); };
  const release = (): void => { if (from.current?.moved) bench?.drop(); from.current = null; };
  return (
    <aside className="lap-tray scalable">
      <h2>{TEXT.tray('left')}</h2>
      <ul>{LINKS.map((link, i) => {
        const done = i < placed;
        return <li key={link}><button type="button" className="lap-item" disabled={done || !bench} data-done={done || undefined} aria-pressed={picked === link} onPointerDown={press(link)} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onClick={({ detail }) => { if (detail) return; if (picked === link) onAttach(); else onPick(link); }}>{bench ? <Blueprint bench={bench} face="side" only={link} /> : <span className="lap-paper" />}<span><b>{TEXT.link(link)}</b><small>{TEXT.motorShort(link)}</small></span>{done && <><Icon name="check" size={20} /><span className="sr-only">{TEXT.done}</span></>}</button></li>;
      })}</ul>
      <div className="lap-item" data-later=""><span className="lap-pack" aria-hidden="true" /><span><b>{TEXT.battery}</b><small>{TEXT.batteryLater}</small></span><LockIcon /></div>
    </aside>
  );
}
export function ShellCard({ bench, picked, done, kid, onNext }: { bench: Workbench | null; picked: Link | null; done: boolean; kid: boolean; onNext(): void }) {
  return (
    <Card>
      <InfoCard info={picked ? TEXT.linkInfo(picked) : done ? TEXT.shellDoneInfo : TEXT.shellIntro} kid={kid} />
      {done && <Button onClick={onNext}>{TEXT.toBoards}</Button>}
      {bench && <figure className="lap-print"><figcaption>{TEXT.blueprint}</figcaption><div><Blueprint bench={bench} face="front" mark={picked} /><Blueprint bench={bench} face="side" mark={picked} /></div></figure>}
    </Card>
  );
}
