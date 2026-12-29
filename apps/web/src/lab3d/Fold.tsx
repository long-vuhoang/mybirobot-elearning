/** Tay nắm dưới đáy khung robot trên điện thoại, như kéo rèm. Kéo xuống: khung lập trình thu lại, khung robot mở rộng. Kéo lên: khung lập trình trở lại. Bấm cũng được, vuốt cũng được. */
import { useRef } from 'react';
import { TEXT } from './text.ts';

/** Vuốt quá chừng này px mới tính là vuốt, ít hơn là bấm. */
const SWIPE = 14;
export function Fold({ wide, onWide }: { wide: boolean; onWide(wide: boolean): void }) {
  const from = useRef<number | null>(null), swiped = useRef(false);
  return (
    <button type="button" className="bot-fold" aria-label={wide ? TEXT.showCode : TEXT.showRobot}
      onPointerDown={(event) => { from.current = event.clientY; swiped.current = false; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={({ clientY }) => { if (from.current === null || swiped.current || Math.abs(clientY - from.current) < SWIPE) return; swiped.current = true; onWide(clientY > from.current); }}
      onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }}
      onClick={() => { if (!swiped.current) onWide(!wide); swiped.current = false; }}>
      <svg width={26} height={16} viewBox="0 0 26 16" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={wide ? 'M5 12l8-8 8 8' : 'M5 4l8 8 8-8'} /></svg>
      <span>{wide ? TEXT.showCode : TEXT.showRobot}</span>
    </button>
  );
}
