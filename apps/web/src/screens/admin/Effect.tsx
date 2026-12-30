/** Hiệu quả học tập của một khối hay một lớp: bốn con số ứng với bốn mục tiêu, rồi tới từng chương. Luật ở docs/16. */
import type { Effect as Numbers, OpinionResult, SchoolClass } from 'contracts';
import { percent } from 'contracts/report';
import { Button } from 'ui';
import { Link } from 'wouter';
import { useOpinions, useReport, useSchoolClasses, useSchoolEffect } from '../../data/index.ts';
import { Fill, share, Weeks } from './charts.tsx';
import { useViewing, type Viewing } from './group.ts';
import { GroupPicker } from './GroupPicker.tsx';
import { type Column, Lines } from './Lines.tsx';
import { Mark } from './marks.tsx';
import { Note } from './Note.tsx';
import { EffectTabs, Loaded, MadeUp } from './parts.tsx';
import { goalsOf, reportSheets } from './report.ts';
import { TEXT } from './text.ts';
import { classLearningUrl, OPINIONS } from './urls.ts';
import { download } from './xlsx.ts';

const T = TEXT.effect;
export const Effect = () => <Loaded from={useSchoolClasses()}>{(classes) => <Page classes={classes} />}</Loaded>;

function Page({ classes }: { classes: readonly SchoolClass[] }) {
  const viewing = useViewing(classes), effect = useSchoolEffect(viewing?.group ?? null), opinions = useOpinions(viewing?.group ?? null);
  return (
    <main className="ad-main">
      <EffectTabs on="learning" query={viewing?.query} />
      <div className="ad-top">
        <div><h1>{T.title}</h1>{viewing && <p className="muted">{viewing.name}{effect.data && `, ${T.size(viewing.rooms.length, effect.data.students)}`}</p>}</div>
        {viewing && <div className="ad-row"><GroupPicker classes={classes} viewing={viewing} />{viewing.rooms.length === 1 && <Link href={classLearningUrl(viewing.rooms[0]!.id)} className="button quiet">{T.eachStudent}</Link>}</div>}
      </div>
      {viewing ? <><MadeUp /><Loaded from={effect}>{(numbers) => <Report viewing={viewing} numbers={numbers} opinions={opinions.data ?? []} />}</Loaded></> : <p className="muted">{TEXT.noClass}</p>}
    </main>
  );
}

type Row = Numbers['chapters'][number] & { no: number; votes: number; fit: number | null; more: number | null };
const CHAPTERS: Column<Row>[] = [
  { label: T.chapter, cell: ({ no, title }) => <b>{no}. {title}</b> }, { label: T.finished, num: true, cell: ({ finished }) => finished }, { label: T.first, num: true, cell: ({ first }) => share(first) }, { label: T.mark, num: true, wide: true, cell: ({ mark }) => mark ?? T.none },
  { label: T.fit, num: true, wide: true, cell: ({ fit }) => share(fit) }, { label: T.more, num: true, wide: true, cell: ({ more }) => share(more) }, { label: T.votes, num: true, wide: true, cell: ({ votes }) => votes || T.none },
];
const ROOMS: Column<Numbers['rooms'][number]>[] = [
  { label: TEXT.className_, cell: ({ name }) => <b>{name}</b> }, { label: T.joined, num: true, cell: ({ signedIn, students }) => `${signedIn}/${students}` }, { label: T.first, num: true, cell: ({ first }) => share(first) }, { label: T.watch, num: true, cell: ({ watch }) => watch || T.none },
];
const HARD: Column<Numbers['hard'][number]>[] = [
  { label: T.question, cell: ({ ask, lesson, chapter }) => <><b>{ask}</b><span className="ad-under">{T.inLesson(chapter, lesson)}</span></> }, { label: T.wrong, cell: ({ wrong, of }) => <Fill percent={percent(wrong, of)!}>{wrong}/{of}<span className="sr-only"> {TEXT.spoken.pupils}</span></Fill> },
];

function Report({ viewing: { query, rooms }, numbers, opinions }: { viewing: Viewing; numbers: Numbers; opinions: readonly OpinionResult[] }) {
  const report = useReport(), { applied, keen } = goalsOf(opinions), rows = numbers.chapters.map((chapter, i): Row => { const found = opinions.find(({ chapterId }) => chapterId === chapter.id), of = found?.votes ?? 0; return { ...chapter, no: i + 1, votes: of, fit: found?.counts ? percent(found.counts.fit.right, of) : null, more: found?.counts ? percent(found.counts.more.yes, of) : null }; });
  const save = (): void => report.mutate(rooms.map(({ id }) => id), { onSuccess: (all) => download(T.fileName(rooms[0]!.schoolYear, rooms.length > 1 ? T.grade(rooms[0]!.grade) : rooms[0]!.name), reportSheets(rooms, all)) });
  const goals = [[T.goals.reach, `${numbers.signedIn}/${numbers.students}`, T.goals.reachNote], [T.goals.understand, share(numbers.first), T.goals.understandNote], [T.goals.apply, share(applied), T.goals.applyNote], [T.goals.keen, share(keen), T.goals.keenNote]] as const;
  return (
    <>
      <dl className="ad-sum ad-goals">{goals.map(([name, value, note]) => <div key={name}><dt>{name}</dt><dd>{value}</dd><dd>{note}</dd></div>)}</dl>
      <section className="ad-stack"><h2>{T.weeks}</h2><Weeks weeks={numbers.weeks} /></section>
      <section className="ad-stack"><h2>{T.byChapter}</h2><Lines kind="chapter" columns={CHAPTERS} rows={rows} keyOf={({ id }) => id} href={({ id }) => `${OPINIONS}?${query}&chuong=${encodeURIComponent(id)}`} /><p className="muted small">{T.chapterNote}</p></section>
      {rooms.length > 1 && <section className="ad-stack"><h2>{TEXT.everyRoom}</h2><Lines kind="room" columns={ROOMS} rows={numbers.rooms} keyOf={({ id }) => id} href={({ id }) => classLearningUrl(id)} /></section>}
      <section className="ad-stack"><h2>{T.hard}</h2>{numbers.hard.length ? <Lines kind="hard" columns={HARD} rows={numbers.hard} keyOf={({ chapter, lesson, ask }) => `${chapter}/${lesson}/${ask}`} /> : <p className="muted">{T.noHard}</p>}</section>
      <Note tone="plain" title={T.howTo}>{T.howToNote}</Note>
      {report.isError && <p className="form-error" role="alert">{report.error.message}</p>}
      <div className="ad-row"><Button kind="quiet" disabled={report.isPending} onClick={save}><Mark name="down" />{T.download}</Button><span className="muted small">{T.downloadNote}</span></div>
    </>
  );
}
