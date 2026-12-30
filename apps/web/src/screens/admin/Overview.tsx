/** Tổng quan: bốn con số của trường và danh sách lớp. */
import type { SchoolClass } from 'contracts';
import { useState } from 'react';
import { Link } from 'wouter';
import { useSchoolClasses, useSchoolOverview } from '../../data/index.ts';
import { Mark } from './marks.tsx';
import { ClassList, Loaded } from './parts.tsx';
import { TEXT } from './text.ts';
import { ROSTER } from './urls.ts';

export const Overview = () => <Loaded from={useSchoolClasses()}>{(classes) => (classes.length ? <Numbers classes={classes} /> : <Empty />)}</Loaded>;

const toRoster = <Link href={ROSTER} className="button primary"><Mark name="upload" />{TEXT.roster}</Link>;
const Empty = () => <main className="ad-main"><div className="ad-drop"><h1>{TEXT.noClass}</h1><p className="muted">{TEXT.noClassNote}</p>{toRoster}</div></main>;

function Numbers({ classes }: { classes: readonly SchoolClass[] }) {
  const years = [...new Set(classes.map(({ schoolYear }) => schoolYear))], [picked, setYear] = useState(years[0]!), year = years.includes(picked) ? picked : years[0]!, { data } = useSchoolOverview(year);
  return (
    <main className="ad-main">
      <div className="ad-top">
        <div><h1>{TEXT.overview}</h1>{years.length === 1 && <p className="muted">{TEXT.schoolYear} {year}</p>}</div>
        <div className="ad-row">{years.length > 1 && <label className="ad-row">{TEXT.schoolYear}<select value={year} onChange={(event) => setYear(event.target.value)}>{years.map((one) => <option key={one}>{one}</option>)}</select></label>}{toRoster}</div>
      </div>
      <dl className="ad-sum">{([['classes', TEXT.classCount], ['students', TEXT.pupils], ['signedIn', TEXT.signedIn], ['activeThisWeek', TEXT.activeThisWeek]] as const).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{data?.[key] ?? '–'}</dd></div>)}</dl>
      <h2>{TEXT.everyRoom}</h2>
      <ClassList classes={classes.filter(({ schoolYear }) => schoolYear === year)} />
    </main>
  );
}
