/** Hướng dẫn cho học sinh mới: mũi tên chạy tới từng chỗ trên Trang chủ. Không biết màn có gì, chỉ tìm những phần tử mang data-tour. */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Button } from 'ui';
import type { Voice } from '../lang/index.ts';
import { Arrow } from './Arrow.tsx';
import { type Placing, place } from './place.ts';
import { TEXT } from './text.ts';
import './tour.css';

const SETTLE_MS = 250;
type Step = (typeof TEXT.steps)[number];
const find = (at: string): HTMLElement | null => [...document.querySelectorAll<HTMLElement>(`[data-tour="${at}"]`)].find((one) => one.getClientRects().length > 0) ?? null;

interface TourProps { voice: Voice; /** Xem hết hoặc bấm Bỏ qua. */ onDone(): void; /** Xem hết rồi chọn đi trang trí robot. */ onDecorate(): void }
export function Tour({ voice, onDone, onDecorate }: TourProps) {
  const [steps, setSteps] = useState<Step[] | null>(null);
  // Trang chủ còn đang tải thì chờ. Trang báo lỗi thì không có gì để chỉ, nên cũng không hiện.
  useEffect(() => {
    if (steps) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Các phần của trang hiện ra không cùng một nhịp. Chờ trang yên rồi mới chốt danh sách, không thì sót chỗ hiện sau.
    const look = (): void => { clearTimeout(timer); if (find('chapters')) timer = setTimeout(() => setSteps(TEXT.steps.filter(({ at }) => find(at))), SETTLE_MS); }, watch = new MutationObserver(look);
    watch.observe(document.body, { childList: true, subtree: true });
    look();
    return () => { clearTimeout(timer); watch.disconnect(); };
  }, [steps]);
  return steps && <Guide steps={steps} voice={voice} onDone={onDone} onDecorate={onDecorate} />;
}

function Guide({ steps, voice, onDone, onDecorate }: { steps: Step[] } & TourProps) {
  const [at, setAt] = useState(0), [placing, setPlacing] = useState<Placing | null>(null), dialog = useRef<HTMLDialogElement>(null), note = useRef<HTMLDivElement>(null), go = useRef<HTMLButtonElement>(null), id = useId();
  const step = steps[at];
  // Hộp thoại của trình duyệt giữ con trỏ bàn phím ở trong và khóa phần phía sau.
  // Phải mở trước khi đo ô chữ ở dưới: hộp còn đóng thì ô chữ đo ra bằng 0, trên điện thoại nó hiện lệch ra ngoài màn.
  useLayoutEffect(() => { const box = dialog.current!; box.showModal(); return () => box.close(); }, []);
  const settle = useCallback((): void => {
    const target = step && find(step.at);
    if (!target) return;
    const { left, top, width, height } = target.getBoundingClientRect(), { offsetWidth, offsetHeight } = note.current!;
    setPlacing(place({ left, top, width, height }, { width: offsetWidth, height: offsetHeight }, { width: document.documentElement.clientWidth, height: window.innerHeight }));
  }, [step]);
  useLayoutEffect(() => {
    // Đổi cỡ cửa sổ thì các phần xếp lại, chỗ đang chỉ có thể trôi khỏi màn.
    const bring = (): void => { if (step) find(step.at)?.scrollIntoView({ block: 'center', behavior: 'instant' }); settle(); };
    bring();
    window.addEventListener('resize', bring);
    window.addEventListener('scroll', settle, true);
    return () => { window.removeEventListener('resize', bring); window.removeEventListener('scroll', settle, true); };
  }, [step, settle]);
  const placed = placing !== null;
  // Ô chữ chưa đặt xong thì còn ẩn, mà phần tử ẩn thì không nhận con trỏ, nên phải chờ placed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: sang chỗ khác thì đưa con trỏ về nút Đã hiểu
  useEffect(() => { if (placed) go.current?.focus({ preventScroll: true }); }, [at, placed]);

  return (
    <dialog ref={dialog} className="tour" aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`} onCancel={(event) => { event.preventDefault(); onDone(); }}>
      {step ? <>
        {placing && <div className="tour-hole" style={placing.hole} />}
        <div ref={note} className="tour-note" style={placing ? { left: placing.note.x, top: placing.note.y } : { visibility: 'hidden' }}>{/* Cỡ chữ lớn phóng cả tọa độ, nên chỉ đặt ở lớp bên trong. */}<div className="scalable">
          <strong id={`${id}-title`}>{step.title(voice)}</strong>
          <p id={`${id}-text`} className="muted">{step.text(voice)}</p>
          <div className="tour-row"><span><span aria-hidden="true">{TEXT.count(at + 1, steps.length)}</span><span className="sr-only">{TEXT.countLabel(at + 1, steps.length)}</span></span><Button kind="quiet" onClick={onDone}>{TEXT.skip}</Button><Button ref={go} onClick={() => setAt(at + 1)}>{TEXT.understood}</Button></div>
        </div></div>
        {placing && <div className="tour-arrow" style={{ left: placing.arrow.x, top: placing.arrow.y }}><Arrow /></div>}
      </> : (
        <div className="tour-end"><div className="tour-note scalable">
          <Arrow />
          <strong id={`${id}-title`}>{TEXT.doneTitle(voice)}</strong>
          <p id={`${id}-text`} className="muted">{TEXT.doneText(voice)}</p>
          <div className="tour-row"><Button kind="quiet" onClick={onDone}>{TEXT.start}</Button><Button ref={go} onClick={onDecorate}>{TEXT.decorate}</Button></div>
        </div></div>
      )}
    </dialog>
  );
}
