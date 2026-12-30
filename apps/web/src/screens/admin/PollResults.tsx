/** Kết quả một phiếu của trường: mỗi câu một khung, và những gì các em tự viết ở ô "Khác...". */
import type { Poll, PollQuestion, PollResult, SchoolClass } from 'contracts';
import { optionsOf } from 'contracts/poll';
import { useState } from 'react';
import { Button } from 'ui';
import { useDeletePollOther, usePollResult } from '../../data/index.ts';
import { Answers } from './charts.tsx';
import { Mark } from './marks.tsx';
import { Note } from './Note.tsx';
import { FewVotes } from './parts.tsx';
import { TEXT } from './text.ts';

const T = TEXT.poll;
export function PollResults({ poll: { id, classes, questions }, rooms }: { poll: Poll; rooms: readonly SchoolClass[] }) {
  const [room, setRoom] = useState<string | null>(null), { data, isError, error } = usePollResult(id, room), voted = rooms.filter((one) => classes.some((now) => now.id === one.id && now.answered));
  return (
    <section className="ad-stack" aria-labelledby="ad-results">
      <div className="ad-top"><h2 id="ad-results">{T.results}</h2>{voted.length > 1 && <label className="ad-row">{TEXT.effect.view}<select value={room ?? ''} onChange={({ target }) => setRoom(target.value || null)}><option value="">{T.everyRoom}</option>{voted.map(({ id: key, name }) => <option key={key} value={key}>{TEXT.className(name)}</option>)}</select></label>}</div>
      {isError && !data && <p className="form-error" role="alert">{error.message}</p>}
      {data && (data.questions
        ? <><p className="muted">{T.votes(data.votes)}</p><div className="ad-asks">{questions.map((question) => { const found = data.questions!.find((one) => one.id === question.id)!; return <Answers key={question.id} ask={question.ask} note={question.kind === 'many' && T.manyNote} votes={data.votes} picks={[...optionsOf(question).map((label, at) => ({ id: String(at), label, count: found.picks[at]! })), ...(question.other ? [{ id: 'khac', label: T.other, count: found.other }] : [])]} />; })}{questions.map((question, i) => <Written key={question.id} poll={id} no={i + 1} question={question} others={data.others} />)}</div><FewVotes leftOut={data.leftOut} /></>
        : <Note tone="plain" title={TEXT.opinions.few}>{TEXT.opinions.fewNote}</Note>)}
    </section>
  );
}

/** Chữ các em viết. Xóa rồi không lấy lại được, nên hỏi lại một lần. */
function Written({ poll, no, question, others }: { poll: string; no: number; question: PollQuestion; others: PollResult['others'] }) {
  const [asking, setAsking] = useState<string | null>(null), remove = useDeletePollOther(poll), mine = others.filter(({ questionId }) => questionId === question.id);
  if (!mine.length) return null;
  return (
    <section className="ad-ask">
      <h3>{T.written(no)}</h3>
      <ul className="ad-said">{mine.map(({ id, text }, i) => (
        <li key={`${id}${i}`}><span>{text}</span>{asking === id ? <span className="ad-row"><Button disabled={remove.isPending} onClick={() => remove.mutate(id, { onSuccess: () => setAsking(null) })}>{T.removeOtherYes}</Button><Button kind="quiet" onClick={() => setAsking(null)}>{TEXT.never}</Button></span> : <button type="button" className="ad-text-button" aria-label={T.removeOther(text)} onClick={() => { remove.reset(); setAsking(id); }}><Mark name="bin" /></button>}</li>
      ))}</ul>
      {remove.isError && <p className="form-error" role="alert">{remove.error.message}</p>}
      <p className="muted small">{T.writtenNote}</p>
    </section>
  );
}
