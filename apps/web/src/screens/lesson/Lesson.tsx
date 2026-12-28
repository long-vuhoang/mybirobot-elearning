import type { Level } from 'contracts';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { findLesson, hueOf, isBuilt, lessonsOf, useCourse } from '../../data/index.ts';
import { LoadFailed, Notice } from '../../shell/index.ts';
import { Entry } from './Entry.tsx';
import { BackToPath, NotBuilt, SkipLab } from './NotBuilt.tsx';
import { PLAYERS, warmRobot } from './players.tsx';
import { TEXT } from './text.ts';

/** Bài sau là bài 3D thì tải trước robot, nhưng chỉ sau khi câu hỏi đã hiện trọn trên màn và máy rảnh, theo docs/02. Safari chưa có requestIdleCallback nên chờ vài giây. */
function useWarmRobot(soon: boolean): void {
  useEffect(() => {
    if (!soon) return;
    let left = false, release = (): void => undefined;
    const warm = (): void => { void warmRobot().then((done) => { if (left) done(); else release = done; }); };
    const idle = 'requestIdleCallback' in globalThis, timer = idle ? requestIdleCallback(warm) : window.setTimeout(warm, 3000);
    return () => { left = true; if (idle) cancelIdleCallback(timer); else clearTimeout(timer); release(); };
  }, [soon]);
}

export function Lesson({ id, level }: { id: string; level: Level }) {
  const { data, failed, retry } = useCourse(level), found = data && findLesson(data.course, id);
  const lessons = data ? lessonsOf(data.course) : [], at = lessons.findIndex((lesson) => lesson.id === id), next = lessons[at + 1];
  const [opened, setOpened] = useState(false), onOpen = useCallback(() => setOpened(true), []);
  useWarmRobot(opened && lessons[at]?.kind !== 'lab3d' && next?.kind === 'lab3d' && next.status === 'ready');
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  if (!found) return <Notice title={TEXT.notFound}><BackToPath /></Notice>;
  const { lesson, chapter, chapterIndex } = found, status = data.progress.lessons[id]?.status;
  if (status === 'locked') return <Notice title={lesson.title} note={TEXT.lockedNote}><BackToPath /></Notice>;
  if (lesson.status === 'needs-content') return <Notice title={TEXT.notReady} note={TEXT.notReadyNote}><SkipLab id={id} show={status === 'current'} /><BackToPath /></Notice>;
  if (!isBuilt(lesson.kind)) return <NotBuilt id={id} kind={lesson.kind} current={status === 'current'} />;
  const Play = PLAYERS[lesson.kind];
  return <Entry key={id} lesson={lesson} chapter={TEXT.chapterLine(chapterIndex + 1, chapter.title)} hue={hueOf(chapterIndex)} onOpen={onOpen}><Suspense fallback={null}><Play id={id} chapter={{ id: chapter.id, no: chapterIndex + 1 }} picture={lesson.picture} kid={level === 'lop5'} again={status === 'done'} startAt={data.progress.next?.lessonId === id ? data.progress.next.stepIndex : 0} skipped={data.progress.next?.lessonId === id ? data.progress.next.skipped : []} opened={opened} /></Suspense></Entry>;
}
