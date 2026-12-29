/** Trên điện thoại: thu hình minh họa lại vừa đủ để câu hỏi, hình và lựa chọn cùng nằm trong một màn. Chỉ hình co lại, còn chữ, thanh kéo và lựa chọn giữ nguyên cỡ.
 *  Phải đo vì mỗi loại hình có chữ và thanh kéo riêng quanh nó, CSS không biết phần đó cao bao nhiêu. */
import { type RefObject, useLayoutEffect } from 'react';

const PHONE = matchMedia('(max-width: 720px), (max-height: 500px)');
/** Hình còn cao chừng này thì vẫn dễ nhìn. Phải nhỏ hơn nữa thì dồn khoảng cách trước đã. */
const EASY = 130;
/** Nhỏ hơn mức này thì không còn nhìn ra hình gì, khi đó thà để phần trên cuộn. */
const LEAST = 84;
/** Khối toàn chữ và số, như công thức, thu nhỏ được tới mức này mà vẫn đọc rõ. */
const LEAST_ZOOM = 0.7;

/** Những phần co được: hình vẽ, hoặc cả khối nếu trong đó là các ảnh chồng lên nhau. */
function pictures(second: HTMLElement | SVGElement | null): (HTMLElement | SVGElement)[] {
  if (!second) return [];
  if (['img', 'svg'].includes(second.tagName.toLowerCase())) return [second];
  const drawn = [...second.querySelectorAll('svg')].filter((svg) => getComputedStyle(svg).position !== 'absolute' && svg.getBoundingClientRect().height > LEAST);
  return drawn.length ? drawn : second.querySelector('img') ? [second] : [];
}
function fit(scroller: HTMLElement): void {
  const step = scroller.firstElementChild as HTMLElement | null, next = step?.children[1] as HTMLElement | SVGElement | undefined;
  if (!step) return;
  const second = !next || next.classList.contains('options') ? null : next, all = pictures(second), over = (): number => scroller.scrollHeight - scroller.clientHeight;
  for (const one of all) one.style.maxHeight = '';
  if (second) second.style.zoom = '';
  delete step.dataset.tight;
  if (!PHONE.matches) return;
  /** Hai hình đứng cạnh nhau thì thu cả hai cùng lúc, xếp chồng thì chia đều. Lặp lại để bù phần hình đã chạm mức nhỏ nhất. */
  const shrink = (least: number): void => {
    for (let round = 0; round < 3; round++) {
      const much = over(), able = all.map((one) => ({ one, high: one.getBoundingClientRect().height })).filter(({ high }) => high > least + 1);
      if (much <= 0 || !able.length) return;
      const stacked = new Set(able.map(({ one }) => Math.round(one.getBoundingClientRect().top))).size;
      for (const { one, high } of able) one.style.maxHeight = `${Math.max(least, Math.floor(high - much / stacked))}px`;
    }
  };
  shrink(EASY);
  if (over() <= 0) return;
  step.dataset.tight = '';
  shrink(LEAST);
  // Thanh kéo thì không thu, ngón tay cần chỗ.
  if (over() > 0 && second && !all.length && !second.querySelector('input')) { const high = second.getBoundingClientRect().height; second.style.zoom = String(Math.max(LEAST_ZOOM, (high - over()) / high)); }
}

export function useFit(scroller: RefObject<HTMLElement | null>, index: number): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: sang câu khác thì đo lại từ đầu
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const again = (): void => fit(box);
    again();
    // Khung đổi cỡ khi xoay máy, khi thanh trình duyệt ẩn hiện, và khi dải phản hồi mở ra. Ảnh tải xong mới có chiều cao.
    const size = new ResizeObserver(again);
    size.observe(box);
    box.addEventListener('load', again, true);
    return () => { size.disconnect(); box.removeEventListener('load', again, true); };
  }, [scroller, index]);
}
