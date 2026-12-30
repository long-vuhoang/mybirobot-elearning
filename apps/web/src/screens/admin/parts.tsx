/** Những mảnh dùng ở nhiều màn quản trị. */
import type { SchoolClass, SchoolStudent } from 'contracts';
import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { LoadFailed, Notice } from '../../shell/index.ts';
import { Mark } from './marks.tsx';
import { TEXT } from './text.ts';
import { CLASSES, classUrl, studentUrl } from './urls.ts';

interface Loading<T> { data: T | undefined; isError: boolean; error: Error | null; refetch(): unknown }
/** Chưa có gì thì để trống, hỏng thì báo. Tải lại hỏng mà đang có dữ liệu cũ thì vẫn hiện dữ liệu cũ. */
export function Loaded<T>({ from: { data, isError, error, refetch }, children }: { from: Loading<T>; children(data: T): ReactNode }) {
  if (data !== undefined) return children(data);
  if (!isError) return null;
  return error && 'code' in error && error.code === 'NOT_FOUND' ? <Notice title={error.message}><Link href={CLASSES} className="button primary">{TEXT.toClasses}</Link></Notice> : <LoadFailed retry={() => void refetch()} />;
}

export const Crumb = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="ad-crumb"><Mark name="back" />{children}</Link>;

export const State = ({ student: { locked, onFirstPassword } }: { student: SchoolStudent }) => <span className="ad-tag" data-tone={locked ? 'locked' : onFirstPassword ? 'wait' : undefined}>{locked && <Mark name="lock" size={16} />}{locked ? TEXT.locked : onFirstPassword ? TEXT.waiting : TEXT.active}</span>;

/** Cả dòng là một đường dẫn, nên bấm chỗ nào cũng được và bàn phím dừng đúng một lần ở mỗi lớp. */
export const ClassList = ({ classes }: { classes: readonly SchoolClass[] }) => (
  <div className="ad-list">
    <div className="ad-line ad-lines-head" data-kind="class" aria-hidden="true"><span>{TEXT.className_}</span><span className="ad-num">{TEXT.pupils}</span><span>{TEXT.signedIn}</span></div>
    {classes.map(({ id, name, students, onFirstPassword }) => (
      <Link key={id} href={classUrl(id)} className="ad-line" data-kind="class">
        <span><span className="sr-only">{TEXT.className_} </span><b>{name}</b></span> <span className="ad-num">{students}<span className="sr-only"> {TEXT.spoken.pupils}</span></span> <span className="ad-fill"><span><i style={{ width: `${students ? (100 * (students - onFirstPassword)) / students : 0}%` }} /></span><span className="ad-ratio">{students - onFirstPassword}/{students}<span className="sr-only"> {TEXT.spoken.signedIn}</span></span></span>
      </Link>
    ))}
  </div>
);
/** room: hiện thêm tên lớp, khi danh sách gồm nhiều lớp. */
export const StudentList = ({ students, room = false }: { students: readonly SchoolStudent[]; room?: boolean }) => (
  <div className="ad-list">
    <div className="ad-line ad-lines-head" data-kind="student" aria-hidden="true"><span>{TEXT.name}</span><span className="ad-wide">{TEXT.username}</span><span>{TEXT.state}</span></div>
    {students.map((student) => <Link key={student.id} href={studentUrl(student.id)} className="ad-line" data-kind="student"><span><b>{student.displayName}</b>{room && <span className="ad-room"> {student.class.name}</span>}</span><span className="ad-code ad-wide">{student.username}</span><State student={student} /></Link>)}
  </div>
);
export const Find = ({ label, value, onChange }: { label: string; value: string; onChange(value: string): void }) => <label className="ad-find"><span className="sr-only">{label}</span><input type="search" placeholder={label} value={value} autoComplete="off" spellCheck={false} onChange={(event) => onChange(event.target.value)} /></label>;
