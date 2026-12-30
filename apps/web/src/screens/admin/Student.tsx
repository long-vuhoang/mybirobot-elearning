/** Một học sinh: sửa tên, chuyển lớp, đặt lại mật khẩu, khóa. */
import type { Me, SchoolStudent } from 'contracts';
import { properName } from 'contracts/roster';
import { type FormEvent, useState } from 'react';
import { Button, Field } from 'ui';
import { useLocation } from 'wouter';
import { useChangeStudent, useDeleteStudent, useResetPassword, useSchoolClasses, useSchoolStudent, useSlips } from '../../data/index.ts';
import { Note } from './Note.tsx';
import { Crumb, Loaded, State, StudentTabs } from './parts.tsx';
import { Sheet } from './Slips.tsx';
import { TEXT } from './text.ts';
import { classUrl } from './urls.ts';

export const Student = ({ me, id }: { me: Me; id: string }) => <Loaded from={useSchoolStudent(id)}>{(student) => <Profile me={me} student={student} />}</Loaded>;

function Profile({ me, student }: { me: Me; student: SchoolStudent }) {
  const { id, displayName, username, locked } = student, slip = useSlips(`student/${id}`)?.[0], reset = useResetPassword(), change = useChangeStudent(id), [open, setOpen] = useState<'name' | 'class' | 'remove' | null>(null);
  const busy = reset.isPending || change.isPending, edit = (what: 'name' | 'class' | 'remove') => (): void => { change.reset(); setOpen(what); }, close = (): void => { change.reset(); setOpen(null); };
  return (
    <main className="ad-main">
      <div className="ad-noprint"><Crumb href={classUrl(student.class.id)}>{TEXT.className(student.class.name)}</Crumb></div>
      <h1 className="ad-noprint">{displayName}</h1>
      <div className="ad-noprint"><StudentTabs id={id} on="manage" /></div>
      {slip && (
        <>
          <div className="ad-secret ad-noprint" role="status"><div><b>{TEXT.newPassword}</b><p className="ad-code">{slip.password}</p><p className="muted small">{TEXT.oneTime}</p></div><Button onClick={() => print()}>{TEXT.printOne}</Button></div>
          <Sheet slips={[slip]} school={me.school} label={TEXT.slips} printOnly />
        </>
      )}
      <dl className="ad-facts ad-noprint">
        <div><dt>{TEXT.name}</dt><dd>{open === 'name' ? <NameForm student={student} change={change} onClose={close} /> : <>{displayName}<button type="button" className="ad-text-button" disabled={busy} onClick={edit('name')}>{TEXT.rename}</button></>}</dd></div>
        <div><dt>{TEXT.className_}</dt><dd>{open === 'class' ? <ClassForm student={student} change={change} onClose={close} /> : <>{student.class.name}<button type="button" className="ad-text-button" disabled={busy} onClick={edit('class')}>{TEXT.move}</button></>}</dd></div>
        <div><dt>{TEXT.username}</dt><dd className="ad-code">{username}</dd></div>
        <div><dt>{TEXT.state}</dt><dd><State student={student} /></dd></div>
      </dl>
      {(reset.isError || (change.isError && !open)) && <p className="form-error ad-noprint" role="alert">{(reset.error ?? change.error)!.message}</p>}
      <div className="ad-act ad-noprint"><div><b>{TEXT.reset}</b><p className="muted small">{locked ? TEXT.resetLocked : TEXT.resetNote}</p></div><Button kind="quiet" aria-label={TEXT.reset} disabled={busy || locked} onClick={() => reset.mutate(id)}>{TEXT.resetYes}</Button></div>
      <div className="ad-act ad-noprint"><div><b>{locked ? TEXT.unlock : TEXT.lock}</b><p className="muted small">{locked ? TEXT.unlockNote : TEXT.lockNote}</p></div><Button kind="quiet" aria-label={locked ? TEXT.unlock : TEXT.lock} disabled={busy} onClick={() => change.mutate({ locked: !locked })}>{locked ? TEXT.unlockYes : TEXT.lockYes}</Button></div>
      {open === 'remove' ? <RemoveForm student={student} onClose={close} /> : <div className="ad-act ad-noprint"><div><b>{TEXT.remove}</b><p className="muted small">{TEXT.removeNote}</p></div><Button kind="quiet" disabled={busy} onClick={edit('remove')}>{TEXT.remove}</Button></div>}
    </main>
  );
}

