/** Màn chuyển từ lắp ráp sang trang trí: robot vừa lắp bước đi trên đầu thanh tải. Màn trang trí dựng sẵn bên dưới, xong rồi mới hé ra, nên không có lúc nào chớp hay trống. */
import { type RefObject, useEffect, useRef, useState } from 'react';
import { useVoice } from '../../../apps/web/src/data/index.ts';
import { TEXT } from './text.ts';

const WALK = new URL('../pictures/walk.webp', import.meta.url).href;
/** Phủ kín màn cũ mất chừng này, rồi robot đi ít nhất chừng này cho học sinh kịp nhìn, rồi chạy nốt tới đích và mờ đi. */
const COVER_MS = 320, LEAST_MS = 2300, FINISH_MS = 650;
/** Màn mới đứng yên chừng này mới coi là xong: có khung vẽ, và không còn dòng báo đang tải. */
const QUIET_MS = 350;
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Crossing({ room, onCovered, onDone }: { room: RefObject<HTMLElement | null>; /** Đã che kín màn cũ, đổi sang màn mới được. */ onCovered(): void; onDone(): void }) {
  const [phase, setPhase] = useState<'covering' | 'walking' | 'finishing'>('covering'), voice = useVoice(), latest = useRef({ onCovered, onDone });
  latest.current = { onCovered, onDone };
  useEffect(() => {
    const timer = setTimeout(() => { latest.current.onCovered(); setPhase('walking'); }, lessMotion() ? 0 : COVER_MS);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (phase !== 'walking') return;
    const began = performance.now();
    let quietFrom = Infinity;
    const timer = setInterval(() => {
      const now = performance.now(), ready = !!room.current?.querySelector('canvas') && !room.current.querySelector('[role="status"]');
      // Màn mới báo hỏng thì cũng mở ra, để học sinh thấy lời báo và nút thử lại.
      if (room.current?.querySelector('[role="alert"]')) quietFrom = 0; else if (!ready) quietFrom = Infinity; else if (quietFrom === Infinity) quietFrom = now;
      if (now - quietFrom > QUIET_MS && now - began > (lessMotion() ? 0 : LEAST_MS)) setPhase('finishing');
    }, 60);
    return () => clearInterval(timer);
  }, [phase, room]);
  useEffect(() => {
    if (phase !== 'finishing') return;
    const timer = setTimeout(() => latest.current.onDone(), lessMotion() ? 0 : FINISH_MS);
    return () => clearTimeout(timer);
  }, [phase]);
  return (
    <div className="pg-crossing" data-phase={phase} role="status">
      <div><strong>{TEXT.crossing}</strong><span>{TEXT.crossingNote(voice)}</span><div className="pg-road" aria-hidden="true"><i /><b className="pg-walker" style={{ backgroundImage: `url(${WALK})` }} /></div></div>
    </div>
  );
}
