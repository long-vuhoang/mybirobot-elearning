import type { Level } from 'contracts';
import { Link, useLocation } from 'wouter';
import { findLesson, isBuilt, SHOW_DRAFTS, useCompleteLesson, useCourse } from '../../data/index.ts';
import { Button } from 'ui';
import { LoadFailed, Notice } from '../../shell/index.ts';
import { PLAYERS } from './players.tsx';
import { TEXT } from './text.ts';

const BackToPath = () => <Link href="/lo-trinh" className="button primary">{TEXT.backPath}</Link>;

export function Lesson({ id, level }: { id: string; level: Level }) {
  const { data, failed, retry } = useCourse(level), found = data && findLesson(data.course, id);
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  if (!found) return <Notice title={TEXT.notFound}><BackToPath /></Notice>;
  const { lesson } = found, status = data.progress.lessons[id]?.status;
  if (status === 'locked') return <Notice title={lesson.title} note={TEXT.lockedNote}><BackToPath /></Notice>;
  if (lesson.status === 'needs-content') return <Notice title={TEXT.notReady} note={TEXT.notReadyNote}><SkipLab id={id} show={status === 'current'} /><BackToPath /></Notice>;
  if (!isBuilt(lesson.kind)) return <Notice title={TEXT.notBuilt} note={TEXT.notBuiltNote[lesson.kind]}><SkipLab id={id} show={status === 'current'} /><BackToPath /></Notice>;
  const Play = PLAYERS[lesson.kind];
  return <Play id={id} kid={level === 'lop5'} again={status === 'done'} startAt={data.progress.next?.lessonId === id ? data.progress.next.stepIndex : 0} />;
}

/** Chỉ ở bản duyệt: đi qua bài chưa có màn để xem được các bài phía sau. */
function SkipLab({ id, show }: { id: string; show: boolean }) {
  const [, navigate] = useLocation(), complete = useCompleteLesson();
  return SHOW_DRAFTS && show ? <Button kind="quiet" disabled={complete.isPending} onClick={() => complete.mutate(id, { onSuccess: () => navigate('/lo-trinh') })}>{TEXT.skipLab}</Button> : null;
}
