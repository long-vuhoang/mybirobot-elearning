import type { Chapter, Course, Level, LessonRef, Me, Progress, Streak } from 'contracts';
import { type PointerEvent, useEffect, useId, useRef, useState } from 'react';
import { CourseBar, Icon } from 'ui';
import { Link } from 'wouter';
import { dayOf, doneIn, findLesson, hueOf, lessonsOf, prefetchLesson, shortName, useCourse, useVoice, weekdaysTo } from '../../data/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { LoadFailed, Notice } from '../../shell/index.ts';
import { Brief } from './Brief.tsx';
import { TEXT } from './text.ts';
import './home.css';

const FILTERS = ['all', 'theory', 'lab2d', 'lab3d'] as const;
type Filter = (typeof FILTERS)[number];
const fits = (lesson: LessonRef, filter: Filter): boolean => filter === 'all' || lesson.kind === filter || (filter === 'lab3d' && lesson.kind === 'verify');

export function Home({ me, level }: { me: Me; level: Level }) {
  const { data, failed, retry } = useCourse(level);
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  if (!data.course.chapters.length) return <Notice title={TEXT.noCourse} note={TEXT.noCourseNote} />;
  return (
    <main className="home scalable">
      <section><div className="hello"><h1>{TEXT.hello(shortName(me.displayName))}</h1><StreakWeek streak={data.progress.streak} /></div><CurrentLesson {...data} kid={level === 'lop5'} /></section>
      <Chapters {...data} />
    </main>
  );
}

function StreakWeek({ streak: { days, today, week } }: { streak: Streak }) {
  const weekdays = weekdaysTo(dayOf(new Date()));
  return (
    <div className="streak-week">
      <div><strong>{days ? TEXT.streak(days) : TEXT.streakNone}</strong><p className="muted small">{today ? TEXT.streakToday : days ? TEXT.streakWaiting : TEXT.streakStart}</p></div>
      <ol>{week.map((studied, i) => <li key={i} data-lit={studied || undefined} aria-current={i === 6 ? 'date' : undefined}><Icon name="flame" size={22} /><span aria-hidden="true">{TEXT.weekDays[weekdays[i]!]}</span><span className="sr-only">{TEXT.weekDays[weekdays[i]!]}: {studied ? TEXT.studied : TEXT.notStudied}</span></li>)}</ol>
    </div>
  );
}

function CurrentLesson({ course, progress, kid }: { course: Course; progress: Progress; kid: boolean }) {
  const voice = useVoice(), { next } = progress, found = findLesson(course, next?.lessonId);
  const ready = found?.lesson.kind === 'theory' && found.lesson.status === 'ready' ? found.lesson.id : null;
  useEffect(() => { if (ready) void prefetchLesson(ready); }, [ready]);
  if (!found || !next) return <div className="card current" data-hue="1"><h2>{TEXT.allDone(voice)}</h2></div>;
  const { chapter, chapterIndex, lesson } = found;
  return (
    <div className="card current" data-hue={hueOf(chapterIndex)} data-kid={kid || undefined}>
      <div className="current-text">
        <span className="current-chapter">{TEXT.chapterLine(chapterIndex + 1, chapter.title)}</span>
        <h2>{lesson.title}</h2>
        {lesson.ask && <p className="muted">{lesson.ask}</p>}
        {next.steps > 1 && (
          <div className="current-steps">
            <div role="progressbar" aria-label={TEXT.lessonProgress} aria-valuenow={next.stepIndex} aria-valuemin={0} aria-valuemax={next.steps}><i style={{ width: `${(next.stepIndex / next.steps) * 100}%` }} /></div>
            <span className="muted small">{TEXT.stepOf(next.stepIndex + 1, next.steps)}</span>
          </div>
        )}
        <Link href={`/hoc/${lesson.id}`} className="button primary" data-tour="continue">{TEXT.continue}</Link>
      </div>
      <img src={pictureUrl(lesson.picture)} alt="" width={190} height={190} />
    </div>
  );
}

