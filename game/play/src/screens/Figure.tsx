/** Robot xoay chậm, mang đồ trang trí. Chỉ để ngắm. */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { Arena } from '../arena/Arena.ts';
import type { Dressing } from '../classmates.ts';

export function Figure({ dressing }: { dressing: Dressing }) {
  const box = useRef<HTMLDivElement>(null), arena = useRef<Arena | null>(null);
  // Không có WebGL thì để trống, phần còn lại của màn vẫn dùng được.
  useLayoutEffect(() => { let made: Arena; try { made = new Arena(box.current!, 'show'); } catch { return; } arena.current = made; return () => { arena.current = null; made.dispose(); }; }, []);
  useEffect(() => { const done = (): void => box.current?.removeAttribute('data-loading'); if (arena.current) arena.current.dress(dressing).then(done, done); else done(); }, [dressing]);
  return <div ref={box} className="pg-figure" aria-hidden="true" data-loading />;
}
