/** Bảng nổi giữa màn, lớn dần lên từ chỗ from rồi thu về đó khi đóng. Bấm ra ngoài hoặc phím Esc là đóng. */
import { type ReactNode, useLayoutEffect, useRef } from 'react';

const OPEN_MS = 380, CLOSE_MS = 240;
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Hộp thu nhỏ nằm ở chỗ small. big là chỗ của hộp khi đã mở hẳn. */
const shrunk = (small: DOMRect | null, big: DOMRect): Keyframe => (small?.width ? { transform: `translate(${small.left + small.width / 2 - big.left - big.width / 2}px, ${small.top + small.height / 2 - big.top - big.height / 2}px) scale(${Math.max(0.05, small.width / big.width)})`, opacity: 0.3 } : { transform: 'scale(.4)', opacity: 0 });
/** Thu hộp về rồi mới làm việc then. */
export type Close = (then?: () => void) => void;

export function Popup({ label, kind, from, onClose, children }: { label: string; kind: 'print' | 'error' | 'info'; /** Lớn lên từ đâu trên màn. null: từ giữa. */ from(): DOMRect | null; onClose(): void; children(close: Close): ReactNode }) {
  const box = useRef<HTMLDialogElement>(null), leaving = useRef(false), start = useRef(from);
  useLayoutEffect(() => {
    const dialog = box.current!;
    dialog.showModal();
    if (!lessMotion()) dialog.animate([shrunk(start.current(), dialog.getBoundingClientRect()), { transform: 'none', opacity: 1 }], { duration: OPEN_MS, easing: 'cubic-bezier(.2, 1.25, .4, 1)' });
  }, []);
  const close: Close = (then) => {
    if (leaving.current) return;
    leaving.current = true;
    const end = (): void => { onClose(); then?.(); };
    if (lessMotion()) { end(); return; }
    void box.current!.animate([{ transform: 'none', opacity: 1 }, shrunk(start.current(), box.current!.getBoundingClientRect())], { duration: CLOSE_MS, easing: 'ease-in', fill: 'forwards' }).finished.then(end, end);
  };
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: phím Esc đã đóng hộp thoại
    <dialog ref={box} className="lap-popup" data-kind={kind} aria-label={label} onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div>{children(close)}</div>
    </dialog>
  );
}
