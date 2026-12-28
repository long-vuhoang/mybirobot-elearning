/** Dòng của mình trượt từ vị trí cũ lên vị trí mới, khung nhìn lia theo. */
import { type CSSProperties, useEffect, useState } from 'react';
import { type Climb, rowsAt } from './climb.ts';
import { RowContent } from './RankList.tsx';

/** Để học sinh kịp thấy mình đang ở đâu rồi mới trượt. */
const WAIT_MS = 800;
/** Vượt nhiều bạn thì mỗi bạn nhanh hơn, cả đoạn không quá chừng này. */
const LONGEST_MS = 2600;

export interface ClimbBoardProps {
  climb: Climb; you: string;
  /** Bớt chuyển động: hiện luôn vị trí mới. */
  still: boolean;
  /** Vừa vượt thêm một bạn, đếm từ 0. */
  onPass(nth: number): void;
  /** Đã tới vị trí mới. */
  onArrive(): void;
}

export function ClimbBoard({ climb, you, still, onPass, onArrive }: ClimbBoardProps) {
  const { from, to } = climb, [at, setAt] = useState(still ? to : from), step = Math.max(110, Math.min(450, LONGEST_MS / (from - to)));
  useEffect(() => {
    if (still) return;
    const timer = setTimeout(() => { if (at === to) onArrive(); else { onPass(from - at); setAt(at - 1); } }, at === from ? WAIT_MS : step);
    return () => clearTimeout(timer);
  }, [at, from, to, step, still, onPass, onArrive]);
  const { me, others } = rowsAt(climb, at), place = (index: number): CSSProperties => ({ '--row': index }) as CSSProperties;
  return (
    <div className="climb" aria-hidden="true" style={{ '--climb-at': at, '--rows': others.length + 1, '--step': `${step}ms` } as CSSProperties}>
      <div className="climb-track">
        {others.map((row, i) => <div key={i} className="rank-row" data-rank={row.rank ?? undefined} style={place(i < at ? i : i + 1)}><RowContent row={row} you={you} /></div>)}
        <div className="rank-row" data-me data-rank={me.rank ?? undefined} style={place(at)}><RowContent row={me} you={you} /></div>
      </div>
    </div>
  );
}
