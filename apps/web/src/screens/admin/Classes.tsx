/** Các lớp, và ô tìm học sinh trong cả trường. */
import { plain } from 'contracts/roster';
import { useEffect, useState } from 'react';
import { useFindStudents, useSchoolClasses } from '../../data/index.ts';
import { ClassList, Find, Loaded, StudentList } from './parts.tsx';
import { TEXT } from './text.ts';

/** Chờ ngừng gõ rồi mới hỏi máy chủ. */
const PAUSE_MS = 250, SHORTEST = 2, MOST_FOUND = 50;
function usePaused(value: string): string {
  const [paused, setPaused] = useState(value);
  useEffect(() => { const timer = setTimeout(() => setPaused(value), PAUSE_MS); return () => clearTimeout(timer); }, [value]);
  return paused;
}

export function Classes() {
  const [text, setText] = useState(''), wanted = plain(text).length >= SHORTEST ? text.trim() : '', find = usePaused(wanted), found = useFindStudents(find), rooms = useSchoolClasses();
  return (
    <main className="ad-main">
      <div><h1>{TEXT.classes}</h1></div>
      <Find label={TEXT.findSchool} value={text} onChange={setText} />
      {wanted ? (
        <section className="ad-stack" aria-label={TEXT.found} aria-busy={find !== wanted || found.isFetching}>
          <p className="muted" role="status">{found.isError ? found.error.message : find === wanted && found.data && !found.isPlaceholderData ? (found.data.length >= MOST_FOUND ? TEXT.tooManyFound(MOST_FOUND) : TEXT.foundCount(found.data.length)) : TEXT.finding}</p>
          {!!found.data?.length && <StudentList students={found.data} room />}
        </section>
      ) : (
        <Loaded from={rooms}>{(classes) => {
          const years = [...new Set(classes.map(({ schoolYear }) => schoolYear))];
          return years.length ? years.map((year) => <section key={year} className="ad-stack">{years.length > 1 && <h2>{TEXT.schoolYear} {year}</h2>}<ClassList classes={classes.filter(({ schoolYear }) => schoolYear === year)} /></section>) : <p className="muted">{TEXT.noClass}</p>;
        }}</Loaded>
      )}
    </main>
  );
}
