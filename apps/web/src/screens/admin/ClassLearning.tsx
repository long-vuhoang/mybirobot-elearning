/** Cả lớp đang học tới đâu, ai cần thầy cô để ý. Luật "cần để ý" ở docs/16. */
import type { ClassLearning as Learning, PupilLearning, SchoolClass } from 'contracts';
import { Link } from 'wouter';
import { useClassLearning, useSchoolClasses } from '../../data/index.ts';
import { share } from './charts.tsx';
import { type Column, Lines } from './Lines.tsx';
import { ClassTabs, Crumb, Loaded, MadeUp } from './parts.tsx';
import { TEXT } from './text.ts';
import { CLASSES, OPINIONS, studentLearningUrl } from './urls.ts';

const T = TEXT.learning;
export function ClassLearning({ id }: { id: string }) {
  const rooms = useSchoolClasses();
  return <Loaded from={useClassLearning(id)}>{(learning) => { const room = rooms.data?.find((one) => one.id === id); return room && <Room room={room} learning={learning} />; }}</Loaded>;
}

function Room({ room: { id, name }, learning: { lessons, pupils } }: { room: SchoolClass; learning: Learning }) {
  const watched = pupils.filter(({ watch }) => watch).length;
  const columns: Column<PupilLearning>[] = [
    { label: TEXT.name, cell: ({ displayName, watch }) => <><b>{displayName}</b>{watch && <span className="ad-why">{T.why(watch)}</span>}</> }, { label: TEXT.effect.chapter, num: true, wide: true, cell: ({ chapter }) => chapter ?? TEXT.effect.none }, { label: T.lessons, num: true, wide: true, cell: ({ done }) => `${done}/${lessons}` },
    { label: TEXT.effect.first, num: true, wide: true, cell: ({ first }) => share(first) }, { label: TEXT.effect.mark, num: true, wide: true, cell: ({ mark }) => mark ?? TEXT.effect.none }, { label: T.latest, cell: (pupil) => <span className="ad-room">{T.seen(pupil)}</span> },
  ];
  return (
    <main className="ad-main">
      <Crumb href={CLASSES}>{TEXT.everyRoom}</Crumb>
      <div className="ad-top"><div><h1>{TEXT.className(name)}</h1><p className="muted">{T.about(pupils.length, watched)}</p></div><div className="ad-row"><Link href={`${OPINIONS}?lop=${encodeURIComponent(id)}`} className="button quiet">{T.opinions}</Link></div></div>
      <ClassTabs id={id} on="learning" />
      <MadeUp />
      {pupils.length ? <><Lines kind="learner" columns={columns} rows={pupils} keyOf={(one) => one.id} href={(one) => studentLearningUrl(one.id)} /><p className="muted small">{T.order}</p></> : <p className="muted">{TEXT.emptyRoom}</p>}
    </main>
  );
}
