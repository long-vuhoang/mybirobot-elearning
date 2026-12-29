/** Cửa vào Playground: bấm từ trang nào thì hình robot bước đi cũng hiện ngay, Playground tải và dựng bên dưới. */
import type { Me } from 'contracts';
import { lazy, Suspense, useRef, useState } from 'react';
import { useVoice } from '../data/index.ts';
import { LoadFailed, Walk } from '../shell/index.ts';
import { TEXT } from './text.ts';
import './gate.css';

const LEAST_MS = 700;
/** Kéo theo three.js nên tải riêng. */
const Playground = lazy(() => import('game-play').then(({ Playground: Game }) => ({ default: Game }), () => ({ default: () => <LoadFailed retry={() => location.reload()} /> })));

export function Gate({ me }: { me: Me }) {
  const room = useRef<HTMLDivElement>(null), [covered, setCovered] = useState(false), [open, setOpen] = useState(false), voice = useVoice();
  return (
    <>
      <div ref={room} className="gate-room" inert={!open}>{covered && <Suspense fallback={null}><Playground me={me} /></Suspense>}</div>
      {!open && <Walk room={room} title={TEXT.gate.title(voice)} note={TEXT.gate.note} cover={0} least={LEAST_MS} onCovered={() => setCovered(true)} onDone={() => setOpen(true)} />}
    </>
  );
}
