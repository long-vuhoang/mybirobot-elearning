import type { StepAttempt, TheoryLesson } from 'contracts';
import { useCallback, useState } from 'react';
import { useLocation } from 'wouter';
import { chime, popSound, snapSound, tapSound } from '../../celebrate/index.ts';
import { saveStep, sendAttempt, useCompleteLesson, useLesson, useMe, useVoice } from '../../data/index.ts';
import { Player } from '../../player/index.ts';
import { LoadFailed, ThemeButton } from '../../shell/index.ts';
import { ExitButton } from './ExitButton.tsx';
import type { LessonPlayerProps } from './players.tsx';
import { XpCounter } from './XpCounter.tsx';

export function Theory({ id, ...rest }: LessonPlayerProps) {
  const { data: lesson, isError, refetch } = useLesson(id);
  if (isError) return <LoadFailed retry={() => void refetch()} />;
  return lesson ? <TheoryPlayer lesson={lesson} {...rest} /> : null;
}

function TheoryPlayer({ lesson, kid, again, startAt }: { lesson: TheoryLesson; kid: boolean; again: boolean; startAt: number }) {
  const [, navigate] = useLocation(), complete = useCompleteLesson(), voice = useVoice(), sound = useMe().data?.settings.sound !== 'off', { id } = lesson;
  // Tiến độ đổi trong lúc học, nên chỉ lấy bước mở đầu và trạng thái học lại một lần.
  const [opened] = useState({ startAt, again }), [earned, setEarned] = useState(0);
  const onAttempt = useCallback((attempt: StepAttempt) => {
    if (sound) (attempt.correct ? chime : popSound)();
    void sendAttempt(id, attempt).then(({ gained }) => setEarned((now) => now + gained));
  }, [id, sound]);
  const onPick = useCallback(() => { if (sound) tapSound(); }, [sound]);
  const onStep = useCallback((index: number) => {
    if (sound) snapSound();
    if (!opened.again) saveStep(id, index);
  }, [id, opened, sound]);
  const onFinish = (): void => { if (!complete.isPending) complete.mutate(id, { onSuccess: () => navigate('/lo-trinh', { state: { finished: id, first: !opened.again } }) }); };
  return <><Player lesson={lesson} startAt={opened.startAt} kid={kid} voice={voice} tools={<ThemeButton />}
    exit={<ExitButton note={opened.again ? 'again' : 'saved'} />}
    onPick={onPick} onAttempt={onAttempt} onStep={onStep} onFinish={onFinish} />
    <XpCounter earned={earned} sound={sound} /></>;
}
