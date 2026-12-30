/** Nhập danh sách lớp từ Excel: chọn tệp, xem lại, tạo tài khoản, in phiếu. */
import { type Me, ROSTER_LIMITS, type RosterReply, type RosterRow } from 'contracts';
import { properName, roomName } from 'contracts/roster';
import { type DragEvent, useRef, useState } from 'react';
import { Button } from 'ui';
import { Unreachable, useImportRoster, useSlips } from '../../data/index.ts';
import { Mark } from './marks.tsx';
import templateUrl from './mau-danh-sach.xlsx?url';
import { Note } from './Note.tsx';
import { readRoster } from './readRoster.ts';
import { schoolYearOf, yearsAround } from './sheet.ts';
import { Slips } from './Slips.tsx';
import { TEXT } from './text.ts';

/** Danh sách dài thì hiện chừng này là đủ biết sai kiểu gì. */
const MOST_PROBLEMS = 100, MOST_WARNINGS = 10;

interface Opened { name: string; rows: RosterRow[]; ignored: string[] }

export function Roster({ me }: { me: Me }) {
  const slips = useSlips('roster'), send = useImportRoster(), input = useRef<HTMLInputElement>(null), thisYear = schoolYearOf(new Date());
  const [file, setFile] = useState<Opened | null>(null), [year, setYear] = useState(thisYear), [reply, setReply] = useState<RosterReply | null>(null), [agreed, setAgreed] = useState(false);
  const [reading, setReading] = useState(false), [trouble, setTrouble] = useState<string | null>(null), [over, setOver] = useState(false);
  if (slips) return <Slips pile="roster" slips={slips} school={me.school} title={TEXT.made(slips.length)} done={TEXT.done} />;

  const check = (rows: RosterRow[], schoolYear: string): void => { setReply(null); setAgreed(false); send.mutate({ schoolYear, save: false, confirmed: false, rows }, { onSuccess: setReply }); };
  const open = async (picked: File | undefined): Promise<void> => {
    if (!picked || reading || send.isPending) return;
    send.reset(); setReading(true); setTrouble(null);
    const result = await readRoster(picked);
    setReading(false);
    if ('trouble' in result) { setTrouble(result.trouble); setFile(null); setReply(null); return; }
    setFile({ name: picked.name, ...result });
    check(result.rows, year);
  };
  // Có cảnh báo mới thì máy chủ không tạo mà trả về để xem lại. Có phiếu thì màn phiếu tự hiện ra.
  const create = (): void => { if (file) send.mutate({ schoolYear: year, save: true, confirmed: agreed, rows: file.rows }, { onSuccess: (next) => { setReply(next); setAgreed(false); } }); };
  const drop = (event: DragEvent): void => { event.preventDefault(); setOver(false); void open(event.dataTransfer.files[0]); };
  const picker = <input ref={input} type="file" accept=".xlsx" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => { const picked = event.target.files?.[0]; event.target.value = ''; void open(picked); }} />;
  const saving = send.isPending && send.variables.save;

  if (!file) return (
    <main className="ad-main">
      <div><h1>{TEXT.roster}</h1><p className="muted">{TEXT.rosterNote}</p></div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: kéo thả chỉ là lối tắt, nút Chọn tệp làm được đủ việc đó bằng bàn phím */}
      <div className="ad-drop" data-over={over || undefined} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
        <Mark name="upload" size={36} />
        <h2>{TEXT.drop}</h2>
        <p className="muted">{TEXT.dropNote(ROSTER_LIMITS.rows)}</p>
        <div className="ad-row">{picker}<Button disabled={reading} onClick={() => input.current?.click()}>{reading ? TEXT.reading : TEXT.pick}</Button><a className="button quiet" href={templateUrl} download="mau-danh-sach-lop.xlsx">{TEXT.template}</a></div>
      </div>
      {trouble && <p className="form-error" role="alert">{trouble}</p>}
      <p className="muted">{TEXT.privacy}</p>
    </main>
  );
  return (
    <main className="ad-main">
      <div><h1>{TEXT.roster}</h1><p className="muted">{TEXT.reviewNote}</p></div>
      <div className="ad-file">
        <div><b>{file.name}</b><p className="muted small">{TEXT.fileNote(file.rows.length)}</p></div>
        <div className="ad-row">
          <label className="ad-row">{TEXT.schoolYear}<select value={year} disabled={send.isPending} onChange={(event) => { setYear(event.target.value); check(file.rows, event.target.value); }}>{yearsAround(thisYear).map((one) => <option key={one}>{one}</option>)}</select></label>
          {picker}<Button kind="quiet" disabled={reading || send.isPending} onClick={() => input.current?.click()}>{reading ? TEXT.reading : TEXT.pickOther}</Button>
        </div>
      </div>
      {file.ignored.length > 0 && <p className="muted">{TEXT.ignored(file.ignored.join(', '))}</p>}
      {send.isPending && !saving && <p className="muted" role="status">{TEXT.checking}</p>}
      {send.isError && <div className="ad-stack" role="alert"><p className="form-error">{send.variables.save && send.error instanceof Unreachable ? TEXT.unsure : send.error.message}</p><Button kind="quiet" onClick={() => check(file.rows, year)}>{TEXT.checkAgain}</Button></div>}
      {reply && !send.isError && (reply.problems.length ? <Problems reply={reply} rows={file.rows} /> : <Ready reply={reply} rows={file.rows} agreed={agreed} saving={saving} onAgree={setAgreed} onCreate={create} />)}
    </main>
  );
}

