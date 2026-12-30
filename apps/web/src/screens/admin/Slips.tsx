/** Phiếu tài khoản để in và cắt phát cho học sinh. Mỗi lớp một tờ riêng. */
import type { AccountSlip, Me } from 'contracts';
import { useState } from 'react';
import { Button } from 'ui';
import { forgetSlips, type SlipPile } from '../../data/index.ts';
import { VOICES } from '../../lang/index.ts';
import { Note } from './Note.tsx';
import { TEXT } from './text.ts';

/** THPT xưng "bạn". Tên lớp luôn bắt đầu bằng khối. */
const youIn = (className: string): string => VOICES[Number.parseInt(className, 10) >= 10 ? 'thpt' : 'thcs'].you;

/** Một tờ phiếu. printOnly: trên màn đã hiện mật khẩu ở chỗ khác, tờ này chỉ để in. */
export const Sheet = ({ slips, school, label, printOnly }: { slips: readonly AccountSlip[]; school: Me['school']; label: string; printOnly?: boolean }) => (
  <section className="ad-sheet" aria-label={label} data-print-only={printOnly || undefined}>
    {slips.map(({ studentId, displayName, className, username, password }) => (
      <article key={studentId} className="ad-slip">
        <header><span>{displayName}</span><span>{className}</span></header>
        <dl><dt>{TEXT.schoolCode}</dt><dd>{school.code}</dd><dt>{TEXT.username}</dt><dd>{username}</dd><dt>{TEXT.password}</dt><dd>{password}</dd></dl>
        <p>{location.host}<br />{TEXT.slipNote(youIn(className))}</p>
      </article>
    ))}
  </section>
);

export function Slips({ pile, slips, school, title, done }: { pile: SlipPile; slips: readonly AccountSlip[]; school: Me['school']; title: string; done: string }) {
  const rooms = [...new Set(slips.map(({ className }) => className))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true })), [only, setOnly] = useState('');
  const shown = only ? [only] : rooms, count = slips.filter(({ className }) => shown.includes(className)).length;
  return (
    <main className="ad-main">
      <h1 className="sr-only">{TEXT.slips}</h1>
      <div className="ad-noprint"><Note tone="ok" title={title}>{TEXT.madeNote}</Note></div>
      <div className="ad-top ad-noprint">
        {rooms.length > 1 ? <label className="ad-row">{TEXT.whichClass}<select value={only} onChange={(event) => setOnly(event.target.value)}><option value="">{TEXT.everyClass(rooms.length)}</option>{rooms.map((room) => <option key={room}>{room}</option>)}</select></label> : <span />}
        <div className="ad-row"><Button kind="quiet" onClick={() => forgetSlips(pile)}>{done}</Button><Button onClick={() => print()}>{TEXT.print(count)}</Button></div>
      </div>
      {shown.map((room) => <Sheet key={room} slips={slips.filter(({ className }) => className === room)} school={school} label={TEXT.className(room)} />)}
    </main>
  );
}
