import type { Level, StepAttempt, TheoryLesson } from 'contracts';
import { useCallback, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { findLesson } from '../data/course.ts';
import { saveStep, sendAttempt, SHOW_DRAFTS, useCompleteLesson, useCourse, useLesson, useMe, useVoice } from '../data/index.tsx';
import { Player } from '../player/Player.tsx';
import { Button } from 'ui';
import { LoadFailed, Notice } from '../Shell.tsx';
import { TEXT } from '../text.ts';

const BackToPath = () => <Link href="/lo-trinh" className="button primary">{TEXT.backPath}</Link>;

export function Lesson({ id, level }: { id: string; level: Level }) {
  const { data, failed, retry } = useCourse(level), found = data && findLesson(data.course, id);
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  if (!found) return <Notice title={TEXT.notFound}><BackToPath /></Notice>;
  const { lesson } = found, status = data.progress.lessons[id]?.status;
  if (status === 'locked') return <Notice title={lesson.title} note={TEXT.lockedNote}><BackToPath /></Notice>;
  if (lesson.status === 'needs-content') return <Notice title={TEXT.notReady} note={TEXT.notReadyNote}><SkipLab id={id} show={status === 'current'} /><BackToPath /></Notice>;
  if (lesson.kind !== 'theory') return <Notice title={TEXT.notBuilt} note={TEXT.notBuiltNote[lesson.kind]}><SkipLab id={id} show={status === 'current'} /><BackToPath /></Notice>;
  return <Theory id={id} kid={level === 'lop5'} again={status === 'done'} startAt={data.progress.next?.lessonId === id ? data.progress.next.stepIndex : 0} />;
}

/** Chỉ ở bản duyệt: đi qua bài chưa có màn để xem được các bài phía sau. */
function SkipLab({ id, show }: { id: string; show: boolean }) {
  const [, navigate] = useLocation(), complete = useCompleteLesson();
  return SHOW_DRAFTS && show ? <Button kind="quiet" disabled={complete.isPending} onClick={() => complete.mutate(id, { onSuccess: () => navigate('/lo-trinh') })}>{TEXT.skipLab}</Button> : null;
}

function Theory({ id, ...rest }: { id: string; kid: boolean; again: boolean; startAt: number }) {
  const { data: lesson, isError, refetch } = useLesson(id);
  if (isError) return <LoadFailed retry={() => void refetch()} />;
  return lesson ? <TheoryPlayer lesson={lesson} {...rest} /> : null;
}

function TheoryPlayer({ lesson, kid, again, startAt }: { lesson: TheoryLesson; kid: boolean; again: boolean; startAt: number }) {
  const [, navigate] = useLocation(), complete = useCompleteLesson(), voice = useVoice(), sound = useMe().data?.settings.sound !== 'off', { id } = lesson;
  // Tiến độ đổi trong lúc học, nên chỉ lấy bước mở đầu và trạng thái học lại một lần.
  const [opened] = useState({ startAt, again });
  const onAttempt = useCallback((attempt: StepAttempt) => void sendAttempt(id, attempt), [id]);
  const onStep = useCallback((index: number) => { if (!opened.again) saveStep(id, index); }, [id, opened]);
  const onFinish = (): void => { if (!complete.isPending) complete.mutate(id, { onSuccess: () => navigate('/lo-trinh', { state: { finished: id, first: !opened.again } }) }); };
  return <Player lesson={lesson} startAt={opened.startAt} kid={kid} voice={voice} sound={sound} onAttempt={onAttempt} onStep={onStep} onFinish={onFinish} />;
}
