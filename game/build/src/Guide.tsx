/** Bàn tay làm mẫu: bấm giữ một khối ở khay, kéo sang bàn lắp, thả ra, rồi làm lại từ đầu. Chỉ dừng khi học sinh bấm vào màn hình.
 *  Chỉ là hình, không bấm trúng được và trình đọc màn hình bỏ qua, vì câu hướng dẫn đã có sẵn bằng chữ. */
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

interface Path { x: number; y: number; dx: number; dy: number }
interface Props {
  /** Khối trong khay. */ from(): Element | null; /** Chỗ thả, theo điểm trên màn. */ to(): { x: number; y: number } | null;
  /** Hình khối đi theo tay, vẽ đúng cỡ lúc thả. */ children: ReactNode; /** Lúc ở khay thì hình bằng mấy phần lúc thả. */ small: number;
  onPress(): void;
}
export function Guide({ from, to, children, small, onPress }: Props) {
  const [path, setPath] = useState<Path | null>(null), latest = useRef({ from, to, onPress });
  latest.current = { from, to, onPress };
  useLayoutEffect(() => {
    const measure = (): void => {
      const start = latest.current.from()?.getBoundingClientRect(), end = latest.current.to();
      if (!start?.width || !end) { setPath(null); return; }
      const x = start.left + start.width / 2, y = start.top + start.height / 2;
      setPath({ x, y, dx: end.x - x, dy: end.y - y });
    };
    const body = latest.current.from()?.closest('.lap-body'), watch = new ResizeObserver(measure);
    measure();
    if (body) for (const one of [body, ...body.children]) watch.observe(one);
    // Bấm bằng bàn phím cũng tới đây, dưới dạng click.
    const press = ({ target }: Event): void => { if ((target as Element).closest?.('.lap')) latest.current.onPress(); }, kinds = ['pointerdown', 'click'] as const;
    for (const kind of kinds) window.addEventListener(kind, press, true);
    return () => { watch.disconnect(); for (const kind of kinds) window.removeEventListener(kind, press, true); };
  }, []);
  if (!path) return null;
  return (
    <div className="lap-guide" aria-hidden="true" style={{ left: path.x, top: path.y, '--dx': `${path.dx}px`, '--dy': `${path.dy}px`, '--small': small } as object}>
      <span className="lap-guide-piece">{children}</span>
      <i />
      <svg viewBox="0 0 48 56" width={58} height={68} aria-hidden="true"><path d="M17 27V8a4.500 4.500 0 0 1 9 0v14l12 3.200c4 1.100 6 4 5.500 8L42 43c-.800 6-5 10-11 10h-5c-4 0-7-1.500-9.500-4.700L6 35c-2.500-3.500 1.500-8 5.300-5.200z" /></svg>
    </div>
  );
}