interface FormProps { student: SchoolStudent; change: ReturnType<typeof useChangeStudent>; onClose(): void }
const Answer = ({ change, idle, onClose }: { change: FormProps['change']; idle: boolean; onClose(): void }) => <><div className="ad-row"><Button type="submit" disabled={idle || change.isPending}>{TEXT.save}</Button><Button kind="quiet" disabled={change.isPending} onClick={onClose}>{TEXT.never}</Button></div>{change.isError && <p className="form-error" role="alert">{change.error.message}</p>}</>;

function NameForm({ student, change, onClose }: FormProps) {
  const [name, setName] = useState(student.displayName);
  const submit = (event: FormEvent): void => { event.preventDefault(); change.mutate({ displayName: name }, { onSuccess: onClose }); };
  // biome-ignore lint/a11y/noAutofocus: vừa bấm Sửa thì ô này là chỗ gõ tiếp theo
  return <form className="ad-inline" onSubmit={submit}><input aria-label={TEXT.name} value={name} autoFocus autoComplete="off" aria-invalid={change.isError || undefined} onChange={(event) => { change.reset(); setName(event.target.value); }} /><Answer change={change} idle={!name.trim() || name === student.displayName} onClose={onClose} /></form>;
}
function ClassForm({ student, change, onClose }: FormProps) {
  const rooms = useSchoolClasses().data ?? [], year = rooms.find(({ id }) => id === student.class.id)?.schoolYear, [to, setTo] = useState(student.class.id);
  const submit = (event: FormEvent): void => { event.preventDefault(); change.mutate({ classId: to }, { onSuccess: onClose }); };
  // Chỉ chuyển trong cùng năm học. Lên lớp là việc khác, xem docs/13.
  return <form className="ad-inline" onSubmit={submit}><select aria-label={TEXT.moveTo} value={to} onChange={(event) => { change.reset(); setTo(event.target.value); }}>{rooms.filter(({ schoolYear }) => schoolYear === year).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select><Answer change={change} idle={to === student.class.id} onClose={onClose} /></form>;
}
/** Việc duy nhất trong khu này không lấy lại được, nên phải gõ lại họ tên. Máy chủ cũng so lại lần nữa. */
function RemoveForm({ student: { id, displayName, class: room }, onClose }: { student: SchoolStudent; onClose(): void }) {
  const remove = useDeleteStudent(id), [typed, setTyped] = useState(''), [, navigate] = useLocation(), same = properName(typed) === displayName;
  const submit = (event: FormEvent): void => { event.preventDefault(); if (same) remove.mutate(typed, { onSuccess: () => navigate(classUrl(room.id), { replace: true }) }); };
  return (
    <form className="ad-noprint" onSubmit={submit}>
      <Note tone="retry" title={TEXT.removeAsk(displayName)}>
        <p>{TEXT.removeWarn}</p>
        <div className="ad-confirm"><Field label={TEXT.removeType(displayName)} value={typed} autoFocus autoComplete="off" spellCheck={false} onChange={(event) => { remove.reset(); setTyped(event.target.value); }} /></div>
        {remove.isError && <p className="form-error">{remove.error.message}</p>}
        <div className="ad-row ad-answer"><Button type="submit" disabled={!same || remove.isPending}>{TEXT.removeYes}</Button><Button kind="quiet" disabled={remove.isPending} onClick={onClose}>{TEXT.never}</Button></div>
      </Note>
    </form>
  );
}
