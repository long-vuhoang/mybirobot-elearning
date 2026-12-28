/** Vừa xong bài mới: ngôi sao rơi thẳng từ mép trên xuống chỗ của nó, đường đi chảy dần tới bài kế tiếp, rồi bài đó mới sáng. */
import { type RefObject, useEffect, useLayoutEffect, useState } from 'react';

export type Phase = 'falling' | 'flowing' | 'lit';
/** Chiều cao thanh trên cùng. */
export const TOPBAR = 65;
const FALL_MS = 1000, WAIT_MS = 250, REST_MS = 900;

export const prefersLessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** plays: có ngôi sao mới để diễn hay không. Chọn Bớt chuyển động thì sang thẳng trạng thái cuối. */
export const useArrival = (plays: boolean) => useState<Phase>(() => (plays && !prefersLessMotion() ? 'falling' : 'lit'));

/** flows: có đoạn đường nối tới bài kế tiếp. Bài cuối chương thì không, nên chỉ nghỉ một nhịp rồi sáng bài đầu chương sau.
 *  Phải gọi sau effect cuộn trang, vì độ cao rơi đo từ chỗ ngôi sao đang nằm trên màn. */
export function useFall(phase: Phase, setPhase: (phase: Phase) => void, dropped: RefObject<HTMLElement | null>, scroller: RefObject<HTMLElement | null>, flows: boolean): void {
  useLayoutEffect(() => {
    if (phase !== 'falling') return;
    const star = dropped.current?.querySelector(':scope > .milestone'), box = scroller.current;
    if (!star || !box) { setPhase('lit'); return; }
    // Chỉ đổi độ cao, nên ngôi sao rơi đúng trên trục dọc của chỗ nó sẽ nằm.
    const { bottom } = star.getBoundingClientRect(), height = bottom - Math.max(box.getBoundingClientRect().top, TOPBAR);
    const fall = star.animate([
      { transform: `translateY(${-height}px)`, easing: 'cubic-bezier(.5, 0, .9, .55)' },
      { transform: 'translateY(0) scale(1.14, .84)', offset: 0.66, easing: 'cubic-bezier(.2, .7, .4, 1)' },
      { transform: 'translateY(-16px) scale(.96, 1.05)', offset: 0.82, easing: 'cubic-bezier(.6, 0, .8, .5)' },
      { transform: 'none' },
    ], { duration: FALL_MS, delay: WAIT_MS, fill: 'backwards' });
    fall.onfinish = () => setPhase('flowing');
    return () => { fall.onfinish = null; fall.cancel(); };
  }, [phase, setPhase, dropped, scroller]);
  useEffect(() => {
    if (phase !== 'flowing' || flows) return;
    const rest = setTimeout(() => setPhase('lit'), REST_MS);
    return () => clearTimeout(rest);
  }, [phase, setPhase, flows]);
}

const SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
/** Đang diễn thì khóa cuộn, để ngôi sao và đoạn đường không trôi khỏi màn. Chặn thao tác chứ không ẩn thanh cuộn, vì ẩn thì hình xê ngang. */
export function useScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    const stop = (event: Event): void => { if (event.cancelable) event.preventDefault(); };
    // Phím cách trên nút hay liên kết là để bấm, không phải để cuộn.
    const stopKey = (event: KeyboardEvent): void => { if (SCROLL_KEYS.includes(event.key) && !(event.key === ' ' && (event.target as Element).closest('button, a'))) stop(event); };
    const options = { passive: false } as const;
    window.addEventListener('wheel', stop, options);
    window.addEventListener('touchmove', stop, options);
    window.addEventListener('keydown', stopKey);
    return () => { window.removeEventListener('wheel', stop); window.removeEventListener('touchmove', stop); window.removeEventListener('keydown', stopKey); };
  }, [locked]);
}
