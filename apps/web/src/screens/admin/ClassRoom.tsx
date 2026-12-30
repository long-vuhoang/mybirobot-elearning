/** Một lớp: học sinh, thêm một em, cấp lại phiếu cho các em chưa đăng nhập. */
import type { Me, SchoolClass, SchoolStudent } from 'contracts';
import { plain, pupilKey } from 'contracts/roster';
import { type FormEvent, useState } from 'react';
import { Button, Field } from 'ui';
import { useLocation } from 'wouter';
import { useAddStudent, useReissueSlips, useSchoolClasses, useSlips, useStudentsIn } from '../../data/index.ts';
import { Note } from './Note.tsx';
import { ClassTabs, Crumb, Find, Loaded, StudentList } from './parts.tsx';
import { Slips } from './Slips.tsx';
import { SurveyBox } from './SurveyBox.tsx';
import { TEXT } from './text.ts';
import { CLASSES, studentUrl } from './urls.ts';

export function ClassRoom({ me, id }: { me: Me; id: string }) {
  const rooms = useSchoolClasses(), students = useStudentsIn(id), pile = `class/${id}` as const, slips = useSlips(pile);
  if (slips) return <Slips pile={pile} slips={slips} school={me.school} title={TEXT.reissued(slips.length)} done={TEXT.backToClass} />;
  return <Loaded from={students}>{(all) => { const room = rooms.data?.find((one) => one.id === id); return room && <Room room={room} students={all} />; }}</Loaded>;
}

function Room({ room, students }: { room: SchoolClass; students: readonly SchoolStudent[] }) {
  const [text, setText] = useState(''), [open, setOpen] = useState<'add' | 'reissue' | null>(null), reissue = useReissueSlips();
  const waiting = students.filter(({ onFirstPassword, locked }) => onFirstPassword && !locked).length, wanted = plain(text), shown = students.filter(({ displayName, username }) => plain(displayName).includes(wanted) || plain(username).includes(wanted));
  return (
    <main className="ad-main">
      <Crumb href={CLASSES}>{TEXT.everyRoom}</Crumb>
      <div className="ad-top">
        <div><h1>{TEXT.className(room.name)}</h1><p className="muted">{TEXT.roomNote(students.length, waiting)}</p></div>
        <div className="ad-row"><Button kind="quiet" aria-expanded={open === 'add'} onClick={() => setOpen(open === 'add' ? null : 'add')}>{TEXT.add}</Button>{waiting > 0 && <Button kind="quiet" aria-expanded={open === 'reissue'} onClick={() => setOpen(open === 'reissue' ? null : 'reissue')}>{TEXT.reissue(waiting)}</Button>}</div>
      </div>
      <ClassTabs id={room.id} on="manage" />
      {open === 'add' && <AddStudent room={room} students={students} onClose={() => setOpen(null)} />}
      {open === 'reissue' && waiting > 0 && (
        <Note tone="retry" title={TEXT.reissueAsk(waiting)}>
          <p>{TEXT.reissueNote}</p>
          {reissue.isError && <p className="form-error">{reissue.error.message}</p>}
          <div className="ad-row ad-answer"><Button disabled={reissue.isPending} onClick={() => reissue.mutate(room.id)}>{TEXT.reissueYes(waiting)}</Button><Button kind="quiet" disabled={reissue.isPending} onClick={() => setOpen(null)}>{TEXT.never}</Button></div>
        </Note>
      )}
      <SurveyBox room={room} />
      {students.length > 0 && <Find label={TEXT.findClass} value={text} onChange={setText} />}
      {shown.length ? <StudentList students={shown} /> : <p className="muted" role="status">{students.length ? TEXT.foundCount(0) : TEXT.emptyRoom}</p>}
    </main>
  );
}

function AddStudent({ room, students, onClose }: { room: SchoolClass; students: readonly SchoolStudent[]; onClose(): void }) {
  const add = useAddStudent(), [name, setName] = useState(''), [, navigate] = useLocation();
  // Thêm em thứ hai trùng cả họ tên và lớp thì được, nhưng phải là cố ý.
  const [asked, setAsked] = useState(false), twin = students.find(({ displayName }) => pupilKey(displayName, room.name) === pupilKey(name, room.name));
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (twin && !asked) { setAsked(true); return; }
    add.mutate({ displayName: name, classId: room.id }, { onSuccess: ({ studentId }) => navigate(studentUrl(studentId)) });
  };
  return (
    <form className="ad-box" onSubmit={submit}>
      <Field label={TEXT.addName(room.name)} value={name} required autoFocus autoComplete="off" error={add.isError} onChange={(event) => { add.reset(); setAsked(false); setName(event.target.value); }} />
      {add.isError && <p className="form-error" role="alert">{add.error.message}</p>}
      {twin && asked && <p className="form-error" role="alert">{TEXT.twin(twin.displayName, twin.username)}</p>}
      <div className="ad-row"><Button type="submit" disabled={!name.trim() || add.isPending}>{twin && asked ? TEXT.addTwin : TEXT.addYes}</Button><Button kind="quiet" disabled={add.isPending} onClick={onClose}>{TEXT.never}</Button></div>
    </form>
  );
}
