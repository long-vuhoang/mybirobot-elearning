/** Chồng thẻ ở đầu Trang chủ: thẻ bài đang học, và mỗi chương khác một thẻ. Lướt bằng mũi tên, hàng chấm, phím mũi tên, hoặc vuốt ngang. */
import type { Chapter, Course, Progress } from 'contracts';
import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';
import { Icon } from 'ui';
import { doneIn, findLesson, hueOf } from '../../data/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { AllDone, CurrentLesson } from './CurrentLesson.tsx';
import { TEXT } from './text.ts';

/** Vuốt ngang xa hơn chừng này, tính bằng px, mới coi là lướt sang thẻ khác. */
const SWIPE = 44;

export function Deck({ course, progress, kid, onOpen }: { course: Course; progress: Progress; kid: boolean; /** Mở chương này trong danh sách bên dưới. */ onOpen(chapter: number): void }) {
  const { chapters } = course, current = findLesson(course, progress.next?.lessonId)?.chapterIndex ?? -1;
  // Học hết lộ trình thì không còn bài đang học, lời chúc mừng nằm ở thẻ cuối.
  const home = current < 0 ? chapters.length : current, last = Math.max(home, chapters.length - 1);
  const [at, setAt] = useState(home), [moved, setMoved] = useState(false), from = useRef<{ x: number; y: number } | null>(null);
  const go = (to: number): void => { if (to < 0 || to > last || to === at) return; setAt(to); setMoved(true); };
  const nameOf = (i: number): string => (chapters[i] ? TEXT.chapterLine(i + 1, chapters[i].title) : TEXT.pathDone);
  const onKey = (event: KeyboardEvent): void => { const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0; if (by) { event.preventDefault(); go(at + by); } };
  const press = ({ pointerType, clientX: x, clientY: y }: PointerEvent): void => { from.current = pointerType === 'mouse' ? null : { x, y }; };
  const release = ({ clientX, clientY }: PointerEvent): void => {
    const start = from.current;
    from.current = null;
    if (!start) return;
    const across = clientX - start.x;
    if (Math.abs(across) > SWIPE && Math.abs(across) > 1.5 * Math.abs(clientY - start.y)) go(at + (across < 0 ? 1 : -1));
  };
  const arrow = (by: -1 | 1) => <button type="button" className="deck-arrow" data-by={by} aria-label={by < 0 ? TEXT.previousChapter : TEXT.nextChapter} aria-disabled={at + by < 0 || at + by > last || undefined} onClick={() => go(at + by)}><Icon name="chevronDown" size={26} /></button>;
  return (
    <section className="deck" aria-label={TEXT.browse} onKeyDown={onKey}>
      {/* Mọi thẻ nằm chồng lên nhau trong một ô, nên khung luôn cao bằng thẻ cao nhất và phần bên dưới không nhảy lên xuống khi lướt. */}
      <div className="deck-cards" onPointerDown={press} onPointerUp={release} onPointerCancel={() => { from.current = null; }}>
        {Array.from({ length: last + 1 }, (_, i) => (
          <div key={chapters[i]?.id ?? 'done'} className="deck-slot" data-side={i < at ? 'before' : i > at ? 'after' : undefined} inert={i !== at}>
            {i === home ? (current < 0 ? <AllDone /> : <CurrentLesson course={course} progress={progress} kid={kid} />) : <Glance chapter={chapters[i]!} no={i + 1} progress={progress} locked={i > home} kid={kid} onOpen={() => onOpen(i)} />}
          </div>
        ))}
      </div>
      {arrow(-1)}
      <div className="deck-dots">{Array.from({ length: last + 1 }, (_, i) => <button key={chapters[i]?.id ?? 'done'} type="button" data-hue={hueOf(i)} aria-label={nameOf(i)} aria-current={i === at || undefined} onClick={() => go(i)}><i data-home={i === home || undefined} /></button>)}</div>
      {arrow(1)}
      <span className="sr-only" role="status">{moved && nameOf(at)}</span>
    </section>
  );
}

/** Một chương xem lướt: tên, học gì, xong bao nhiêu bài. */
function Glance({ chapter, no, progress, locked, kid, onOpen }: { chapter: Chapter; no: number; progress: Progress; locked: boolean; kid: boolean; onOpen(): void }) {
  const done = doneIn(chapter, progress), all = chapter.lessons.length;
  return (
    <div className="card glance" data-hue={hueOf(no - 1)} data-kid={kid || undefined}>
      <div className="current-text">
        <span className="current-chapter">{TEXT.chapterNo(no)}</span>
        <h2>{chapter.title}</h2>
        <p className="muted">{chapter.about}</p>
        <div className="current-steps">
          {!locked && <div aria-hidden="true"><i style={{ width: `${(done / all) * 100}%` }} /></div>}
          <span className="muted small">{locked ? TEXT.opensAfter(all, no - 1) : TEXT.doneOf(done, all)}</span>
        </div>
        <button type="button" className="button quiet" onClick={onOpen}>{TEXT.seeLessons}<span className="sr-only">: {chapter.title}</span></button>
      </div>
      <img src={pictureUrl(chapter.picture)} alt="" width={190} height={190} data-later={locked || undefined} />
    </div>
  );
}
