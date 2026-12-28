/** Cửa vào bài: thanh tải chạy một nhịp rồi mới mở bài. Mọi đường vào bài đều đi qua đây, kể cả tải lại trang. */
import type { LessonRef } from 'contracts';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { snapSound } from '../../celebrate/index.ts';
import { useMe } from '../../data/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { TEXT } from './text.ts';
import './entry.css';

/** Bài thường tải xong gần như ngay. Vẫn cho thanh chạy đủ một nhịp, nếu không chỉ thấy màn hình chớp một cái. */
const LEAST_MS = 1100;
/** Chạy nốt tới cuối thanh rồi mờ đi. */
const FINISH_MS = 420;
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Entry({ lesson, chapter, hue, onOpen, children }: { lesson: LessonRef; chapter: string; hue: number; /** Màn tải đã đi hẳn, học sinh thấy trọn câu hỏi. */ onOpen(): void; children: ReactNode }) {
  const [phase, setPhase] = useState<'loading' | 'finishing' | 'open'>('loading'), room = useRef<HTMLDivElement>(null);
  const sound = useMe().data?.settings.sound !== 'off', snapped = useRef(false);

  useEffect(() => {
    // Gõ thẳng địa chỉ thì chưa có cú bấm nào, trình duyệt giữ tiếng lại rồi phát ra ở lần bấm sau, nghe rất lạc.
    if (snapped.current || !sound || !navigator.userActivation?.hasBeenActive) return;
    snapped.current = true;
    snapSound();
  }, [sound]);

  useEffect(() => {
    if (phase !== 'loading') return;
    const box = room.current!, began = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Mỗi loại bài tải một kiểu, nên không hỏi từng loại: trong khung có gì hiện ra là đã tải xong.
    const look = (): void => {
      if (!box.childElementCount) return;
      watch.disconnect();
      timer = setTimeout(() => setPhase(lessMotion() ? 'open' : 'finishing'), lessMotion() ? 0 : Math.max(0, LEAST_MS - (performance.now() - began)));
    };
    const watch = new MutationObserver(look);
    watch.observe(box, { childList: true });
    look();
    return () => { watch.disconnect(); clearTimeout(timer); };
  }, [phase]);
  useEffect(() => {
    if (phase !== 'finishing') return;
    const timer = setTimeout(() => setPhase('open'), FINISH_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => { if (phase === 'open') onOpen(); }, [phase, onOpen]);

  return (
    <>
      <div ref={room} className="entry-room" inert={phase !== 'open'}>{children}</div>
      {phase !== 'open' && (
        <div className="entry" data-hue={hue} data-finishing={phase === 'finishing' || undefined} role="progressbar" aria-label={TEXT.opening(lesson.title)}>
          <div className="entry-inner scalable">
            <span className="entry-chapter">{chapter}</span>
            <strong>{lesson.title}</strong>
            <div className="entry-track">
              <i className="entry-fill" />
              <img className="entry-runner" src={pictureUrl(lesson.picture)} alt="" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
