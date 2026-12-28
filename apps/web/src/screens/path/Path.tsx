import type { Course, Level, LessonRef, Progress } from 'contracts';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button, CourseBar, MilestoneStar } from 'ui';
import { Link } from 'wouter';
import { useHistoryState } from 'wouter/use-browser-location';
import { confetti } from '../../celebrate/index.ts';
import { doneIn, findLesson, hueOf, isLab, lessonsOf, prefetchLesson, useCourse } from '../../data/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { LoadFailed, Notice } from '../../shell/index.ts';
import { TEXT } from './text.ts';
import './path.css';

/** Số đo của chuỗi sao, theo docs/05. */
const ROW = 128, RING = 56, NAME_OFFSET = 74;
/** Từ đầu chương tới mép trên ngôi sao thứ hai, khi ngôi sao đó là bài đang học. */
const STAR_BELOW_HEAD = 252, TOPBAR = 65;
const centerOf = (chapter: number, k: number): { x: number; y: number } => ({ x: 104 + 60 * Math.sin(1.2 * k + chapter), y: 56 + ROW * k });
const lineThrough = (points: { x: number; y: number }[]): string => points.length > 1 ? `M${points.map((p) => `${p.x.toFixed(1)} ${p.y}`).join('L')}` : '';

export function Path({ level }: { level: Level }) {
  const { data, failed, retry } = useCourse(level);
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  if (!data.course.chapters.length) return <Notice title={TEXT.noCourse} note={TEXT.noCourseNote} />;
  return <PathScreen {...data} />;
}

