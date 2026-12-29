/** Học hết lộ trình thì mời vào Playground, đúng một lần. Hiện trên Trang chủ hoặc Lộ trình, sau khi hoạt cảnh xong bài đã chạy xong. */
import type { Me } from 'contracts';
import { useEffect, useRef, useState } from 'react';
import { Button } from 'ui';
import { useLocation } from 'wouter';
import { unlockSound } from '../celebrate/index.ts';
import { useMarkSeen, usePlaygroundLock, useVoice } from '../data/index.ts';
import { pictureUrl } from '../pictures/index.ts';
import { TEXT } from './text.ts';
import './invite.css';

/** Ở Lộ trình phải chờ sao rơi, đường chảy và bài mới sáng xong, khoảng 2,4 giây, để hộp mời không che mất. */
const WAIT_MS = { home: 1200, path: 3200 };
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Invite({ me }: { me: Me }) {
  const lock = usePlaygroundLock(me.class!.level), wanted = !!lock?.open && !me.seen.includes('playground'), [open, setOpen] = useState(false), box = useRef<HTMLDialogElement>(null), markSeen = useMarkSeen(), voice = useVoice(), [, navigate] = useLocation();
  useEffect(() => {
    if (!wanted) return;
    const timer = setTimeout(() => setOpen(true), lessMotion() ? 0 : WAIT_MS[location.pathname === '/lo-trinh' ? 'path' : 'home']);
    return () => clearTimeout(timer);
  }, [wanted]);
  const sound = me.settings.sound !== 'off';
  // biome-ignore lint/correctness/useExhaustiveDependencies: chỉ kêu lúc hộp mở ra, đổi cài đặt sau đó thì không kêu lại
  useEffect(() => { if (!open || !wanted) return; box.current?.showModal(); if (sound && navigator.userActivation?.hasBeenActive !== false) unlockSound(); }, [open, wanted]);
  if (!open || !wanted) return null;
  const later = (): void => markSeen('playground');
  // Nhớ ngay lúc bấm Esc: sự kiện close tới sau khi hộp đã khuất, tải lại trang đúng lúc đó là bị mời lần nữa.
  return (
    <dialog ref={box} className="invite" aria-labelledby="invite-title" onCancel={later} onClose={later}>
      <img src={pictureUrl('robot')} alt="" width={170} height={170} />
      <h2 id="invite-title">{TEXT.invite.title(voice)}</h2>
      <p>{TEXT.invite.ask(voice)}</p>
      <div><Button autoFocus onClick={() => { markSeen('playground'); navigate('/playground'); }}>{TEXT.invite.yes}</Button><Button kind="quiet" onClick={later}>{TEXT.invite.later}</Button></div>
    </dialog>
  );
}
