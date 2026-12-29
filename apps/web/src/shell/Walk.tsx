/** Màn chờ có robot bước đi trên đầu thanh tải. Màn mới dựng sẵn bên dưới, xong rồi mới hé ra, nên không có lúc nào chớp, trống hay khựng.
 *  Màn mới còn đang tải thì đặt data-loading ở đâu đó bên trong nó. */
import { type RefObject, useEffect, useRef, useState } from 'react';
import './walk.css';

const STRIP = new URL('./walk.webp', import.meta.url).href;
const FINISH_MS = 650;
/** Màn mới đứng yên chừng này mới coi là xong. */
const QUIET_MS = 200;
/** Mạng chậm thì không giữ mãi: mở ra để học sinh thấy tiến độ tải của chính màn đó. */
const PATIENCE_MS = 8000;
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Lấy hình về trước, để lúc cần là có robot ngay. */
export const warmWalker = (): void => { new Image().src = STRIP; };
/** Robot bước tại chỗ. Hình là dải 24 khung xếp ngang, xem apps/web/tests/walk-picture.ts. */
export const Walker = () => <b className="walk-robot" aria-hidden="true"><i style={{ backgroundImage: `url(${STRIP})` }} /></b>;

interface Props {
  room: RefObject<HTMLElement | null>; title: string; note: string;
  /** Phủ kín màn cũ mất chừng này. 0 là phủ ngay. */ cover: number; /** Robot đi ít nhất chừng này cho học sinh kịp nhìn. */ least: number;
  /** Đã che kín, đổi sang màn mới được. */ onCovered(): void; onDone(): void;
}
export function Walk({ room, title, note, cover, least, onCovered, onDone }: Props) {
  const [phase, setPhase] = useState<'covering' | 'walking' | 'finishing'>('covering'), latest = useRef({ onCovered, onDone });
  latest.current = { onCovered, onDone };
  useEffect(() => {
    // Chờ màn này lên hình và robot bắt đầu bước rồi mới dựng màn mới, vì lúc dựng thì trang chính bận.
    let second = 0;
    const timer = setTimeout(() => { setPhase('walking'); second = requestAnimationFrame(() => { second = requestAnimationFrame(() => latest.current.onCovered()); }); }, lessMotion() ? 0 : cover);
    return () => { clearTimeout(timer); cancelAnimationFrame(second); };
  }, [cover]);
  useEffect(() => {
    if (phase !== 'walking') return;
    const began = performance.now();
    let quietFrom = Infinity;
    const timer = setInterval(() => {
      const now = performance.now(), ready = !!room.current?.querySelector('main') && !room.current.querySelector('[data-loading]');
      // Màn mới báo hỏng thì cũng mở ra, để học sinh thấy lời báo và nút thử lại.
      if (room.current?.querySelector('[role="alert"]') || now - began > PATIENCE_MS) quietFrom = 0; else if (!ready) quietFrom = Infinity; else if (quietFrom === Infinity) quietFrom = now;
      if (now - quietFrom > QUIET_MS && now - began > (lessMotion() ? 0 : least)) setPhase('finishing');
    }, 60);
    return () => clearInterval(timer);
  }, [phase, room, least]);
  useEffect(() => {
    if (phase !== 'finishing') return;
    const timer = setTimeout(() => latest.current.onDone(), lessMotion() ? 0 : FINISH_MS);
    return () => clearTimeout(timer);
  }, [phase]);
  return (
    <div className="walk" data-phase={phase} data-fade={cover > 0 || undefined} role="status">
      <div><strong>{title}</strong><span>{note}</span><div className="walk-road" aria-hidden="true"><p><i /></p><span><Walker /></span></div></div>
    </div>
  );
}
