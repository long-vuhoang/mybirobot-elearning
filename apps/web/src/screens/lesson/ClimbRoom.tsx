/** Màn lên hạng, sau màn XP và màn chuỗi ngày. Chỉ hiện khi bài vừa rồi đưa học sinh vượt lên trong lớp. */
import { useCallback } from 'react';
import { Button } from 'ui';
import { chime, passSound } from '../../celebrate/index.ts';
import { useMe, useVoice } from '../../data/index.ts';
import { type Climb, ClimbBoard } from '../../rank/index.ts';
import { FinishFrame } from './FinishFrame.tsx';
import { lessMotion } from './motion.ts';
import { TEXT } from './text.ts';

export function ClimbRoom({ climb, kid, onward }: { climb: Climb; kid: boolean; onward(): void }) {
  const voice = useVoice(), sound = useMe().data?.settings.sound !== 'off' && navigator.userActivation?.hasBeenActive !== false, { rankBefore, me: { rank } } = climb;
  const onPass = useCallback((nth: number) => { if (sound) passSound(nth); }, [sound]), onArrive = useCallback(() => { if (sound) chime(); }, [sound]);
  // Đang bằng XP với một bạn rồi hơn bạn đó thì số hạng vẫn như cũ.
  const note = rankBefore === null ? TEXT.climbNew(voice) : rankBefore === rank ? TEXT.climbTie(voice) : TEXT.climbFrom(voice, rankBefore);
  return (
    <FinishFrame kid={kid} title={rankBefore === rank ? TEXT.climbPassed : TEXT.climbTitle(rank ?? 0)} actions={<Button autoFocus onClick={onward}>{TEXT.onward}</Button>}>
      <p className="muted">{note}</p>
      <ClimbBoard climb={climb} you={voice.you} still={lessMotion()} onPass={onPass} onArrive={onArrive} />
    </FinishFrame>
  );
}
