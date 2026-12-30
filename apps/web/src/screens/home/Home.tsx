import type { Chapter, Course, Level, LessonRef, Me, Progress, Streak } from 'contracts';
import { type PointerEvent, type Ref, useEffect, useId, useRef, useState } from 'react';
import { CourseBar, Icon } from 'ui';
import { Link } from 'wouter';
import { dayOf, doneIn, findLesson, hueOf, lessonsOf, refreshProgress, shortName, useCourse, useVoice, weekdaysTo } from '../../data/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { LoadFailed, Notice } from '../../shell/index.ts';
import { Brief, lessMotion } from './Brief.tsx';
import { Deck } from './Deck.tsx';
import { TEXT } from './text.ts';
import { type Topic, topicsIn, topicsOf } from './topics.ts';
import './home.css';

const FILTERS = ['all', 'theory', 'lab2d', 'lab3d'] as const;
type Filter = (typeof FILTERS)[number];
const fits = (lesson: LessonRef, filter: Filter, topic: Topic | null): boolean => (filter === 'all' || lesson.kind === filter || (filter === 'lab3d' && lesson.kind === 'verify')) && (!topic || topicsOf(lesson.id).includes(topic));

export function Home({ me, level }: { me: Me; level: Level }) {
  const { data, failed, retry } = useCourse(level);
  useEffect(refreshProgress, []);
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  if (!data.course.chapters.length) return <Notice title={TEXT.noCourse} note={TEXT.noCourseNote} />;
  return <Learn {...data} name={shortName(me.displayName)} kid={level === 'lop5'} />;
}

function Learn({ course, progress, name, kid }: { course: Course; progress: Progress; name: string; kid: boolean }) {
  const [open, setOpen] = useState(findLesson(course, progress.next?.lessonId)?.chapterIndex ?? -1), [filter, setFilter] = useState<Filter>('all'), [topic, setTopic] = useState<Topic | null>(null), list = useRef<HTMLElement>(null);
  // Bấm cùng một chương lần nữa vẫn phải cuộn xuống, nên mỗi lần bấm là một đối tượng mới.
  const [wanted, setWanted] = useState<{ chapter: number } | null>(null);
  useEffect(() => {
    const head = wanted && list.current?.querySelectorAll<HTMLElement>('.chapter-head')[wanted.chapter];
    if (!head) return;
    head.scrollIntoView({ block: 'start', behavior: lessMotion() ? 'auto' : 'smooth' });
    head.focus({ preventScroll: true });
  }, [wanted]);
  const show = (chapter: number): void => { setFilter('all'); setTopic(null); setOpen(chapter); setWanted({ chapter }); };
  return (
    <main className="home scalable">
      <section><div className="hello"><h1>{TEXT.hello(name)}</h1><StreakWeek streak={progress.streak} /></div><AskCard course={course} progress={progress} /><Deck course={course} progress={progress} kid={kid} onOpen={show} /></section>
      <Chapters course={course} progress={progress} list={list} open={open} onOpen={setOpen} filter={filter} onFilter={setFilter} topic={topic} onTopic={setTopic} />
    </main>
  );
}

/** Mời góp ý về chương vừa xong, chỉ khi thầy cô đang mở phiếu cho lớp. Trả lời hay bỏ qua rồi thì không hiện nữa. */
function AskCard({ course, progress: { survey } }: { course: Course; progress: Progress }) {
  const chapter = course.chapters.find(({ id }) => id === survey), review = chapter?.lessons.find(({ kind }) => kind === 'review'), voice = useVoice();
  if (!chapter || !review) return null;
  return (
    <section className="home-ask" aria-labelledby="home-ask">
      <div><h2 id="home-ask">{TEXT.ask(voice)}</h2><p className="muted">{TEXT.askNote(chapter.title)}</p></div>
      <Link href={`/hoc/${review.id}/y-kien`} state={{ back: '/' }} className="button primary">{TEXT.askYes}</Link>
    </section>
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

function Chapters({ course, progress, list, open, onOpen, filter, onFilter, topic, onTopic }: { course: Course; progress: Progress; list: Ref<HTMLElement>; /** Chương đang mở, -1 là đóng hết. */ open: number; onOpen(chapter: number): void; filter: Filter; onFilter(filter: Filter): void; topic: Topic | null; onTopic(topic: Topic | null): void }) {
  const currentIndex = findLesson(course, progress.next?.lessonId)?.chapterIndex ?? -1;
  const voice = useVoice();
  const all = lessonsOf(course), done = all.filter((lesson) => progress.lessons[lesson.id]?.status === 'done').length;
  const topics = topicsIn(all.map(({ id }) => id)), sifted = filter !== 'all' || topic !== null, none = sifted && !all.some((lesson) => fits(lesson, filter, topic));
  const titleBefore = (id: string): string | null => all[all.findIndex((lesson) => lesson.id === id) - 1]?.title ?? null;
  return (
    <section ref={list}>
      <div className="chapters-head" data-tour="chapters">
        <h2>{TEXT.yourPath(voice)}</h2>
        <div role="group" aria-label={TEXT.filterLabel} className="filters">
          {FILTERS.map((id) => <button key={id} type="button" data-kind={id} aria-pressed={filter === id} onClick={() => onFilter(id)}>{TEXT.filters[id]}</button>)}
        </div>
      </div>
      <div role="group" aria-label={TEXT.topicLabel} className="filters topics">{topics.map((id) => <button key={id} type="button" data-topic={id} aria-pressed={topic === id} onClick={() => onTopic(topic === id ? null : id)}>{TEXT.topics[id]}</button>)}</div>
      <div className="course-progress"><CourseBar label={TEXT.courseProgress} segments={course.chapters.map((chapter, i) => ({ hue: hueOf(i), done: doneIn(chapter, progress), all: chapter.lessons.length }))} /><span>{TEXT.doneOf(done, all.length)}</span></div>
      {course.chapters.map((chapter, i) => {
        const lessons = chapter.lessons.filter((lesson) => fits(lesson, filter, topic));
        if (!lessons.length) return null;
        const toggle = (): void => { onOpen(!sifted && open === i ? -1 : i); onFilter('all'); onTopic(null); };
        return <ChapterCard key={chapter.id} chapter={chapter} lessons={lessons} progress={progress} hue={hueOf(i)} titleBefore={titleBefore} later={currentIndex >= 0 && i > currentIndex} filtered={sifted} open={sifted || open === i} onToggle={toggle} />;
      })}
      {none && <p className="muted" role="status">{TEXT.noneFit}</p>}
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
