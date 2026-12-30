/** Chọn năm học, khối hay lớp để xem kết quả. */
import type { SchoolClass } from 'contracts';
import { useLocation, useSearch } from 'wouter';
import type { Viewing } from './group.ts';
import { TEXT } from './text.ts';

const T = TEXT.effect;
export function GroupPicker({ classes, viewing: { rooms, query } }: { classes: readonly SchoolClass[]; viewing: Viewing }) {
  const [here, navigate] = useLocation(), kept = new URLSearchParams(useSearch()).get('chuong'), year = rooms[0]!.schoolYear, years = [...new Set(classes.map(({ schoolYear }) => schoolYear))], ofYear = classes.filter(({ schoolYear }) => schoolYear === year), grades = [...new Set(ofYear.map(({ grade }) => grade))];
  const go = (to: string): void => navigate(`${here}?${to}${kept ? `&chuong=${encodeURIComponent(kept)}` : ''}`, { replace: true });
  return (
    <>
      {years.length > 1 && <label className="ad-row">{TEXT.schoolYear}<select value={year} onChange={({ target }) => go(`nam=${target.value}&khoi=${classes.find(({ schoolYear }) => schoolYear === target.value)!.grade}`)}>{years.map((one) => <option key={one}>{one}</option>)}</select></label>}
      <label className="ad-row">{T.view}<select value={query} onChange={({ target }) => go(target.value)}>{grades.map((grade) => <optgroup key={grade} label={T.grade(grade)}><option value={`nam=${year}&khoi=${grade}`}>{T.wholeGrade(grade)}</option>{ofYear.filter((one) => one.grade === grade).map(({ id, name }) => <option key={id} value={`lop=${encodeURIComponent(id)}`}>{TEXT.className(name)}</option>)}</optgroup>)}</select></label>
    </>
  );
}