function Chapters({ course, progress }: { course: Course; progress: Progress }) {
  const currentIndex = findLesson(course, progress.next?.lessonId)?.chapterIndex ?? -1;
  const voice = useVoice(), [filter, setFilter] = useState<Filter>('all'), [open, setOpen] = useState(currentIndex);
  const all = lessonsOf(course), done = all.filter((lesson) => progress.lessons[lesson.id]?.status === 'done').length;
  const titleBefore = (id: string): string | null => all[all.findIndex((lesson) => lesson.id === id) - 1]?.title ?? null;
  return (
    <section>
      <div className="chapters-head" data-tour="chapters">
        <h2>{TEXT.yourPath(voice)}</h2>
        <div role="group" aria-label={TEXT.filterLabel} className="filters">
          {FILTERS.map((id) => <button key={id} type="button" data-kind={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{TEXT.filters[id]}</button>)}
        </div>
      </div>
      <div className="course-progress"><CourseBar label={TEXT.courseProgress} segments={course.chapters.map((chapter, i) => ({ hue: hueOf(i), done: doneIn(chapter, progress), all: chapter.lessons.length }))} /><span>{TEXT.doneOf(done, all.length)}</span></div>
      {course.chapters.map((chapter, i) => {
        const lessons = chapter.lessons.filter((lesson) => fits(lesson, filter));
        if (!lessons.length) return null;
        const toggle = (): void => { setOpen(filter === 'all' && open === i ? -1 : i); setFilter('all'); };
        return <ChapterCard key={chapter.id} chapter={chapter} lessons={lessons} progress={progress} hue={hueOf(i)} titleBefore={titleBefore} later={currentIndex >= 0 && i > currentIndex} filtered={filter !== 'all'} open={filter !== 'all' || open === i} onToggle={toggle} />;
      })}
    </section>
  );
}

function ChapterCard({ chapter, lessons, progress, hue, titleBefore, later, filtered, open, onToggle }: { chapter: Chapter; lessons: LessonRef[]; progress: Progress; hue: number; /** Tên bài ngay trước trong lộ trình. */ titleBefore(id: string): string | null; later: boolean; filtered: boolean; open: boolean; onToggle(): void }) {
  const done = doneIn(chapter, progress), all = chapter.lessons.length, finished = done === all;
  const note = filtered ? TEXT.lessonCount(lessons.length) : finished ? TEXT.done : done || !later ? `${done}/${TEXT.lessonCount(all)}` : TEXT.lessonCount(all);
  return (
    <article className="card chapter" data-hue={hue}>
      <button type="button" className="chapter-head" aria-expanded={open} onClick={onToggle}>
        <span className="chapter-picture"><img src={pictureUrl(chapter.picture)} alt="" data-later={later || undefined} /></span>
        <span className="chapter-title"><strong>{chapter.title}</strong><span>{chapter.about}</span></span>
        <span className="chapter-note" data-done={(finished && !filtered) || undefined}>{note}<Icon name="chevronDown" className="chevron" /></span>
      </button>
      {open && <ul>{lessons.map((lesson) => <LessonRow key={lesson.id} lesson={lesson} status={progress.lessons[lesson.id]?.status ?? 'locked'} before={titleBefore(lesson.id)} />)}</ul>}
    </article>
  );
}

/** Rê chuột lướt qua thì chưa hiện khung, dừng lại một chút mới hiện. */
const HOVER_MS = 180;

function LessonRow({ lesson, status, before }: { lesson: LessonRef; status: 'locked' | 'current' | 'done'; before: string | null }) {
  const kind = lesson.kind === 'review' ? TEXT.reviewNote : TEXT.kind[lesson.kind], id = useId();
  const [open, setOpen] = useState(false), wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent): void => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);
  const hover = (over: boolean) => (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(wait.current);
    if (over) wait.current = setTimeout(() => setOpen(true), HOVER_MS); else setOpen(false);
  };
  return (
    <li className="lesson-row" data-status={status} onPointerEnter={hover(true)} onPointerLeave={hover(false)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <img src={pictureUrl(lesson.picture)} alt="" />
      <button type="button" className="lesson-about" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        <span>{lesson.title}</span><small>{lesson.status === 'needs-content' && status !== 'done' ? `${kind}, ${TEXT.drafting}` : kind}</small><span className="sr-only">{TEXT.about}</span>
      </button>
      {status === 'done' && <span role="img" aria-label={TEXT.done}><Icon name="check" size={24} /></span>}
      {status !== 'locked' && <Link href={`/hoc/${lesson.id}`} className={`button ${status === 'current' ? 'primary' : 'quiet'}`} aria-label={`${status === 'current' ? TEXT.continue : TEXT.practice}: ${lesson.title}`}>{status === 'current' ? TEXT.continue : TEXT.practice}</Link>}
      {open && <Brief id={id} lesson={lesson} waitFor={status === 'locked' ? before : null} />}
    </li>
  );
}
