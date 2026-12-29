/** Tay nắm dưới đáy khung robot trên điện thoại, như kéo rèm: cuốn lên thì khung robot gọn lại còn hàng nút, kéo xuống thì mở ra. Bấm cũng được, vuốt cũng được. */
import { useRef } from 'react';
import { TEXT } from './text.ts';

/** Vuốt quá chừng này px mới tính là vuốt, ít hơn là bấm. */
const SWIPE = 14;
export function Fold({ folded, onFold }: { folded: boolean; onFold(folded: boolean): void }) {
  const from = useRef<number | null>(null), swiped = useRef(false);
  return (
    <button type="button" className="bot-fold" aria-expanded={!folded} aria-label={folded ? TEXT.unfold : TEXT.fold}
      onPointerDown={(event) => { from.current = event.clientY; swiped.current = false; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={({ clientY }) => { if (from.current === null || swiped.current || Math.abs(clientY - from.current) < SWIPE) return; swiped.current = true; onFold(clientY < from.current); }}
      onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }}
      onClick={() => { if (!swiped.current) onFold(!folded); swiped.current = false; }}>
      <svg width={26} height={16} viewBox="0 0 26 16" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={folded ? 'M5 4l8 8 8-8' : 'M5 12l8-8 8 8'} /></svg>
    </button>
  );
}
