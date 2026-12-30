/** Soạn một phiếu khảo sát: tên, hình trên lời mời, các câu hỏi. Chưa bấm Lưu thì chưa có gì được ghi. */
import type { Poll, PollAsk, PollDraft, PollPicture, PollQuestion } from 'contracts';
import { POLL_LIMITS, pollFault, tidyPoll } from 'contracts/poll';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Button, Field, IconButton } from 'ui';
import { useLocation } from 'wouter';
import { pollPicture, usePolls, useSavePoll } from '../../data/index.ts';
import { movingUrl, pictureUrl } from '../../pictures/index.ts';
import { Mark } from './marks.tsx';
import { Note } from './Note.tsx';
import { Crumb, Loaded } from './parts.tsx';
import { TEXT } from './text.ts';
import { POLLS, pollUrl } from './urls.ts';

/** Hộp mời đúng như học sinh thấy, do web/app đưa vào. */
export type Preview = (poll: PollAsk, image: string, close: () => void) => ReactNode;
/** key để React giữ đúng ô đang gõ khi đổi thứ tự hay xóa câu ở giữa. */
type Row = PollQuestion & { key: number };
const T = TEXT.poll, KINDS = ['yes_no', 'one', 'many'] as const, TYPES = ['image/gif', 'image/png', 'image/webp'];
let lastKey = 0;
const blank = (): Row => ({ key: ++lastKey, id: '', ask: '', kind: 'yes_no', options: ['', ''], other: false });
const rowOf = (question: PollQuestion): Row => ({ ...question, key: ++lastKey, options: question.options.length ? question.options : ['', ''] });

export function PollEditor({ id, preview }: { id: string | null; preview: Preview }) {
  const polls = usePolls();
  if (id === null) return <Form preview={preview} />;
  return <Loaded from={polls}>{(all) => { const poll = all.find((one) => one.id === id); const open = !!poll?.classes.some((one) => one.open); return poll && !poll.answered && !open ? <Form poll={poll} preview={preview} /> : <main className="ad-main"><Crumb href={poll ? pollUrl(poll.id) : POLLS}>{poll?.title ?? T.title}</Crumb><h1>{poll ? (poll.answered ? T.locked : T.closeFirst) : T.gone}</h1></main>; }}</Loaded>;
}

