/** Khung mô tả một bài: hình động minh họa, bài để làm gì, học xong làm được gì. Hiện khi rê chuột, chạm, hoặc chọn bằng bàn phím. */
import type { LessonRef } from 'contracts';
import { useLayoutEffect, useRef, useState } from 'react';
import { useVoice } from '../../data/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { TEXT } from './text.ts';

/** Chiều cao thanh trên cùng. */
const TOPBAR = 65;
export const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Chỉ tải hình động khi khung mở ra. GIF không dừng được, nên ai chọn Bớt chuyển động thì xem hình tĩnh. */
function Demo({ lesson: { demo, picture } }: { lesson: LessonRef }) {
  const [broken, setBroken] = useState(false), moving = demo && !broken && !lessMotion();
  if (!moving) return <div className="brief-media" data-still><img src={pictureUrl(picture)} alt="" /></div>;
  return (
    <div className="brief-media" aria-hidden="true">
      {/\.(mp4|webm)$/.test(demo) ? <video src={demo} autoPlay muted loop playsInline disablePictureInPicture onError={() => setBroken(true)} /> : <img src={demo} alt="" onError={() => setBroken(true)} />}
    </div>
  );
}

export function Brief({ id, lesson, waitFor }: { id: string; lesson: LessonRef; /** Tên bài phải xong trước, null nếu bài đã mở. */ waitFor: string | null }) {
  const voice = useVoice(), box = useRef<HTMLDivElement>(null), [up, setUp] = useState(false);
  // Bài nằm gần đáy màn thì khung mở lên trên, trừ khi phía trên còn chật hơn phía dưới.
  useLayoutEffect(() => {
    const own = box.current!.getBoundingClientRect(), row = box.current!.parentElement!.getBoundingClientRect(), beside = own.left >= row.right;
    const above = (beside ? row.bottom : row.top - 8) - TOPBAR;
    setUp(own.bottom > innerHeight - 8 && (above >= own.height || above > innerHeight - row.bottom));
  }, []);
  return (
    <div ref={box} id={id} className="brief" data-up={up || undefined}>
      <Demo lesson={lesson} />
      <dl><dt>{TEXT.purpose}</dt><dd>{lesson.purpose}</dd><dt>{TEXT.outcome(voice)}</dt><dd>{lesson.outcome}</dd></dl>
      {waitFor && <p className="brief-lock">{TEXT.lockedUntil(waitFor)}</p>}
    </div>
  );
}