function Problems({ reply: { problems }, rows }: { reply: RosterReply; rows: readonly RosterRow[] }) {
  const lines = new Map<number, string[]>();
  for (const { line, message } of problems) lines.set(line, [...lines.get(line) ?? [], message]);
  const bad = rows.filter(({ line }) => lines.has(line));
  return (
    <>
      <Note tone="retry" title={TEXT.problems(bad.length)}>{TEXT.problemsNote}</Note>
      <div className="ad-list" data-bad="">
        <table>
          <thead><tr><th className="ad-num ad-wide">{TEXT.line}</th><th>{TEXT.name}</th><th>{TEXT.grade}</th><th>{TEXT.className_}</th></tr></thead>
          <tbody>{bad.slice(0, MOST_PROBLEMS).map((row) => <tr key={row.line}><td className="ad-num ad-wide">{row.line}</td><td><b>{row.displayName || TEXT.empty}</b>{lines.get(row.line)!.map((message) => <span key={message} className="ad-why">{message}</span>)}</td><td>{row.grade}</td><td>{row.className}</td></tr>)}</tbody>
        </table>
      </div>
      {bad.length > MOST_PROBLEMS && <p className="muted">{TEXT.moreProblems(bad.length - MOST_PROBLEMS)}</p>}
      <div className="ad-row"><Button disabled>{TEXT.createIdle}</Button><span className="muted">{TEXT.fixFirst}</span></div>
    </>
  );
}

function Ready({ reply: { classes, warnings }, rows, agreed, saving, onAgree, onCreate }: { reply: RosterReply; rows: readonly RosterRow[]; agreed: boolean; saving: boolean; onAgree(agreed: boolean): void; onCreate(): void }) {
  const total = (key: 'added' | 'kept'): number => classes.reduce((sum, room) => sum + room[key], 0), added = total('added');
  return (
    <>
      {added ? <Note tone="ok" title={TEXT.fine}>{TEXT.fineNote(added, classes.filter((room) => room.added).length, total('kept'))}</Note> : <Note tone="ok" title={TEXT.nothingNew}>{TEXT.nothingNewNote}</Note>}
      {warnings.length > 0 && (
        <Note tone="retry" title={TEXT.warnings}>
          <ul>{warnings.slice(0, MOST_WARNINGS).map(({ message }) => <li key={message}>{message}</li>)}</ul>
          {warnings.length > MOST_WARNINGS && <p>{TEXT.moreWarnings(warnings.length - MOST_WARNINGS)}</p>}
          <label className="ad-agree"><input type="checkbox" checked={agreed} disabled={saving} onChange={(event) => onAgree(event.target.checked)} />{TEXT.agree}</label>
        </Note>
      )}
      {added > 0 && <div className="ad-row"><Button disabled={saving || (warnings.length > 0 && !agreed)} onClick={onCreate}>{saving ? TEXT.creating : TEXT.create(added)}</Button></div>}
      <div className="ad-list">
        <table>
          <thead><tr><th>{TEXT.className_}</th><th className="ad-num">{TEXT.added}</th><th className="ad-num">{TEXT.kept}</th></tr></thead>
          <tbody>{classes.map((room) => <tr key={room.name}><td><b>{room.name}</b></td><td className="ad-num">{room.added}</td><td className="ad-num">{room.kept}</td></tr>)}</tbody>
        </table>
      </div>
      <details className="ad-rows">
        <summary>{TEXT.allRows(rows.length)}</summary>
        <div className="ad-list"><table>
          <thead><tr><th className="ad-num ad-wide">{TEXT.line}</th><th>{TEXT.name}</th><th>{TEXT.grade}</th><th>{TEXT.className_}</th></tr></thead>
          <tbody>{rows.map((row) => <tr key={row.line}><td className="ad-num ad-wide">{row.line}</td><td><b>{properName(row.displayName)}</b></td><td>{row.grade}</td><td>{roomName(row.className)}</td></tr>)}</tbody>
        </table></div>
      </details>
    </>
  );
}
