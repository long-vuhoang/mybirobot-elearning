/** Một em học tới đâu, nên học lại bài nào. */
import type { ChapterLearning, StudentLearning as Learning } from 'contracts';
import { useStudentLearning } from '../../data/index.ts';
import { share } from './charts.tsx';
import { type Column, Lines } from './Lines.tsx';
import { Note } from './Note.tsx';
import { Crumb, Loaded, MadeUp, StudentTabs } from './parts.tsx';
import { TEXT } from './text.ts';
import { classLearningUrl } from './urls.ts';

const T = TEXT.learning, E = TEXT.effect;
export const StudentLearning = ({ id }: { id: string }) => <Loaded from={useStudentLearning(id)}>{(learning) => <Page learning={learning} />}</Loaded>;

const CHAPTERS: Column<ChapterLearning & { no: number }>[] = [
  { label: E.chapter, cell: ({ no, title }) => <b>{no}. {title}</b> }, { label: T.lessons, num: true, cell: ({ done, of }) => `${done}/${of}` }, { label: E.first, num: true, wide: true, cell: ({ first }) => share(first) },
  { label: T.stars, num: true, wide: true, cell: ({ stars, maxStars }) => (maxStars ? `${stars}/${maxStars}` : E.none) }, { label: E.mark, num: true, cell: ({ mark }) => mark ?? E.none },
];
const AGAIN: Column<Learning['again'][number]>[] = [{ label: T.lesson, cell: ({ lesson, chapter }) => <><b>{lesson}</b><span className="ad-under">{T.chapterNo(chapter)}</span></> }, { label: T.reason, cell: ({ wrong, of, hints }) => <span className="ad-room">{T.missed(wrong, of, hints)}</span> }];

function Page({ learning: one }: { learning: Learning }) {
  const goals = [[T.studied, `${one.done}/${one.lessons}`, T.studiedNote], [E.first, share(one.first), T.firstNote], [T.practice, one.maxStars ? `${one.stars}/${one.maxStars}` : E.none, T.practiceNote], [T.hints, one.hints, T.hintsNote]] as const;
  return (
    <main className="ad-main">
      <Crumb href={classLearningUrl(one.class.id)}>{TEXT.className(one.class.name)}</Crumb>
      <div><h1>{one.displayName}</h1><p className="muted">{TEXT.className(one.class.name)}, {T.latest.toLowerCase()}: {T.seen(one).toLowerCase()}</p></div>
      <StudentTabs id={one.id} on="learning" />
      <MadeUp />
      {one.watch && <Note tone="retry" title={T.why(one.watch)}>{T.help[one.watch.why]}</Note>}
      <dl className="ad-sum ad-goals">{goals.map(([name, value, note]) => <div key={name}><dt>{name}</dt><dd>{value}</dd><dd>{note}</dd></div>)}</dl>
      <section className="ad-stack"><h2>{T.chapters}</h2><Lines kind="own" columns={CHAPTERS} rows={one.chapters.map((chapter, i) => ({ ...chapter, no: i + 1 }))} keyOf={({ id }) => id} /></section>
      <section className="ad-stack"><h2>{T.again}</h2>{one.again.length ? <Lines kind="again" columns={AGAIN} rows={one.again} keyOf={({ chapter, lesson }) => `${chapter}/${lesson}`} /> : <p className="muted">{T.noAgain}</p>}</section>
    </main>
  );
}
