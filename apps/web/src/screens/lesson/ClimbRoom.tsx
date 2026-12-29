/** Màn lên hạng, sau màn XP và màn chuỗi ngày. Chỉ hiện khi bài vừa rồi đưa học sinh vượt lên trong lớp. Tới hạng mới thì tung pháo giấy và khen một câu. */
import { useCallback, useState } from 'react';
import { Button } from 'ui';
import { applauseSound, confetti, passSound } from '../../celebrate/index.ts';
import { useMe, useVoice } from '../../data/index.ts';
import { type Climb, ClimbBoard } from '../../rank/index.ts';
import { FinishFrame } from './FinishFrame.tsx';
import { lessMotion } from './motion.ts';
import { TEXT } from './text.ts';

export function ClimbRoom({ climb, kid, onward }: { climb: Climb; kid: boolean; onward(): void }) {
  const [still] = useState(lessMotion), [arrived, setArrived] = useState(still), voice = useVoice(), sound = useMe().data?.settings.sound !== 'off' && navigator.userActivation?.hasBeenActive !== false, { rankBefore, me: { rank } } = climb;
  const onPass = useCallback((nth: number) => { if (sound) passSound(nth); }, [sound]), onArrive = useCallback((row: Element) => { setArrived(true); confetti(row); if (sound) applauseSound(); }, [sound]);
  // Đang bằng XP với một bạn rồi hơn bạn đó thì số hạng vẫn như cũ.
  const note = rankBefore === null ? TEXT.climbNew(voice) : rankBefore === rank ? TEXT.climbTie(voice) : TEXT.climbFrom(voice, rankBefore);
  return (
    <FinishFrame kid={kid} title={rankBefore === rank ? TEXT.climbPassed : TEXT.climbTitle(rank ?? 0)} actions={<Button autoFocus onClick={onward}>{TEXT.onward}</Button>}>
      <p className="muted">{note}</p>
      <ClimbBoard climb={climb} you={voice.you} still={still} onPass={onPass} onArrive={onArrive} />
      <p className="finish-cheer" role="status" data-shown={arrived || undefined}>{arrived && TEXT.climbCheer(voice)}</p>
    </FinishFrame>
  );
}
