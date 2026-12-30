/** Phiếu khảo sát do trường tự soạn: danh sách, và trang của một phiếu để mở cho từng lớp. Luật ở docs/16. */
import type { Poll, SchoolClass } from 'contracts';
import { useState } from 'react';
import { Button } from 'ui';
import { Link, useLocation } from 'wouter';
import { useCopyPoll, useDeletePoll, usePolls, useSchoolClasses, useSwitchPoll } from '../../data/index.ts';
import { Confirm, OPENED, SHUT } from './Confirm.tsx';
import { Mark } from './marks.tsx';
import { Note } from './Note.tsx';
import { Crumb, EffectTabs, Loaded } from './parts.tsx';
import { PollResults } from './PollResults.tsx';
import { TEXT } from './text.ts';
import { NEW_POLL, POLLS, pollEditUrl, pollUrl } from './urls.ts';

const T = TEXT.poll;
/** Em trả lời rồi chuyển lớp thì phiếu vẫn ở lớp cũ, nên số phiếu có thể nhiều hơn số em. */
const voted = (answered: number, students: number): string => (answered > students ? String(answered) : `${answered}/${students}`);
const openIn = ({ classes }: Poll, rooms: readonly SchoolClass[]): string => rooms.filter(({ id }) => classes.some((one) => one.id === id && one.open)).map(({ name }) => name).join(', ');

export function Polls() {
  const polls = usePolls(), rooms = useSchoolClasses().data ?? [];
  return (
    <main className="ad-main">
      <EffectTabs on="polls" />
      <div className="ad-top"><div><h1>{T.title}</h1><p className="muted">{T.note}</p></div><div className="ad-row"><Link href={NEW_POLL} className="button primary"><Mark name="plus" />{T.make}</Link></div></div>
      <Loaded from={polls}>{(all) => (all.length ? (
        <div className="ad-list">
          <div className="ad-line ad-lines-head" data-kind="poll" aria-hidden="true"><span>{T.name}</span><span>{T.openFor}</span><span className="ad-num ad-wide">{T.questions}</span><span className="ad-num">{T.answered}</span></div>
          {all.map((poll) => { const open = openIn(poll, rooms); return <Link key={poll.id} href={pollUrl(poll.id)} className="ad-line" data-kind="poll"><b>{poll.title}</b><span className={open ? '' : 'ad-room'}>{open || T.shut}</span><span className="ad-num ad-wide">{poll.questions.length}</span><span className="ad-num">{poll.answered}</span></Link>; })}
        </div>
      ) : <p className="muted">{T.none}</p>)}</Loaded>
    </main>
  );
}

export function PollRoom({ id }: { id: string }) {
  const polls = usePolls(), rooms = useSchoolClasses();
  return <Loaded from={polls}>{(all) => { const poll = all.find((one) => one.id === id); return poll ? <Room poll={poll} rooms={rooms.data ?? []} /> : <main className="ad-main"><Crumb href={POLLS}>{T.title}</Crumb><h1>{T.gone}</h1></main>; }}</Loaded>;
}

function Room({ poll, rooms }: { poll: Poll; rooms: readonly SchoolClass[] }) {
  const { id, title, questions, answered, classes } = poll, [opening, setOpening] = useState<SchoolClass | null>(null), [removing, setRemoving] = useState(false), flip = useSwitchPoll(), copy = useCopyPoll(), remove = useDeletePoll(), [, navigate] = useLocation(), years = [...new Set(rooms.map(({ schoolYear }) => schoolYear))];
  const problem = flip.error ?? copy.error, done = (): void => { flip.reset(); setOpening(null); };
  return (
    <main className="ad-main">
      <Crumb href={POLLS}>{T.title}</Crumb>
      <div className="ad-top">
        <div><h1>{title}</h1><p className="muted">{T.about(questions.length, answered)}</p></div>
        <div className="ad-row">{answered ? <Button kind="quiet" disabled={copy.isPending} onClick={() => copy.mutate(id, { onSuccess: (made) => navigate(pollEditUrl(made.id)) })}>{T.copy}</Button> : classes.some(({ open }) => open) ? <span className="muted small">{T.closeFirst}</span> : <Link href={pollEditUrl(id)} className="button quiet">{T.edit}</Link>}</div>
      </div>
      {problem && !opening && <p className="form-error" role="alert">{problem.message}</p>}
      {opening && <Confirm key={opening.id} title={T.ask(title, opening.name)} problem={flip.error?.message ?? null} busy={flip.isPending} onYes={() => flip.mutate({ id, classId: opening.id, change: OPENED }, { onSuccess: done })} onNo={done} />}
      {answered > 0 && <PollResults poll={poll} rooms={rooms} />}
      <section className="ad-stack">
        <h2>{T.rooms}</h2>
        {rooms.length ? years.map((year) => (
          <div key={year} className="ad-list">
            <div className="ad-line ad-lines-head" data-kind="switch" aria-hidden="true"><span>{years.length > 1 ? `${TEXT.className_}, ${year}` : TEXT.className_}</span><span className="ad-num">{T.answered}</span><span /></div>
            {rooms.filter(({ schoolYear }) => schoolYear === year).map((room) => {
              const now = classes.find((one) => one.id === room.id), open = !!now?.open;
              return (
                <div key={room.id} className="ad-line" data-kind="switch">
                  <span><b>{room.name}</b> <span className="ad-tag" data-tone={open ? 'on' : undefined}>{open ? T.on : T.off}</span></span>
                  <span className="ad-num">{voted(now?.answered ?? 0, room.students)}</span>
                  <Button kind="quiet" disabled={flip.isPending} aria-label={`${open ? T.close : T.open}, ${TEXT.className(room.name)}`} onClick={() => { if (open) flip.mutate({ id, classId: room.id, change: SHUT }); else { flip.reset(); setOpening(room); scrollTo({ top: 0 }); } }}>{open ? T.close : T.open}</Button>
                </div>
              );
            })}
          </div>
        )) : <p className="muted">{TEXT.noClass}</p>}
      </section>
      <section className="ad-stack">
        <h2>{T.content}</h2>
        <ol className="ad-questions">{questions.map((question) => <li key={question.id}><b>{question.ask}</b><p className="muted">{T.kinds[question.kind]}{question.kind !== 'yes_no' && `: ${question.options.join(', ')}${question.other ? `, ${T.other}` : ''}`}</p></li>)}</ol>
      </section>
      {removing
        ? <Note tone="retry" title={T.removeAsk(title)}><p>{T.removeNote(answered)}</p>{remove.isError && <p className="form-error">{remove.error.message}</p>}<div className="ad-row ad-answer"><Button disabled={remove.isPending} onClick={() => remove.mutate(id, { onSuccess: () => navigate(POLLS, { replace: true }) })}>{T.removeYes}</Button><Button kind="quiet" onClick={() => { remove.reset(); setRemoving(false); }}>{TEXT.never}</Button></div></Note>
        : <div className="ad-act"><div><b>{T.remove}</b><p className="muted small">{T.removeWarn}</p></div><Button kind="quiet" onClick={() => setRemoving(true)}>{T.remove}</Button></div>}
    </main>
  );
}