function PathScreen({ course, progress }: { course: Course; progress: Progress }) {
  const all = lessonsOf(course), current = progress.next?.lessonId ?? all.at(-1)!.id;
  const [selected, setSelected] = useState(current);
  const arrived = useHistoryState() as { finished?: string; first?: boolean } | null, [finished] = useState(arrived), justDone = finished?.first ? finished.finished : undefined;
  const scroller = useRef<HTMLElement>(null), currentStar = useRef<HTMLButtonElement>(null);
  const done = all.filter((lesson) => progress.lessons[lesson.id]?.status === 'done').length;

  /** Đặt bài đang học ngay dưới tiêu đề chương, còn thấy một ngôi sao trước đó nếu có. */
  const showCurrent = useCallback((behavior: ScrollBehavior) => {
    const star = currentStar.current, box = scroller.current, chapter = star?.closest('section');
    if (!star || !box || !chapter) return;
    const { motion, text } = document.documentElement.dataset, scale = text === 'large' ? 1.14 : 1;
    const inner = box.scrollHeight > box.clientHeight + 1, target = inner ? box : document.documentElement;
    const top = Math.max(chapter.getBoundingClientRect().top, star.getBoundingClientRect().top - STAR_BELOW_HEAD * scale);
    const reduced = motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollTo({ top: target.scrollTop + top - (inner ? box.getBoundingClientRect().top : TOPBAR), behavior: reduced ? 'auto' : behavior });
  }, []);
  useLayoutEffect(() => showCurrent('auto'), [showCurrent]);
  // Vừa xong bài thì tung một ít pháo giấy, một lần. Tải lại trang không tung nữa.
  const celebrated = useRef(false), finishedId = finished?.finished;
  useEffect(() => {
    if (!finishedId || celebrated.current) return;
    celebrated.current = true;
    history.replaceState(null, '');
    const star = scroller.current?.querySelector(`[data-lesson="${finishedId}"] .milestone`), box = star?.getBoundingClientRect();
    const seen = star && box && box.top > 0 && box.bottom < innerHeight ? star : currentStar.current;
    if (seen) confetti(seen);
  }, [finishedId]);
  useEffect(() => { const lesson = findLesson(course, current)?.lesson; if (lesson?.kind === 'theory' && lesson.status === 'ready') void prefetchLesson(lesson.id); }, [course, current]);

  return (
    <div className="path">
      <aside>
        <div className="course-card scalable">
          <span className="course-picture" data-hue={hueOf(findLesson(course, current)?.chapterIndex ?? 0)}><img src={pictureUrl(course.picture)} alt="" /></span>
          <h1>{course.title}</h1>
          <p className="muted">{course.about}</p>
          <div className="course-facts"><span>{TEXT.lessonsTotal(all.length)}</span><span>{TEXT.labsTotal(all.filter(isLab).length)}</span></div>
          <div className="course-progress"><CourseBar label={TEXT.courseProgress} segments={course.chapters.map((chapter, i) => ({ hue: hueOf(i), done: doneIn(chapter, progress), all: chapter.lessons.length }))} /><span>{done}/{all.length}</span></div>
        </div>
      </aside>
      <div className="path-column">
        <main ref={scroller} className="path-scroll" tabIndex={-1}>
          {course.chapters.map((chapter, i) => {
            const points = chapter.lessons.map((_, k) => centerOf(i, k)), here = chapter.lessons.findIndex((lesson) => lesson.id === progress.next?.lessonId);
            const reached = here >= 0 ? here + 1 : doneIn(chapter, progress), ring = points[here];
            return (
              <section key={chapter.id} data-hue={hueOf(i)} className="path-chapter scalable">
                <div className="path-head"><div data-current={here >= 0 || undefined}><span>{TEXT.chapterNo(i + 1)}</span><h2>{chapter.title}</h2></div></div>
                <div className="path-stars" style={{ height: ROW * points.length }}>
                  <svg aria-hidden="true">
                    <path d={lineThrough(points)} stroke="var(--track)" /><path d={lineThrough(points.slice(0, reached))} stroke="var(--hue)" />
                    {ring && <circle cx={ring.x} cy={ring.y + 2} r={RING} />}
                  </svg>
                  {chapter.lessons.map((lesson, k) => {
                    const { x, y } = points[k]!, status = progress.lessons[lesson.id]?.status ?? 'locked', size = lesson.kind === 'review' ? 96 : status === 'current' ? 84 : 76;
                    return (
                      <button key={lesson.id} type="button" ref={lesson.id === current ? currentStar : undefined} className="path-star" data-lesson={lesson.id} data-status={status} data-just-done={lesson.id === justDone || undefined}
                        aria-pressed={lesson.id === selected} onClick={() => setSelected(lesson.id)}
                        style={{ left: x - size / 2, top: y - size / 2, gap: NAME_OFFSET - size / 2, maxWidth: `calc(100% - ${Math.round(x - size / 2)}px)` }}>
                        <MilestoneStar state={status} size={size} /><span>{lesson.title}<span className="sr-only">, </span><small>{TEXT.kind[lesson.kind]}</small><span className="sr-only">, {TEXT.state[status]}</span></span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </main>
        <Dock lesson={all.find((lesson) => lesson.id === selected)!} progress={progress} onBack={() => { setSelected(current); showCurrent('smooth'); }} />
      </div>
    </div>
  );
}

function Dock({ lesson, progress, onBack }: { lesson: LessonRef; progress: Progress; onBack(): void }) {
  const { status = 'locked', stars = null } = progress.lessons[lesson.id] ?? {}, { next } = progress, kind = TEXT.kind[lesson.kind];
  const note = status === 'done' ? `${kind}, ${TEXT.state.done}${stars === null ? '' : `. ${TEXT.starsEarned(stars)}`}`
    : status === 'locked' ? `${kind}. ${TEXT.lockedNote}`
    : lesson.status === 'needs-content' ? `${kind}, ${TEXT.drafting}`
    : next && next.steps > 1 ? `${kind}, ${TEXT.atStep(next.stepIndex + 1, next.steps)}` : kind;
  return (
    <div className="dock">
      <div className="dock-card scalable">
        <div aria-live="polite"><h3>{lesson.title}</h3><p className="muted small">{note}</p></div>
        {status === 'current' ? <Link href={`/hoc/${lesson.id}`} className="button primary wide">{TEXT.continue}</Link> : (
          <div className="dock-actions">
            {status === 'done' && <Link href={`/hoc/${lesson.id}`} className="button primary">{TEXT.learnAgain}</Link>}
            {next && <Button kind="quiet" onClick={onBack}>{TEXT.backToCurrent}</Button>}
          </div>
        )}
      </div>
    </div>
  );
}
