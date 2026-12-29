/** Bàn tay làm mẫu, lặp mãi tới khi học sinh bấm vào màn hình. drag: bấm giữ một khối, kéo sang chỗ khác, thả ra. tap: bấm vào một thứ, rồi bấm vào chỗ khác, như chọn màu rồi tô.
 *  Chỉ là hình, không bấm trúng được và trình đọc màn hình bỏ qua, vì câu hướng dẫn đã có sẵn bằng chữ. */
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import './guide.css';

/** Bàn tay trắng dùng ở mọi chỗ hướng dẫn, để học sinh chỉ phải quen một hình. Đầu ngón trỏ ở HAND_TIP, tính từ góc trên trái. */
export const Hand = () => <svg className="guide-hand" viewBox="0 0 48 56" width={58} height={68} aria-hidden="true"><path d="M17 27V8a4.500 4.500 0 0 1 9 0v14l12 3.200c4 1.100 6 4 5.500 8L42 43c-.800 6-5 10-11 10h-5c-4 0-7-1.500-9.500-4.700L6 35c-2.500-3.500 1.500-8 5.300-5.200z" /></svg>;

interface Path { x: number; y: number; dx: number; dy: number }
interface Props {
  how: 'drag' | 'tap';
  /** Cả màn, dạng bộ chọn CSS. Bấm vào đâu trong đó cũng là dừng. */ screen: string;
  /** Khối trong khay. */ from(): Element | null; /** Chỗ thả, theo điểm trên màn. */ to(): { x: number; y: number } | null;
  /** Hình đi theo tay, vẽ đúng cỡ lúc thả. */ children: ReactNode; /** Lúc ở khay thì hình bằng mấy phần lúc thả. */ small: number;
  onPress(): void;
}
export function Guide({ how, screen, from, to, children, small, onPress }: Props) {
  const [path, setPath] = useState<Path | null>(null), latest = useRef({ from, to, onPress });
  latest.current = { from, to, onPress };
  useLayoutEffect(() => {
    const measure = (): void => {
      const start = latest.current.from()?.getBoundingClientRect(), end = latest.current.to();
      if (!start?.width || !end) { setPath(null); return; }
      const x = start.left + start.width / 2, y = start.top + start.height / 2;
      setPath({ x, y, dx: end.x - x, dy: end.y - y });
    };
    const watch = new ResizeObserver(measure);
    measure();
    // Khung bên cạnh đổi cỡ cũng làm chỗ bấm dời đi, nên theo dõi mọi khung từ khối đó ra tới cả màn.
    for (let one = latest.current.from(); one && !one.matches(screen); one = one.parentElement) for (const beside of one.parentElement?.children ?? []) watch.observe(beside);
    // Bấm bằng bàn phím cũng tới đây, dưới dạng click.
    const press = ({ target }: Event): void => { if ((target as Element).closest?.(screen)) latest.current.onPress(); }, kinds = ['pointerdown', 'click'] as const;
    for (const kind of kinds) window.addEventListener(kind, press, true);
    return () => { watch.disconnect(); for (const kind of kinds) window.removeEventListener(kind, press, true); };
  }, [screen]);
  if (!path) return null;
  return (
    <div className="guide" data-how={how} aria-hidden="true" style={{ left: path.x, top: path.y, '--dx': `${path.dx}px`, '--dy': `${path.dy}px`, '--small': small } as object}>
      <span className="guide-piece">{children}</span>
      <i />
      <Hand />
    </div>
  );
}
