/** Màn chuỗi ngày, sau bài đầu tiên trong ngày: số ngày tăng 1 và ngọn lửa của hôm nay sáng lên. */
import type { Streak } from 'contracts';
import { useEffect, useState } from 'react';
import { Button, Icon } from 'ui';
import { flameSound } from '../../celebrate/index.ts';
import { dayOf, useMe, weekdaysTo } from '../../data/index.ts';
import { FinishFrame } from './FinishFrame.tsx';
import { lessMotion } from './motion.ts';
import { TEXT } from './text.ts';

/** Để học sinh kịp thấy số cũ rồi mới tăng. */
const WAIT_MS = 750;

export function StreakRoom({ streak: { days, week }, kid, onward }: { streak: Streak; kid: boolean; onward(): void }) {
  const [lit, setLit] = useState(lessMotion), sound = useMe().data?.settings.sound !== 'off', names = weekdaysTo(dayOf(new Date()));
  useEffect(() => {
    if (lit) return;
    const timer = setTimeout(() => { setLit(true); if (sound && navigator.userActivation?.hasBeenActive !== false) flameSound(); }, WAIT_MS);
    return () => clearTimeout(timer);
  }, [lit, sound]);
  return (
    <FinishFrame kid={kid} art={<span className="finish-flame" data-lit={lit || undefined}><Icon name="flame" size={132} /></span>}
      title={<span className="finish-days" key={String(lit)}>{TEXT.streak(lit ? days : days - 1)}</span>} label={TEXT.streak(days)}
      actions={<Button autoFocus onClick={onward}>{TEXT.onward}</Button>}>
      <ol className="finish-week">
        {week.map((studied, i) => {
          const today = i === week.length - 1;
          return <li key={i} data-lit={(today ? lit : studied) || undefined} aria-current={today ? 'date' : undefined}><Icon name="flame" size={28} />{TEXT.weekDays[names[i]!]}<span className="sr-only">, {studied ? TEXT.studied : TEXT.notStudied}</span></li>;
        })}
      </ol>
      <p className="muted">{days === 1 ? TEXT.streakFirst : TEXT.streakMore}</p>
    </FinishFrame>
  );
}
