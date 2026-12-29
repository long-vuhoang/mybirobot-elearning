/** Nút mở tràn màn hình, chỉ hiện trên máy cảm ứng đang nằm ngang, hoặc khi đang tràn màn để còn đường ra.
 *  Android và iPad có lệnh mở. Safari trên iPhone không cho trang web gọi lệnh đó, chỉ tự giấu thanh địa chỉ khi trang được vuốt lên. Nên ở iPhone, màn nào không cuộn được thì tạm cho cuộn, và chỉ cho học sinh vuốt. */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Icon, IconButton } from 'ui';
import { TEXT } from './text.ts';
import './fullscreen.css';

const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?(): void }, page = document as Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?(): void };
const HAS_COMMAND = !!(root.requestFullscreen ?? root.webkitRequestFullscreen);
/** Mở từ Màn hình chính thì vốn đã không có thanh nào. */
const INSTALLED = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !document.fullscreenElement;
const isFull = (): boolean => !!(page.fullscreenElement ?? page.webkitFullscreenElement);
const open = (): void => { void (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined) : root.webkitRequestFullscreen?.()); };
const close = (): void => { if (isFull()) void (page.exitFullscreen ? page.exitFullscreen().catch(() => undefined) : page.webkitExitFullscreen?.()); };

const sideways = matchMedia('(orientation: landscape) and (pointer: coarse)');
const watch = (tell: () => void): (() => void) => { const names = ['fullscreenchange', 'webkitfullscreenchange']; sideways.addEventListener('change', tell); for (const name of names) document.addEventListener(name, tell); return () => { sideways.removeEventListener('change', tell); for (const name of names) document.removeEventListener(name, tell); }; };

/** Màn nào còn đang có nút. Sang màn không có nút thì tự thoát, để không ai bị kẹt trong chế độ tràn màn. */
let shown = 0;
export function FullScreenButton({ swipes = false, className }: { /** Màn này đứng yên một chỗ, nên iPhone cần lớp vuốt. Trang vốn cuộn được thì Safari tự giấu thanh địa chỉ. */ swipes?: boolean; className?: string }) {
  const full = useSyncExternalStore(watch, isFull), wide = useSyncExternalStore(watch, () => sideways.matches), [asking, setAsking] = useState(false);
  useEffect(() => { shown++; return () => { shown--; setTimeout(() => { if (!shown) { close(); delete root.dataset.tall; } }); }; }, []);
  // Dựng máy lên thì trả trang về như cũ.
  useEffect(() => { if (!wide) { setAsking(false); delete root.dataset.tall; } }, [wide]);
  if (INSTALLED || (!full && (!wide || (!HAS_COMMAND && !swipes)))) return null;
  return (
    <>
      <IconButton className={className} data-full={full || undefined} label={full ? TEXT.full.close : TEXT.full.open} onClick={() => (full ? close() : HAS_COMMAND ? open() : setAsking(true))}>
        <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={full ? 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6' : 'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6'} /></svg>
      </IconButton>
      {asking && <Swipe onDone={() => setAsking(false)} />}
    </>
  );
}

/** Cuộn được chừng này thì Safari đã giấu thanh địa chỉ. */
const ENOUGH = 60;
function Swipe({ onDone }: { onDone(): void }) {
  const latest = useRef(onDone);
  latest.current = onDone;
  useEffect(() => {
    // Trang phải cao hơn màn thì mới vuốt được. Màn đang mở ghim lại một chỗ, xem [data-tall] trong css của từng màn.
    root.dataset.tall = '';
    window.scrollTo(0, 0);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const move = (): void => { if (window.scrollY > ENOUGH) { clearTimeout(timer); timer = setTimeout(() => latest.current(), 250); } };
    window.addEventListener('scroll', move, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener('scroll', move); };
  }, []);
  return (
    <div className="full-swipe" role="dialog" aria-label={TEXT.full.open}>
      <IconButton className="full-close" autoFocus label={TEXT.full.cancel} onClick={onDone}><Icon name="close" size={22} /></IconButton>
      <svg width={64} height={64} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20V5M5.500 11.500 12 5l6.500 6.500" /></svg>
      <strong>{TEXT.full.swipe}</strong>
      <p>{TEXT.full.install}</p>
    </div>
  );
}
