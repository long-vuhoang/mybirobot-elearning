import type { StepAttempt, TheoryLesson } from 'contracts';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Button } from 'ui';
import { Link, useLocation } from 'wouter';
import { chime, popSound, snapSound, tapSound } from '../../celebrate/index.ts';
import { saveStep, sendAttempt, useCompleteLesson, useLesson, useMe, useVoice } from '../../data/index.ts';
import { Player } from '../../player/index.ts';
import { LoadFailed, ThemeButton } from '../../shell/index.ts';
import { ExitButton } from './ExitButton.tsx';
import type { FinishState } from './Finish.tsx';
import { FinishFrame } from './FinishFrame.tsx';
import type { LessonPlayerProps } from './players.tsx';
import { TEXT } from './text.ts';
import { XpCounter } from './XpCounter.tsx';

export function Theory({ id, ...rest }: LessonPlayerProps) {
  const { data: lesson, isError, refetch } = useLesson(id);
  if (isError) return <LoadFailed retry={() => void refetch()} />;
  return lesson ? <TheoryPlayer lesson={lesson} {...rest} /> : null;
}

function TheoryPlayer({ lesson, picture, kid, again, startAt, skipped }: { lesson: TheoryLesson } & Omit<LessonPlayerProps, 'id' | 'opened'>) {
  const [, navigate] = useLocation(), complete = useCompleteLesson(), voice = useVoice(), sound = useMe().data?.settings.sound !== 'off', { id } = lesson;
  // Tiến độ đổi trong lúc học, nên chỉ lấy bước mở đầu và trạng thái ôn lại một lần.
  const [opened] = useState({ startAt, again, skipped }), [earned, setEarned] = useState(0);
  // Học tới cuối mà chưa đủ điểm thì làm lại những câu còn thiếu. ready: đã bấm Làm lại.
  const [redo, setRedo] = useState<{ ids: string[]; round: number; ready: boolean } | null>(null);
  const steps = useMemo(() => (redo ? lesson.steps.filter((step) => redo.ids.includes(step.id)) : lesson.steps), [lesson, redo]);
  /** XP thật được cộng từ lúc mở bài, để màn kết thúc báo lại. */
  const real = useRef(0), sent = useRef<Promise<unknown>>(Promise.resolve());
  const onAttempt = useCallback((attempt: StepAttempt) => {
    if (sound && attempt.answer !== null) (attempt.correct ? chime : popSound)();
    const sending = sendAttempt(id, attempt).then(({ worth, gained }) => { real.current += gained; setEarned((now) => now + worth); });
    sent.current = Promise.allSettled([sent.current, sending]);
  }, [id, sound]);
  const onPick = useCallback(() => { if (sound) tapSound(); }, [sound]);
  const onStep = useCallback((index: number) => {
    if (sound) snapSound();
    if (!opened.again && !redo) saveStep(id, index);
  }, [id, opened, redo, sound]);
  const finishing = useRef(false);
  const onFinish = async (): Promise<void> => {
    if (finishing.current) return;
    finishing.current = true;
    // Máy chủ phải nhận đủ các lượt trả lời rồi mới xét được đã qua bài chưa.
    await sent.current;
    complete.mutate(id, {
      onSuccess: ({ redo: ids }) => { if (ids.length) setRedo({ ids, round: (redo?.round ?? 0) + 1, ready: false }); else navigate(`/hoc/${id}/xong`, { state: { gained: real.current, first: !opened.again } satisfies FinishState }); },
      onSettled: () => { finishing.current = false; },
    });
  };
  return <>
    {redo && !redo.ready
      ? <FinishFrame picture={picture} title={TEXT.redoTitle(redo.ids.length)} kid={kid}
          actions={<><Button autoFocus onClick={() => setRedo({ ...redo, ready: true })}>{TEXT.redo}</Button><Link href="/lo-trinh" className="button quiet">{TEXT.backPath}</Link></>}>
          <p className="muted">{TEXT.redoNote(voice)}</p>
        </FinishFrame>
      : <Player key={redo?.round ?? 0} lesson={{ ...lesson, steps }} startAt={redo ? 0 : opened.startAt} skipped={redo ? [] : opened.skipped} kid={kid} voice={voice} tools={<ThemeButton />}
        exit={<ExitButton note={opened.again ? 'again' : 'saved'} />}
        onPick={onPick} onAttempt={onAttempt} onStep={onStep} onFinish={() => void onFinish()} />}
    <XpCounter earned={earned} sound={sound} />
  </>;
}
