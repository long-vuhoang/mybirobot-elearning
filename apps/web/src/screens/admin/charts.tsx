/** Hai kiểu biểu đồ của khu quản trị. Một màu, số ghi thẳng cạnh hình, nên không cần chú giải và không dựa vào màu để hiểu. */
import type { Effect } from 'contracts';
import { percent } from 'contracts/report';
import type { ReactNode } from 'react';
import { TEXT } from './text.ts';

const T = TEXT.effect;
export const share = (value: number | null): string => (value === null ? T.none : `${value}%`);

export function Weeks({ weeks }: { weeks: Effect['weeks'] }) {
  const most = Math.max(1, ...weeks.map(({ students }) => students));
  return (
    <ol className="ad-weeks">
      {weeks.map(({ from, students }) => { const day = `${Number(from.slice(8))}/${Number(from.slice(5, 7))}`; return <li key={from} title={T.week(day, students)}><span className="sr-only">{T.week(day, students)}</span><div aria-hidden="true"><b>{students}</b><i style={{ height: `${Math.round((100 * students) / most)}px` }} /></div><small aria-hidden="true">{day}</small></li>; })}
    </ol>
  );
}
/** Một câu hỏi, mỗi đáp án một thanh. votes là số người trả lời, không phải tổng các thanh: câu chọn nhiều thì cộng lại hơn 100%. */
export const Answers = ({ ask, note, votes, picks }: { ask: string; note?: ReactNode; votes: number; picks: readonly { id: string; label: string; count: number }[] }) => (
  <section className="ad-ask">
    <h3>{ask}</h3>
    {note && <p className="muted small">{note}</p>}
    <ul>{picks.map(({ id, label, count }) => { const part = percent(count, votes) ?? 0; return <li key={id}><span>{label}</span><span><b>{part}%</b> <span className="muted small">{T.people(count)}</span></span><span><i style={{ width: `${part}%` }} /></span></li>; })}</ul>
  </section>
);
export const Fill = ({ percent: part, children }: { percent: number; children: ReactNode }) => <span className="ad-fill"><span><i style={{ width: `${part}%` }} /></span><span className="ad-ratio">{children}</span></span>;