function Form({ poll, preview }: { poll?: Poll; preview: Preview }) {
  const [title, setTitle] = useState(poll?.title ?? ''), [picture, setPicture] = useState<PollPicture>(poll?.picture ?? 'kitten'), [rows, setRows] = useState<Row[]>(() => poll?.questions.map(rowOf) ?? [blank()]), [fault, setFault] = useState<string | null>(null), [trying, setTrying] = useState(false);
  /** Hình vừa chọn từ máy, và địa chỉ để xem ngay. Chưa gửi đi đâu. */
  const [chosen, setChosen] = useState<{ file: File; url: string } | null>(null), file = useRef<HTMLInputElement>(null), save = useSavePoll(), [, navigate] = useLocation(), /** Phiếu mới đã tạo xong mà gửi hình hỏng: bấm Lưu lần nữa thì sửa phiếu đó, không tạo thêm. */ made = useRef(poll?.id ?? null), dirty = useRef(false);
  const own = chosen?.url ?? (poll?.picture === 'own' ? pollPicture(poll.id) : ''), problem = fault ?? (save.isError ? save.error.message : null);
  // Đóng nhầm tab lúc đang soạn dở thì trình duyệt hỏi lại.
  useEffect(() => { const ask = (event: BeforeUnloadEvent): void => { if (dirty.current) event.preventDefault(); }; addEventListener('beforeunload', ask); return () => removeEventListener('beforeunload', ask); }, []);

  const touch = (): void => { dirty.current = true; setFault(null); save.reset(); };
  const change = (key: number, part: Partial<Row>): void => { touch(); setRows((all) => all.map((row) => (row.key === key ? { ...row, ...part } : row))); };
  const raise = (at: number): void => { touch(); setRows((all) => all.map((row, i) => (i === at - 1 ? all[at]! : i === at ? all[at - 1]! : row))); };
  /** Phiếu đã gọn gàng, hoặc null và nói vì sao chưa dùng được. */
  const draftNow = (): PollDraft | null => { const draft = tidyPoll({ title, picture, questions: rows.map(({ key: _, ...question }) => question) }), wrong = pollFault(draft); setFault(wrong); return wrong ? null : draft; };
  const pickFile = (one: File | undefined): void => {
    if (!one) return;
    touch();
    if (!TYPES.includes(one.type) || one.size > POLL_LIMITS.pictureBytes) { setFault(T.badPicture); return; }
    const reader = new FileReader();
    reader.onload = () => { setChosen({ file: one, url: reader.result as string }); setPicture('own'); };
    reader.onerror = () => setFault(T.badPicture);
    reader.readAsDataURL(one);
  };
  const submit = (): void => {
    const draft = draftNow();
    if (draft) save.mutate({ id: made.current, draft, image: picture === 'own' ? chosen?.file ?? null : null, onMade: (id) => { made.current = id; } }, { onSuccess: ({ id }) => { dirty.current = false; navigate(pollUrl(id), { replace: true }); } });
  };
  const pictures: [PollPicture, string, ReactNode][] = [['kitten', T.pictures.kitten, <img key="k" src={movingUrl('kitten', false)} alt="" />], ['robot', T.pictures.robot, <img key="r" src={pictureUrl('robot')} alt="" />], ['own', own ? T.pictures.replace : T.pictures.own, own ? <img key="o" src={own} alt="" /> : <span key="o"><Mark name="upload" size={32} /></span>], ['none', T.pictures.none, <span key="n">–</span>]];
  return (
    <main className="ad-main">
      <Crumb href={poll ? pollUrl(poll.id) : POLLS}>{poll?.title ?? T.title}</Crumb>
      <div className="ad-top"><div><h1>{poll ? T.edit : T.make}</h1><p className="muted">{T.draftNote}</p></div><div className="ad-row"><Button kind="quiet" onClick={() => { if (draftNow()) setTrying(true); }}>{T.tryOut}</Button></div></div>
      <Field label={T.nameLabel} value={title} maxLength={POLL_LIMITS.title} autoComplete="off" onChange={(event) => { touch(); setTitle(event.target.value); }} />
      <section className="ad-stack">
        <h2>{T.picture}</h2>
        <div className="ad-pictures" role="group" aria-label={T.picture}>{pictures.map(([name, label, art]) => <button key={name} type="button" aria-pressed={picture === name} onClick={() => { if (name === 'own') file.current!.click(); else { touch(); setPicture(name); } }}>{art}<span>{label}</span></button>)}</div>
        <input ref={file} type="file" accept={TYPES.join(',')} hidden onChange={(event) => { pickFile(event.target.files?.[0]); event.target.value = ''; }} />
        <p className="muted small">{T.pictureNote}</p>
      </section>
      {rows.map((row, i) => <Question key={row.key} row={row} no={i + 1} onChange={(part) => change(row.key, part)} onRaise={i ? () => raise(i) : null} onRemove={rows.length > 1 ? () => { touch(); setRows(rows.filter(({ key }) => key !== row.key)); } : null} />)}
      <div className="ad-row"><Button kind="quiet" disabled={rows.length >= POLL_LIMITS.questions} onClick={() => { touch(); setRows([...rows, blank()]); }}><Mark name="plus" />{T.addQuestion}</Button><span className="muted small">{T.most(rows.length, POLL_LIMITS.questions)}</span></div>
      <Note tone="retry" title={T.privacy}><p>{T.privacyNote}</p></Note>
      {problem && <p className="form-error" role="alert">{problem}</p>}
      <div className="ad-row"><Button disabled={save.isPending} onClick={submit}>{TEXT.save}</Button><Button kind="quiet" disabled={save.isPending} onClick={() => { dirty.current = false; navigate(poll ? pollUrl(poll.id) : POLLS); }}>{TEXT.never}</Button></div>
      {trying && preview({ id: '', ...tidyPoll({ title, picture, questions: rows.map(({ key: _, ...question }) => question) }) }, own, () => setTrying(false))}
    </main>
  );
}

function Question({ row: { ask, kind, options, other }, no, onChange, onRaise, onRemove }: { row: Row; no: number; onChange(part: Partial<Row>): void; onRaise: (() => void) | null; onRemove: (() => void) | null }) {
  const name = T.no(no);
  return (
    <section className="ad-box" aria-label={name}>
      <div className="ad-head"><h2>{name}</h2><div>{onRaise && <IconButton label={T.raise(no)} onClick={onRaise}><Mark name="raise" /></IconButton>}{onRemove && <IconButton label={T.removeQuestion(no)} onClick={onRemove}><Mark name="bin" /></IconButton>}</div></div>
      <input className="ad-input" aria-label={T.askLabel(no)} placeholder={T.askHint} value={ask} maxLength={POLL_LIMITS.ask} onChange={(event) => onChange({ ask: event.target.value })} />
      <div className="ad-kinds" role="group" aria-label={T.kindLabel(no)}>{KINDS.map((one) => <button key={one} type="button" aria-pressed={kind === one} onClick={() => onChange({ kind: one })}>{T.kinds[one]}</button>)}</div>
      {kind === 'yes_no' ? <p className="muted">{T.yesNoNote}</p> : (
        <>
          <div className="ad-options">{options.map((option, i) => <div key={i}><input className="ad-input" aria-label={T.optionLabel(no, i + 1)} placeholder={T.optionHint(i + 1)} value={option} maxLength={POLL_LIMITS.option} onChange={(event) => onChange({ options: options.map((old, at) => (at === i ? event.target.value : old)) })} />{options.length > POLL_LIMITS.fewestOptions && <IconButton label={T.removeOption(i + 1)} onClick={() => onChange({ options: options.filter((_, at) => at !== i) })}><Mark name="bin" /></IconButton>}</div>)}</div>
          <div className="ad-row"><Button kind="quiet" disabled={options.length >= POLL_LIMITS.options} onClick={() => onChange({ options: [...options, ''] })}><Mark name="plus" />{T.addOption}</Button><label className="ad-agree"><input type="checkbox" checked={other} onChange={(event) => onChange({ other: event.target.checked })} />{T.withOther}</label></div>
        </>
      )}
    </section>
  );
}
