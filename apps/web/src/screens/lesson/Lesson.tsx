import type { Level } from 'contracts';
import { Suspense } from 'react';
import { findLesson, isBuilt, useCourse } from '../../data/index.ts';
import { LoadFailed, Notice } from '../../shell/index.ts';
import { BackToPath, NotBuilt, SkipLab } from './NotBuilt.tsx';
import { PLAYERS } from './players.tsx';
import { TEXT } from './text.ts';

export function Lesson({ id, level }: { id: string; level: Level }) {
  const { data, failed, retry } = useCourse(level), found = data && findLesson(data.course, id);
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  if (!found) return <Notice title={TEXT.notFound}><BackToPath /></Notice>;
  const { lesson } = found, status = data.progress.lessons[id]?.status;
  if (status === 'locked') return <Notice title={lesson.title} note={TEXT.lockedNote}><BackToPath /></Notice>;
  if (lesson.status === 'needs-content') return <Notice title={TEXT.notReady} note={TEXT.notReadyNote}><SkipLab id={id} show={status === 'current'} /><BackToPath /></Notice>;
  if (!isBuilt(lesson.kind)) return <NotBuilt id={id} kind={lesson.kind} current={status === 'current'} />;
  const Play = PLAYERS[lesson.kind];
  return <Suspense fallback={null}><Play id={id} kid={level === 'lop5'} again={status === 'done'} startAt={data.progress.next?.lessonId === id ? data.progress.next.stepIndex : 0} /></Suspense>;
}
