import { useEffect, useState } from 'react';

/** Trình duyệt không báo được lúc rảnh (Safari), hoặc máy bận mãi, thì chờ tối đa chừng này rồi vẫn làm. */
const LONGEST_MS = 1200;

/** Thành true sau khi mọi thứ cần thấy trước đã vẽ ra màn hình và máy đã rảnh. Việc nặng làm sớm hơn thì tranh máy với chính phần đó. */
export function useCalmMoment(shown: boolean): boolean {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    if (!shown) return;
    let frame = 0, idle = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const go = (): void => setCalm(true);
    // Khung hình thứ nhất vẽ phần vừa hiện ra, khung thứ hai là lúc nó đã nằm trên màn.
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => {
      if ('requestIdleCallback' in globalThis) idle = requestIdleCallback(go, { timeout: LONGEST_MS }); else timer = setTimeout(go, 200);
    }); });
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); if (idle) cancelIdleCallback(idle); };
  }, [shown]);
  return calm;
}
